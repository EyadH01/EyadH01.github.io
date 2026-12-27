// The mirror: he sees himself on the whole screen, and his hands work the effects. Everything is drawn on this laptop; no picture leaves it.
import { EFFECTS } from "./effects.js";

const RECORDS = ["video/mp4;codecs=avc1.42E01F,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"];
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const ICONS = {
  record: '<circle cx="12" cy="12" r="6.5" fill="currentColor" stroke="none"/>',
  photo:
    '<rect x="3" y="6.5" width="18" height="12.5" rx="2.5"/><circle cx="12" cy="12.8" r="3.4"/><path d="M8.5 6.5L10 4h4l1.5 2.5"/>',
  clear: '<path d="M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7M10.2 10.5v5.5M13.8 10.5v5.5"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
};

// Follows each hand from one picture to the next: steady when it rests, quick when it moves.
export function followHands() {
  let known = [];
  return function follow(found, w, h, dt) {
    const free = [...known],
      next = [];
    for (const { points, side } of found) {
      const raw = points.map((p) => ({ x: (1 - p.x) * w, y: p.y * h })),
        palm = raw[9];
      const at = free.length
        ? free.reduce((best, one, i) => (far(one.points[9], palm) < far(free[best].points[9], palm) ? i : best), 0)
        : -1;
      const before = at >= 0 && far(free[at].points[9], palm) < w * 0.3 ? free.splice(at, 1)[0] : null;
      const size = Math.max(far(raw[0], raw[9]), far(raw[5], raw[17]) * 1.6, 1);
      const steady = raw.map((p, i) => {
        if (!before) return p;
        const old = before.points[i],
          move = far(p, old) / size,
          t = Math.min(1, 0.32 + move * 9);
        return { x: old.x + (p.x - old.x) * t, y: old.y + (p.y - old.y) * t };
      });
      const gap = far(steady[4], steady[8]) / size,
        straight = [
          [8, 6],
          [12, 10],
          [16, 14],
          [20, 18],
        ].filter(([tip, knuckle]) => far(steady[tip], steady[0]) > far(steady[knuckle], steady[0]) * 1.08).length;
      // One wrong guess of left or right changes nothing; ten in a row do.
      const doubt = before && before.side !== side ? before.doubt + 1 : 0,
        sure = before && doubt < 10 ? before.side : side;
      const one = {
        side: next.some((other) => other.side === sure) ? (sure === "Left" ? "Right" : "Left") : sure,
        doubt,
        points: steady,
        size,
        palm: steady[9],
        pinch: { x: (steady[4].x + steady[8].x) / 2, y: (steady[4].y + steady[8].y) / 2 },
        pinched: gap < (before?.pinched ? 0.42 : 0.27),
        open: straight >= 4,
        taps: before?.taps || false,
      };
      one.speed = (i) =>
        before
          ? { x: (steady[i].x - before.points[i].x) / dt, y: (steady[i].y - before.points[i].y) / dt }
          : { x: 0, y: 0 };
      next.push(one);
    }
    known = next;
    return next;
  };
}

// What he says for each effect, and for the buttons.
const SAID = [
  ["xray", /أشع[ةه]|اشع[ةه]|عظم|عظام|جمجم[ةه]|x-?ray|bones?|skull/i],
  ["drawing", /ارسم|رسم|draw/i],
  ["smoke", /دخان|smoke/i],
  ["harp", /قيثار[ةه]|قانون|[أا]وتار|harp/i],
  ["moon", /قمر|moon/i],
  ["flowers", /ورد|ورود|زهور|زهر[ةه]|flower/i],
  ["boxes", /مربع|صناديق|box/i],
  ["invisible", /[إا]خفا|اختفي|اخفيني|invisible|cloak/i],
  ["copies", /نسخ|copies|clones?/i],
  ["measured", /وجه|face/i],
  ["photos", /جداريه|جدارية|لوح[ةه] الصور|photo wall/i],
];

export function setupMirror({ element, toast, words, findPerson, loudness, onShow }) {
  const room = document.getElementById("mirror"),
    stage = room.querySelector("canvas"),
    ctx = stage.getContext("2d"),
    bar = element("div", "", "effects"),
    hint = element("p", "", "mirror-hint"),
    picture = document.createElement("canvas");
  const made = {},
    follow = followHands();
  let chosen = "xray",
    on = false,
    last = 0,
    steadyFace = null,
    sound = null,
    tap = null,
    recorder = null,
    began = 0,
    quiet = 0,
    person = null,
    asked = false;
  try {
    if (EFFECTS[localStorage.getItem("eyado-effect")]) chosen = localStorage.getItem("eyado-effect");
  } catch {
    /* storage can be blocked */
  }

  const say = (text, stays = 0) => {
    if (hint.textContent !== text) hint.textContent = text;
    hint.classList.add("show");
    clearTimeout(quiet);
    if (stays) quiet = setTimeout(() => hint.classList.remove("show"), stays);
  };
  const icon = (id, label, act) => {
    const button = element("button", "", "icon");
    button.id = `mirror-${id}`;
    button.title = label;
    button.setAttribute("aria-label", label);
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[id]}</svg>`;
    button.addEventListener("click", act);
    return button;
  };
  const buttons = Object.entries(EFFECTS).map(([id, [label]]) => {
    const button = element("button", label);
    button.dataset.effect = id;
    button.addEventListener("click", () => choose(id));
    return button;
  });
  const names = element("div", "", "names-row"),
    tools = element("div", "", "tools-row"),
    clock = element("span", "", "clock");
  names.append(...buttons);
  tools.append(
    clock,
    icon("record", "Record a video", record),
    icon("photo", "Take a photo", shoot),
    icon("clear", "Clear", () => made[chosen]?.clear()),
    icon("full", "Full screen", () =>
      (document.fullscreenElement ? document.exitFullscreen() : room.requestFullscreen()).catch((error) =>
        toast(error.message),
      ),
    ),
    icon("close", "Close", () => show(false)),
  );
  bar.append(names, tools);
  room.append(hint, bar);

  function choose(id) {
    if (!EFFECTS[id]) return;
    chosen = id;
    made[id] ||= EFFECTS[id][2]();
    made[id].clear();
    for (const button of buttons) button.setAttribute("aria-pressed", button.dataset.effect === id);
    buttons.find((button) => button.dataset.effect === id).scrollIntoView({ block: "nearest", inline: "center" });
    try {
      localStorage.setItem("eyado-effect", id);
    } catch {
      /* it lasts until the page closes */
    }
    say(EFFECTS[id][1], 7000);
    if (made[id].person && !asked) {
      asked = true;
      findPerson().then(
        (find) => {
          person = find;
        },
        (error) => {
          asked = false;
          toast(error.message);
        },
      );
    }
  }

  function show(open, effect) {
    if (open !== on) {
      on = open;
      room.hidden = !open;
      document.body.classList.toggle("mirrored", open);
      if (!open && recorder) record();
      if (!open && document.fullscreenElement === room) document.exitFullscreen().catch(() => {});
      last = 0;
      if (open && !sound) {
        const audio = new AudioContext();
        sound = audio.createGain();
        sound.connect(audio.destination);
      }
      if (open) {
        sound.context.resume();
        sound.gain.value = loudness();
      }
      onShow(open);
      setTimeout(() => {
        if (on && !last) say("There is no camera picture. Close the mirror and press Camera to find out why");
      }, 3000);
    }
    if (open) choose(effect || chosen);
  }

  const save = (blob, ending) => {
    const link = Object.assign(document.createElement("a"), {
      href: URL.createObjectURL(blob),
      download: `eyado-${chosen}-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.${ending}`,
    });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 20000);
    toast("Saved in your downloads");
  };
  function shoot() {
    stage.toBlob((blob) => blob && save(blob, "png"));
  }
  function record() {
    if (recorder) {
      recorder.stop();
      recorder = null;
      return;
    }
    const kind = RECORDS.find((type) => MediaRecorder.isTypeSupported(type)),
      parts = [],
      stream = stage.captureStream(30);
    tap = sound.context.createMediaStreamDestination();
    sound.connect(tap);
    stream.addTrack(tap.stream.getAudioTracks()[0]);
    recorder = new MediaRecorder(stream, { mimeType: kind, videoBitsPerSecond: 9_000_000 });
    recorder.addEventListener("dataavailable", (event) => event.data.size && parts.push(event.data));
    recorder.addEventListener("stop", () => {
      stream.getTracks().forEach((track) => track.stop());
      sound.disconnect(tap);
      room.classList.remove("recording");
      clock.textContent = "";
      save(new Blob(parts, { type: kind.split(";")[0] }), kind.includes("mp4") ? "mp4" : "webm");
    });
    began = performance.now();
    recorder.start(1000);
    room.classList.add("recording");
  }

  // A pinch over the bar presses the button under it, so he can stay away from the laptop.
  function press(hand) {
    const box = stage.getBoundingClientRect(),
      scale = Math.min(box.width / stage.width, box.height / stage.height);
    const x = box.left + (box.width - stage.width * scale) / 2 + hand.pinch.x * scale,
      y = box.top + (box.height - stage.height * scale) / 2 + hand.pinch.y * scale;
    const under = document.elementFromPoint(x, y)?.closest(".effects button");
    for (const button of bar.querySelectorAll("button.near")) if (button !== under) button.classList.remove("near");
    under?.classList.add("near");
    if (!hand.pinched) {
      hand.taps = false;
      return;
    }
    if (under && !hand.taps && !hand.held) {
      hand.taps = true;
      if (under.id !== "mirror-full") under.click();
    }
    if (hand.taps) hand.pinched = false;
  }

  function draw(video, face, found, pose, now) {
    const w = video.videoWidth,
      h = video.videoHeight,
      dt = Math.min(0.1, Math.max(0.004, last ? (now - last) / 1000 : 0.033));
    last = now;
    for (const one of [stage, picture])
      if (one.width !== w || one.height !== h) {
        one.width = w;
        one.height = h;
      }
    const copy = picture.getContext("2d");
    copy.setTransform(-1, 0, 0, 1, w, 0);
    copy.drawImage(video, 0, 0, w, h);
    const hands = follow(found, w, h, dt);
    const points = face?.map((p) => ({ x: (1 - p.x) * w, y: p.y * h }));
    // The face shakes a little from picture to picture, and that shows on thin lines.
    steadyFace =
      points && steadyFace?.length === points.length && far(steadyFace[4], points[4]) < w * 0.12
        ? points.map((p, i) => {
            const old = steadyFace[i],
              t = Math.min(1, 0.36 + (far(p, old) / w) * 90);
            return { x: old.x + (p.x - old.x) * t, y: old.y + (p.y - old.y) * t };
          })
        : points || null;
    for (const hand of hands) press(hand);
    const effect = made[chosen],
      scene = {
        ctx,
        w,
        h,
        picture,
        hands,
        face: steadyFace,
        pose,
        now,
        dt,
        sound,
        say,
        words,
        person: effect.person && person ? person(video, picture, now) : null,
      };
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(picture, 0, 0);
    effect.draw(scene);
    if (recorder) {
      const seconds = Math.floor((now - began) / 1000);
      clock.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
    }
  }

  addEventListener(
    "keydown",
    (event) => {
      if (!on || event.target.matches("input, textarea, select")) return;
      const ids = Object.keys(EFFECTS),
        step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (step) choose(ids[(ids.indexOf(chosen) + step + ids.length) % ids.length]);
      else if (event.key === "Escape" && !document.fullscreenElement) show(false);
      else if (event.code === "KeyR") record();
      else if (event.code === "KeyC") made[chosen].clear();
      else return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    true,
  );

  // Spoken words while the mirror is open. True when they were for it.
  function hear(request) {
    if (/^(?:سكر|سك[ّ]?ر|اغلق|اقفل|[إا]طلع|ارجع|close|exit|back)/i.test(request)) show(false);
    else if (/^(?:امسح|نظف|clear)/i.test(request)) made[chosen].clear();
    else if (/تسجيل|سج[ّ]?ل|فيديو|record/i.test(request)) {
      if (Boolean(recorder) === /وقف|خلص|stop/i.test(request)) record();
    } else if (/صو[ّ]?ر(?:ني|لي)?$|^(?:خذ|خد) صور[ةه]|take a (?:photo|picture)/i.test(request)) shoot();
    else {
      const found = SAID.find(([, words]) => words.test(request));
      if (!found) return false;
      choose(found[0]);
    }
    return true;
  }
  return { active: () => on, show, draw, choose, hear };
}

// The part of the picture that is a person, cut out with soft edges. The model is loaded the first time it is needed.
export async function personFinder(vision, files, model) {
  const cutter = await vision.ImageSegmenter.createFromOptions(files, {
    baseOptions: { modelAssetBuffer: model, delegate: "GPU" },
    runningMode: "VIDEO",
    outputConfidenceMasks: true,
    outputCategoryMask: false,
  });
  const mask = document.createElement("canvas"),
    person = document.createElement("canvas");
  let pixels = null;
  return function find(video, picture, now) {
    cutter.segmentForVideo(video, now, ({ confidenceMasks }) => {
      const found = confidenceMasks.at(-1),
        data = found.getAsFloat32Array(),
        { width, height } = found;
      if (mask.width !== width || mask.height !== height || !pixels) {
        mask.width = width;
        mask.height = height;
        pixels = mask.getContext("2d").createImageData(width, height);
      }
      // Some models mark the room and not the person. A person is in the lower middle, never in both upper corners.
      const corner = data[2 * width + 2] + data[3 * width - 3],
        centre = 2 * data[Math.floor(height * 0.8) * width + Math.floor(width / 2)],
        turned = corner > centre;
      for (let i = 0; i < data.length; i += 1) {
        const sure = turned ? 1 - data[i] : data[i];
        pixels.data[i * 4 + 3] = Math.max(0, Math.min(255, (sure - 0.32) * 640));
      }
      mask.getContext("2d").putImageData(pixels, 0, 0);
    });
    const w = picture.width,
      h = picture.height,
      ctx = person.getContext("2d");
    if (person.width !== w || person.height !== h) {
      person.width = w;
      person.height = h;
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingQuality = "high";
    ctx.setTransform(-1, 0, 0, 1, w, 0);
    ctx.drawImage(mask, 0, 0, w, h);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-in";
    ctx.drawImage(picture, 0, 0);
    return person;
  };
}
