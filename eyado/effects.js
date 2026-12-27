// What the mirror can do. Every effect gets the same scene: the canvas, his hands and face in picture points, and the time.
import { handBones, handFlesh, headFlesh, skull } from "./bones.js";

const ICE = "#8fc4ff",
  WARM = "#ffb784",
  PALE = "#e6eefc",
  TIPS = [4, 8, 12, 16, 20],
  MONO = '"IBM Plex Mono", ui-monospace, monospace';
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  middle = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const inside = (box, p, more = 0) =>
  p.x > box.x - more && p.x < box.x + box.w + more && p.y > box.y - more && p.y < box.y + box.h + more;
const canvas = (width, height) => Object.assign(document.createElement("canvas"), { width, height });
const around = (points, more) => {
  const x = points.map((p) => p.x),
    y = points.map((p) => p.y),
    left = Math.min(...x) - more,
    top = Math.min(...y) - more;
  return { x: left, y: top, w: Math.max(...x) + more - left, h: Math.max(...y) + more - top };
};
const toward = (box, goal, t) =>
  Object.fromEntries(["x", "y", "w", "h"].map((key) => [key, box[key] + (goal[key] - box[key]) * t]));

// A box that two pinching hands pull open. One pinching hand inside it moves it.
function opener() {
  let pulled = null,
    held = null;
  return function pull({ hands }, box) {
    const pinching = hands.filter((hand) => hand.pinched);
    if (pinching.length === 2) {
      const [a, b] = pinching.map((hand) => hand.pinch);
      pulled = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) };
      held = null;
      return { box: pulled, pulling: true };
    }
    const done = pulled && pulled.w > 60 && pulled.h > 40 ? pulled : null;
    pulled = null;
    if (pinching.length === 1 && box && !done) {
      const { x, y } = pinching[0].pinch;
      if (!held && inside(box, { x, y }, 20)) held = { x: x - box.x, y: y - box.y };
      return held ? { box: { ...box, x: x - held.x, y: y - held.y }, moving: true } : { box };
    }
    held = null;
    return { box: done || box, let: Boolean(done) };
  };
}

function corners(ctx, { x, y, w, h }, color = PALE, size = 18, width = 3) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (const [cx, cy, dx, dy] of [
    [x, y, 1, 1],
    [x + w, y, -1, 1],
    [x + w, y + h, -1, -1],
    [x, y + h, 1, -1],
  ]) {
    ctx.moveTo(cx + dx * size, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * size);
  }
  ctx.stroke();
}

function xray() {
  const pull = opener(),
    known = {};
  let box = null,
    own = null,
    layer = null,
    flesh = null;
  return {
    clear() {
      box = own = null;
    },
    draw(scene) {
      const { ctx, w, h, hands, face, pose, picture, now } = scene;
      if (layer?.width !== w || layer.height !== h) {
        layer = canvas(w, h);
        flesh = canvas(w / 4, h / 4);
      }
      const did = pull(scene, own);
      own = did.box;
      // Without a window of his own, the window follows his hand.
      const goal =
        own ||
        (hands.length
          ? around(
              hands.flatMap((hand) => hand.points),
              Math.max(...hands.map((hand) => hand.size)) * 0.35,
            )
          : null);
      if (!goal) {
        box = null;
        return;
      }
      box = !box || did.pulling || did.moving ? { ...goal } : toward(box, goal, own ? 1 : 0.35);
      const view = { x: Math.max(6, box.x), y: Math.max(6, box.y) },
        wide = Math.min(w - 6, box.x + box.w) - view.x,
        high = Math.min(h - 6, box.y + box.h) - view.y;
      if (wide < 12 || high < 12) return;
      const rays = layer.getContext("2d"),
        soft = flesh.getContext("2d");
      for (const one of [rays, soft]) {
        one.setTransform(1, 0, 0, 1, 0, 0);
        one.clearRect(0, 0, w, h);
      }
      soft.scale(0.25, 0.25);
      rays.save();
      rays.beginPath();
      rays.rect(view.x, view.y, wide, high);
      rays.clip();
      if (face) {
        headFlesh(soft, face);
        skull(rays, face, known);
      }
      for (const hand of hands) {
        handFlesh(soft, hand.points);
        handBones(rays, hand.points);
      }
      rays.restore();
      ctx.save();
      ctx.beginPath();
      ctx.rect(view.x, view.y, wide, high);
      ctx.clip();
      // The picture as rays see it: grey, dark and blue.
      if ("filter" in ctx) ctx.filter = "grayscale(1) brightness(0.5) contrast(1.2)";
      ctx.drawImage(picture, 0, 0, w, h);
      if ("filter" in ctx) ctx.filter = "none";
      ctx.fillStyle = "rgba(9, 16, 54, 0.62)";
      ctx.fillRect(view.x, view.y, wide, high);
      ctx.globalCompositeOperation = "lighter";
      if ("filter" in ctx) ctx.filter = "blur(9px)";
      ctx.drawImage(flesh, 0, 0, w, h);
      ctx.globalAlpha = 0.75;
      ctx.drawImage(layer, 0, 0);
      if ("filter" in ctx) ctx.filter = "none";
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(layer, 0, 0);
      const sweep = view.y + ((now / 2600) % 1) * (high + 80) - 40,
        light = ctx.createLinearGradient(0, sweep - 40, 0, sweep);
      light.addColorStop(0, "rgba(143, 196, 255, 0)");
      light.addColorStop(1, "rgba(143, 196, 255, 0.16)");
      ctx.fillStyle = light;
      ctx.fillRect(view.x, sweep - 40, wide, 40);
      ctx.restore();

      ctx.strokeStyle = "rgba(230, 238, 252, 0.55)";
      ctx.lineWidth = 1;
      ctx.strokeRect(view.x, view.y, wide, high);
      ctx.beginPath();
      for (let x = 0, i = 0; x < wide; x += 12, i += 1) {
        const long = i % 5 ? 4 : 8;
        ctx.moveTo(view.x + x, view.y);
        ctx.lineTo(view.x + x, view.y + long);
        ctx.moveTo(view.x + x, view.y + high);
        ctx.lineTo(view.x + x, view.y + high - long);
      }
      ctx.stroke();
      corners(ctx, { x: view.x - 5, y: view.y - 5, w: wide + 10, h: high + 10 });
      // Measured from his picture. The distance is an estimate, from the usual space between two eyes.
      const eyes = face
          ? far(face[468] || face[33], face[473] || face[263]) /
            Math.max(0.35, Math.cos(((pose?.yaw || 0) * Math.PI) / 180))
          : 0,
        sign = (value) => `${value < 0 ? "-" : "+"}${Math.abs(value).toFixed(1).padStart(4, "0")}`;
      const jaw = face
        ? Math.min(100, Math.round((far(face[13], face[14]) / (far(face[10], face[152]) * 0.24)) * 100))
        : 0;
      const lines = [
        ...(pose
          ? [
              ["YAW", sign(pose.yaw)],
              ["PITCH", sign(pose.pitch)],
              ["ROLL", sign(pose.roll)],
            ]
          : []),
        ...(face
          ? [
              ["JAW", `${jaw}%`],
              ["RANGE", `≈${Math.round((w * 0.9 * 6.3) / eyes)} CM`],
            ]
          : []),
        ["HANDS", String(hands.length)],
        ["SIZE", `${Math.round(wide)}x${Math.round(high)}`],
      ];
      const onRight = view.x + wide + 150 < w,
        left = onRight ? view.x + wide + 16 : Math.max(8, view.x - 134);
      ctx.font = `13px ${MONO}`;
      ctx.shadowColor = "#060a1a";
      ctx.shadowBlur = 5;
      lines.forEach(([name, value], i) => {
        ctx.fillStyle = "rgba(214, 226, 250, 0.8)";
        ctx.textAlign = "left";
        ctx.fillText(name, left, view.y + 14 + i * 18);
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "right";
        ctx.fillText(value, left + 118, view.y + 14 + i * 18);
      });
      ctx.shadowBlur = 0;
    },
  };
}

// A soft cloud that every bit of smoke is stamped from.
function cloud(color) {
  const made = canvas(128, 128),
    ctx = made.getContext("2d");
  for (let i = 0; i < 26; i += 1) {
    const a = i * 2.4,
      r = 26 * Math.sqrt(i / 26),
      x = 64 + Math.cos(a) * r,
      y = 64 + Math.sin(a) * r,
      size = 18 + ((i * 37) % 19),
      puff = ctx.createRadialGradient(x, y, 0, x, y, size);
    puff.addColorStop(0, `rgba(${color}, 0.075)`);
    puff.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = puff;
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
  }
  return made;
}

function smoke() {
  const stamps = [cloud("150, 198, 255"), cloud("255, 178, 128"), cloud("202, 170, 255")];
  let bits = [];
  return {
    clear() {
      bits = [];
    },
    draw({ ctx, hands, now, dt }) {
      for (const [k, hand] of hands.entries())
        for (const tip of TIPS) {
          const p = hand.points[tip],
            v = hand.speed(tip),
            many = Math.min(3, 0.35 + Math.hypot(v.x, v.y) / 420);
          for (let i = 0; i < many + Math.random() - 0.5; i += 1) {
            if (bits.length > 520) break;
            const t = Math.random();
            bits.push({
              x: p.x - v.x * dt * t,
              y: p.y - v.y * dt * t,
              vx: v.x * 0.16 + (Math.random() - 0.5) * 26,
              vy: v.y * 0.16 - 26 - Math.random() * 34,
              size: 16 + Math.random() * 22,
              age: 0,
              life: 1.3 + Math.random() * 1.5,
              turn: Math.random() * 6.28,
              spin: (Math.random() - 0.5) * 1.6,
              stamp: stamps[(k + (tip === 8 ? 1 : 0)) % 3],
            });
          }
        }
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      bits = bits.filter((bit) => {
        bit.age += dt;
        const t = bit.age / bit.life;
        if (t >= 1) return false;
        // The air turns the smoke in slow curls.
        bit.vx += Math.sin(bit.y * 0.013 + now * 0.0011) * 70 * dt - bit.vx * 0.9 * dt;
        bit.vy += Math.cos(bit.x * 0.011 - now * 0.0009) * 46 * dt - (bit.vy + 34) * 0.7 * dt;
        bit.x += bit.vx * dt;
        bit.y += bit.vy * dt;
        bit.turn += bit.spin * dt;
        const size = bit.size * (1 + t * 3.4);
        ctx.globalAlpha = Math.min(1, t * 9) * (1 - t) ** 1.5;
        ctx.setTransform(Math.cos(bit.turn), Math.sin(bit.turn), -Math.sin(bit.turn), Math.cos(bit.turn), bit.x, bit.y);
        ctx.drawImage(bit.stamp, -size, -size, size * 2, size * 2);
        return true;
      });
      ctx.restore();
    },
  };
}

const INKS = [ICE, WARM, "#c9a8ff", "#7ff0cf", "#ffffff"];
function drawing() {
  let paper = null,
    ink = 0;
  const pens = new Map();
  return {
    clear() {
      paper?.getContext("2d").clearRect(0, 0, paper.width, paper.height);
      pens.clear();
    },
    draw({ ctx, w, h, hands, now }) {
      if (paper?.width !== w || paper.height !== h) paper = canvas(w, h);
      const page = paper.getContext("2d");
      page.lineCap = page.lineJoin = "round";
      const pots = INKS.map((color, i) => ({ color, x: 46, y: h * 0.26 + i * 58 }));
      for (const hand of hands) {
        const p = hand.pinch,
          before = pens.get(hand.side);
        const pot = pots.findIndex((one) => far(one, p) < 30);
        if (hand.pinched && pot >= 0 && !before) {
          ink = pot;
          continue;
        }
        if (!hand.pinched || pot >= 0) {
          pens.delete(hand.side);
          continue;
        }
        if (before && far(before, p) > 1.5) {
          const from = before.mid || before,
            mid = middle(before, p);
          for (const [width, alpha, color] of [
            [22, 0.07, INKS[ink]],
            [11, 0.2, INKS[ink]],
            [4, 0.95, "#ffffff"],
          ]) {
            page.globalAlpha = alpha;
            page.strokeStyle = color;
            page.lineWidth = width;
            page.beginPath();
            page.moveTo(from.x, from.y);
            page.quadraticCurveTo(before.x, before.y, mid.x, mid.y);
            page.stroke();
          }
          pens.set(hand.side, { ...p, mid });
        } else if (!before) pens.set(hand.side, { ...p });
      }
      ctx.save();
      ctx.fillStyle = "rgba(4, 8, 24, 0.28)";
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.92 + 0.08 * Math.sin(now / 160);
      ctx.drawImage(paper, 0, 0);
      ctx.restore();
      for (const [i, pot] of pots.entries()) {
        ctx.beginPath();
        ctx.arc(pot.x, pot.y, i === ink ? 17 : 12, 0, 6.2832);
        ctx.fillStyle = pot.color;
        ctx.fill();
        if (i === ink) {
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
      for (const hand of hands) {
        ctx.beginPath();
        ctx.arc(hand.pinch.x, hand.pinch.y, hand.pinched ? 7 : 13, 0, 6.2832);
        ctx.strokeStyle = INKS[ink];
        ctx.lineWidth = 2;
        ctx.stroke();
        if (hand.pinched) {
          ctx.fillStyle = "#fff";
          ctx.fill();
        }
      }
    },
  };
}

// Notes of a scale his ear knows: Hijaz on D.
const NOTES = [146.83, 155.56, 185, 196, 220, 233.08, 261.63, 293.66, 311.13, 369.99, 392, 440, 466.16];
function harp() {
  const strings = NOTES.map((note, i) => ({ note, i, swing: 0, at: 0, sound: null }));
  // A plucked string: noise that goes round and round and loses its edges.
  function sound(out, note) {
    const rate = out.context.sampleRate,
      buffer = out.context.createBuffer(1, rate * 2.4, rate),
      data = buffer.getChannelData(0),
      round = Math.round(rate / note);
    for (let i = 0; i < data.length; i += 1)
      data[i] =
        i < round ? Math.random() * 2 - 1 : 0.498 * (data[i - round] + (i - round - 1 >= 0 ? data[i - round - 1] : 0));
    return buffer;
  }
  function pluck(out, string, force, where) {
    string.swing = Math.min(1, 0.35 + force);
    string.at = where;
    if (!out) return;
    string.sound ||= sound(out, string.note);
    const source = Object.assign(out.context.createBufferSource(), { buffer: string.sound }),
      gain = out.context.createGain();
    gain.gain.value = 0.16 + force * 0.4;
    source.connect(gain).connect(out);
    source.start();
  }
  return {
    clear() {
      for (const string of strings) string.swing = 0;
    },
    draw({ ctx, w, h, hands, now, dt, sound: out }) {
      const left = w * 0.2,
        step = (w * 0.6) / (strings.length - 1),
        top = h * 0.16,
        bottom = h * 0.84;
      for (const hand of hands)
        for (const tip of TIPS) {
          const p = hand.points[tip],
            v = hand.speed(tip),
            was = { x: p.x - v.x * dt, y: p.y - v.y * dt };
          if (p.y < top || p.y > bottom || Math.abs(v.x) < 60) continue;
          for (const string of strings) {
            const x = left + string.i * step;
            if ((was.x - x) * (p.x - x) < 0 && string.swing < 0.75)
              pluck(out, string, Math.min(1, Math.abs(v.x) / 2200), (p.y - top) / (bottom - top));
          }
        }
      ctx.save();
      ctx.lineCap = "round";
      ctx.globalCompositeOperation = "lighter";
      for (const string of strings) {
        string.swing *= Math.exp(-dt * 2.2);
        const x = left + string.i * step,
          reach = string.swing * 15 * Math.sin(now * 0.06 + string.i),
          color = string.swing > 0.05 ? WARM : ICE;
        for (const [width, alpha] of [
          [9, 0.08 + string.swing * 0.3],
          [2, 0.7],
        ]) {
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.beginPath();
          ctx.moveTo(x, top);
          const at = top + (bottom - top) * (0.5 + (string.at - 0.5) * string.swing);
          ctx.quadraticCurveTo(x + reach * 2, at, x, bottom);
          ctx.stroke();
        }
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = color;
        for (const y of [top, bottom]) {
          ctx.beginPath();
          ctx.arc(x, y, 3.5, 0, 6.2832);
          ctx.fill();
        }
      }
      for (const hand of hands)
        for (const tip of TIPS) {
          const p = hand.points[tip],
            light = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 20);
          light.addColorStop(0, "rgba(255, 214, 180, 0.8)");
          light.addColorStop(1, "rgba(255, 183, 132, 0)");
          ctx.globalAlpha = 1;
          ctx.fillStyle = light;
          ctx.fillRect(p.x - 20, p.y - 20, 40, 40);
        }
      ctx.restore();
    },
  };
}

// The moon is a real ball: its map is made once and turned with every picture.
function moon() {
  const SIZE = 230,
    MAP = [512, 256];
  let map = null,
    ball = null,
    place = null,
    turn = 0,
    stars = null;
  function draftMap() {
    const [W, H] = MAP,
      heights = new Float32Array(W * H).fill(0.72);
    let seed = 11;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const blot = (x, y, r, change) => {
      for (let j = Math.max(0, Math.floor(y - r)); j < Math.min(H, y + r); j += 1) {
        const widen = 1 / Math.max(0.18, Math.sin((Math.PI * (j + 0.5)) / H));
        for (let i = Math.floor(x - r * widen); i < x + r * widen; i += 1) {
          const d = Math.hypot((i - x) / widen, j - y) / r;
          if (d < 1) heights[j * W + (((i % W) + W) % W)] += change(d);
        }
      }
    };
    for (let i = 0; i < 26; i += 1)
      blot(120 + random() * 210, 50 + random() * 120, 14 + random() * 34, (d) => -0.11 * (1 - d * d));
    for (let i = 0; i < 900; i += 1) {
      const r = 1.2 + 11 * random() ** 5;
      blot(
        random() * W,
        14 + random() * (H - 28),
        r,
        (d) => (d > 0.72 ? 0.15 * (1 - (d - 0.72) / 0.28) : -0.09) * (0.5 + random() * 0.02),
      );
    }
    for (let i = 0; i < heights.length; i += 1) heights[i] += (random() - 0.5) * 0.028;
    return heights;
  }
  return {
    clear() {
      place = null;
    },
    draw({ ctx, w, h, hands, now, dt }) {
      map ||= draftMap();
      stars ||= Array.from({ length: 90 }, () => [
        Math.random(),
        Math.random(),
        Math.random() * 1.6 + 0.4,
        Math.random() * 6,
      ]);
      if (!ball) {
        ball = canvas(SIZE, SIZE);
        ball.pixels = ball.getContext("2d").createImageData(SIZE, SIZE);
      }
      const [a, b] = hands,
        open = hands.filter((hand) => hand.open);
      const goal =
        a && b
          ? { ...middle(a.palm, b.palm), r: Math.max(36, far(a.palm, b.palm) * 0.33) }
          : open[0]
            ? { x: open[0].palm.x, y: open[0].palm.y - open[0].size * 1.5, r: open[0].size * 0.72 }
            : { x: place?.x ?? w * 0.78, y: (place?.y ?? h * 0.28) + Math.sin(now / 900) * 0.4, r: place?.r ?? 80 };
      const ease = 1 - Math.exp(-dt * 7);
      place = place
        ? {
            x: place.x + (goal.x - place.x) * ease,
            y: place.y + (goal.y - place.y) * ease,
            r: place.r + (goal.r - place.r) * ease,
          }
        : goal;
      turn += dt * 0.12 + (goal.x - place.x) * 0.0009;
      const data = ball.pixels.data,
        [W, H] = MAP,
        R = SIZE / 2 - 1;
      for (let y = 0; y < SIZE; y += 1)
        for (let x = 0; x < SIZE; x += 1) {
          const nx = (x - SIZE / 2) / R,
            ny = (y - SIZE / 2) / R,
            r2 = nx * nx + ny * ny,
            k = (y * SIZE + x) * 4;
          if (r2 > 1) {
            data[k + 3] = 0;
            continue;
          }
          const nz = Math.sqrt(1 - r2),
            u = ((((Math.atan2(nx, nz) + turn) / 6.2832) % 1) + 1) % 1,
            v = Math.acos(-ny) / Math.PI,
            i = Math.min(H - 1, Math.floor((1 - v) * H)) * W + Math.floor(u * W);
          const slope = map[i] - map[i % W ? i - 1 : i],
            sun = Math.max(0, nx * -0.62 + ny * -0.42 + nz * 0.66),
            tone = Math.max(0, map[i] + slope * 1.5) * (0.06 + sun * 1.12);
          data[k] = tone * 252;
          data[k + 1] = tone * 248;
          data[k + 2] = tone * 240;
          data[k + 3] = Math.min(255, (1 - Math.sqrt(r2)) * R * 255);
        }
      ball.getContext("2d").putImageData(ball.pixels, 0, 0);
      ctx.save();
      ctx.fillStyle = "rgba(3, 6, 20, 0.5)";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#dfe9ff";
      for (const [x, y, size, phase] of stars) {
        ctx.globalAlpha = 0.35 + 0.35 * Math.sin(now / 700 + phase);
        ctx.fillRect(x * w, y * h, size, size);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "lighter";
      const halo = ctx.createRadialGradient(place.x, place.y, place.r * 0.8, place.x, place.y, place.r * 2.5);
      halo.addColorStop(0, "rgba(206, 222, 255, 0.4)");
      halo.addColorStop(1, "rgba(143, 184, 255, 0)");
      ctx.fillStyle = halo;
      ctx.fillRect(place.x - place.r * 2.5, place.y - place.r * 2.5, place.r * 5, place.r * 5);
      ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(ball, place.x - place.r, place.y - place.r, place.r * 2, place.r * 2);
      ctx.restore();
    },
  };
}

const PETALS = [
  ["#ffe3ef", "#ff8fb8"],
  ["#fff1dc", "#ffb066"],
  ["#e9e4ff", "#a58bff"],
  ["#e2f3ff", "#6fb6ff"],
];
function flowers() {
  let grown = [];
  const held = new Set();
  function bloom(ctx, flower, open, now) {
    const { size, colors, count, tilt } = flower,
      sway = Math.sin(now / 1100 + flower.x) * 0.05;
    ctx.save();
    ctx.translate(flower.x, flower.y);
    ctx.rotate(sway);
    ctx.strokeStyle = "#5fae7f";
    ctx.lineWidth = size * 0.06;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(size * 0.18 * tilt, size * 0.9, 0, size * 1.9 * Math.min(1, open * 1.4));
    ctx.stroke();
    if (open > 0.4)
      for (const side of [-1, 1]) {
        const grow = Math.min(1, (open - 0.4) * 2),
          y = size * (side > 0 ? 1.05 : 1.35);
        ctx.fillStyle = "#4b9a6d";
        ctx.beginPath();
        ctx.moveTo(size * 0.06 * tilt, y);
        ctx.quadraticCurveTo(
          side * size * 0.45 * grow,
          y - size * 0.42 * grow,
          side * size * 0.75 * grow,
          y - size * 0.3 * grow,
        );
        ctx.quadraticCurveTo(side * size * 0.45 * grow, y + size * 0.05, size * 0.06 * tilt, y);
        ctx.fill();
      }
    for (const [ring, scale, shift] of [
      [0, 1, 0],
      [1, 0.68, 0.5],
    ])
      for (let i = 0; i < count; i += 1) {
        const wake = Math.max(0, Math.min(1, open * 1.5 - ring * 0.25 - i * 0.03)),
          out = 1 - (1 - wake) ** 3,
          L = size * scale * out;
        if (L < 1) continue;
        ctx.save();
        ctx.rotate(((i + shift) / count) * 6.2832 + tilt * 0.3);
        ctx.scale(1, 0.62 + 0.38 * out);
        const paint = ctx.createLinearGradient(0, 0, 0, -L);
        paint.addColorStop(0, colors[1]);
        paint.addColorStop(0.55, colors[0]);
        paint.addColorStop(1, colors[ring ? 0 : 1]);
        ctx.fillStyle = paint;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-L * 0.46, -L * 0.32, -L * 0.36, -L * 0.86, 0, -L);
        ctx.bezierCurveTo(L * 0.36, -L * 0.86, L * 0.46, -L * 0.32, 0, 0);
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -L * 0.12);
        ctx.lineTo(0, -L * 0.82);
        ctx.stroke();
        ctx.restore();
      }
    for (let i = 0; i < 9; i += 1) {
      const a = i * 2.4,
        r = size * 0.045 * Math.sqrt(i) * open;
      ctx.fillStyle = i % 2 ? "#ffd86b" : "#f0a63a";
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r, Math.sin(a) * r, size * 0.045 * open, 0, 6.2832);
      ctx.fill();
    }
    ctx.restore();
  }
  return {
    clear() {
      grown = [];
    },
    draw({ ctx, hands, now }) {
      for (const hand of hands) {
        if (hand.pinched && !held.has(hand.side)) {
          held.add(hand.side);
          const k = grown.length;
          grown = [
            ...grown.slice(-27),
            {
              x: hand.pinch.x,
              y: hand.pinch.y,
              born: now,
              size: hand.size * (0.42 + ((k * 7) % 5) * 0.05),
              colors: PETALS[k % PETALS.length],
              count: 6 + (k % 3),
              tilt: k % 2 ? 1 : -1,
            },
          ];
        }
        if (!hand.pinched) held.delete(hand.side);
      }
      for (const flower of grown) bloom(ctx, flower, 1 - (1 - Math.min(1, (now - flower.born) / 1500)) ** 2, now);
    },
  };
}

function boxes() {
  let shown = new Map();
  return {
    clear() {
      shown = new Map();
    },
    draw({ ctx, hands, face, now, words }) {
      const marks = [];
      if (face) {
        marks.push([
          "FACE",
          around(
            face.filter((_, i) => i % 6 === 0),
            14,
          ),
          ICE,
        ]);
        for (const [name, ring] of [
          ["EYE A", [33, 133, 159, 145]],
          ["EYE B", [263, 362, 386, 374]],
        ])
          marks.push([
            name,
            around(
              ring.map((i) => face[i]),
              12,
            ),
            PALE,
          ]);
        marks.push([
          "MOUTH",
          around(
            [61, 291, 0, 17].map((i) => face[i]),
            10,
          ),
          PALE,
        ]);
      }
      for (const hand of hands) {
        marks.push([hand.side === "Left" ? "LEFT HAND" : "RIGHT HAND", around(hand.points, 18), WARM]);
        for (const tip of TIPS) {
          const p = hand.points[tip];
          marks.push([`${hand.side[0]}${TIPS.indexOf(tip) + 1}`, { x: p.x - 13, y: p.y - 13, w: 26, h: 26 }, WARM]);
        }
      }
      const fresh = new Map();
      ctx.save();
      ctx.font = `12px ${MONO}`;
      ctx.textAlign = "left";
      for (const [name, goal, color] of marks) {
        const box = shown.has(name) ? toward(shown.get(name), goal, 0.55) : goal;
        fresh.set(name, box);
        const large = box.w > 60;
        ctx.strokeStyle = color;
        ctx.globalAlpha = large ? 0.35 : 0.9;
        ctx.lineWidth = 1;
        ctx.strokeRect(box.x, box.y, box.w, box.h);
        ctx.globalAlpha = 1;
        if (!large) continue;
        corners(ctx, box, color, 16, 2.5);
        const text = `${words(name)}  ${Math.round(box.x + box.w / 2)}, ${Math.round(box.y + box.h / 2)}`,
          wide = ctx.measureText(text).width + 14;
        ctx.fillStyle = color;
        ctx.fillRect(box.x - 1, box.y - 21, wide, 18);
        ctx.fillStyle = "#081029";
        ctx.fillText(text, box.x + 6, box.y - 8);
      }
      // The lines between what belongs together.
      if (face)
        for (const hand of hands) {
          const from = face[4],
            to = hand.palm,
            run = (now / 900) % 1;
          ctx.setLineDash([4, 7]);
          ctx.strokeStyle = "rgba(230, 238, 252, 0.5)";
          ctx.beginPath();
          ctx.moveTo(from.x, from.y);
          ctx.lineTo(to.x, to.y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = WARM;
          ctx.beginPath();
          ctx.arc(from.x + (to.x - from.x) * run, from.y + (to.y - from.y) * run, 4, 0, 6.2832);
          ctx.fill();
        }
      shown = fresh;
      ctx.restore();
    },
  };
}

function measured() {
  return {
    clear() {},
    draw({ ctx, face, pose, now, words }) {
      if (!face) return;
      const wide = far(face[234], face[454]),
        dot = (p) => {
          ctx.fillStyle = "rgba(6, 10, 26, 0.6)";
          ctx.fillRect(p.x - 5, p.y - 5, 10, 10);
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 1.4;
          ctx.strokeRect(p.x - 5, p.y - 5, 10, 10);
        };
      ctx.save();
      ctx.fillStyle = "rgba(143, 196, 255, 0.75)";
      for (let i = 0; i < 468; i += 1) {
        const glow = 0.5 + 0.5 * Math.sin(now / 260 - face[i].y / 34);
        ctx.globalAlpha = 0.18 + glow * 0.6;
        ctx.fillRect(face[i].x - 1, face[i].y - 1, 2, 2);
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 1.3;
      const line = (...ids) => {
        ctx.beginPath();
        ids.forEach((i, k) => ctx[k ? "lineTo" : "moveTo"](face[i].x, face[i].y));
        ctx.stroke();
      };
      line(468 in face ? 468 : 33, 473 in face ? 473 : 263);
      line(168, 4, 152);
      line(61, 291);
      ctx.setLineDash([3, 6]);
      line(10, 168);
      line(234, 454);
      ctx.setLineDash([]);
      for (const i of [10, 168, 4, 152, 61, 291, 234, 454, ...(468 in face ? [468, 473] : [])]) dot(face[i]);
      const height = (a, b, c, d) => far(face[a], face[b]) / far(face[c], face[d]);
      const rows = [
        ["LEFT EYE", height(386, 374, 263, 362) / 0.34],
        ["RIGHT EYE", height(159, 145, 33, 133) / 0.34],
        ["MOUTH", height(13, 14, 61, 291) / 0.8],
        ["SMILE", (far(face[61], face[291]) / wide - 0.34) / 0.14],
      ];
      const x = Math.max(...face.map((p) => p.x)) + 34,
        y = face[10].y;
      ctx.font = `13px ${MONO}`;
      ctx.shadowColor = "#060a1a";
      ctx.shadowBlur = 5;
      rows.forEach(([name, value], i) => {
        const full = Math.max(0, Math.min(1, value)),
          top = y + i * 34;
        ctx.fillStyle = "#e6eefc";
        ctx.textAlign = "left";
        ctx.fillText(words(name), x, top + 10);
        ctx.fillStyle = "rgba(230, 238, 252, 0.22)";
        ctx.fillRect(x, top + 16, 130, 5);
        ctx.fillStyle = WARM;
        ctx.fillRect(x, top + 16, 130 * full, 5);
      });
      if (pose)
        ["yaw", "pitch", "roll"].forEach((name, i) => {
          ctx.fillStyle = "#e6eefc";
          ctx.fillText(
            `${name.toUpperCase().padEnd(6)}${pose[name].toFixed(1).padStart(6)}°`,
            x,
            y + rows.length * 34 + 16 + i * 19,
          );
        });
      ctx.restore();
    },
  };
}

function photos() {
  const pull = opener();
  let wall = [],
    flash = 0,
    held = null;
  return {
    clear() {
      wall = [];
    },
    draw(scene) {
      const { ctx, w, h, hands, picture, now, dt } = scene,
        one = hands.filter((hand) => hand.pinched),
        did = pull(scene, null);
      for (const photo of wall) {
        photo.age += dt;
        const pop = 1 + 0.12 * Math.max(0, 1 - photo.age * 3),
          edge = 9;
        ctx.save();
        ctx.translate(photo.x, photo.y);
        ctx.rotate(photo.turn);
        ctx.scale(pop, pop);
        ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
        ctx.shadowBlur = 22;
        ctx.shadowOffsetY = 8;
        ctx.fillStyle = "#f4f6fb";
        ctx.fillRect(-photo.w / 2 - edge, -photo.h / 2 - edge, photo.w + edge * 2, photo.h + edge * 3.4);
        ctx.shadowColor = "transparent";
        ctx.drawImage(photo.image, -photo.w / 2, -photo.h / 2, photo.w, photo.h);
        ctx.restore();
      }
      if (did.pulling && did.box.w > 24) {
        ctx.fillStyle = "rgba(4, 8, 24, 0.45)";
        ctx.beginPath();
        ctx.rect(0, 0, w, h);
        ctx.rect(did.box.x, did.box.y, did.box.w, did.box.h);
        ctx.fill("evenodd");
        corners(ctx, did.box, "#fff", 24, 3);
        held = null;
      }
      if (did.let) {
        const { x, y, w: wide, h: high } = did.box,
          image = canvas(wide, high),
          scale = Math.min(1, 300 / Math.max(wide, high));
        image
          .getContext("2d")
          .drawImage(
            picture,
            (x / w) * picture.width,
            (y / h) * picture.height,
            (wide / w) * picture.width,
            (high / h) * picture.height,
            0,
            0,
            wide,
            high,
          );
        wall = [
          ...wall.slice(-11),
          {
            image,
            x: x + wide / 2,
            y: y + high / 2,
            w: wide * scale,
            h: high * scale,
            turn: (((wall.length * 37) % 11) - 5) * 0.012,
            age: 0,
          },
        ];
        flash = 1;
      } else if (one.length === 1 && !did.pulling) {
        const p = one[0].pinch;
        if (!held) {
          const found = [...wall]
            .reverse()
            .find((photo) => Math.abs(p.x - photo.x) < photo.w / 2 + 12 && Math.abs(p.y - photo.y) < photo.h / 2 + 12);
          if (found) {
            held = { photo: found, x: p.x - found.x, y: p.y - found.y };
            wall = [...wall.filter((photo) => photo !== found), found];
          } else held = { photo: null };
        }
        if (held.photo) Object.assign(held.photo, { x: p.x - held.x, y: p.y - held.y });
      } else held = null;
      if (flash > 0.01) {
        ctx.fillStyle = `rgba(255, 255, 255, ${flash * 0.8})`;
        ctx.fillRect(0, 0, w, h);
        flash *= Math.exp(-dt * 7);
      }
    },
  };
}

// The next two need to know which part of the picture is him. scene.person is that part, as a picture with see-through edges.
function invisible() {
  let room = null,
    count = 0,
    gone = 1,
    wish = 1,
    held = false;
  return {
    person: true,
    clear() {
      room = null;
      count = 0;
    },
    draw({ ctx, w, h, hands, picture, person, now, dt, say }) {
      if (!room) {
        count ||= now + 5000;
        const left = Math.ceil((count - now) / 1000);
        if (left > 0) {
          say(`Step out of the picture: ${left}`);
          return;
        }
        room = canvas(w, h);
        room.getContext("2d").drawImage(picture, 0, 0, w, h);
        say("Come back in. Pinch to appear and disappear");
        return;
      }
      const pinched = hands.some((hand) => hand.pinched);
      if (pinched && !held) wish = wish ? 0 : 1;
      held = pinched;
      gone += (wish - gone) * (1 - Math.exp(-dt * 4));
      if (!person) return;
      // The room is drawn only where he is, so everything around him stays live.
      const cover = canvas(w, h),
        over = cover.getContext("2d");
      // A little wider than he is, so no thin line of him stays.
      for (const [dx, dy] of [
        [0, 0],
        [7, 0],
        [-7, 0],
        [0, 7],
        [0, -7],
        [5, 5],
        [-5, 5],
        [5, -5],
        [-5, -5],
      ])
        over.drawImage(person, dx, dy, w, h);
      over.globalCompositeOperation = "source-in";
      over.drawImage(room, 0, 0);
      ctx.save();
      ctx.globalAlpha = Math.min(1, gone * 1.1);
      ctx.drawImage(cover, 0, 0);
      if (gone > 0.03) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.05 + 0.28 * gone * (1 - gone) * 4;
        ctx.filter = "blur(3px)";
        ctx.drawImage(cover, Math.sin(now / 120) * 5, 0);
        ctx.filter = "none";
      }
      ctx.restore();
    },
  };
}

function copies() {
  const KEEP = 56;
  let past = [];
  return {
    person: true,
    clear() {
      past = [];
    },
    draw({ ctx, w, h, person }) {
      if (person) {
        const small = past.length >= KEEP ? past.shift() : canvas(Math.round(w / 2.4), Math.round(h / 2.4)),
          into = small.getContext("2d");
        into.clearRect(0, 0, small.width, small.height);
        into.drawImage(person, 0, 0, small.width, small.height);
        past.push(small);
      }
      ctx.save();
      for (const [back, shift, alpha] of [
        [54, -0.36, 0.5],
        [40, 0.34, 0.6],
        [27, -0.21, 0.75],
        [14, 0.19, 0.85],
      ]) {
        const one = past[past.length - back];
        if (!one) continue;
        ctx.globalAlpha = alpha;
        ctx.drawImage(one, shift * w, 0, w, h);
      }
      ctx.globalAlpha = 1;
      if (person) ctx.drawImage(person, 0, 0, w, h);
      ctx.restore();
    },
  };
}

// name on the button, what he should do, and how it is made
export const EFFECTS = {
  xray: ["X-ray", "Pinch with both hands and pull a window open. Let go and it stays", xray],
  photos: [
    "Photo wall",
    "Pinch with both hands around something and let go: the photo stays. Pinch it to move it",
    photos,
  ],
  drawing: ["Drawing", "Pinch and draw in the air. Pinch a colour to choose it", drawing],
  smoke: ["Smoke", "Move your fingers slowly, then fast", smoke],
  harp: ["Harp", "Pass your fingers through the strings", harp],
  moon: ["Moon", "Open your hand and it floats above it. Two hands make it larger", moon],
  flowers: ["Flowers", "Pinch and a flower grows there", flowers],
  boxes: ["Boxes", "It marks your face, your eyes and every finger", boxes],
  measured: ["Face", "Turn your head, blink and smile", measured],
  invisible: ["Invisible", "Step out of the picture until it counts to zero, then come back in", invisible],
  copies: ["Copies", "Move, and four of you follow", copies],
};
