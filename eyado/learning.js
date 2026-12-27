// A small network that really learns: it sorts points of three spirals, and the lab shows its weights and values live.
export const LAYERS = [7, 14, 14, 12, 10, 3];
const CLASSES = 3;

export function makeSpirals(count) {
  const points = [];
  for (let label = 0; label < CLASSES; label++) {
    for (let i = 0; i < count; i++) {
      const r = i / count;
      const angle = label * ((2 * Math.PI) / CLASSES) + r * 4.2 + (Math.random() - 0.5) * 0.35;
      points.push({ x: r * Math.cos(angle), y: r * Math.sin(angle), label });
    }
  }
  return points;
}

export function features(x, y) {
  return [x, y, x * x, y * y, x * y, Math.sin(3 * x), Math.sin(3 * y)];
}

export class Network {
  constructor(sizes) {
    this.sizes = sizes;
    this.weights = sizes
      .slice(1)
      .map((size, l) =>
        Array.from({ length: size }, () =>
          Array.from({ length: sizes[l] }, () => (Math.random() * 2 - 1) * Math.sqrt(2 / sizes[l])),
        ),
      );
    this.biases = sizes.slice(1).map((size) => new Array(size).fill(0));
    this.values = sizes.map((size) => new Array(size).fill(0));
    this.grads = sizes.map((size) => new Array(size).fill(0));
  }

  forward(input) {
    this.values[0] = input;
    for (let l = 0; l < this.weights.length; l++) {
      const last = l === this.weights.length - 1;
      this.values[l + 1] = this.weights[l].map((row, j) => {
        const sum = row.reduce((total, w, i) => total + w * this.values[l][i], this.biases[l][j]);
        return last ? sum : Math.tanh(sum);
      });
    }
    const out = this.values.at(-1),
      top = Math.max(...out);
    const exps = out.map((v) => Math.exp(v - top)),
      total = exps.reduce((a, b) => a + b, 0);
    return exps.map((v) => v / total);
  }

  train(point, rate) {
    const probs = this.forward(features(point.x, point.y));
    let delta = probs.map((p, k) => p - (k === point.label ? 1 : 0));
    for (let l = this.weights.length - 1; l >= 0; l--) {
      this.grads[l + 1] = delta;
      const below = this.values[l].map((value, i) => {
        const back = delta.reduce((total, d, j) => total + d * this.weights[l][j][i], 0);
        return l > 0 ? back * (1 - value * value) : back;
      });
      delta.forEach((d, j) => {
        this.biases[l][j] -= rate * d;
        this.weights[l][j] = this.weights[l][j].map((w, i) => w - rate * d * this.values[l][i]);
      });
      delta = below;
    }
    return -Math.log(probs[point.label] + 1e-9);
  }

  predict(x, y) {
    const probs = this.forward(features(x, y));
    return probs.indexOf(Math.max(...probs));
  }
}

export function macroF1(points, net) {
  const stats = Array.from({ length: CLASSES }, () => ({ tp: 0, fp: 0, fn: 0 }));
  let right = 0;
  for (const point of points) {
    const guess = net.predict(point.x, point.y);
    if (guess === point.label) {
      right++;
      stats[guess].tp++;
    } else {
      stats[guess].fp++;
      stats[point.label].fn++;
    }
  }
  const f1 = stats.reduce((total, { tp, fp, fn }) => total + (tp ? (2 * tp) / (2 * tp + fp + fn) : 0), 0) / CLASSES;
  return { accuracy: right / points.length, f1 };
}
