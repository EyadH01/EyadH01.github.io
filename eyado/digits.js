// The handwritten digits, and everything the chapters compute from them: one neuron, a layer, folds, a network that learns and the landscape of its mistakes. The numbers match from_scratch.py.
export const PIXELS = 64,
  KINDS = 10,
  TEST = 360,
  HIDDEN = 16,
  BATCH = 32,
  STEPS = 1500,
  RATE = 0.3,
  SEED = 2;
// All weights of the network lie in one row: pixels to hidden, its biases, hidden to answers, its biases.
const BENDS = PIXELS * HIDDEN,
  OUT = BENDS + HIDDEN,
  LAST = OUT + HIDDEN * KINDS;
export const WEIGHTS = LAST + KINDS;

export function randomFrom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// One row of the file is a digit: 64 pixels from 0 to 16, then what it is. The first 360 are the test, the others are for learning.
export function openDigits(buffer) {
  const rows = new Uint8Array(buffer),
    count = rows.length / (PIXELS + 1),
    ink = new Uint8Array(count * PIXELS),
    labels = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    ink.set(rows.subarray(i * (PIXELS + 1), i * (PIXELS + 1) + PIXELS), i * PIXELS);
    labels[i] = rows[i * (PIXELS + 1) + PIXELS];
  }
  return {
    count,
    ink,
    labels,
    X: Float32Array.from(ink, (value) => value / 16),
    picture: (i) => ink.subarray(i * PIXELS, (i + 1) * PIXELS),
  };
}

function averageOf({ count, X, labels }, wanted) {
  const sum = new Float64Array(PIXELS);
  let many = 0;
  for (let i = TEST; i < count; i++)
    if (wanted(labels[i])) {
      many++;
      for (let p = 0; p < PIXELS; p++) sum[p] += X[i * PIXELS + p];
    }
  return sum.map((value) => value / many);
}

// One neuron
export const sumOf = ({ X }, i, w) => {
  let sum = 0;
  for (let p = 0; p < PIXELS; p++) sum += X[i * PIXELS + p] * w[p];
  return sum;
};
export const press = (z) => 1 / (1 + Math.exp(-z));

// The threshold is the whole number that makes the fewest mistakes on the digits it learned from.
function thresholdFor(data, digit, w) {
  const sums = [];
  for (let i = TEST; i < data.count; i++) sums.push([sumOf(data, i, w), data.labels[i] === digit]);
  let best = 0,
    least = Infinity;
  for (let b = -60; b < 20; b++) {
    const wrong = sums.filter(([sum, right]) => sum + b > 0 !== right).length;
    if (wrong < least) {
      least = wrong;
      best = b;
    }
  }
  return best;
}

export function neuronFor(data, digit) {
  const average = averageOf(data, (label) => label === digit),
    others = averageOf(data, (label) => label !== digit),
    w = average.map((value, p) => Math.round(8 * (value - others[p])) + 0);
  return { digit, average, others, w, b: thresholdFor(data, digit, w) };
}

export function judge(data, { digit, w, b }) {
  const said = new Uint8Array(TEST);
  let mistakes = 0,
    found = 0,
    all = 0;
  for (let i = 0; i < TEST; i++) {
    const right = data.labels[i] === digit;
    said[i] = sumOf(data, i, w) + b > 0 ? 1 : 0;
    all += right;
    found += right && said[i];
    mistakes += Boolean(said[i]) !== right;
  }
  return { said, mistakes, found, all };
}

// A layer: ten neurons, each one holds the average drawing of its digit
export function layerOf(data) {
  const W = Array.from({ length: KINDS }, (_, digit) => averageOf(data, (label) => label === digit));
  return { W, B: W.map((w) => -w.reduce((sum, value) => sum + value * value, 0) / 2) };
}
export const layerScores = (data, i, { W, B }) => W.map((w, digit) => sumOf(data, i, w) + B[digit]);
export const highest = (scores) => scores.indexOf(Math.max(...scores));

export function shares(scores) {
  const top = Math.max(...scores),
    e = Array.from(scores, (score) => Math.exp(score - top)),
    all = e.reduce((sum, value) => sum + value, 0);
  return e.map((value) => value / all);
}

// Folding: points inside and around, and a paper that every hidden neuron folds once
export function makeRings(count = 240) {
  const random = randomFrom(5);
  return Array.from({ length: count }, (_, i) => {
    const inside = i % 2 === 0,
      r = inside ? 0.5 * Math.sqrt(random()) : 0.58 + 0.4 * random(),
      turn = random() * 2 * Math.PI;
    return { x: Math.cos(turn) * r, y: Math.sin(turn) * r, inside };
  });
}
export const foldLines = (many) =>
  Array.from({ length: many }, (_, i) => {
    const turn = (i / many) * 2 * Math.PI + 0.35;
    return [Math.cos(turn), Math.sin(turn)];
  });
const EDGE = 0.36;
export const heightAt = (lines, x, y) =>
  lines.reduce((sum, [across, up]) => sum + Math.max(0, across * x + up * y - EDGE), 0);

// The best single cut: straight through the flat paper, or level through the folded one.
function bestCut(points, value) {
  const order = points.map((point) => [value(point), point.inside]).sort((a, b) => a[0] - b[0]);
  let below = 0,
    best = 0,
    at = 0;
  const inside = points.filter((point) => point.inside).length;
  order.forEach(([level, isInside], i) => {
    below += isInside ? 1 : -1;
    const right = points.length - inside + below;
    if (right > best) {
      best = right;
      at = i + 1 < order.length ? (level + order[i + 1][0]) / 2 : level;
    }
  });
  return { right: best, at };
}
export function straightCut(points) {
  let best = { right: 0 };
  for (let i = 0; i < 72; i++) {
    const turn = (i / 72) * 2 * Math.PI,
      line = [Math.cos(turn), Math.sin(turn)],
      cut = bestCut(points, (point) => line[0] * point.x + line[1] * point.y);
    if (cut.right > best.right) best = { ...cut, line };
  }
  return best;
}
export const levelCut = (points, lines) => bestCut(points, (point) => heightAt(lines, point.x, point.y));

// The network: 64 pixels, 16 hidden neurons, ten answers
export function freshWeights(seed = SEED) {
  const random = randomFrom(seed),
    weights = new Float64Array(WEIGHTS),
    bell = () => Math.sqrt(-2 * Math.log(random() + 1e-12)) * Math.cos(2 * Math.PI * random());
  for (let k = 0; k < LAST; k++) if (k < BENDS || k >= OUT) weights[k] = bell() * 0.18;
  return weights;
}
export const hiddenPicture = (weights, h) => Array.from({ length: PIXELS }, (_, p) => weights[p * HIDDEN + h]);
export const outWeight = (weights, h, k) => weights[OUT + h * KINDS + k];

// What the network makes of one digit: the hidden values and the ten scores.
export function think(weights, x, at = 0) {
  const hidden = new Float64Array(HIDDEN),
    scores = new Float64Array(KINDS);
  for (let p = 0; p < PIXELS; p++) {
    const ink = x[at + p];
    if (ink) for (let h = 0; h < HIDDEN; h++) hidden[h] += ink * weights[p * HIDDEN + h];
  }
  for (let h = 0; h < HIDDEN; h++) hidden[h] = Math.max(0, hidden[h] + weights[BENDS + h]);
  for (let k = 0; k < KINDS; k++) {
    let sum = weights[LAST + k];
    for (let h = 0; h < HIDDEN; h++) sum += hidden[h] * weights[OUT + h * KINDS + k];
    scores[k] = sum;
  }
  return { hidden, scores };
}

// The slope of every weight, for some digits together. This is the way back through the network.
export function slopes(weights, { X, labels }, picked) {
  const slope = new Float64Array(WEIGHTS),
    back = new Float64Array(HIDDEN);
  let mistake = 0;
  for (const i of picked) {
    const { hidden, scores } = think(weights, X, i * PIXELS),
      error = shares(scores);
    mistake -= Math.log(error[labels[i]] + 1e-12);
    error[labels[i]] -= 1;
    back.fill(0);
    for (let h = 0; h < HIDDEN; h++)
      if (hidden[h] > 0)
        for (let k = 0; k < KINDS; k++) {
          slope[OUT + h * KINDS + k] += hidden[h] * error[k];
          back[h] += error[k] * weights[OUT + h * KINDS + k];
        }
    for (let k = 0; k < KINDS; k++) slope[LAST + k] += error[k];
    for (let p = 0; p < PIXELS; p++) {
      const ink = X[i * PIXELS + p];
      if (ink) for (let h = 0; h < HIDDEN; h++) slope[p * HIDDEN + h] += ink * back[h];
    }
    for (let h = 0; h < HIDDEN; h++) slope[BENDS + h] += back[h];
  }
  for (let k = 0; k < WEIGHTS; k++) slope[k] /= picked.length;
  return { slope, mistake: mistake / picked.length };
}

export function setupLearning(data, { seed = SEED, rate = RATE } = {}) {
  const weights = freshWeights(seed),
    random = randomFrom(seed + 40),
    many = data.count - TEST;
  let steps = 0;
  return {
    weights,
    get steps() {
      return steps;
    },
    step() {
      const { slope } = slopes(
        weights,
        data,
        Array.from({ length: BATCH }, () => TEST + Math.floor(random() * many)),
      );
      for (let k = 0; k < WEIGHTS; k++) weights[k] -= rate * slope[k];
      steps++;
    },
  };
}

export function grade(weights, { X, labels }, from = 0, to = TEST) {
  let right = 0,
    mistake = 0;
  const said = new Uint8Array(to - from);
  for (let i = from; i < to; i++) {
    const { scores } = think(weights, X, i * PIXELS);
    said[i - from] = highest(scores);
    right += said[i - from] === labels[i];
    mistake -= Math.log(shares(scores)[labels[i]] + 1e-12);
  }
  return { right, said, mistake: mistake / (to - from) };
}

// The landscape: the two directions in which this learning moved the most, and the mistake at every point between them. It works in small pieces, so the picture never waits.
export const GRID = 64,
  EVERY = 10;
export function* drawLandscape(data) {
  const run = setupLearning(data),
    path = [Float64Array.from(run.weights)];
  while (run.steps < STEPS) {
    run.step();
    if (run.steps % EVERY === 0) {
      path.push(Float64Array.from(run.weights));
      yield 0;
    }
  }
  const end = path.at(-1);
  yield { trained: end };
  const moves = path.map((point) => point.map((value, k) => value - end[k])),
    dot = (a, b) => {
      let sum = 0;
      for (let k = 0; k < WEIGHTS; k++) sum += a[k] * b[k];
      return sum;
    };
  const ways = [];
  for (let way = 0; way < 2; way++) {
    let found = Float64Array.from(moves[way ? Math.floor(moves.length / 8) : 0]);
    for (let round = 0; round < 24; round++) {
      const next = new Float64Array(WEIGHTS);
      for (const move of moves) {
        const share = dot(move, found);
        for (let k = 0; k < WEIGHTS; k++) next[k] += share * move[k];
      }
      for (const known of ways) {
        const share = dot(next, known);
        for (let k = 0; k < WEIGHTS; k++) next[k] -= share * known[k];
      }
      const long = Math.sqrt(dot(next, next)) || 1;
      found = next.map((value) => value / long);
      yield 0;
    }
    ways.push(found);
  }
  const spots = moves.map((move) => ways.map((way) => dot(move, way))),
    low = [0, 1].map((k) => Math.min(...spots.map((spot) => spot[k]))),
    high = [0, 1].map((k) => Math.max(...spots.map((spot) => spot[k])));
  const wide = Math.max(high[0] - low[0], high[1] - low[1]) * 0.64,
    middle = low.map((value, k) => (value + high[k]) / 2),
    place = (n) => (n / (GRID - 1)) * 2 - 1;
  // A sum over the pixels is only needed once for the end point and for each of the two directions.
  const some = Array.from({ length: 240 }, (_, i) => TEST + i * 5),
    before = [end, ...ways].map((weights) =>
      some.map((i) => {
        const sums = new Float64Array(HIDDEN);
        for (let h = 0; h < HIDDEN; h++) {
          let sum = weights[BENDS + h];
          for (let p = 0; p < PIXELS; p++) sum += data.X[i * PIXELS + p] * weights[p * HIDDEN + h];
          sums[h] = sum;
        }
        return sums;
      }),
    );
  const heights = new Float32Array(GRID * GRID);
  for (let row = 0; row < GRID; row++)
    for (let column = 0; column < GRID; column++) {
      heights[row * GRID + column] = mistakeAt(middle[0] + place(column) * wide, middle[1] + place(row) * wide);
      yield (row * GRID + column + 1) / heights.length;
    }

  function mistakeAt(u, v) {
    const out = new Float64Array(LAST + KINDS - OUT),
      scores = new Float64Array(KINDS);
    for (let k = 0; k < out.length; k++) out[k] = end[OUT + k] + u * ways[0][OUT + k] + v * ways[1][OUT + k];
    let sum = 0;
    some.forEach((i, n) => {
      for (let k = 0; k < KINDS; k++) scores[k] = out[HIDDEN * KINDS + k];
      for (let h = 0; h < HIDDEN; h++) {
        const value = before[0][n][h] + u * before[1][n][h] + v * before[2][n][h];
        if (value > 0) for (let k = 0; k < KINDS; k++) scores[k] += value * out[h * KINDS + k];
      }
      let top = -Infinity,
        all = 0;
      for (let k = 0; k < KINDS; k++) top = Math.max(top, scores[k]);
      for (let k = 0; k < KINDS; k++) all += Math.exp(scores[k] - top);
      sum += Math.log(all) + top - scores[data.labels[i]];
    });
    return sum / some.length;
  }

  // Where the learning walked, from the first weights to the last, in the landscape's own measure from -1 to 1.
  const at = (spot) => spot.map((value, k) => (value - middle[k]) / wide);
  return {
    heights,
    trained: end,
    path: spots.map(at),
    mistakes: spots.map(([u, v]) => mistakeAt(u, v)),
    place: (weights) =>
      at(
        ways.map((way) => {
          let sum = 0;
          for (let k = 0; k < WEIGHTS; k++) sum += (weights[k] - end[k]) * way[k];
          return sum;
        }),
      ),
  };
}

// A drawing becomes a digit like the others: it fills the height, and its line is made as thick as needed for the usual amount of ink.
const INK = 313;
export function readDrawing(strokes) {
  const all = strokes.flat(),
    left = Math.min(...all.map(([x]) => x)),
    right = Math.max(...all.map(([x]) => x)),
    top = Math.min(...all.map(([, y]) => y)),
    bottom = Math.max(...all.map(([, y]) => y));
  const near = (x, y, [ax, ay], [bx, by]) => {
    const long = (bx - ax) ** 2 + (by - ay) ** 2,
      t = long ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / long)) : 0;
    return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
  };
  function drawn(thick) {
    const scale = Math.min((31 - 2 * thick) / Math.max(1, bottom - top), (27 - 2 * thick) / Math.max(1, right - left)),
      put = ([x, y]) => [16 + (x - (left + right) / 2) * scale, 16 + (y - (top + bottom) / 2) * scale],
      lines = strokes.map((stroke) => stroke.map(put)),
      fields = new Uint8Array(PIXELS);
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++)
        if (
          lines.some((line) => line.some((point, i) => near(x + 0.5, y + 0.5, line[Math.max(0, i - 1)], point) < thick))
        )
          fields[(y >> 2) * 8 + (x >> 2)]++;
    return fields;
  }
  let thin = 1,
    wide = 6;
  for (let i = 0; i < 6; i++) {
    const middle = (thin + wide) / 2;
    if (drawn(middle).reduce((sum, ink) => sum + ink, 0) < INK) thin = middle;
    else wide = middle;
  }
  return drawn((thin + wide) / 2);
}
