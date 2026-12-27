// Bones drawn on the real points of a hand or a face, so they bend, turn and open with him. Every length comes from his own picture.
const EDGE = "rgba(236, 243, 255, 0.92)",
  THIN = "rgba(206, 222, 255, 0.5)",
  HOLLOW = "rgba(3, 7, 24, 0.7)";
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const between = (...points) => ({
  x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
  y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
});

export function smooth(ctx, points, closed = true) {
  const at = (i) =>
    closed ? points[(i + points.length) % points.length] : points[Math.max(0, Math.min(points.length - 1, i))];
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 0; i < points.length - (closed ? 0 : 1); i += 1) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    ctx.bezierCurveTo(
      b.x + (c.x - a.x) / 6,
      b.y + (c.y - a.y) / 6,
      c.x - (d.x - b.x) / 6,
      c.y - (d.y - b.y) / 6,
      c.x,
      c.y,
    );
  }
  if (closed) ctx.closePath();
}

// The spongy texture inside bone. It is made once and laid over the skull so that it turns with the head.
let sponge = null;
function texture() {
  if (sponge) return sponge;
  sponge = Object.assign(document.createElement("canvas"), { width: 512, height: 512 });
  const ctx = sponge.getContext("2d");
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 260; i += 1) {
    const x = random() * 512,
      y = random() * 512,
      r = 14 + random() * 60,
      cloud = ctx.createRadialGradient(x, y, 0, x, y, r);
    cloud.addColorStop(0, `rgba(196, 214, 255, ${0.03 + random() * 0.08})`);
    cloud.addColorStop(1, "rgba(196, 214, 255, 0)");
    ctx.fillStyle = cloud;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.lineCap = "round";
  for (let i = 0; i < 620; i += 1) {
    let x = random() * 512,
      y = random() * 512,
      turn = random() * 6.28;
    ctx.strokeStyle = `rgba(222, 233, 255, ${0.04 + random() * 0.14})`;
    ctx.lineWidth = 0.5 + random() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let step = 0; step < 5; step += 1) {
      turn += (random() - 0.5) * 1.3;
      x += Math.cos(turn) * 8;
      y += Math.sin(turn) * 8;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  return sponge;
}

const boneFill = (ctx, half, strength = 1) => {
  const fill = ctx.createLinearGradient(0, -half, 0, half);
  for (const [at, alpha] of [
    [0, 0.62],
    [0.22, 0.26],
    [0.5, 0.13],
    [0.78, 0.26],
    [1, 0.62],
  ])
    fill.addColorStop(at, `rgba(188, 209, 255, ${alpha * strength})`);
  return fill;
};

// A bone with a wide base, a narrow shaft and a head with two knuckles. The base sits at a, the head at b.
function longBone(ctx, a, b, base, head, line) {
  const length = far(a, b);
  if (length < base) return;
  const shaft = Math.min(base, head) * 0.56,
    L = length;
  ctx.save();
  ctx.transform((b.x - a.x) / L, (b.y - a.y) / L, -(b.y - a.y) / L, (b.x - a.x) / L, a.x, a.y);
  ctx.beginPath();
  ctx.moveTo(L * 0.015, -base * 0.72);
  ctx.quadraticCurveTo(L * 0.035, -base, L * 0.1, -base * 0.95);
  ctx.bezierCurveTo(L * 0.22, -base * 0.8, L * 0.28, -shaft, L * 0.47, -shaft);
  ctx.bezierCurveTo(L * 0.68, -shaft, L * 0.74, -head * 0.78, L * 0.86, -head);
  ctx.bezierCurveTo(L * 0.97, -head * 1.1, L * 1.015, -head * 0.42, L * 0.982, 0);
  ctx.bezierCurveTo(L * 1.015, head * 0.42, L * 0.97, head * 1.1, L * 0.86, head);
  ctx.bezierCurveTo(L * 0.74, head * 0.78, L * 0.68, shaft, L * 0.47, shaft);
  ctx.bezierCurveTo(L * 0.28, shaft, L * 0.22, base * 0.8, L * 0.1, base * 0.95);
  ctx.quadraticCurveTo(L * 0.035, base, L * 0.015, base * 0.72);
  ctx.quadraticCurveTo(L * 0.05, 0, L * 0.015, -base * 0.72);
  ctx.closePath();
  ctx.fillStyle = boneFill(ctx, Math.max(base, head));
  ctx.fill();
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = line;
  ctx.stroke();
  // The hollow inside the shaft and the denser lines at both ends.
  ctx.strokeStyle = THIN;
  ctx.lineWidth = line * 0.6;
  ctx.beginPath();
  for (const side of [-1, 1]) {
    ctx.moveTo(L * 0.2, side * shaft * 0.72);
    ctx.quadraticCurveTo(L * 0.47, side * shaft * 0.34, L * 0.76, side * shaft * 0.74);
  }
  for (const [x, reach] of [
    [0.055, base],
    [0.105, base],
    [0.86, head],
    [0.92, head],
  ]) {
    ctx.moveTo(L * x, -reach * 0.78);
    ctx.quadraticCurveTo(L * (x < 0.5 ? x + 0.035 : x - 0.035), 0, L * x, reach * 0.78);
  }
  ctx.stroke();
  ctx.restore();
}

// The last bone of a finger ends in a small spade.
function fingertip(ctx, a, b, base, tip, line) {
  const L = far(a, b);
  if (L < base) return;
  ctx.save();
  ctx.transform((b.x - a.x) / L, (b.y - a.y) / L, -(b.y - a.y) / L, (b.x - a.x) / L, a.x, a.y);
  ctx.beginPath();
  ctx.moveTo(L * 0.02, -base * 0.8);
  ctx.bezierCurveTo(L * 0.16, -base * 1.1, L * 0.3, -tip * 0.5, L * 0.56, -tip * 0.48);
  ctx.bezierCurveTo(L * 0.72, -tip * 0.5, L * 0.74, -tip * 1.05, L * 0.86, -tip * 0.95);
  ctx.quadraticCurveTo(L * 0.99, -tip * 0.55, L * 0.99, 0);
  ctx.quadraticCurveTo(L * 0.99, tip * 0.55, L * 0.86, tip * 0.95);
  ctx.bezierCurveTo(L * 0.74, tip * 1.05, L * 0.72, tip * 0.5, L * 0.56, tip * 0.48);
  ctx.bezierCurveTo(L * 0.3, tip * 0.5, L * 0.16, base * 1.1, L * 0.02, base * 0.8);
  ctx.quadraticCurveTo(L * 0.07, 0, L * 0.02, -base * 0.8);
  ctx.closePath();
  ctx.fillStyle = boneFill(ctx, base);
  ctx.fill();
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = line;
  ctx.stroke();
  ctx.restore();
}

const FINGERS = [
  [5, 0.12],
  [9, 0.03],
  [13, -0.065],
  [17, -0.155],
];
// The eight small bones of the wrist: how far along the hand, how far to the thumb, both radii and the turn.
const WRIST = [
  [0.1, 0.13, 0.062, 0.044, 0.5],
  [0.085, 0.015, 0.05, 0.047, 0],
  [0.105, -0.085, 0.048, 0.04, -0.4],
  [0.075, -0.15, 0.03, 0.028, 0],
  [0.225, 0.205, 0.05, 0.043, 0.4],
  [0.245, 0.115, 0.042, 0.038, 0.1],
  [0.22, 0.015, 0.068, 0.045, 0],
  [0.225, -0.1, 0.056, 0.047, -0.3],
];

export function handBones(ctx, p) {
  const across = { x: (p[5].x - p[17].x) / 0.62, y: (p[5].y - p[17].y) / 0.62 },
    along = { x: p[9].x - p[0].x, y: p[9].y - p[0].y };
  const size = Math.max(Math.hypot(along.x, along.y), Math.hypot(across.x, across.y)),
    line = Math.max(1, size / 110);
  const at = (a, b) => ({ x: p[0].x + along.x * a + across.x * b, y: p[0].y + along.y * a + across.y * b });
  ctx.lineJoin = ctx.lineCap = "round";
  // The two bones of the arm fade out below the wrist.
  ctx.save();
  ctx.globalAlpha *= 0.75;
  longBone(ctx, at(-0.03, 0.09), at(-1.05, 0.08), size * 0.145, size * 0.08, line);
  longBone(ctx, at(-0.02, -0.115), at(-1.05, -0.12), size * 0.082, size * 0.07, line);
  ctx.restore();
  for (const [a, b, long, wide, turn] of WRIST) {
    const c = at(a, b);
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(Math.atan2(along.y, along.x) + turn);
    ctx.beginPath();
    ctx.ellipse(0, 0, long * size, wide * size, 0, 0, 6.2832);
    ctx.fillStyle = boneFill(ctx, wide * size, 0.9);
    ctx.fill();
    ctx.strokeStyle = EDGE;
    ctx.lineWidth = line * 0.9;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, long * size * 0.62, wide * size * 0.58, 0.3, 0.4, 4.6);
    ctx.strokeStyle = THIN;
    ctx.lineWidth = line * 0.55;
    ctx.stroke();
    ctx.restore();
  }
  for (const [knuckle, side] of FINGERS) {
    const [m, j, k, tip] = [p[knuckle], p[knuckle + 1], p[knuckle + 2], p[knuckle + 3]],
      small = knuckle === 17 ? 0.84 : 1,
      w = size * small;
    longBone(ctx, at(0.33, side), mix(at(0.33, side), m, 0.965), w * 0.074, w * 0.075, line);
    longBone(ctx, mix(m, j, 0.05), mix(m, j, 0.965), w * 0.074, w * 0.056, line);
    longBone(ctx, mix(j, k, 0.05), mix(j, k, 0.965), w * 0.063, w * 0.049, line);
    fingertip(ctx, mix(k, tip, 0.06), mix(k, tip, 0.93), w * 0.053, w * 0.042, line);
  }
  longBone(ctx, mix(p[1], p[2], -0.12), mix(p[1], p[2], 0.955), size * 0.084, size * 0.078, line);
  longBone(ctx, mix(p[2], p[3], 0.05), mix(p[2], p[3], 0.965), size * 0.076, size * 0.06, line);
  fingertip(ctx, mix(p[3], p[4], 0.06), mix(p[3], p[4], 0.94), size * 0.062, size * 0.05, line);
}

// The soft outline of the hand around its bones, as thick lines that are blurred later.
export function handFlesh(ctx, p) {
  const size = Math.max(far(p[0], p[9]), far(p[5], p[17]) * 1.6);
  ctx.strokeStyle = ctx.fillStyle = "rgba(118, 150, 250, 0.2)";
  ctx.lineJoin = ctx.lineCap = "round";
  ctx.lineWidth = size * 0.2;
  ctx.beginPath();
  for (const chain of [
    [1, 2, 3, 4],
    [5, 6, 7, 8],
    [9, 10, 11, 12],
    [13, 14, 15, 16],
    [17, 18, 19, 20],
  ])
    chain.forEach((i, k) => ctx[k ? "lineTo" : "moveTo"](p[i].x, p[i].y));
  ctx.stroke();
  ctx.beginPath();
  for (const i of [0, 1, 5, 9, 13, 17]) ctx.lineTo(p[i].x, p[i].y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

const JAW = [58, 172, 136, 150, 149, 176, 148, 152, 377, 400, 378, 379, 365, 397, 288];
const EYES = [
  { ring: [33, 160, 158, 133, 153, 144], out: 33, in: 133 },
  { ring: [263, 387, 385, 362, 380, 373], out: 263, in: 362 },
];
// Both halves of the face: the end of the brow, the temple, the cheek and the ear.
const SIDES = [
  { tail: 70, temple: 156, high: 116, cheek: 123, front: 50, ear: 234, lobe: 93 },
  { tail: 300, temple: 383, high: 345, cheek: 352, front: 280, ear: 454, lobe: 323 },
];
const TEETH = [8.6, 6.8, 7.8, 7.1, 6.8, 10.2, 9.6],
  ARCH = TEETH.reduce((sum, width) => sum + width),
  OPEN = 1.36;

// known keeps how his mouth looks when it is closed, so a smile does not open the jaw.
export function skull(ctx, face, known = {}) {
  const q = (i) => face[i],
    ears = { x: q(454).x - q(234).x, y: q(454).y - q(234).y },
    down = { x: q(152).x - q(10).x, y: q(152).y - q(10).y };
  const wide = Math.hypot(ears.x, ears.y),
    tall = Math.hypot(down.x, down.y),
    line = Math.max(1, wide / 230);
  const r = { x: ears.x / wide, y: ears.y / wide },
    d = { x: down.x / tall, y: down.y / tall },
    middle = between(q(234), q(454));
  const move = (p, a, b) => ({ x: p.x + r.x * a * wide + d.x * b * tall, y: p.y + r.y * a * wide + d.y * b * tall });
  // How far the nose points to one side: what lies deeper in the head moves the other way.
  const turn = Math.max(-1.2, Math.min(1.2, ((q(4).x - middle.x) * r.x + (q(4).y - middle.y) * r.y) / (0.5 * wide)));
  const stroke = (color, width) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = line * width;
    ctx.stroke();
  };
  const shape = (points, fill, edge = EDGE, width = 1.3) => {
    ctx.beginPath();
    smooth(ctx, points);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    stroke(edge, width);
  };
  const trace = (points, edge = THIN, width = 0.7) => {
    ctx.beginPath();
    smooth(ctx, points, false);
    stroke(edge, width);
  };
  ctx.lineJoin = ctx.lineCap = "round";

  // The neck, behind everything.
  ctx.save();
  ctx.globalAlpha *= 0.62;
  for (let i = 0; i < 5; i += 1) {
    const c = move(q(152), -turn * 0.12, 0.07 + i * 0.118),
      half = 0.135 + i * 0.008;
    shape(
      [
        move(c, -half, -0.036),
        move(c, -half * 0.4, -0.022),
        move(c, half * 0.4, -0.022),
        move(c, half, -0.036),
        move(c, half * 1.02, 0.03),
        move(c, half * 0.3, 0.04),
        move(c, -half * 0.3, 0.04),
        move(c, -half * 1.02, 0.03),
      ],
      "rgba(170, 196, 255, 0.24)",
    );
    for (const side of [-1, 1])
      shape(
        [
          move(c, side * half * 1.02, -0.02),
          move(c, side * half * 1.5, -0.005),
          move(c, side * half * 1.45, 0.026),
          move(c, side * half * 1.02, 0.022),
        ],
        "rgba(170, 196, 255, 0.14)",
        THIN,
        0.9,
      );
    trace(
      [move(c, 0, -0.005), move(c, 0.012, 0.02), move(c, 0, 0.05), move(c, -0.012, 0.02), move(c, 0, -0.005)],
      EDGE,
      0.8,
    );
  }
  ctx.restore();

  // On the side he turns to, the skull ends at the bone beside the eye and no longer at the ear.
  const reach = (eye) =>
    Math.max(0.515, Math.abs((q(eye).x - middle.x) * r.x + (q(eye).y - middle.y) * r.y) / wide + 0.105);
  // The vault rises from ear to ear to where the bone is under the hair, and leans away from the side he looks to.
  const heart = move(middle, 0, -0.05),
    high = (((heart.x - q(10).x) * d.x + (heart.y - q(10).y) * d.y) / tall) * 1.36,
    vault = Array.from({ length: 17 }, (_, k) => {
      const a = (Math.PI * k) / 16,
        up = Math.sin(a);
      return move(
        heart,
        (a < Math.PI / 2 ? -reach(33) : reach(263)) * Math.abs(Math.cos(a)) ** 0.86 * (1 + 0.07 * up) - turn * 0.1 * up,
        -(up ** 0.92) * high,
      );
    });
  const under = [
    move(q(454), -0.05, 0.07),
    move(middle, 0.3, 0.12),
    move(middle, 0, 0.16),
    move(middle, -0.3, 0.12),
    move(q(234), 0.05, 0.07),
  ];
  const glow = ctx.createRadialGradient(
    heart.x,
    heart.y - tall * 0.1,
    wide * 0.1,
    heart.x,
    heart.y - tall * 0.1,
    tall * 0.85,
  );
  glow.addColorStop(0, "rgba(128, 160, 240, 0.14)");
  glow.addColorStop(0.75, "rgba(160, 188, 255, 0.24)");
  glow.addColorStop(1, "rgba(214, 228, 255, 0.5)");
  ctx.beginPath();
  smooth(ctx, [...vault, ...under]);
  ctx.fillStyle = glow;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.transform((r.x * wide) / 300, (r.y * wide) / 300, (d.x * wide) / 300, (d.y * wide) / 300, heart.x, heart.y);
  ctx.globalAlpha *= 0.95;
  ctx.drawImage(texture(), -256, -330, 512, 512);
  ctx.restore();
  ctx.beginPath();
  smooth(ctx, vault, false);
  stroke(EDGE, 1.7);
  ctx.beginPath();
  smooth(
    ctx,
    vault.map((p) => mix(p, heart, 0.045)),
    false,
  );
  stroke(THIN, 0.9);
  // The seam across the forehead.
  trace(
    Array.from({ length: 41 }, (_, i) => {
      const at = 3 + (i / 40) * 10,
        k = Math.floor(at),
        p = mix(vault[k], vault[Math.min(16, k + 1)], at - k);
      return mix(p, heart, 0.13 + 0.09 * Math.sin((Math.PI * i) / 40) + 0.012 * Math.sin(i * 2.4));
    }),
    THIN,
    0.7,
  );

  // The upper jaw, from the cheekbones to the gums. The teeth stay with it, whatever the lips do.
  const bite = move(q(2), 0, 0.118),
    gum = (side) => move(bite, side * 0.215, -0.07);
  shape(
    [
      move(q(50), 0, -0.02),
      mix(q(50), gum(-1), 0.6),
      gum(-1),
      move(bite, -0.12, -0.052),
      move(bite, 0, -0.046),
      move(bite, 0.12, -0.052),
      gum(1),
      mix(q(280), gum(1), 0.6),
      move(q(280), 0, -0.02),
      move(q(6), 0.06, 0.02),
      move(q(6), -0.06, 0.02),
    ],
    "rgba(172, 198, 255, 0.24)",
    "rgba(206, 222, 255, 0)",
    0.8,
  );

  for (const [k, { tail, temple, high: rim, cheek, front, ear, lobe }] of SIDES.entries()) {
    // The cheekbone: up beside the eye, out along the arch to the ear, and down to the upper jaw.
    const out = k ? 1 : -1,
      eye = q(k ? 263 : 33),
      side = q(ear);
    ctx.save();
    ctx.globalAlpha *= Math.max(0, 1 - Math.max(0, out * turn) * 1.7);
    shape(
      [
        move(eye, out * 0.075, -0.075),
        move(eye, out * 0.095, -0.005),
        mix(q(rim), side, 0.42),
        mix(side, middle, 0.02),
        move(mix(side, middle, 0.03), 0, 0.034),
        mix(q(cheek), q(lobe), 0.5),
        move(q(cheek), out * -0.01, 0.022),
        mix(q(cheek), gum(out), 0.5),
        mix(q(front), gum(out), 0.42),
        q(front),
        move(mix(q(front), eye, 0.42), 0, 0.012),
        move(eye, out * 0.045, 0.045),
      ],
      "rgba(182, 205, 255, 0.3)",
      EDGE,
      1.2,
    );
    trace(
      [move(q(temple), out * 0.012, 0), mix(q(tail), vault[k ? 13 : 3], 0.4), mix(q(tail), vault[k ? 12 : 4], 0.84)],
      THIN,
      0.9,
    );
    const hole = move(mix(q(front), eye, 0.3), out * -0.035, 0);
    ctx.beginPath();
    ctx.arc(hole.x, hole.y, wide * 0.008, 0, 6.2832);
    ctx.fillStyle = HOLLOW;
    ctx.fill();
    stroke(THIN, 0.7);
    ctx.restore();
  }
  // The ridge over the eyes.
  for (const out of [-1, 1]) {
    const eye = q(out > 0 ? 263 : 33);
    trace(
      [move(q(9), out * 0.02, 0.012), move(q(out > 0 ? 334 : 105), 0, 0.004), move(eye, out * 0.085, -0.08)],
      EDGE,
      0.9,
    );
  }

  // The sockets, wider than the open eye and a little square.
  for (const { ring, out, in: inner } of EYES) {
    const c = between(...ring.map(q)),
      half = Math.max(far(q(out), q(inner)) * 0.74, wide * 0.115),
      lean = Math.atan2(r.y, r.x) + (out === 263 ? 0.13 : -0.13),
      points = Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * 6.2832,
          x = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.84 * half,
          y = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.84 * half * 0.84;
        return {
          x: c.x + x * Math.cos(lean) - y * Math.sin(lean),
          y: c.y + x * Math.sin(lean) + y * Math.cos(lean) - half * 0.03,
        };
      });
    shape(points, HOLLOW, EDGE, 1.6);
    trace(
      points.slice(9, 16).map((p) => mix(p, c, -0.11)),
      THIN,
      1,
    );
    trace([mix(c, q(inner), 0.35), mix(c, q(out), 0.1), mix(points[0], c, 0.5)], "rgba(206, 222, 255, 0.35)", 0.8);
  }

  // The opening of the nose, with its thin wall, and the nose bones above it.
  const root = q(168),
    base = q(2),
    top = mix(root, base, 0.44),
    opening = [
      top,
      move(mix(root, base, 0.62), 0.05, 0),
      move(mix(root, base, 0.86), 0.088, 0),
      move(base, 0.066, -0.002),
      move(base, 0.014, -0.016),
      move(base, -0.014, -0.016),
      move(base, -0.066, -0.002),
      move(mix(root, base, 0.86), -0.088, 0),
      move(mix(root, base, 0.62), -0.05, 0),
    ];
  shape(opening, HOLLOW, EDGE, 1.4);
  trace([mix(top, base, 0.15), move(mix(top, base, 0.55), 0.006, 0), mix(top, base, 0.93)], EDGE, 0.8);
  for (const side of [-1, 1]) {
    trace(
      [
        move(root, side * 0.022, -0.01),
        move(mix(root, base, 0.24), side * 0.03, 0),
        move(mix(root, base, 0.46), side * 0.04, 0),
      ],
      EDGE,
      0.8,
    );
    trace([move(mix(top, base, 0.55), side * 0.02, 0), move(mix(top, base, 0.8), side * 0.055, 0)], THIN, 0.8);
  }

  // The lower jaw follows the chin, so it opens when he opens his mouth.
  const lipUp = q(13),
    lipDown = q(14),
    nose = far(q(168), q(2)),
    chin = far(q(2), q(152)) / nose,
    jawMiddle = mix(lipDown, q(152), 0.35),
    outer = JAW.map((i) => mix(q(i), jawMiddle, 0.07));
  known.closed = Math.min(known.closed ?? chin, chin) + (chin - (known.closed ?? chin)) * 0.0004;
  const parted = Math.min(far(lipUp, lipDown), Math.max(0, chin - known.closed) * nose * 1.1),
    hinge = (i, side) => move(mix(q(i), middle, 0.1), 0, 0.035 * side),
    ridge = move(bite, 0, parted / tall + 0.058);
  const inside = [
    mix(q(288), jawMiddle, 0.3),
    mix(mix(q(397), jawMiddle, 0.3), ridge, 0.3),
    move(ridge, 0.228, -0.012),
    move(ridge, 0.12, 0.004),
    move(ridge, 0, 0.008),
    move(ridge, -0.12, 0.004),
    move(ridge, -0.228, -0.012),
    mix(mix(q(172), jawMiddle, 0.3), ridge, 0.3),
    mix(q(58), jawMiddle, 0.3),
  ];
  ctx.beginPath();
  smooth(ctx, [
    hinge(234, 0),
    mix(hinge(234, 1), outer[0], 0.5),
    ...outer,
    mix(hinge(454, 1), outer.at(-1), 0.5),
    hinge(454, 0),
    move(hinge(454, 1), -0.055, 0.02),
    mix(hinge(454, 1), inside[0], 0.5),
    ...inside,
    mix(hinge(234, 1), inside.at(-1), 0.5),
    move(hinge(234, 1), 0.055, 0.02),
  ]);
  ctx.fillStyle = "rgba(166, 193, 255, 0.24)";
  ctx.fill();
  stroke(EDGE, 1.5);
  ctx.save();
  ctx.clip();
  ctx.transform(
    (r.x * wide) / 300,
    (r.y * wide) / 300,
    (d.x * wide) / 300,
    (d.y * wide) / 300,
    jawMiddle.x,
    jawMiddle.y,
  );
  ctx.drawImage(texture(), -256, -256, 512, 512);
  ctx.restore();
  trace(
    outer.slice(2, -2).map((p) => mix(p, jawMiddle, 0.13)),
    THIN,
    0.8,
  );
  for (const side of [-1, 1]) {
    const hole = move(jawMiddle, side * 0.155, 0.045);
    ctx.beginPath();
    ctx.arc(hole.x, hole.y, wide * 0.009, 0, 6.2832);
    ctx.fillStyle = HOLLOW;
    ctx.fill();
    stroke(THIN, 0.8);
  }

  // The teeth stand on an arch: the ones at the back are deeper in the head, so they look narrower and move against the turn.
  const half = wide * 0.225,
    spot = (length) => {
      const a = (length / ARCH) * OPEN;
      return (Math.sin(a) / Math.sin(OPEN)) * half;
    };
  const deep = (length) => (Math.cos((length / ARCH) * OPEN) - 1) * half * turn * 1.25,
    lift = (length) => (1 - Math.cos((length / ARCH) * OPEN)) * tall * 0.022;
  for (const [edge, way, crown, rootLength] of [
    [move(bite, 0, parted / tall), 1, 0.05, 0.062],
    [bite, -1, 0.058, 0.07],
  ]) {
    for (const side of [-1, 1]) {
      let from = 0;
      TEETH.forEach((width, k) => {
        const start = from,
          end = from + width * (way > 0 && k < 2 ? 0.74 : 1);
        from += width * (way > 0 && k < 2 ? 0.8 : 1);
        const place = (length, height) => {
          const x = side * spot(length) + deep(length),
            y = way * height * tall - lift(length) * 0.6;
          return { x: edge.x + r.x * x + d.x * y, y: edge.y + r.y * x + d.y * y };
        };
        const a = start + width * 0.06,
          b = end - width * 0.02,
          c = (a + b) / 2,
          high = crown * (k === 2 ? 1.12 : k > 4 ? 0.82 : k > 2 ? 0.9 : 1),
          roots = k > 4 ? [0.24, 0.76] : [0.5];
        shape(
          [
            place(a + 0.3, 0.004),
            place(c, k === 2 ? -0.004 : 0),
            place(b - 0.3, 0.004),
            place(b, high * 0.45),
            place(b - 0.9, high),
            place(a + 0.9, high),
            place(a, high * 0.45),
          ],
          "rgba(228, 238, 255, 0.42)",
          EDGE,
          0.95,
        );
        for (const at of roots) {
          const mid = a + (b - a) * at,
            reach = (b - a) * (roots.length > 1 ? 0.2 : 0.3);
          trace(
            [
              place(mid - reach, high),
              place(mid - reach * 0.55, high + rootLength * 0.62),
              place(mid, high + rootLength * (k === 2 ? 1.25 : 1)),
              place(mid + reach * 0.55, high + rootLength * 0.62),
              place(mid + reach, high),
            ],
            THIN,
            0.8,
          );
        }
      });
    }
  }
}

// The soft outline of the head and neck.
export function headFlesh(ctx, face) {
  const oval = [
    10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150,
    136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109,
  ].map((i) => face[i]);
  const wide = far(face[234], face[454]),
    chin = face[152];
  ctx.fillStyle = "rgba(126, 158, 255, 0.24)";
  ctx.beginPath();
  smooth(ctx, oval);
  ctx.fill();
  ctx.fillRect(chin.x - wide * 0.3, chin.y - wide * 0.15, wide * 0.6, wide * 0.8);
}
