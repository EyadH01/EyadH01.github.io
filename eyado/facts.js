// What the chapters know: every number they show is computed here, once and only when it is needed.
import {
  GRID,
  KINDS,
  PIXELS,
  TEST,
  drawLandscape,
  freshWeights,
  grade,
  heightAt,
  highest,
  layerOf,
  layerScores,
  levelCut,
  makeRings,
  neuronFor,
  outWeight,
  shares,
  slopes,
  straightCut,
  think,
} from "./digits.js";

export const PAPER = 49; // points along one side of the paper that is folded
const once = (make) => {
  let made;
  return () => (made ??= make());
};

export function gatherFacts(data) {
  const neurons = new Map(),
    zeros = Array.from({ length: data.count - TEST }, (_, i) => i + TEST).filter((i) => data.labels[i] === 0);
  const facts = {
    data,
    zeros,
    neuron(digit) {
      if (!neurons.has(digit)) neurons.set(digit, neuronFor(data, digit));
      return neurons.get(digit);
    },
    // The pile of zeros grows one by one, and this is the average after each of them.
    piles: once(() => {
      const sum = new Float32Array(PIXELS);
      return zeros.map((i, n) => {
        for (let p = 0; p < PIXELS; p++) sum[p] += data.X[i * PIXELS + p];
        return sum.map((value) => value / (n + 1));
      });
    }),
    layer: once(() => layerOf(data)),
    middle: once(() => {
      const { W } = facts.layer();
      return Array.from({ length: PIXELS }, (_, p) => W.reduce((sum, w) => sum + w[p], 0) / KINDS);
    }),
    layerTest: once(() => {
      const said = Uint8Array.from({ length: TEST }, (_, i) => highest(layerScores(data, i, facts.layer())));
      return { said, right: said.reduce((sum, digit, i) => sum + (digit === data.labels[i]), 0) };
    }),
    fooled: once(() =>
      Array.from({ length: TEST }, (_, i) => i).filter((i) => facts.layerTest().said[i] !== data.labels[i]),
    ),
    rings: once(() => makeRings()),
    straight: once(() => straightCut(facts.rings())),
    fresh: once(() => freshWeights()),
    freshTest: once(() => ({
      ...grade(facts.fresh(), data),
      each: Float32Array.from(
        { length: TEST },
        (_, i) => -Math.log(shares(think(facts.fresh(), data.X, i * PIXELS).scores)[data.labels[i]]),
      ),
    })),
    trainedTest: once(() => grade(facts.trained(), data)),
    // The weight with the strongest slope, and the mistake for many positions of it.
    turned: once(() => {
      const weights = Float64Array.from(facts.fresh()),
        { slope } = slopes(
          weights,
          data,
          Array.from({ length: TEST }, (_, i) => i),
        );
      let strongest = 0;
      for (let k = 0; k < PIXELS * 16; k++) if (Math.abs(slope[k]) > Math.abs(slope[strongest])) strongest = k;
      const from = weights[strongest],
        mistakes = Array.from({ length: 33 }, (_, i) => {
          weights[strongest] = from + (i - 16) / 8;
          return grade(weights, data, 0, 120).mistake;
        });
      return { weight: strongest, pixel: Math.floor(strongest / 16), hidden: strongest % 16, from, mistakes };
    }),
    back: once(() => slopes(facts.fresh(), data, [1]).slope),
    // Two layers without folds, multiplied into the one layer that does the same.
    melted: once(() => {
      const weights = facts.fresh();
      return Array.from({ length: KINDS }, (_, k) =>
        Array.from({ length: PIXELS }, (_, p) => {
          let sum = 0;
          for (let h = 0; h < 16; h++) sum += weights[p * 16 + h] * outWeight(weights, h, k);
          return sum;
        }),
      );
    }),
    // The landscape is worked out between the pictures. If a chapter needs the end already, the rest is done at once.
    grown: 0,
    land: null,
    work(until) {
      if (facts.land) return;
      facts.digging ??= drawLandscape(data);
      while (typeof until === "string" || performance.now() < until) {
        const { done, value } = facts.digging.next();
        if (value.trained) facts.learned = value.trained;
        if (!done) {
          if (!value.trained) facts.grown = value;
          else if (until === "learned") return;
          continue;
        }
        facts.land = { ...value, seen: value.heights.map(Math.sqrt), highest: Math.sqrt(Math.max(...value.heights)) };
        facts.grown = 1;
        return;
      }
    },
    trained() {
      if (!facts.learned) facts.work("learned");
      return facts.learned;
    },
  };
  return facts;
}

// A paper that remembers its folds and moves softly to new ones.
export function setupPaper(points) {
  const heights = new Float32Array(PAPER * PAPER),
    goal = new Float32Array(PAPER * PAPER),
    beads = new Float32Array(points.length),
    beadGoal = new Float32Array(points.length);
  let key = "",
    level = 0,
    cut = { right: 0, at: 0 },
    moving = true;
  return {
    heights,
    beads,
    get level() {
      return level;
    },
    get right() {
      return cut.right;
    },
    fold(lines) {
      const now = lines.join();
      if (now === key) return;
      key = now;
      moving = true;
      cut = levelCut(points, lines);
      for (let i = 0; i < goal.length; i++)
        goal[i] = heightAt(lines, ((i % PAPER) / (PAPER - 1)) * 2 - 1, 1 - (Math.floor(i / PAPER) / (PAPER - 1)) * 2);
      points.forEach((point, i) => {
        beadGoal[i] = heightAt(lines, point.x, point.y);
      });
    },
    // Says whether anything moved, so the graphics card only gets new heights when there are any.
    settle(share) {
      if (!moving) return false;
      let left = 0;
      for (let i = 0; i < goal.length; i++) {
        const step = goal[i] - heights[i];
        heights[i] += step * share;
        left = Math.max(left, Math.abs(step));
      }
      for (let i = 0; i < beads.length; i++) beads[i] += (beadGoal[i] - beads[i]) * share;
      level += (cut.at - level) * share;
      moving = left > 0.0005;
      return true;
    },
  };
}

// The height of the landscape at a place between its points.
export function surfaceAt(heights, x, y) {
  const at = (value) => Math.max(0, Math.min(GRID - 1.001, ((value + 1) / 2) * (GRID - 1))),
    column = at(x),
    row = at(y),
    c = Math.floor(column),
    r = Math.floor(row),
    u = column - c,
    v = row - r,
    h = (down, side) => heights[(r + down) * GRID + c + side];
  return (h(0, 0) * (1 - u) + h(0, 1) * u) * (1 - v) + (h(1, 0) * (1 - u) + h(1, 1) * u) * v;
}
