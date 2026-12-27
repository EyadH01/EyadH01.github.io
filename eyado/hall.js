// The sound of the voice: weight, a little metal, an echo that steps back while he speaks, and a breath of air under the words.
// The words themselves always stay in front and untouched by the echo, so they can be understood.
export const HALLS = {
  ai: { low: 4, clear: 4, metal: 0.1, twin: 0.13, room: 0.34, echo: 0.13, air: 0.011, long: 1.7 },
  grand: { low: 6, clear: 5, metal: 0.13, twin: 0.18, room: 0.62, echo: 0.24, air: 0.018, long: 2.9 },
  clear: { low: 1, clear: 2, metal: 0, twin: 0, room: 0, echo: 0, air: 0, long: 0.2 },
};

export function setupHall(ctx) {
  const node = (kind, values = {}) => {
    const made = ctx[`create${kind}`]();
    for (const [key, value] of Object.entries(values)) {
      if (made[key] instanceof AudioParam) made[key].value = value;
      else made[key] = value;
    }
    return made;
  };
  const gain = (value) => node("Gain", { gain: value }),
    filter = (type, frequency, more = {}) => node("BiquadFilter", { type, frequency, ...more });
  const input = gain(1),
    meter = node("Analyser", { fftSize: 512 }),
    out = gain(1),
    samples = new Uint8Array(512);
  const weight = filter("lowshelf", 170),
    presence = filter("peaking", 2900, { Q: 0.8 }),
    even = node("DynamicsCompressor", { threshold: -20, ratio: 3, attack: 0.004, release: 0.18, knee: 14 });
  const safe = node("DynamicsCompressor", { threshold: -3, ratio: 20, attack: 0.001, release: 0.08, knee: 0 });
  input.connect(filter("highpass", 65)).connect(weight).connect(presence).connect(even);
  // connect() gives back what it connects to, so the first filter is kept alive by the chain.
  even.connect(meter);
  even.connect(gain(0.95)).connect(out);
  out.connect(safe).connect(ctx.destination);

  // Metal: a very short copy that feeds itself.
  const metal = gain(0),
    short = node("Delay"),
    again = gain(0.42);
  short.delayTime.value = 0.0072;
  even.connect(short).connect(metal).connect(out);
  short.connect(again).connect(short);
  // Twins: two soft copies that drift, one on each side.
  const twin = gain(0);
  for (const [time, speed, side] of [
    [0.017, 0.23, -0.8],
    [0.026, 0.31, 0.8],
  ]) {
    const copy = node("Delay"),
      drift = node("Oscillator", { frequency: speed }),
      deep = gain(0.0016),
      pan = node("StereoPanner", { pan: side });
    copy.delayTime.value = time;
    drift.connect(deep).connect(copy.delayTime);
    drift.start();
    even.connect(copy).connect(pan).connect(twin);
  }
  twin.connect(out);
  // Room and echo go through a gate that opens between the words.
  const behind = gain(1),
    room = gain(0),
    echo = gain(0),
    hall = node("Convolver"),
    later = node("Delay"),
    slap = ctx.createDelay(1),
    back = gain(0.34);
  later.delayTime.value = 0.045;
  slap.delayTime.value = 0.27;
  even
    .connect(later)
    .connect(filter("highpass", 420))
    .connect(filter("lowpass", 5200))
    .connect(hall)
    .connect(room)
    .connect(behind);
  const thin = filter("bandpass", 1500, { Q: 0.6 });
  even.connect(thin).connect(slap).connect(echo).connect(behind);
  slap.connect(back).connect(slap);
  behind.connect(out);
  // Air: soft noise that is only there while he speaks.
  const long = ctx.sampleRate * 2,
    noise = ctx.createBuffer(1, long, ctx.sampleRate),
    grain = noise.getChannelData(0),
    air = gain(0),
    breath = node("BufferSource", { buffer: noise, loop: true });
  for (let i = 0; i < long; i++) grain[i] = Math.random() * 2 - 1;
  breath
    .connect(filter("bandpass", 3400, { Q: 0.5 }))
    .connect(air)
    .connect(out);
  breath.start();

  let now = HALLS.ai,
    level = 0,
    timer = 0;
  function set(name) {
    now = HALLS[name] || HALLS.ai;
    const at = ctx.currentTime;
    for (const [param, value] of [
      [weight.gain, now.low],
      [presence.gain, now.clear],
      [metal.gain, now.metal],
      [twin.gain, now.twin],
      [room.gain, now.room],
      [echo.gain, now.echo],
    ])
      param.setTargetAtTime(value, at, 0.02);
    const size = Math.max(1, Math.round(ctx.sampleRate * now.long)),
      shape = ctx.createBuffer(2, size, ctx.sampleRate);
    for (let side = 0; side < 2; side++) {
      const data = shape.getChannelData(side);
      for (let i = 0; i < size; i++)
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / size, 2) * Math.exp((-5.2 * i) / size);
    }
    hall.buffer = shape;
  }
  // How loud he is, 0 to 1. It also pushes the echo back while words are being said.
  function loudness() {
    meter.getByteTimeDomainData(samples);
    level = Math.min(1, Math.sqrt(samples.reduce((sum, v) => sum + (v - 128) ** 2, 0) / samples.length) / 26);
    const at = ctx.currentTime;
    behind.gain.setTargetAtTime(level > 0.08 ? 0.42 : 1, at, level > 0.08 ? 0.03 : 0.16);
    air.gain.setTargetAtTime(level > 0.03 ? now.air : 0, at, 0.12);
    return level;
  }
  function rest() {
    air.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
    behind.gain.setTargetAtTime(1, ctx.currentTime, 0.1);
  }
  // Silence at once: the echo is cut too.
  function hush() {
    clearTimeout(timer);
    const at = ctx.currentTime;
    out.gain.cancelScheduledValues(at);
    out.gain.setTargetAtTime(0, at, 0.012);
    timer = setTimeout(() => out.gain.setTargetAtTime(1, ctx.currentTime, 0.02), now.long * 900 + 300);
  }
  const wake = () => {
    clearTimeout(timer);
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setTargetAtTime(1, ctx.currentTime, 0.01);
  };
  set("ai");
  return { input, set, loudness, rest, hush, wake };
}

// The sound of the system coming up: a snap, and then a hit that rings. The number says when the hit lands, so the figure stands at that moment.
export const OPENINGS = {
  1: ["Start: strike", 0.32],
  2: ["Start: reactor", 1.75],
  3: ["Start: three rings", 0.82],
  4: ["Start: computer", 1.46],
  5: ["Start: grand", 1.0],
};
const kept = new Map();
export async function opening(ctx, which = 2) {
  if (!kept.has(which))
    kept.set(which, await ctx.decodeAudioData(await (await fetch(`/sounds/start${which}.mp3`)).arrayBuffer()));
  const source = ctx.createBufferSource(),
    level = ctx.createGain();
  source.buffer = kept.get(which);
  level.gain.value = 0.8;
  source.connect(level).connect(ctx.destination);
  source.start();
  return source;
}
