// Puts the chapters on the stage. Every step only names what should be there and how much of it; here everything finds its place and moves to it.
import {
  GRID,
  HIDDEN,
  KINDS,
  PIXELS,
  STEPS,
  TEST,
  foldLines,
  grade,
  judge,
  layerScores,
  outWeight,
  press,
  setupLearning,
  shares,
  slopes,
  think,
} from "./digits.js";
import { PAPER, setupPaper, surfaceAt } from "./facts.js";

const EMBER = [1, 0.5, 0.17],
  ICE = [0.24, 0.45, 1],
  GOLD = [1, 0.79, 0.4],
  RED = [1, 0.27, 0.24],
  ROSE = [1, 0.36, 0.52],
  PALE = [0.62, 0.72, 1],
  WHITE = [1, 0.95, 0.88],
  NIGHT = [0.03, 0.045, 0.1];
// How much of each thing is there, and where. A step only says what is different from this.
export const NOTHING = {
  turn: -0.3,
  tilt: 0.1,
  wide: 13,
  high: 10,
  x: 0,
  y: 0,
  floor: 1,
  brain: 0,
  apart: 0,
  picture: 0,
  px: 0,
  ps: 1,
  numbers: 1,
  raise: 1,
  pile: 0,
  mean: 0,
  rest: 0,
  weights: 0,
  wx: 0,
  ws: 1,
  blind: 0,
  asks: 0,
  cell: 0,
  cx: 10.6,
  cy: 0,
  sum: 0,
  press: 0,
  wall: 0,
  missed: 0,
  ten: 0,
  tenRays: 0,
  gallery: 0,
  table: 0,
  bars: 0,
  chances: 0,
  fooled: 0,
  paper: 0,
  answer: 0,
  cut: 0,
  net: 0,
  merge: 0,
  course: 1,
  log: 0,
  one: 0,
  land: 0,
  ball: 0,
  tiles: 0,
  tx: 0,
  ty: 0,
  ts: 1,
  flat: 0,
  lx: 0,
  ly: 0,
  ls: 1,
};
const limit = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value)),
  soft = (t) => {
    const a = limit(t);
    return a * a * (3 - 2 * a);
  },
  late = (amount, delay) => soft(amount * 1.6 - delay * 0.6),
  between = (a, b, t) => a + (b - a) * t;
// One color is used again and again, so that nothing has to be thrown away sixty times a second.
const tint = [0, 0, 0];
function blend(a, b, t) {
  for (let k = 0; k < 3; k++) tint[k] = a[k] + (b[k] - a[k]) * t;
  return tint;
}
const inkTint = (share) => blend(NIGHT, EMBER, limit(share)),
  weightTint = (share) => blend(NIGHT, share < 0 ? ICE : EMBER, limit(Math.abs(share)) ** 0.8);

export function setupScenes(stage, facts) {
  const { data } = facts,
    paper = setupPaper(facts.rings()),
    scores = new Float64Array(KINDS),
    scene = {
      digit: 0,
      shown: 7,
      neuron: facts.neuron(0),
      judged: judge(data, facts.neuron(0)),
      blind: randomWeights(),
      folds: 7,
      drawn: null,
      rate: 1,
      live: null,
      trail: [],
    };
  const homes = {};
  let sheetIs = "",
    grown = -1,
    ball = 0;
  // A thing that is leaving the stage still follows the step it came with.
  const home = (name, step) => {
    if (step.look[name] || step.later?.look[name]) homes[name] = step;
    return homes[name] ?? step;
  };

  function randomWeights() {
    return Array.from({ length: PIXELS }, () => Math.floor(Math.random() * 10) - 6);
  }
  const input = () =>
    scene.drawn ? [Float32Array.from(scene.drawn, (ink) => ink / 16), 0] : [data.X, scene.shown * PIXELS];
  const inkOf = (p) => (scene.drawn ? scene.drawn[p] : data.ink[scene.shown * PIXELS + p]);

  // Sixty-four blocks. The value says the color and how far a block stands out.
  function board(
    value,
    amount,
    x,
    y,
    size,
    color,
    { number = null, shown = 0, raise = 1, glow = null, thin = 0 } = {},
  ) {
    if (amount < 0.01) return;
    for (let p = 0; p < PIXELS; p++) {
      const column = p % 8,
        row = p >> 3,
        grow = late(amount, (column + row) / 14);
      if (grow < 0.01) continue;
      const share = value(p),
        out = limit(Math.abs(share)) * raise,
        big = size * 0.93 * grow;
      stage.box(
        x + (column - 3.5) * size,
        y + (3.5 - row) * size,
        out * size * 0.42,
        big,
        big,
        size * (thin ? 0.2 : 0.3 + out * 0.84) * grow,
        color(share),
        1,
        number ? number(p) : NaN,
        shown * grow,
        glow ? glow(p) : 0,
      );
    }
  }

  // One neuron: the picture, its weights, the sum
  function neuron(now, t, step) {
    const { w, b, average, others } = scene.neuron,
      wild = now.blind > 0.5,
      weights = wild ? scene.blind : w,
      row = step.rows ? (t - 0.7) / 0.42 : 99,
      lit = (p) => soft(row - (p >> 3) + 1);
    const pile = facts.piles(),
      flown = step.pile ? limit((t - 1) * 32, 0, pile.length) : pile.length,
      stack = now.pile > 0.01 ? pile[Math.max(0, Math.floor(flown) - 1)] : null,
      mixed = (p) => between(inkOf(p) / 16, stack?.[p] ?? 0, stack ? now.pile : 0);
    board(mixed, now.picture, now.px, 0, now.ps, inkTint, {
      number: (p) => Math.round(mixed(p) * 16),
      shown: now.numbers,
      raise: now.raise,
      glow: step.rows ? (p) => (row > 0 && row < 8.5 && p >> 3 === Math.floor(row) ? 0.55 : 0) : null,
    });
    if (step.pile)
      facts.zeros.forEach((i, n) => {
        const fly = limit((t - 0.4 - n / 32) / 0.9);
        if (fly <= 0 || fly >= 1) return;
        const turn = n * 2.399,
          away = 1 - soft(fly);
        stage.card(
          now.px + Math.cos(turn) * away * 11,
          Math.sin(turn) * away * 6 + away,
          1.2 + away * 3,
          between(1.5, 5, soft(fly)),
          i,
          EMBER,
          0,
          Math.sin(fly * Math.PI) * (0.18 + away * 0.5),
        );
      });
    board((p) => average[p], now.mean, -10, 0, 1, inkTint, { number: (p) => Math.round(average[p] * 16), shown: 1 });
    board((p) => others[p], now.rest, 0, 0, 1, inkTint, { number: (p) => Math.round(others[p] * 16), shown: 1 });
    board((p) => weights[p] / 6, now.weights, now.wx, 0, now.ws, weightTint, {
      number: (p) => weights[p],
      shown: 1,
      glow: (p) => (scene.near === p ? 0.8 : step.rows && row > 0 && row < 8.5 && p >> 3 === Math.floor(row) ? 0.7 : 0),
    });
    let sum = 0;
    for (let p = 0; p < PIXELS; p++) {
      const part = (inkOf(p) / 16) * weights[p],
        shown = now.asks * lit(p),
        x = (p % 8) - 3.5,
        y = 3.5 - (p >> 3);
      if (step.rows ? p >> 3 < row : true) sum += part;
      if (shown < 0.01) continue;
      if (inkOf(p) && now.picture > 0.01)
        stage.ray(
          now.px + (x + 0.5) * now.ps,
          y * now.ps,
          0.4,
          now.wx + (x - 0.4) * now.ws,
          y * now.ws,
          0.5,
          EMBER,
          0.035,
          (inkOf(p) / 16) * 0.3 * shown * now.picture,
          (p * 0.137) % 1,
        );
      if (part)
        stage.ray(
          now.wx + (x + 0.5) * now.ws,
          y * now.ws,
          0.5,
          now.cx - now.cell * 1.15,
          now.cy,
          0,
          part > 0 ? EMBER : ICE,
          0.05 + Math.abs(part) * 0.02,
          (0.3 + Math.abs(part) * 0.16) * shown,
          (p * 0.211) % 1,
          0.8,
        );
    }
    scene.sum = sum;
    scene.bias = wild ? -15 : b;
    const fires = press(sum + scene.bias) * now.sum;
    stage.cell(now.cx, now.cy, 0, now.cell * 2.1, blend(ROSE, GOLD, fires), 0.25 + fires * 0.75, 0.3);
  }

  // A line of light through the points of a function, with its axes
  function plot(amount, f, { x, y, wide, high, from, to, low = 0, top = 1, color, mark = null, dots = 64 }) {
    if (amount < 0.01) return null;
    const across = (value) => x + ((value - from) / (to - from) - 0.5) * wide,
      up = (value) => y + ((value - low) / (top - low) - 0.5) * high,
      end = amount * dots,
      dim = 0.28 * amount;
    stage.ray(across(from), up(low), 0, across(to), up(low), 0, PALE, 0.03, dim);
    stage.ray(across(from), up(top), 0, across(to), up(top), 0, PALE, 0.02, dim * 0.6);
    for (let i = 0; i < dots && i < end; i++) {
      const a = between(from, to, i / dots),
        b = between(from, to, Math.min(1, (i + 1.12) / dots));
      stage.ray(across(a), up(f(a)), 0, across(b), up(f(b)), 0, color, 0.085, 0.85 * limit(end - i));
    }
    if (mark !== null) {
      const at = limit(mark, Math.min(from, to), Math.max(from, to));
      stage.ray(across(at), up(low), 0, across(at), up(f(at)), 0, GOLD, 0.05, 0.9 * amount);
      stage.cell(across(at), up(f(at)), 0.1, 0.5 * amount, GOLD, 1, 0, 1);
    }
    return { across, up };
  }

  // The 360 digits of the test, and a light that goes over them
  function wall(now, t, current) {
    if (now.wall < 0.01) return;
    const step = home("wall", current);
    if (step !== current) t = 99;
    const across = step.tall ? 15 : 24,
      down = TEST / across,
      scan = step.scan ? limit((t - 0.9) / (step.scan === true ? 4.2 : step.scan)) : 1,
      place = (i) => [(i % across) - (across - 1) / 2, (down - 1) / 2 - Math.floor(i / across)],
      front = scan * (across + 1) - 0.5;
    const kind = step.wall,
      said =
        kind === "zeros"
          ? scene.judged.said
          : kind === "layer"
            ? facts.layerTest().said
            : kind === "trained"
              ? facts.trainedTest().said
              : null,
      each = kind === "mistakes" ? facts.freshTest().each : null;
    let right = 0,
      found = 0,
      mistakes = 0,
      seen = 0,
      total = 0;
    const loud = [];
    for (let i = 0; i < TEST; i++) {
      const [x, y] = place(i),
        passed = i % across < front,
        truth = data.labels[i],
        grow = late(now.wall, ((i % across) + Math.floor(i / across)) / 38);
      if (!passed) {
        stage.card(x, y, 0, 0.84, i, PALE, 0, grow * 0.42);
        continue;
      }
      seen += 1;
      if (each) {
        total += each[i];
        stage.card(x, y, 0, 0.84, i, blend(ICE, RED, limit((each[i] - 1.7) / 1.5)), 0, grow * 0.95);
        continue;
      }
      const yes = kind === "zeros" ? said[i] === 1 : said[i] === truth,
        wrong = kind === "zeros" ? Boolean(said[i]) !== (truth === scene.digit) : !yes;
      found += yes && !wrong;
      mistakes += wrong;
      right += !wrong;
      if (wrong || (kind === "zeros" && yes)) loud.push([x, y, i, wrong]);
      else stage.card(x, y, 0, 0.84, i, kind === "zeros" ? ICE : EMBER, 0, grow * (kind === "zeros" ? 0.5 : 0.6));
    }
    for (const [x, y, i, wrong] of loud) {
      const fresh = limit(1 - (front - (i % across)) * 0.4),
        big = 1.25 + fresh * 0.5;
      stage.card(x, y, 0.6 + fresh, big, i, wrong ? RED : GOLD, 0.8, late(now.wall, 0.5));
    }
    if (scan < 1 && t > 0.9)
      stage.ray(
        front - across / 2 + 0.5,
        -down / 2 - 0.6,
        0.8,
        front - across / 2 + 0.5,
        down / 2 + 0.6,
        0.8,
        GOLD,
        0.22,
        2.2 * now.wall,
      );
    Object.assign(scene, { right, found, mistakes, seen, average: seen ? total / seen : 0 });
  }

  // Ten neurons that look at the same picture
  function ten(now, current, label) {
    if (now.ten < 0.01 && now.tenRays < 0.01) return;
    const step = home("tenRays", current);
    const W = step.product ? facts.melted() : facts.layer().W,
      middle = facts.middle(),
      chances = shares(layerScores(data, scene.shown, facts.layer()).map((score) => score * 1.6)),
      best = chances.indexOf(Math.max(...chances));
    for (let k = 0; k < KINDS; k++) {
      const y = (4.5 - k) * 1.24,
        grow = late(now.ten, k / 9),
        fires = chances[k];
      stage.cell(now.cx, y, 0, grow * 0.62, blend(ROSE, GOLD, limit(fires * 1.6)), 0.15 + fires * 0.85, k * 0.37);
      if (grow > 0.5 && !step.unnamed) label(`ten${k}`, String(k), now.cx + 1.25, y, 0, k === best ? "big hot" : "big");
      if (now.tenRays < 0.01) continue;
      for (let p = 0; p < PIXELS; p++) {
        const ink = inkOf(p) / 16,
          part = ink * (step.product ? W[k][p] * 1.4 : W[k][p] - middle[p]);
        if (Math.abs(part) > 0.05)
          stage.ray(
            now.px + ((p % 8) - 3) * now.ps,
            (3.5 - (p >> 3)) * now.ps,
            0.4,
            now.cx - 0.72,
            y,
            0,
            part > 0 ? EMBER : ICE,
            0.028,
            now.tenRays * Math.abs(part) * (0.55 + fires),
            (p * 0.137 + k * 0.31) % 1,
            0.8,
          );
      }
    }
  }

  // The ten average drawings, first on their own, then as one table
  function drawings(now, t, current, label) {
    if (now.gallery < 0.01) return;
    const step = home("gallery", current);
    if (step !== current) t = 99;
    const { W, B } = facts.layer(),
      rows = step.narrow ? 5 : 2,
      columns = KINDS / rows,
      row = step.multiply ? (t - 1.8) / 0.36 : -1,
      wide = 0.42;
    for (let k = 0; k < KINDS; k++) {
      const x = ((k % columns) - (columns - 1) / 2) * 5.3,
        y = ((rows - 1) / 2 - Math.floor(k / columns)) * 5.7,
        grow = late(now.gallery, k / 9),
        lineY = 1.4 - k * 0.62;
      if (now.table < 0.4 && grow > 0.5) label(`d${k}`, String(k), x - 2.75, y + 1.9, 0, "big");
      for (let p = 0; p < PIXELS; p++) {
        const move = soft(now.table * 1.5 - (p / 63) * 0.5),
          ink = W[k][p],
          size = between(0.56, wide, move),
          hot = Math.floor(row) === k ? 0.8 : 0;
        stage.box(
          between(x + ((p % 8) - 3.5) * 0.56, (p - 31.5) * wide, move),
          between(y + (3.5 - (p >> 3)) * 0.56, lineY, move) + Math.sin(move * Math.PI) * 1.2,
          ink * 0.2 + Math.sin(move * Math.PI) * 2,
          size * 0.9 * grow,
          size * 0.9 * grow * between(1, 1.15, move),
          size * (0.3 + ink * 0.8) * grow,
          inkTint(ink),
          1,
          NaN,
          1,
          hot * ink,
        );
      }
      if (now.table > 0.6) {
        const fires = limit(row - k),
          score = layerScores(data, scene.shown, { W: [W[k]], B: [B[k]] })[0];
        stage.cell(
          15,
          lineY,
          0,
          0.36 * soft(now.table * 2 - 1),
          blend(ROSE, GOLD, fires * limit(score / 4)),
          0.2 + fires * limit(score / 4) * 0.8,
          k * 0.3,
        );
        if (row > k && row - k < 1.4)
          stage.ray(-13.3, lineY, 0.4, 14.6, lineY, 0.4, GOLD, 0.06, 0.8 * (1.4 - (row - k)), 0.1);
        if (row > k) label(`s${k}`, score.toFixed(1), 16.4, lineY, 0, "code");
      }
    }
    if (now.table > 0.05)
      for (let p = 0; p < PIXELS; p++) {
        const ink = inkOf(p) / 16,
          grow = soft(now.table * 2 - 1);
        stage.box(
          (p - 31.5) * wide,
          3.1,
          0.1,
          wide * 0.9 * grow,
          wide * 1.05 * grow,
          wide * (0.3 + ink),
          inkTint(ink),
          1,
          NaN,
          1,
          row > 0 && row < KINDS ? ink * 0.35 : 0,
        );
      }
  }

  // Ten columns for the ten answers: scores, or shares of one
  function bars(now, current, label) {
    if (now.bars < 0.01) return;
    const step = home("bars", current);
    const raw =
        step.mind === "layer" ? layerScores(data, scene.shown, facts.layer()) : think(mind(step), ...input()).scores,
      chances = shares(raw),
      low = Math.min(...raw),
      high = Math.max(...raw),
      best = raw.indexOf(high),
      truth = scene.drawn ? -1 : data.labels[scene.shown];
    scene.chances = chances;
    scene.says = best;
    for (let k = 0; k < KINDS; k++) {
      const goal = between(
        0.05 + ((raw[k] - low) / (high - low || 1)) * 0.95,
        step.zoom ? chances[k] * step.zoom : chances[k],
        now.chances,
      );
      scores[k] += (goal - scores[k]) * current.share;
      const x = now.cx + (k - 4.5) * 1.3,
        tall = Math.max(0.06, scores[k] * 6.4 * late(now.bars, k / 9)),
        color = k === best ? GOLD : blend(NIGHT, ICE, 0.35 + scores[k] * 0.5);
      stage.box(x, -3.6 + tall / 2, 0, 0.94, tall, 0.94, k === best ? EMBER : color, 0.95, NaN, 1, 0);
      label(`b${k}`, String(k), x, -4.35, 0, k === truth && step.truth ? "big truth" : k === best ? "big hot" : "big");
      if (now.chances > 0.5)
        label(
          `c${k}`,
          `${Math.round(chances[k] * 100)}%`,
          x,
          -3.6 + tall + 0.55,
          0,
          k === best || (k === truth && step.truth) ? "code hot" : "code",
        );
    }
  }

  // The digits that fooled the layer, each with what it said
  function fooled(now, step, label) {
    if (now.fooled < 0.01) return;
    const across = step.tall ? 4 : 8;
    facts.fooled().forEach((i, n, all) => {
      const x = ((n % across) - (across - 1) / 2) * 2.7,
        y = ((Math.ceil(all.length / across) - 1) / 2 - Math.floor(n / across)) * 2.5,
        grow = late(now.fooled, n / all.length);
      stage.card(x - 0.35, y, 0, 1.7, i, EMBER, 0, grow);
      if (grow > 0.6) label(`f${n}`, String(facts.layerTest().said[i]), x + 0.95, y - 0.5, 0, "big wrong");
    });
  }

  // The paper with the points on it
  function folding(now, t, current) {
    if (now.paper < 0.01) return null;
    const step = home("paper", current);
    const lines =
      step.folds === undefined
        ? foldLines(scene.folds)
        : foldLines(5).slice(0, step.folds === 5 ? limit(Math.floor((t - 0.8) / 0.85) + 1, 1, 5) : step.folds);
    paper.fold(lines);
    if (paper.settle(current.share * 0.8) || sheetIs !== "paper") {
      stage.setHeights(paper.heights, PAPER);
      sheetIs = "paper";
    }
    scene.right = paper.right;
    const reach = 7,
      tall = 4.4;
    facts.rings().forEach((point, i) => {
      const grow = late(now.paper, i / 240);
      stage.cell(
        point.x * reach,
        paper.beads[i] * tall + 0.2,
        -point.y * reach,
        0.24 * grow,
        point.inside ? EMBER : ICE,
        0.8,
        0,
        1,
      );
    });
    if (now.cut > 0.01) {
      // The straight cut turns until it stands where it is right most often.
      const best = facts.straight(),
        goal = Math.atan2(best.line[1], best.line[0]),
        turn = goal + (1 - soft((t - 0.6) / 3)) * 2.4,
        across = [Math.cos(turn), Math.sin(turn)],
        order = facts.rings().map((point) => [across[0] * point.x + across[1] * point.y, point.inside]),
        at = t < 3.6 ? best.at * soft(t / 3.6) : best.at;
      scene.right = order.filter(([value, inside]) => value < at === inside).length;
      const x = across[0] * at * reach,
        z = -across[1] * at * reach,
        sx = across[1] * reach * 1.15,
        sz = across[0] * reach * 1.15;
      stage.ray(x - sx, 0.14, z - sz, x + sx, 0.14, z + sz, GOLD, 0.11, 1.8 * now.cut);
    }
    return {
      amount: now.paper,
      mood: 0,
      level: paper.level,
      answer: now.answer,
      grown: 1,
      reach,
      tall,
      highest: 1,
      right: 0,
      up: 0,
    };
  }

  // The whole network: 64 pixels, 16 neurons that fold, ten that answer
  const mind = (step) =>
    step.mind === "trained"
      ? (step.drawing && scene.mine) || facts.trained()
      : step.mind === "live"
        ? live().weights
        : facts.fresh();
  function network(now, current, label) {
    if (now.net < 0.01) return;
    const step = home("net", current);
    const weights = mind(step),
      [x, at] = input(),
      { hidden, scores: raw } = think(weights, x, at),
      chances = shares(raw),
      best = chances.indexOf(Math.max(...chances)),
      most = Math.max(0.6, ...hidden),
      back = step.back ? facts.back() : null,
      bend = 1 - now.merge;
    const hx = 0,
      hy = (h) => (7.5 - h) * 0.79,
      ox = 11,
      oy = (k) => (4.5 - k) * 1.24,
      empty = scene.drawn && !scene.drawn.some(Boolean);
    Object.assign(scene, { chances, says: best });
    for (let h = 0; h < HIDDEN; h++) {
      const grow = late(now.net, 0.2 + h / 40) * bend,
        fires = limit(hidden[h] / most);
      stage.cell(
        hx,
        hy(h),
        0,
        0.44 * grow,
        back ? blend(ROSE, RED, 0.3) : blend(ROSE, GOLD, fires),
        0.12 + fires * 0.8,
        h * 0.23,
      );
      for (let p = 0; p < PIXELS; p++) {
        const ink = x[at + p],
          part = back ? back[p * HIDDEN + h] * 22 : ink * weights[p * HIDDEN + h];
        if (Math.abs(part) > 0.05)
          stage.ray(
            now.px + ((p % 8) - 3) * now.ps,
            (3.5 - (p >> 3)) * now.ps,
            0.4,
            hx - 0.5,
            hy(h),
            0,
            part > 0 ? EMBER : ICE,
            0.03,
            now.net * bend * Math.min(1, Math.abs(part) + 0.06) * 0.62,
            (p * 0.137 + h * 0.31) % 1,
            0.8,
          );
      }
      for (let k = 0; k < KINDS; k++) {
        const part = back ? back[PIXELS * HIDDEN + HIDDEN + h * KINDS + k] * 5 : hidden[h] * outWeight(weights, h, k);
        if (Math.abs(part) > 0.02)
          stage.ray(
            hx + 0.5,
            hy(h),
            0,
            ox - 0.7,
            oy(k),
            0,
            part > 0 ? EMBER : ICE,
            0.032,
            now.net * bend * Math.min(1.2, Math.abs(part) * 0.8 + 0.12),
            (h * 0.137 + k * 0.29) % 1,
            0.8,
          );
      }
    }
    for (let k = 0; k < KINDS; k++) {
      const fires = empty ? 0.05 : chances[k];
      stage.cell(
        ox,
        oy(k),
        0,
        0.62 * late(now.net, 0.6 + k / 25),
        blend(ROSE, GOLD, limit(fires * 1.5)),
        0.12 + fires * 0.88,
        k * 0.37,
      );
      if (now.net > 0.5)
        label(
          `o${k}`,
          String(k),
          ox + 1.3,
          oy(k),
          0,
          !empty && k === best ? "big hot" : step.truth && k === data.labels[scene.shown] ? "big truth" : "big",
        );
    }
  }

  // One weight that is turned, and the mistake that follows it
  function oneWeight(now, t, label) {
    if (now.one < 0.01) return;
    const { pixel, hidden, from, mistakes } = facts.turned(),
      move = Math.sin(t * 1.15) * 1.7,
      at = (move + 2) * 8,
      low = Math.floor(at),
      value = between(mistakes[low], mistakes[Math.min(32, low + 1)], at - low),
      weights = facts.fresh(),
      bottom = Math.min(...mistakes) - 0.02,
      top = Math.max(...mistakes) + 0.02;
    board((p) => (weights[p * HIDDEN + hidden] + (p === pixel ? move : 0)) / 1.5, now.one, -7.4, 0, 1, weightTint, {
      raise: 1.2,
      glow: (p) => (p === pixel ? 0.9 : 0),
    });
    const held = plot(
      now.one,
      (d) => {
        const i = limit((d + 2) * 8, 0, 31.999),
          k = Math.floor(i);
        return between(mistakes[k], mistakes[k + 1], i - k);
      },
      { x: 6.6, y: 0, wide: 14, high: 6.4, from: -2, to: 2, low: bottom, top, color: ICE, mark: move },
    );
    stage.ray(
      -7.4 + (pixel % 8) - 3.5,
      3.5 - (pixel >> 3),
      1.4,
      held.across(move),
      held.up(value),
      0.1,
      GOLD,
      0.035,
      0.5 * now.one,
      (t * 0.1) % 1,
      0.8,
    );
    label("weight", (from + move).toFixed(2), -7.4 + (pixel % 8) - 3.5, 3.5 - (pixel >> 3) + 1.15, 1.2, "code hot");
    scene.turned = value;
  }

  // Learning, live. The same start and the same digits as the run that made the landscape, so the ball walks on its own path.
  function live() {
    if (!scene.live) restart(scene.rate);
    return scene.live;
  }
  function restart(rate = 1) {
    Object.assign(scene, {
      rate,
      live: setupLearning(data, { rate: 0.3 * rate }),
      trail: [],
      owed: 0,
      liveRight: facts.freshTest().right,
      liveMistake: facts.freshTest().mistake,
      graded: 0,
    });
  }
  function learn(step) {
    const run = live(),
      until = performance.now() + limit(step.spent * 0.4, 7, 60);
    scene.owed = Math.min(STEPS, (scene.owed || 0) + step.learn * (step.spent / 1000));
    while (run.steps < scene.owed && performance.now() < until) {
      run.step();
      if (run.steps % 10 === 1 && facts.land)
        scene.trail.push(facts.land.place(run.weights).map((value) => limit(value, -1, 1)));
    }
    if (run.steps - scene.graded >= 25 || (run.steps === STEPS && scene.graded < STEPS)) {
      const { right, mistake } = grade(run.weights, data);
      Object.assign(scene, { liveRight: right, liveMistake: mistake, graded: run.steps });
    }
  }

  function landscape(now, t, current) {
    if (now.land < 0.01) return null;
    const step = home("land", current);
    if (step !== current) t = 99;
    const { land } = facts,
      reach = 7 * now.ls,
      tall = 3.3 * now.ls,
      low = now.ly - 2.6;
    if (land && (sheetIs !== "land" || grown < 1)) {
      stage.setHeights(land.seen, GRID);
      sheetIs = "land";
      grown = 1;
    }
    if (!land) return null;
    const path = step.walk === "live" && scene.trail.length ? scene.trail : land.path,
      rise = step.rise ? limit((t - 0.4 - (scene.landAt ??= t < 0.6 ? 0 : t)) / 3.2) : 1,
      last = path.length - 1,
      goal =
        step.walk === "live"
          ? scene.trail.length - 1
          : step.walk === "first"
            ? limit((t - 1.2) * 0.8, 0, 3.4)
            : step.walk === "end"
              ? last
              : 0;
    ball += (goal - ball) * Math.min(1, current.share * 1.6);
    const spot = (n) => {
      const i = Math.max(0, Math.min(last, Math.floor(n))),
        next = Math.min(last, i + 1),
        u = n - i,
        x = between(path[i][0], path[next][0], u),
        y = between(path[i][1], path[next][1], u);
      return [now.lx + x * reach, surfaceAt(land.seen, x, y) * tall + low, y * reach];
    };
    if (now.ball > 0.01) {
      const [x, y, z] = spot(ball);
      for (let i = 0; i < Math.floor(ball); i++) {
        const a = spot(i),
          b = spot(i + 1);
        stage.ray(a[0], a[1] + 0.12, a[2], b[0], b[1] + 0.12, b[2], WHITE, 0.05, 0.9 * now.ball);
      }
      stage.cell(x, y + 0.42, z, 0.7 * now.ball, GOLD, 1.2, 0, 1);
      if (step.walk === "end") {
        const [ex, ey, ez] = spot(0);
        stage.cell(ex, ey + 0.3, ez, 0.35 * now.ball, PALE, 0.6, 0, 1);
      }
    }
    const end = land.mistakes.length - 1,
      i = Math.max(0, Math.floor(Math.min(end, ball)));
    scene.height = between(land.mistakes[i], land.mistakes[Math.min(end, i + 1)], Math.min(end, ball) - i);
    return {
      amount: now.land,
      mood: 1,
      level: 0,
      answer: 0,
      grown: rise,
      reach,
      tall,
      highest: land.highest,
      right: now.lx,
      up: low,
    };
  }

  // He corrects the network. It takes small steps on his digit, together with old ones, so it learns his hand and forgets nothing.
  function teach(digit) {
    const weights = Float64Array.from(scene.mine || facts.trained()),
      [mine] = input(),
      many = 40,
      own = 3,
      X = new Float32Array(many * PIXELS),
      labels = new Uint8Array(many),
      all = Array.from({ length: many }, (_, i) => i);
    let steps = 0;
    do {
      for (const i of all) {
        const at = TEST + Math.floor(Math.random() * (data.count - TEST));
        X.set(i < own ? mine : data.X.subarray(at * PIXELS, (at + 1) * PIXELS), i * PIXELS);
        labels[i] = i < own ? digit : data.labels[at];
      }
      const { slope } = slopes(weights, { X, labels }, all);
      for (let k = 0; k < weights.length; k++) weights[k] -= 0.1 * slope[k];
      steps += 1;
    } while (steps < 300 && shares(think(weights, mine).scores)[digit] < 0.8);
    scene.mine = weights;
    return steps;
  }

  // What the sixteen hidden neurons look for
  function patterns(now, current) {
    if (now.tiles < 0.01) return;
    const step = home("tiles", current);
    const weights = mind(step),
      big = 0.36 * now.ts;
    for (let h = 0; h < HIDDEN; h++) {
      const square = [((h % 4) - 1.5) * 3.35, (1.5 - (h >> 2)) * 3.35],
        line = [((h % 8) - 3.5) * 3.35, (0.5 - (h >> 3)) * 3.35],
        x = now.tx + between(square[0], line[0], now.flat) * now.ts,
        y = now.ty + between(square[1], line[1], now.flat) * now.ts;
      let most = 0.35;
      for (let p = 0; p < PIXELS; p++) most = Math.max(most, Math.abs(weights[p * HIDDEN + h]));
      board((p) => weights[p * HIDDEN + h] / most, late(now.tiles, h / 16), x, y, big, weightTint, {
        raise: 0.6,
        thin: 1,
      });
    }
  }

  // Draws one picture of a step. It gives back the paper or the landscape, which the stage draws itself.
  function play(now, t, step, label) {
    if (step.learn) learn(step);
    neuron(now, t, step);
    if (now.mean > 0.5 && now.weights > 0.3 && now.rest > 0.5) {
      label("minus", "−", -5, 0, 0, "sign");
      label("equals", "=", 5, 0, 0, "sign");
    }
    const z = scene.sum + scene.bias,
      slide = step.slide ? between(-8, z, soft((t - 0.8) / 1.8)) : z,
      curve = plot(now.press, press, { x: 0, y: 0.4, wide: 19, high: 6.4, from: -8, to: 8, color: EMBER, mark: slide });
    if (curve && now.press > 0.5) {
      label("low", "0", -10.2, curve.up(0), 0, "code");
      label("top", "1", -10.2, curve.up(1), 0, "code");
      label("z", `z = ${slide.toFixed(1)}`, curve.across(limit(slide, -8, 8)), curve.up(0) - 0.8, 0, "code hot");
      scene.pressed = press(slide);
    }
    const share =
        now.log > 0.01
          ? shares(think(facts.fresh(), data.X, scene.shown * PIXELS).scores)[data.labels[scene.shown]]
          : 1,
      sinking = step.slide ? between(0.98, share, soft((t - 0.8) / 2)) : share,
      loss = plot(now.log, (p) => -Math.log(p), {
        x: 0,
        y: 0.4,
        wide: 19,
        high: 6.8,
        from: 0.012,
        to: 1,
        low: 0,
        top: 4.4,
        color: ROSE,
        mark: sinking,
      });
    if (loss && now.log > 0.5) {
      label("none", "0%", -9.6, loss.up(0) - 0.8, 0, "code");
      label("sure", "100%", 9.6, loss.up(0) - 0.8, 0, "code");
      label(
        "part",
        `${(sinking * 100).toFixed(1)}%`,
        Math.max(-6.9, loss.across(sinking)),
        loss.up(0) - 0.8,
        0,
        "code hot",
      );
      scene.loss = -Math.log(sinking);
    }
    if (now.missed > 0.01)
      facts.data.labels.subarray(0, TEST).forEach((digit, i) => {
        if (digit !== 0) return;
        const n = missed.indexOf(i);
        stage.card(
          8.6 + ((n % 6) - 2.5) * 1.5,
          (2.5 - Math.floor(n / 6)) * 1.5,
          0,
          1.2,
          i,
          PALE,
          0,
          late(now.missed, n / 32) * 0.4,
        );
      });
    wall(now, t, step);
    ten(now, step, label);
    drawings(now, t, step, label);
    bars(now, step, label);
    fooled(now, step, label);
    network(now, step, label);
    oneWeight(now, t, label);
    patterns(now, step);
    return folding(now, t, step) || landscape(now, t, step) || { amount: 0 };
  }
  const missed = Array.from({ length: TEST }, (_, i) => i).filter((i) => data.labels[i] === 0);

  return { scene, play, restart, teach, randomWeights };
}
