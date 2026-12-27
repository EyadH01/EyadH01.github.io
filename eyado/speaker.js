import { setupHall, opening } from "./hall.js";
import { values } from "./settings.js";
// Eyado's voice. It starts with the first finished sentence while the rest is still being written.
const LONGEST = 420;
// The vowel marks help the voice. On the screen they are only in the way.
export const unmarked = (text) => text.replace(/[\u064B-\u0652\u0670]/g, "");

export function cleaned(text) {
  return text
    .replace(/```[\s\S]*?(```|$)/g, " ")
    .split("\n")
    .filter((line) => !/^\s*(\||#|>)/.test(line))
    .join("\n")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[*`_]/g, "")
    .replace(/^\s*[-•]\s+/gm, "")
    .replace(/[ \t]+/g, " ");
}

export function sentences(text) {
  return cleaned(text)
    .split(/(?<=[.!?؟…])\s+|\n+/)
    .map((one) => one.trim())
    .filter((one) => /[\p{L}\p{N}]/u.test(one));
}

export function setupSpeaker({ fetchSound, onStart, onEnd, onMissing }) {
  const kept = new Map();
  let waiting = [],
    given = 0,
    length = 0,
    talking = false,
    now = "",
    turn = 0,
    local = false,
    warned = false,
    sound = null,
    ctx = null,
    hall = null,
    room = "ai",
    ended = true;
  const browserVoice = (text) => {
    const wanted = /[\u0600-\u06FF]/.test(text) ? "ar" : "en",
      voices = window.speechSynthesis?.getVoices().filter((one) => one.lang.toLowerCase().startsWith(wanted)) || [];
    return voices.find((one) => /google|natural/i.test(one.name)) || voices[0];
  };
  const made = (text) =>
    kept.has(text)
      ? Promise.resolve(kept.get(text))
      : local
        ? fetchSound(text).catch(() => null)
        : Promise.resolve(null);

  function add(text) {
    if (length > LONGEST) return;
    length += text.length;
    // Short sentences that wait are read as one, because a voice sounds more natural in longer pieces.
    const before = waiting.at(-1);
    if (before && !before.sound && before.text.length + text.length < 200) {
      before.text += ` ${text}`;
      return;
    }
    waiting.push({ text, sound: waiting.length < 2 ? made(text) : null });
    next();
  }

  // One place for all his sound. Chrome allows it after the first press or key on the page.
  function stage() {
    if (!ctx) {
      ctx = new AudioContext();
      hall = setupHall(ctx);
      hall.set(room);
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    return ctx;
  }
  // The loudness of the voice moves the mouth of the figure.
  function measure(mine) {
    if (mine !== turn || !sound) {
      window.orb.voice = null;
      return;
    }
    window.orb.voice = hall.loudness();
    requestAnimationFrame(() => measure(mine));
  }

  // At another speed the voice keeps its pitch, which only an audio element can do.
  function playable(file, heard) {
    const speed = values.rate / 100;
    if (speed === 1) return Object.assign(ctx.createBufferSource(), { buffer: heard });
    const address = URL.createObjectURL(file),
      audio = Object.assign(new Audio(address), { preservesPitch: true, playbackRate: speed }),
      source = ctx.createMediaElementSource(audio);
    const over = () => {
      URL.revokeObjectURL(address);
      source.onended?.();
    };
    audio.addEventListener("ended", over);
    return Object.assign(source, {
      start: () => audio.play().catch(over),
      stop: () => {
        audio.pause();
        URL.revokeObjectURL(address);
      },
    });
  }

  async function next() {
    if (talking) return;
    const line = waiting.shift();
    if (!line) {
      if (ended && length) {
        length = 0;
        onEnd();
      }
      return;
    }
    talking = true;
    now = line.text;
    const mine = turn,
      voice = browserVoice(line.text);
    const file = await (line.sound || made(line.text));
    if (mine !== turn) return;
    if (waiting[0] && !waiting[0].sound) waiting[0].sound = made(waiting[0].text);
    const over = () => {
      if (mine !== turn) return;
      talking = false;
      window.orb.voice = null;
      next();
    };
    if (file) {
      stage();
      const heard = await file
        .arrayBuffer()
        .then((data) => ctx.decodeAudioData(data))
        .catch(() => null);
      if (mine !== turn) return;
      if (ctx.state !== "running")
        await Promise.race([ctx.resume().catch(() => {}), new Promise((done) => setTimeout(done, 400))]);
      if (mine !== turn) return;
      if (!heard || ctx.state !== "running") {
        if (heard && !warned) {
          warned = true;
          onMissing("Click anywhere once, so Chrome lets Eyado speak");
        }
        return over();
      }
      const source = (sound = playable(file, heard));
      source.onended = () => {
        source.disconnect();
        if (sound === source) sound = null;
        if (mine === turn) hall.rest();
        over();
      };
      const loud = ctx.createGain();
      loud.gain.value = values.volume / 100;
      loud.connect(hall.input);
      source.connect(loud);
      hall.wake();
      onStart(line.text, heard.duration / (values.rate / 100));
      source.start();
      measure(mine);
      return;
    }
    if (!voice) {
      if (!warned) {
        warned = true;
        onMissing("The Arabic voice is not installed. Run: eyado-voice");
      }
      return over();
    }
    const spoken = Object.assign(new SpeechSynthesisUtterance(line.text), {
      voice,
      lang: voice.lang,
      rate: 1.05 * (values.rate / 100),
      volume: Math.min(1, values.volume / 100),
    });
    spoken.onboundary = () => window.orb.kick(0.28);
    spoken.onend = spoken.onerror = over;
    onStart(line.text);
    speechSynthesis.speak(spoken);
  }

  function stop() {
    turn += 1;
    waiting = [];
    [given, length, talking, ended] = [0, 0, false, true];
    if (sound) {
      sound.onended = null;
      try {
        sound.stop();
      } catch {
        /* it has ended */
      }
      sound = null;
      hall.hush();
    }
    window.orb.voice = null;
    window.speechSynthesis?.cancel();
  }

  return {
    stop,
    use(installed) {
      local = installed;
    },
    renew() {
      kept.clear();
    },
    // How the room sounds: ai, grand or clear.
    room(name) {
      room = name;
      hall?.set(name);
    },
    // Tells when the sound really starts, or that it could not: Chrome needs one press on the page first.
    async opening(which) {
      const asked = performance.now();
      stage();
      await Promise.race([ctx.resume().catch(() => {}), new Promise((done) => setTimeout(done, 500))]);
      if (ctx.state !== "running" || performance.now() - asked > 900) return false;
      await opening(ctx, which);
      return true;
    },
    // Keeps short answers ready, so they are said at once.
    prepare(texts) {
      if (local)
        texts.forEach((text) =>
          fetchSound(text).then(
            (sound) => sound && kept.set(text, sound),
            () => {},
          ),
        );
    },
    now: () => now,
    // Called again and again with all the text so far.
    follow(text, finished) {
      ended = finished;
      const whole = finished
        ? text
        : text.slice(0, Math.max(...[". ", "! ", "? ", "؟ ", "\n"].map((mark) => text.lastIndexOf(mark))) + 1);
      if ((whole.match(/```/g) || []).length % 2 && !finished) return;
      const ready = sentences(whole);
      ready.slice(given).forEach(add);
      given = Math.max(given, ready.length);
      if (finished) next();
      if (finished && !given) onEnd();
    },
    say(text) {
      stop();
      this.follow(text, true);
    },
  };
}
