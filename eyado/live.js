// Live talking with Muse: his voice goes out as it is spoken, the answer comes back as sound, and the work itself is done by Eyado.
import { setupHall } from "./hall.js";

const BRIDGE = "ws://127.0.0.1:8096",
  RATE = 24000,
  FRAME = 960,
  IDLE = 25000;

const toText = (bytes) => {
  let text = "";
  for (let i = 0; i < bytes.length; i += 4096) text += String.fromCharCode(...bytes.subarray(i, i + 4096));
  return btoa(text);
};
const toSound = (text) => {
  const raw = atob(text),
    bytes = new Uint8Array(raw.length & ~1);
  for (let i = 0; i < bytes.length; i++) bytes[i] = raw.charCodeAt(i);
  return Float32Array.from(new Int16Array(bytes.buffer), (value) => value / 32768);
};

// Turns the sound of the microphone into frames of 40 ms at 24 kHz.
export function framer(rate, onFrame) {
  const step = rate / RATE;
  let frame = new Int16Array(FRAME),
    filled = 0,
    sum = 0,
    count = 0,
    next = step;
  return (samples) => {
    for (const sample of samples) {
      sum += sample;
      count += 1;
      if (count < next) continue;
      const value = Math.max(-1, Math.min(1, sum / count));
      frame[filled++] = value * 32767;
      next = next - count + step;
      sum = count = 0;
      if (filled === FRAME) {
        onFrame(new Uint8Array(frame.buffer));
        frame = new Int16Array(FRAME);
        filled = 0;
      }
    }
  };
}

// Safari has no direct way to read a microphone track, so there a small worklet hands the sound over.
async function readTrack(track, onSamples, going) {
  if ("MediaStreamTrackProcessor" in window) {
    const reader = new MediaStreamTrackProcessor({ track: track.clone(), maxBufferSize: 100 }).readable.getReader();
    let samples = new Float32Array(0);
    for (;;) {
      const { value, done } = await reader.read();
      if (done || !going()) {
        value?.close();
        reader.cancel().catch(() => {});
        return;
      }
      if (samples.length !== value.numberOfFrames) samples = new Float32Array(value.numberOfFrames);
      value.copyTo(samples, { planeIndex: 0, format: "f32-planar" });
      const rate = value.sampleRate;
      value.close();
      onSamples(samples, rate);
    }
  }
  const ears = new AudioContext(),
    code =
      "registerProcessor('ears', class extends AudioWorkletProcessor { process([input]) { if (input[0]) this.port.postMessage(input[0].slice()); return true; } })",
    link = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
  await ears.audioWorklet.addModule(link);
  URL.revokeObjectURL(link);
  const node = new AudioWorkletNode(ears, "ears", { numberOfOutputs: 0 });
  node.port.onmessage = ({ data }) => {
    if (going()) onSamples(data, ears.sampleRate);
    else ears.close().catch(() => {});
  };
  ears.createMediaStreamSource(new MediaStream([track])).connect(node);
  await ears.resume();
}

export function setupLive({
  bridge = () => BRIDGE,
  token,
  persona,
  history,
  onWork,
  onMode,
  onHeard,
  onSaid,
  onEnd,
  room = null,
}) {
  let socket = null,
    sound = null,
    meter = null,
    playing = new Set(),
    until = 0,
    deaf = false,
    working = 0,
    active = 0,
    heard = "",
    final = "",
    watch = 0,
    ready = false,
    waiters = [];
  const send = (type, fields = {}) => {
    if (ready && socket?.readyState === 1)
      socket.send(JSON.stringify({ event_id: `evt_${crypto.randomUUID()}`, type, message: { type, ...fields } }));
  };
  const tell = (text, speak) => {
    send("conversation.item.create", {
      item: { type: "instruction", role: "developer", content: [{ type: "input_text", text }] },
    });
    if (speak) send("response.create");
  };

  let hall = null;
  function silence() {
    hall?.hush();
    playing.forEach((source) => {
      try {
        source.stop();
      } catch {
        /* it has ended */
      }
    });
    playing.clear();
    until = 0;
    window.orb.voice = null;
  }

  function play(samples) {
    if (!samples.length) return;
    const buffer = sound.createBuffer(1, samples.length, RATE),
      source = sound.createBufferSource();
    buffer.copyToChannel(samples, 0);
    source.buffer = buffer;
    source.connect(meter);
    until = Math.max(sound.currentTime + 0.06, until);
    source.start(until);
    until += buffer.duration;
    playing.add(source);
    if (playing.size === 1) hall.wake();
    source.onended = () => {
      playing.delete(source);
      if (!playing.size) {
        window.orb.voice = null;
        active = Date.now();
        onMode(working ? "thinking" : "listening");
      }
    };
    if (playing.size === 1) {
      onMode("speaking");
      follow();
    }
  }

  function follow() {
    const measure = () => {
      if (!playing.size) return hall.rest();
      window.orb.voice = hall.loudness();
      requestAnimationFrame(measure);
    };
    measure();
  }

  // The words of his request can arrive a moment after the request itself.
  const words = () =>
    final
      ? Promise.resolve(final)
      : new Promise((done) => {
          waiters.push(done);
          setTimeout(() => done(final || heard), 1500);
        });

  async function work(id) {
    working += 1;
    onMode("thinking");
    const mine = socket,
      request = (await words()).trim();
    let result;
    try {
      result = request ? await onWork(request) : "The request was not heard clearly. Ask him to say it again.";
    } catch (error) {
      result = `It did not work: ${error.message}`;
    }
    working -= 1;
    active = Date.now();
    if (mine !== socket) return;
    send("conversation.item.create", {
      item: {
        type: "commentary",
        role: "delegation_output",
        delegation_id: id,
        content: [{ type: "input_text", text: (result || "Done.").slice(0, 3200) }],
      },
    });
    send("response.create");
  }

  function hear({ type, message = {} }) {
    if (type === "input_audio_buffer.speech_started") {
      deaf = true;
      silence();
      heard = final = "";
      active = Date.now();
      onMode("listening");
    } else if (type === "conversation.item.input_audio_transcription.delta") {
      heard += message.delta || "";
      onHeard(heard, false);
    } else if (type === "conversation.item.input_audio_transcription.completed") {
      final = message.transcript || heard;
      waiters.splice(0).forEach((done) => done(final));
      onHeard(final, true);
    } else if (type === "response.created") deaf = false;
    else if (type === "response.output_audio.delta" && !deaf) {
      active = Date.now();
      play(toSound(message.delta || ""));
    } else if (type === "response.output_audio_transcript.done") onSaid(message.transcript || message.text || "");
    else if (type === "conversation.delegation.created") work(message.delegation_id);
    else if (type === "error") console.warn("Muse:", message.error?.message);
  }

  function pump(track) {
    const mine = socket;
    let push = null;
    return readTrack(
      track,
      (samples, rate) => {
        push ||= framer(rate, (bytes) => send("input_audio_buffer.append", { audio: toText(bytes) }));
        push(samples);
      },
      () => mine === socket,
    );
  }

  function stop(reason = "") {
    const was = socket;
    socket = null;
    ready = false;
    clearInterval(watch);
    if (sound) silence();
    if (was) {
      was.onclose = null;
      was.close();
      onEnd(reason);
    }
  }

  return {
    on: () => Boolean(socket),
    talking: () => playing.size > 0,
    tell,
    stop,
    hush() {
      deaf = true;
      silence();
      send("response.cancel");
      active = Date.now();
      if (socket) onMode("listening");
    },
    // Opens the line. It costs money while it is open, so it closes by itself when nobody talks.
    start(track, greeting, patience = IDLE) {
      if (socket) return Promise.resolve();
      sound ||= new AudioContext();
      sound.resume();
      if (!meter) {
        meter = sound.createAnalyser();
        meter.fftSize = 512;
        hall = setupHall(sound);
        meter.connect(hall.input);
      }
      hall.set(room?.() || "ai");
      hall.wake();
      return new Promise((open, fail) => {
        const mine = (socket = new WebSocket(bridge()));
        const late = setTimeout(() => mine.close(), 9000);
        mine.onopen = () => mine.send(JSON.stringify({ token: token(), history: history(), persona: persona() }));
        mine.onmessage = ({ data }) => {
          const event = JSON.parse(data);
          if (event.type !== "session.created") return hear(event);
          clearTimeout(late);
          [ready, deaf, working, heard, final, active] = [true, false, 0, "", "", Date.now()];
          pump(track).catch(() => {});
          if (greeting) tell(greeting, true);
          onMode("listening");
          watch = setInterval(() => {
            if (!working && !playing.size && Date.now() - active > patience) stop();
          }, 1000);
          open();
        };
        mine.onclose = ({ code, reason }) => {
          clearTimeout(late);
          if (mine !== socket) return;
          const was = ready,
            why = reason || (code === 1000 ? "" : "Muse closed the line");
          stop(was ? why : "");
          if (!was) fail(new Error(why || "Muse did not answer"));
        };
      });
    },
  };
}
