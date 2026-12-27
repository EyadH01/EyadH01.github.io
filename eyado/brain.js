// Builds a brain out of points: two halves with their folds, the small brain behind them and the stem. Every point also knows a pixel of the first digit, so the brain can fall apart into numbers.
import { randomFrom } from "./digits.js";

const FOLD = 22,
  PARTS = { halves: 56000, small: 9000, stem: 3000 };
export const NUMBERS = 11,
  MOST = PARTS.halves + PARTS.small + PARTS.stem; // numbers for one point: place, normal, fold, seed, place in the digit
const bell = (x) => Math.exp(-x * x),
  rise = (low, high, x) => {
    const t = Math.max(0, Math.min(1, (x - low) / (high - low)));
    return t * t * (3 - 2 * t);
  };

// Waves of one length from every direction make winding ridges of an even width, like the folds of a brain.
function wavesFrom(random, length, many) {
  const waves = new Float64Array(many * 4),
    loud = 1 / Math.sqrt(many / 2);
  for (let i = 0; i < many; i++) {
    const up = random() * 2 - 1,
      turn = random() * 6.2832,
      flat = Math.sqrt(1 - up * up);
    waves.set([Math.cos(turn) * flat * length, up * length, Math.sin(turn) * flat * length, random() * 6.2832], i * 4);
  }
  return (x, y, z) => {
    let sum = 0;
    for (let i = 0; i < waves.length; i += 4)
      sum += Math.cos(waves[i] * x + waves[i + 1] * y + waves[i + 2] * z + waves[i + 3]);
    return sum * loud;
  };
}

// Gives the points in pieces, so the page never waits for them.
export function* buildBrain(ink) {
  const random = randomFrom(20),
    folds = wavesFrom(random, FOLD, 26),
    [bendX, bendY, bendZ] = [0, 1, 2].map(() => wavesFrom(random, 3.1, 6)),
    full = [],
    piece = new Float32Array(1500 * NUMBERS);
  ink.forEach((value, p) => {
    for (let k = 0; k < 1 + value * 2; k++) full.push(p);
  }); // pixels with more ink get more of the points
  let many = 0;

  // Where the surface of the two halves lies in a direction, and whether that is on a ridge (1) or in a groove (0).
  function halves(dx, dy, dz) {
    let x = dx * 1.3,
      y = dy * 0.98,
      z = dz * (0.94 - 0.16 * rise(0.2, 1.2, dx) - 0.06 * rise(0.2, 1.1, -dx));
    const side = Math.abs(z);
    y -= 0.16 * rise(0.5, 1.3, -dx) * rise(-0.6, 0.5, dy);
    if (y < -0.3) y = -0.3 + (y + 0.3) * 0.42;
    const temple = bell((x - 0.28) / 0.5) * bell((y + 0.36) / 0.2) * rise(0.25, 0.6, side);
    y -= temple * 0.17;
    z *= 1 + temple * 0.1;
    const cleft = bell(z / 0.055) * rise(-0.35, 0.05, y),
      valley =
        bell((y + 0.2 - 0.31 * rise(0.75, -0.55, x)) / 0.05) *
        rise(0.42, 0.6, side) *
        rise(-0.6, -0.4, x) *
        rise(0.95, 0.75, x);
    const groove = Math.min(
        1,
        bell(folds(x + 0.1 * bendX(x, y, z), y + 0.1 * bendY(x, y, z), z + 0.1 * bendZ(x, y, z)) / 0.34) + valley,
      ),
      inside = 1 - 0.07 * groove - 0.24 * cleft;
    return [x * inside, y * inside, z * inside, (1 - Math.min(1, groove + cleft)) * (1 - 0.72 * rise(-0.27, -0.36, y))];
  }
  function small(dx, dy, dz) {
    const groove = bell((Math.sin(dy * 21 + dx * dx * 5 + bendX(dx, dy, dz) * 0.5) + 0.75) / 0.55),
      inside = 1 - 0.07 * groove - 0.2 * bell(dz / 0.07);
    return [-0.8 + dx * 0.44 * inside, -0.66 + dy * 0.31 * inside, dz * 0.62 * inside, 1 - groove];
  }
  function stem() {
    const share = random() ** 0.8,
      turn = random() * 6.2832,
      wide = 0.15 - 0.05 * share + 0.05 * bell((share - 0.16) / 0.16);
    return [
      -0.42 - 0.16 * share + Math.cos(turn) * wide,
      -0.5 - 0.86 * share,
      Math.sin(turn) * wide,
      Math.cos(turn),
      0,
      Math.sin(turn),
      0.55 + 0.45 * Math.sin(turn * 9 + share * 3) * Math.sin(share * 40),
    ];
  }

  // The direction in which the surface looks, from two neighbours of the point.
  function facing(surface, at, [dx, dy, dz], middle) {
    const e = 0.02,
      a = surface(dx + e * dz, dy, dz - e * dx),
      b = surface(dx - e * dy * dx, dy + e, dz - e * dy * dz),
      u = a.map((value, k) => value - at[k]),
      v = b.map((value, k) => value - at[k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
      long =
        (Math.hypot(...n) || 1) *
        Math.sign(n[0] * (at[0] - middle[0]) + n[1] * (at[1] - middle[1]) + n[2] * at[2] || 1);
    return n.map((value) => value / long);
  }

  function* put(point) {
    const p = full[Math.floor(random() * full.length)];
    piece.set(point, many * NUMBERS);
    piece.set(
      [
        random(),
        (p % 8) - 3.5 + (random() - 0.5) * 0.9,
        3.5 - (p >> 3) + (random() - 0.5) * 0.9,
        (random() - 0.5) * 0.5,
      ],
      many * NUMBERS + 7,
    );
    many += 1;
    if (many * NUMBERS === piece.length) {
      yield piece;
      many = 0;
    }
  }
  for (const [surface, count, middle] of [
    [halves, PARTS.halves, [0, -0.1]],
    [small, PARTS.small, [-0.8, -0.66]],
  ]) {
    for (let i = 0; i < count; i++) {
      const y = Math.max(-1, Math.min(1, 1 - (2 * (i + 0.5)) / count + (random() - 0.5) * 0.005)),
        turn = i * 2.399963 + (random() - 0.5) * 0.006,
        flat = Math.sqrt(1 - y * y),
        way = [Math.cos(turn) * flat, y, Math.sin(turn) * flat],
        at = surface(...way);
      if (random() < 0.16 + 0.84 * at[3]) yield* put([at[0], at[1], at[2], ...facing(surface, at, way, middle), at[3]]);
    }
  }
  for (let i = 0; i < PARTS.stem; i++) yield* put(stem());
  yield piece.subarray(0, many * NUMBERS);
}
