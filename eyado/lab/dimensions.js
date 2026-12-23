const AXES = "XYZWVUTSR";
const SHAPES = {
  cube: { name: "Cube", vertices: (n) => 2 ** n, edges: (n) => n * 2 ** (n - 1), about: "Every corner is a choice of plus or minus on each axis." },
  simplex: { name: "Simplex", vertices: (n) => n + 1, edges: (n) => n * (n + 1) / 2, about: "Every corner is the same distance from every other corner." },
  cross: { name: "Cross", vertices: (n) => 2 * n, edges: (n) => 2 * n * (n - 1), about: "One corner in each direction of each axis." },
};
const $ = (id) => document.getElementById(id);
const canvas = $("space"), ctx = canvas.getContext("2d");
const state = { shape: "cube", n: 7, perspective: true, paused: matchMedia("(prefers-reduced-motion: reduce)").matches, spinning: new Set(), angles: {}, view: { yaw: 0.6, pitch: 0.35, zoom: 1 } };
let points = [], edges = [], last = 0;

function buildCube(n) {
  const size = 1 / Math.sqrt(Math.max(1, n));
  points = Array.from({ length: 2 ** n }, (_, k) => Array.from({ length: n }, (_, axis) => (k >> axis & 1 ? size : -size)));
  edges = [];
  for (let k = 0; k < points.length; k++) for (let axis = 0; axis < n; axis++) if (!(k >> axis & 1)) edges.push([k, k | 1 << axis]);
}

function buildSimplex(n) {
  // Regular simplex: unit corners whose dot product is always -1/n.
  points = Array.from({ length: n + 1 }, () => Array(n).fill(0));
  for (let axis = 0; axis < n; axis++) {
    const used = points[axis].slice(0, axis).reduce((sum, v) => sum + v * v, 0);
    points[axis][axis] = Math.sqrt(1 - used);
    for (let k = axis + 1; k <= n; k++) {
      const dot = points[k].slice(0, axis).reduce((sum, v, i) => sum + v * points[axis][i], 0);
      points[k][axis] = (-1 / n - dot) / points[axis][axis];
    }
  }
  edges = points.flatMap((_, a) => points.slice(a + 1).map((_, i) => [a, a + 1 + i]));
}

function buildCross(n) {
  points = Array.from({ length: 2 * n }, (_, k) => Array.from({ length: n }, (_, axis) => (axis === k >> 1 ? (k & 1 ? 1 : -1) : 0)));
  edges = points.flatMap((_, a) => points.slice(a + 1).map((_, i) => [a, a + 1 + i])).filter(([a, b]) => a >> 1 !== b >> 1);
}

const planesOf = (n) => Array.from({ length: n }, (_, a) => Array.from({ length: n - a - 1 }, (_, i) => [a, a + 1 + i])).flat();

function buttons(box, items, pressed, onClick) {
  $(box).replaceChildren(...items.map(([key, text]) => {
    const button = document.createElement("button");
    button.textContent = text;
    button.setAttribute("aria-pressed", pressed(key));
    button.addEventListener("click", () => { onClick(key); showControls(); });
    return button;
  }));
}

function choose(shape, n) {
  Object.assign(state, { shape, n, angles: {} });
  ({ cube: buildCube, simplex: buildSimplex, cross: buildCross })[shape](n);
  state.spinning = new Set(planesOf(n).filter(([a, b]) => b >= 3 && (a + b) % 3 === 0 || n <= 3 && b === 2).slice(0, 5).map(([a, b]) => `${a},${b}`));
}

function showControls() {
  const { n } = state, shape = SHAPES[state.shape], least = state.shape === "cube" ? 0 : 1;
  if (n < least) { choose(state.shape, least); return showControls(); }
  buttons("shapes", Object.entries(SHAPES).map(([key, s]) => [key, s.name]), (key) => key === state.shape, (key) => choose(key, n));
  buttons("dims", Array.from({ length: 10 - least }, (_, i) => [i + least, `${i + least}D`]), (key) => key === n, (key) => choose(state.shape, key));
  buttons("planes", planesOf(n).map(([a, b]) => [`${a},${b}`, AXES[a] + AXES[b]]), (key) => state.spinning.has(key),
    (key) => (state.spinning.has(key) ? state.spinning.delete(key) : state.spinning.add(key)));
  buttons("projections", [[true, "Perspective"], [false, "Orthographic"]], (key) => key === state.perspective, (key) => { state.perspective = key; });
  $("title").textContent = `${n}D ${shape.name.toLowerCase()}`;
  $("about").textContent = shape.about;
  $("facts").innerHTML = [["Corners", shape.vertices(n)], ["Edges", shape.edges(n)], ["Rotation planes", n * (n - 1) / 2]]
    .map(([k, v]) => `<dt>${k}</dt><dd>${v.toLocaleString("en")}</dd>`).join("");
  $("pause").setAttribute("aria-pressed", state.paused);
  $("formula").textContent = state.perspective ? "p′ = (x, y, z) · ∏ d / (d − xₖ),  k > 3" : "p′ = (x, y, z)";
  $("formulaText").textContent = n <= 3 ? "The shape already fits in three dimensions, so nothing is projected away."
    : state.perspective ? "Each hidden axis scales the visible ones, so parts nearer the eye along a hidden axis look larger. Crossings are effects of the projection."
    : "Hidden axes are dropped. Corners that differ only there land on the same spot.";
  const pairs = [];
  for (let a = 0; a < points.length; a++) for (let b = a + 1; b < points.length; b += 1 + (points.length >> 6)) pairs.push(Math.hypot(...points[a].map((v, i) => v - points[b][i])));
  const mean = pairs.reduce((sum, v) => sum + v, 0) / (pairs.length || 1);
  const spread = Math.sqrt(pairs.reduce((sum, v) => sum + (v - mean) ** 2, 0) / (pairs.length || 1));
  $("spread").textContent = pairs.length ? `distance ${mean.toFixed(2)} ± ${spread.toFixed(2)}  (${Math.round(100 * spread / mean)}%)` : "one point, no distances";
}

function project(point, w, h) {
  const p = [...point];
  for (const [key, angle] of Object.entries(state.angles)) {
    const [a, b] = key.split(",").map(Number), c = Math.cos(angle), s = Math.sin(angle);
    [p[a], p[b]] = [p[a] * c - p[b] * s, p[a] * s + p[b] * c];
  }
  let scale = 1;
  const eye = +$("eye").value;
  if (state.perspective) for (let k = 3; k < p.length; k++) scale *= eye / (eye - p[k]);
  const [x = 0, y = 0, z = 0] = p.slice(0, 3).map((v) => v * scale), { yaw, pitch, zoom } = state.view;
  const x1 = x * Math.cos(yaw) - z * Math.sin(yaw), z1 = x * Math.sin(yaw) + z * Math.cos(yaw);
  const y1 = y * Math.cos(pitch) - z1 * Math.sin(pitch), z2 = y * Math.sin(pitch) + z1 * Math.cos(pitch);
  const depth = 5 / (5 + z2), size = Math.min(w, h) * 0.42 * zoom * depth;
  const hidden = p.length > 3 ? Math.hypot(...p.slice(3)) * Math.sign(p[3]) : 0;
  return { x: w / 2 + x1 * size, y: h / 2 - y1 * size, depth, hidden };
}

const tone = (hidden) => { const t = Math.max(0, Math.min(1, 0.5 + hidden * 0.6)); return [Math.round(100 + 155 * t), Math.round(168 + 15 * t), Math.round(255 - 123 * t)]; };

function draw(stamp) {
  const passed = Math.min(0.05, (stamp - last) / 1000), w = canvas.clientWidth, h = canvas.clientHeight, ratio = Math.min(2, devicePixelRatio || 1);
  last = stamp;
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) { canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  if (!state.paused) [...state.spinning].forEach((key, i) => { state.angles[key] = (state.angles[key] || 0) + passed * $("speed").value * (0.32 - i * 0.04); });
  $("speedText").textContent = `${(+$("speed").value).toFixed(2)}×`;
  $("eyeText").textContent = (+$("eye").value).toFixed(2);
  const shown = points.map((point) => project(point, w, h));
  const alpha = Math.max(0.1, Math.min(0.75, 34 / Math.sqrt(edges.length * 4 + 1)));
  ctx.lineWidth = edges.length > 600 ? 0.7 : 1.2;
  for (const [a, b] of edges) {
    const A = shown[a], B = shown[b], [r, g, l] = tone((A.hidden + B.hidden) / 2);
    ctx.strokeStyle = `rgba(${r}, ${g}, ${l}, ${alpha * Math.min(1.3, (A.depth + B.depth) / 2)})`;
    ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
  }
  for (const p of shown) {
    ctx.fillStyle = `rgb(${tone(p.hidden)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, (points.length > 200 ? 1.6 : 2.8) * p.depth, 0, 6.2832); ctx.fill();
  }
  requestAnimationFrame(draw);
}

let drag = null;
canvas.addEventListener("pointerdown", (event) => { drag = event; canvas.setPointerCapture(event.pointerId); });
canvas.addEventListener("pointermove", (event) => {
  if (!drag) return;
  state.view.yaw -= (event.clientX - drag.clientX) * 0.007;
  state.view.pitch += (event.clientY - drag.clientY) * 0.007;
  drag = event;
});
for (const name of ["pointerup", "pointercancel"]) canvas.addEventListener(name, () => { drag = null; });
canvas.addEventListener("wheel", (event) => { event.preventDefault(); state.view.zoom = Math.max(0.3, Math.min(6, state.view.zoom * Math.exp(-event.deltaY * 0.0012))); }, { passive: false });
$("pause").addEventListener("click", () => { state.paused = !state.paused; showControls(); });
$("zero").addEventListener("click", () => { state.angles = {}; });
choose("cube", 7);
showControls();
requestAnimationFrame(draw);
