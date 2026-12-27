// Hears a snap of the fingers or a clap. A snap is a very short crack around 2 kHz: silence before it, silence after it.
// Several cracks in a row are typing, and are never taken for a snap.
const RATE = 48000,
  BLOCK = 128,
  BEFORE = 45,
  AFTER = 70,
  ALONE = 230,
  LONGEST = 95,
  TAUGHT = "eyado-snap";

// A small two-pole filter that keeps one part of the sound.
function filter(kind, hertz, rate) {
  const w = (2 * Math.PI * hertz) / rate,
    a = Math.sin(w) / 1.414,
    c = Math.cos(w),
    n = 1 + a;
  const b0 = (kind === "high" ? (1 + c) / 2 : (1 - c) / 2) / n,
    b1 = (kind === "high" ? -(1 + c) : 1 - c) / n,
    a1 = (-2 * c) / n,
    a2 = (1 - a) / n;
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  return (x) => {
    const y = b0 * x + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
}

// Give it samples; it calls onCrack({ level, high, low, decay }) for each short crack that stands alone.
export function crackFinder(rate, onCrack, onLevel = () => {}) {
  const midA = filter("high", 1100, rate),
    midB = filter("low", 4500, rate),
    high = filter("high", 6500, rate),
    low = filter("low", 450, rate),
    perSecond = rate / BLOCK;
  const blocks = (ms) => Math.max(1, Math.round((ms / 1000) * perSecond));
  let n = 0,
    m = 0,
    h = 0,
    l = 0,
    all = 0,
    floor = 0.0006,
    past = [],
    lately = [],
    found = null,
    loud = 0,
    meter = 0;
  function block(mid, top, bottom, whole) {
    loud = Math.max(loud * 0.93, whole);
    if (++meter % 12 === 0) onLevel(loud);
    if (found) {
      found.after.push(mid);
      if (mid > found.level) {
        found.level = mid;
        found.top = found.after.length - 1;
      }
      found.high += top * top;
      found.low += bottom * bottom;
      found.mid += mid * mid;
      if (found.after.length < blocks(ALONE)) return;
      const { level, top: at, after } = found,
        tail = after.slice(at + blocks(AFTER)),
        decay = after.slice(at).findIndex((value) => value < level * 0.18);
      const quiet =
        tail.reduce((sum, value) => sum + value, 0) / tail.length < Math.max(level * 0.22, found.before * 2) &&
        Math.max(...tail) < Math.max(level * 0.5, found.before * 4);
      if (quiet && at <= blocks(14) && decay > 0 && (decay / perSecond) * 1000 < LONGEST && found.alone)
        onCrack({
          level,
          high: Math.sqrt(found.high / found.mid),
          low: Math.sqrt(found.low / found.mid),
          decay: (decay / perSecond) * 1000,
        });
      lately = [...lately, ...after].slice(-blocks(500));
      found = null;
      past = after.slice(-blocks(BEFORE));
      return;
    }
    const before = past.length ? past.reduce((sum, value) => sum + value, 0) / past.length : 1;
    if (past.length >= blocks(BEFORE) && mid > 0.004 && mid > floor * 8 && mid > before * 5) {
      found = {
        level: mid,
        top: 0,
        after: [mid],
        high: top * top,
        low: bottom * bottom,
        mid: mid * mid,
        before,
        alone: Math.max(0, ...lately) < mid * 0.6,
      };
      return;
    }
    floor += (Math.min(mid, floor * 4) - floor) * 0.01;
    floor = Math.max(floor, 0.0002);
    past.push(mid);
    lately.push(mid);
    if (lately.length > blocks(500)) lately.shift();
    if (past.length > blocks(BEFORE)) past.shift();
  }
  return (samples) => {
    for (const x of samples) {
      const middle = midB(midA(x)),
        top = high(x),
        bottom = low(x);
      m += middle * middle;
      h += top * top;
      l += bottom * bottom;
      all += x * x;
      if (++n === BLOCK) {
        block(Math.sqrt(m / n), Math.sqrt(h / n), Math.sqrt(l / n), Math.sqrt(all / n));
        n = m = h = l = all = 0;
      }
    }
  };
}

export const usual = ({ high, low, decay }) => high < 1.1 && low < 0.9 && decay < 60;
// One clap is loud and fuller than a snap, so it needs no lesson and no hand in the picture.
export const clapped = ({ level, high, low, decay }) => level > 0.03 && high < 1.6 && low > 0.1 && low < 4 && decay > 2;
export function likeTaught(crack, taught) {
  const near = (a, b, times) => Math.abs(Math.log((a + 0.02) / (b + 0.02))) < Math.log(times);
  return (
    crack.level > taught.level * 0.3 &&
    near(crack.high, taught.high, 2.4) &&
    near(crack.low, taught.low, 3.2) &&
    near(crack.decay + 6, taught.decay + 6, 2.4)
  );
}

export function setupSnap({ onSnap, onLevel }) {
  let loudest = 0,
    taught = null,
    lesson = null,
    handSeen = -1e9,
    typed = -1e9,
    last = -1e9,
    reader = null;
  try {
    taught = JSON.parse(localStorage.getItem(TAUGHT));
  } catch {
    /* storage can be blocked */
  }
  for (const kind of ["keydown", "pointerdown", "wheel"])
    addEventListener(
      kind,
      () => {
        typed = performance.now();
      },
      { capture: true, passive: true },
    );

  function heard(crack) {
    const now = performance.now();
    if (now - typed < 450 || now - last < 700) return;
    if (lesson) {
      if (!usual(crack)) return;
      last = now;
      lesson.heard.push(crack);
      lesson.onStep(lesson.heard.length);
      if (lesson.heard.length < 3) return;
      const middle = (key) => lesson.heard.map((one) => one[key]).sort((a, b) => a - b)[1];
      taught = { level: middle("level"), high: middle("high"), low: middle("low"), decay: middle("decay") };
      try {
        localStorage.setItem(TAUGHT, JSON.stringify(taught));
      } catch {
        /* it lasts until the page closes */
      }
      lesson.done(true);
      lesson = null;
      return;
    }
    // Before he teaches it, a quiet crack only counts when the camera sees a hand, so a click on the desk does not wake Eyado.
    if (
      clapped(crack) ||
      (taught ? likeTaught(crack, taught) : usual(crack) && (crack.level > 0.025 || now - handSeen < 1500))
    ) {
      last = now;
      onSnap();
    }
  }

  return {
    taught: () => Boolean(taught),
    loudest: () => loudest,
    hand(now) {
      handSeen = now;
    },
    teach(onStep) {
      return new Promise((done) => {
        loudest = 0;
        lesson?.done(false);
        const mine = (lesson = { heard: [], onStep, done });
        setTimeout(() => {
          if (lesson === mine) {
            lesson = null;
            done(false);
          }
        }, 25000);
      });
    },
    // Reads the microphone directly, which also works before the first click on the page and while the window is behind others.
    async listen(stream) {
      const track = stream.getAudioTracks()[0],
        mine = (reader = new MediaStreamTrackProcessor({
          track: track.clone(),
          maxBufferSize: 200,
        }).readable.getReader());
      let find = null,
        rate = RATE,
        samples = new Float32Array(0);
      for (;;) {
        const { value, done } = await mine.read();
        if (done || mine !== reader) {
          value?.close();
          mine.cancel().catch(() => {});
          return;
        }
        if (!find || value.sampleRate !== rate) {
          rate = value.sampleRate;
          find = crackFinder(rate, heard, (loud) => {
            loudest = Math.max(loudest, loud);
            onLevel(loud);
          });
        }
        if (samples.length !== value.numberOfFrames) samples = new Float32Array(value.numberOfFrames);
        value.copyTo(samples, { planeIndex: 0, format: "f32-planar" });
        value.close();
        find(samples);
      }
    },
    rest() {
      reader?.cancel().catch(() => {});
      reader = null;
    },
  };
}
