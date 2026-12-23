const canvas = document.getElementById("net");
const ctx = canvas.getContext("2d");
const map = document.getElementById("map").getContext("2d");
const tip = document.getElementById("tip");
const WARM = [255, 170, 112], COOL = [122, 184, 255];
let points = makeSpirals(120), net = new Network(LAYERS);
let epoch = 0, loss = 0, hover = null, mouse = null, nodes = [];
const state = { training: true, backward: true };

function layout() {
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = innerWidth * scale;
  canvas.height = innerHeight * scale;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const left = 90, right = innerWidth - 260, top = 110, bottom = innerHeight - 50;
  nodes = LAYERS.map((size, l) => Array.from({ length: size }, (_, i) => ({
    x: left + (right - left) * l / (LAYERS.length - 1),
    y: top + (bottom - top) * (i + 0.5) / size,
    layer: l, index: i,
  })));
}

function rgba(color, alpha) {
  return `rgba(${color[0]},${color[1]},${color[2]},${alpha})`;
}

function drawEdges(time) {
  ctx.lineWidth = 1;
  for (let l = 0; l < net.weights.length; l++) {
    for (let j = 0; j < LAYERS[l + 1]; j++) {
      for (let i = 0; i < LAYERS[l]; i++) {
        const from = nodes[l][i], to = nodes[l + 1][j], w = net.weights[l][j][i];
        const linked = hover && ((hover.layer === l && hover.index === i) || (hover.layer === l + 1 && hover.index === j));
        if (hover && !linked) continue;
        const signal = Math.abs(w * net.values[l][i]);
        const alpha = hover ? 0.85 : Math.min(0.5, 0.04 + signal * 0.35);
        ctx.strokeStyle = rgba(w > 0 ? WARM : COOL, alpha);
        const bend = (to.x - from.x) * 0.5;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.bezierCurveTo(from.x + bend, from.y, to.x - bend, to.y, to.x, to.y);
        ctx.stroke();
        if (state.backward && signal > 0.6 && !hover) {
          const t = (time * 0.6 + (i * 7 + j * 3) / 40) % 1;
          const u = 1 - t;
          const px = u * u * u * from.x + 3 * u * u * t * (from.x + bend) + 3 * u * t * t * (to.x - bend) + t * t * t * to.x;
          const py = u * u * u * from.y + 3 * u * u * t * from.y + 3 * u * t * t * to.y + t * t * t * to.y;
          ctx.fillStyle = rgba(w > 0 ? WARM : COOL, 0.9);
          ctx.fillRect(px - 1.2, py - 1.2, 2.4, 2.4);
        }
      }
    }
  }
}

function drawNodes() {
  for (const layer of nodes) {
    for (const node of layer) {
      const value = net.values[node.layer][node.index] ?? 0;
      const color = value >= 0 ? WARM : COOL, strength = Math.min(1, Math.abs(value));
      const dim = hover && !(hover === node || isLinked(node));
      const glow = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, 12);
      glow.addColorStop(0, rgba(color, dim ? 0.08 : 0.25 + strength * 0.45));
      glow.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(node.x - 12, node.y - 12, 24, 24);
      ctx.fillStyle = rgba(color, dim ? 0.15 : 0.35 + strength * 0.65);
      ctx.beginPath();
      ctx.arc(node.x, node.y, hover === node ? 6 : 4, 0, Math.PI * 2);
      ctx.fill();
      if (hover === node) {
        ctx.strokeStyle = "#fff";
        ctx.beginPath();
        ctx.arc(node.x, node.y, 9, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
}

function isLinked(node) {
  return Math.abs(node.layer - hover.layer) === 1;
}

function drawMap() {
  const size = 36, cell = 180 / size;
  for (let gx = 0; gx < size; gx++) {
    for (let gy = 0; gy < size; gy++) {
      const label = net.predict(gx / size * 2 - 1, gy / size * 2 - 1);
      map.fillStyle = ["#43302f", "#1c3a70", "#33305f"][label];
      map.fillRect(gx * cell, gy * cell, cell + 0.5, cell + 0.5);
    }
  }
  for (const point of points) {
    map.fillStyle = ["#ffb784", "#8fc4ff", "#c9baff"][point.label];
    map.fillRect((point.x + 1) * 90 - 1.5, (point.y + 1) * 90 - 1.5, 3, 3);
  }
}

function showTip() {
  if (!hover) { tip.style.display = "none"; return; }
  const value = net.values[hover.layer][hover.index] ?? 0;
  const names = ["input", "hidden", "hidden", "hidden", "hidden", "output"];
  tip.innerHTML = `<b>${value >= 0 ? "+" : ""}${value.toFixed(4)}</b><div>${names[hover.layer]} layer ${hover.layer} · neuron ${hover.index}</div>`;
  tip.style.display = "block";
  tip.style.left = `${hover.x + 16}px`;
  tip.style.top = `${hover.y - 14}px`;
}

function step() {
  if (state.training) {
    let total = 0;
    for (let i = 0; i < 60; i++) total += net.train(points[Math.floor(Math.random() * points.length)], 0.03);
    loss = loss ? loss * 0.95 + total / 60 * 0.05 : total / 60;
    epoch++;
  }
  const sample = points[Math.floor(performance.now() / 900) % points.length];
  net.forward(features(sample.x, sample.y));
}

let frame = 0;
function animate(now) {
  step();
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  drawEdges(now / 1000);
  drawNodes();
  showTip();
  if (frame++ % 20 === 0) {
    const score = macroF1(points, net);
    document.getElementById("loss").textContent = loss.toFixed(3);
    document.getElementById("acc").textContent = `${Math.round(score.accuracy * 100)}%`;
    document.getElementById("f1").textContent = score.f1.toFixed(2);
    document.getElementById("epoch").textContent = epoch;
    drawMap();
  }
  requestAnimationFrame(animate);
}

addEventListener("mousemove", (event) => {
  mouse = event;
  hover = nodes.flat().find((node) => Math.hypot(node.x - event.clientX, node.y - event.clientY) < 10) || null;
});
addEventListener("resize", layout);
for (const name of ["training", "backward"]) {
  document.getElementById(name).addEventListener("click", (event) => {
    state[name] = !state[name];
    event.currentTarget.setAttribute("aria-pressed", state[name]);
  });
}
document.getElementById("reset").addEventListener("click", () => {
  points = makeSpirals(120);
  net = new Network(LAYERS);
  epoch = 0;
  loss = 0;
});

layout();
requestAnimationFrame(animate);
