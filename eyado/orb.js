// The voice of Eyado: a cloud of particles that folds, breathes and reacts to sound.
(() => {
  const canvas = document.getElementById("orb");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
  const orb = window.orb = { mode: "idle", level: 0, look: { x: 0, y: 0 }, kick(amount) { push = Math.min(1, push + amount); } };
  let push = 0;
  if (!gl) return;
  const COUNT = 42000;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const vertex = `
    attribute vec3 spot; attribute float seed;
    uniform float time, loud, open, busy, ratio, size; uniform vec2 look;
    varying vec3 tint; varying float glow;
    vec3 fold(vec3 p, float t) {
      p += 0.55 * sin(p.yzx * 1.7 + vec3(t, t * 0.8, t * 1.2));
      p += 0.30 * sin(p.zxy * 2.9 + vec3(t * 1.3, -t, t * 0.7));
      p += 0.15 * sin(p.yzx * 5.3 + vec3(-t * 1.7, t * 1.1, t));
      return p;
    }
    void main() {
      float t = time * (0.22 + busy * 0.5);
      vec3 folded = fold(spot * 1.15, t);
      vec3 calm = spot * (1.0 + 0.10 * sin(spot.x * 3.0 + t * 2.0) * sin(spot.y * 4.0 - t * 1.6) + 0.06 * sin(spot.z * 7.0 + t * 3.0));
      vec3 p = mix(calm, folded * (0.66 + 0.06 * sin(t)), open);
      float scatter = (seed - 0.5) * (0.10 + 0.55 * loud) * open;
      p *= 0.92 + scatter + loud * 0.22 * sin(8.0 * spot.y + time * 6.0);
      float a = time * 0.12 + look.x, b = look.y;
      p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
      p.yz = mat2(cos(b), -sin(b), sin(b), cos(b)) * p.yz;
      float depth = 3.6 / (3.6 + p.z);
      gl_Position = vec4(p.x * depth * 0.68 / ratio, p.y * depth * 0.68, 0.0, 1.0);
      gl_PointSize = size * (0.8 + seed * 1.3) * depth;
      float core = smoothstep(1.0, 0.1, length(p));
      vec3 ice = vec3(0.42, 0.68, 1.0), snow = vec3(0.90, 0.94, 1.0), warm = vec3(1.0, 0.66, 0.42);
      tint = mix(ice, snow, smoothstep(-0.7, 0.8, -p.x * 0.6 + seed * 0.5));
      tint = mix(tint, warm, clamp(core * 0.9 + (1.0 - open) * smoothstep(0.5, -0.9, p.x + p.y * 0.4) * 0.75, 0.0, 0.95));
      glow = (0.26 + 0.34 * depth * depth) * (0.7 + 0.5 * seed);
    }`;
  const fragment = `
    precision mediump float; varying vec3 tint; varying float glow;
    void main() { float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.1, d) * glow; gl_FragColor = vec4(tint * a, a * 0.6); }`;
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);

  const data = new Float32Array(COUNT * 4);
  for (let i = 0; i < COUNT; i++) {
    const y = 1 - 2 * (i + 0.5) / COUNT, flat = Math.sqrt(1 - y * y), a = i * 2.39996;
    data.set([Math.cos(a) * flat, y, Math.sin(a) * flat, Math.random()], i * 4);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  for (const [name, count, offset] of [["spot", 3, 0], ["seed", 1, 12]]) {
    const at = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, count, gl.FLOAT, false, 16, offset);
  }
  const uniform = Object.fromEntries(["time", "loud", "open", "busy", "ratio", "size", "look"].map((name) => [name, gl.getUniformLocation(program, name)]));
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const now = { loud: 0, open: 0, busy: 0, x: 0, y: 0 };
  const ease = (key, goal, pace) => { now[key] += (goal - now[key]) * pace; return now[key]; };
  function draw(stamp) {
    requestAnimationFrame(draw);
    if (getComputedStyle(canvas.parentElement).display === "none") return;
    const ratio = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    push *= 0.93;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uniform.time, still ? 4 : stamp / 1000);
    gl.uniform1f(uniform.loud, still ? 0 : ease("loud", Math.min(1, orb.level + push), 0.16));
    gl.uniform1f(uniform.open, ease("open", orb.mode === "idle" ? 0 : 1, 0.045));
    gl.uniform1f(uniform.busy, ease("busy", orb.mode === "thinking" ? 1 : 0, 0.05));
    gl.uniform1f(uniform.ratio, w / h);
    gl.uniform1f(uniform.size, h / 620);
    gl.uniform2f(uniform.look, ease("x", orb.look.x, 0.08), ease("y", orb.look.y, 0.08));
    gl.drawArrays(gl.POINTS, 0, COUNT);
  }
  requestAnimationFrame(draw);
})();
