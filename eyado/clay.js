// Draws soft solid shapes with real shadows and small lights. Balls, boxes, cylinders and rings are all one shape with other numbers, so a whole office is a single drawing.
const ROUND = 16,
  TALL = 10,
  MOST = 2100,
  WIDE = 20,
  SHADOW = 1536,
  LIGHTS = 340;
const COMMON = `#version 300 es
  precision highp float; precision highp int; precision highp sampler2DShadow;
  uniform mat4 view, lens, sun; uniform vec3 eye; uniform float time;
`;
const SHAPE = `layout(location = 0) in vec2 way; layout(location = 1) in vec3 spot; layout(location = 2) in vec4 turn; layout(location = 3) in vec3 size; layout(location = 4) in vec3 form; layout(location = 5) in vec4 look; layout(location = 6) in vec3 paint;
  float wave(float w, float m) { float c = cos(w); return sign(c) * pow(max(abs(c), 0.00001), m); }
  float swing(float w, float m) { float s = sin(w); return sign(s) * pow(max(abs(s), 0.00001), m); }
  vec3 turned(vec3 v) { return v + 2.0 * cross(turn.xyz, cross(turn.xyz, v) + turn.w * v); }
  void shape(out vec3 at, out vec3 out_) {
    float u = way.x, v = way.y * (form.z > 0.0 ? 2.0 : 1.0), flat_ = wave(v, form.x), ring = form.z > 0.0 ? form.z + (1.0 - form.z) * flat_ : flat_;
    at = vec3(ring * wave(u, form.y), swing(v, form.x), ring * swing(u, form.y)) * size;
    vec3 n = vec3(wave(v, 2.0 - form.x) * wave(u, 2.0 - form.y), swing(v, 2.0 - form.x), wave(v, 2.0 - form.x) * swing(u, 2.0 - form.y));
    out_ = normalize(turned(n / size) + vec3(0.0, 1e-7, 0.0)); at = turned(at) + spot;
  }
`;
const PROGRAMS = {
  shade: [`${SHAPE} void main() { vec3 at, n; shape(at, n); gl_Position = sun * vec4(at, 1.0); }`, "void main() {}"],
  sky: [
    `out vec2 at; void main() { at = vec2(gl_VertexID % 2, gl_VertexID / 2) * 2.0; gl_Position = vec4(at * 2.0 - 1.0, 0.9999, 1.0); }`,
    `in vec2 at; out vec4 color; void main() { vec2 p = at - vec2(0.5, 0.56); float r = length(p * vec2(1.3, 1.0)); color = vec4(mix(vec3(0.075, 0.12, 0.3), vec3(0.012, 0.02, 0.06), smoothstep(0.05, 0.85, r)) + vec3(0.05, 0.02, 0.012) * exp(-dot(p - vec2(-0.3, -0.4), p - vec2(-0.3, -0.4)) * 7.0), 1.0); }`,
  ],
  solid: [
    `${SHAPE} out vec3 at, normal, hue; out vec4 shown; out vec4 lit;
    void main() { shape(at, normal); hue = paint; shown = look; lit = sun * vec4(at + normal * 0.05, 1.0); gl_Position = lens * view * vec4(at, 1.0); }`,
    `in vec3 at, normal, hue; in vec4 shown; in vec4 lit; uniform sampler2DShadow shadow; out vec4 color;
    float open_(vec3 p) { float sum = 0.0; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) sum += texture(shadow, p + vec3(vec2(x, y) * 1.3 / ${SHADOW}.0, 0.0)); return sum / 9.0; }
    void main() {
      vec3 n = normalize(normal), away = normalize(eye - at), key = normalize(vec3(-0.42, 0.86, 0.5)), p = lit.xyz / lit.w * 0.5 + 0.5; float facing = dot(n, key);
      float sunny = smoothstep(-0.05, 0.55, facing) * (any(greaterThan(abs(lit.xy), vec2(0.99))) ? 1.0 : open_(vec3(p.xy, p.z - 0.0018)));
      vec3 around = mix(vec3(0.16, 0.13, 0.24), vec3(0.34, 0.42, 0.74), n.y * 0.5 + 0.5), c = hue * (around + vec3(1.0, 0.9, 0.78) * sunny * 0.92);
      float edge = pow(max(1.0 - max(dot(n, away), 0.0), 0.0001), 3.0), shine = pow(max(dot(n, normalize(key + away)), 0.0001), 50.0) * shown.y;
      c += vec3(0.42, 0.56, 1.0) * edge * (0.24 + shown.z) + vec3(1.0, 0.95, 0.88) * shine * sunny; c = mix(c, hue * 1.25, min(shown.x, 1.0));
      color = vec4(c * shown.w + vec3(0.02, 0.03, 0.08) * (1.0 - shown.w), 1.0);
    }`,
  ],
  glow: [
    `layout(location = 0) in vec4 spot; layout(location = 1) in vec3 paint; out vec2 at; out vec3 hue; void main() { at = vec2(gl_VertexID % 2, gl_VertexID / 2) * 2.0 - 1.0; hue = paint; vec4 seen = view * vec4(spot.xyz, 1.0); seen.xy += at * spot.w; seen.z += 0.3; gl_Position = lens * seen; }`,
    `in vec2 at; in vec3 hue; out vec4 color; void main() { float r = dot(at, at); color = vec4(hue * max(0.0, exp(-r * 4.0) - 0.018), 0.0); }`,
  ],
};

// Turning. A turn is kept as four numbers, and turns can be put on top of each other.
export const still = [0, 0, 0, 1];
export function turnBy(x, y, z) {
  const [a, b, c] = [x / 2, y / 2, z / 2],
    [sa, ca, sb, cb, sc, cc] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b), Math.sin(c), Math.cos(c)];
  return [
    sa * cb * cc + ca * sb * sc,
    ca * sb * cc - sa * cb * sc,
    ca * cb * sc + sa * sb * cc,
    ca * cb * cc - sa * sb * sc,
  ];
}
export const onto = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
export function turned(q, x, y, z) {
  const tx = 2 * (q[1] * z - q[2] * y),
    ty = 2 * (q[2] * x - q[0] * z),
    tz = 2 * (q[0] * y - q[1] * x);
  return [
    x + q[3] * tx + q[1] * tz - q[2] * ty,
    y + q[3] * ty + q[2] * tx - q[0] * tz,
    z + q[3] * tz + q[0] * ty - q[1] * tx,
  ];
}

export function createClay(canvas) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
  if (!gl) return null;
  // Small solids share a light mesh. Floors, carpets and rings are large enough to show corners, so they get a fine one.
  const parts = {},
    sorts = [
      { round: ROUND, tall: TALL, most: MOST },
      { round: 64, tall: 10, most: 60 },
    ].map((sort) => ({ ...sort, count: 0, data: new Float32Array(sort.most * WIDE) })),
    lights = new Float32Array(LIGHTS * 7);
  let lit = 0,
    turns = 0;

  function program([vertex, fragment]) {
    const made = gl.createProgram(),
      places = {};
    for (const [kind, text] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, COMMON + text);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(made, shader);
    }
    gl.linkProgram(made);
    if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(made));
    return { made, at: (name) => (places[name] ??= gl.getUniformLocation(made, name)) };
  }
  for (const [name, text] of Object.entries(PROGRAMS)) parts[name] = program(text);

  const fields = (sizes, wide, from, each) =>
    sizes.reduce((offset, many, i) => {
      gl.enableVertexAttribArray(from + i);
      gl.vertexAttribPointer(from + i, many, gl.FLOAT, false, wide * 4, offset);
      gl.vertexAttribDivisor(from + i, each);
      return offset + many * 4;
    }, 0);
  const hold = (target, content, use) => {
    const made = gl.createBuffer();
    gl.bindBuffer(target, made);
    gl.bufferData(target, content, use);
    return made;
  };
  for (const sort of sorts) {
    const { round, tall } = sort,
      ways = [],
      order = [];
    for (let v = 0; v <= tall; v++)
      for (let u = 0; u <= round; u++) ways.push((u / round) * 2 * Math.PI, (v / tall - 0.5) * Math.PI);
    for (let v = 0; v < tall; v++)
      for (let u = 0; u < round; u++) {
        const a = v * (round + 1) + u,
          b = a + round + 1;
        order.push(a, b, a + 1, a + 1, b, b + 1);
      }
    sort.shapes = gl.createVertexArray();
    gl.bindVertexArray(sort.shapes);
    hold(gl.ARRAY_BUFFER, new Float32Array(ways), gl.STATIC_DRAW);
    fields([2], 2, 0, 0);
    sort.things = hold(gl.ARRAY_BUFFER, sort.data.byteLength, gl.DYNAMIC_DRAW);
    fields([3, 4, 3, 3, 4, 3], WIDE, 1, 1);
    hold(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(order), gl.STATIC_DRAW);
    sort.corners = order.length;
  }
  const solids = () => {
    for (const { shapes, corners, count } of sorts)
      if (count) {
        gl.bindVertexArray(shapes);
        gl.drawElementsInstanced(gl.TRIANGLES, corners, gl.UNSIGNED_SHORT, 0, count);
      }
  };
  parts.lamps = gl.createVertexArray();
  gl.bindVertexArray(parts.lamps);
  parts.lights = hold(gl.ARRAY_BUFFER, lights.byteLength, gl.DYNAMIC_DRAW);
  fields([4, 3], 7, 0, 1);
  gl.bindVertexArray(null);
  parts.empty = gl.createVertexArray();

  parts.shadow = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, parts.shadow);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW);
  for (const [name, value] of [
    [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
    [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, name, value);
  parts.dark = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, parts.dark);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, parts.shadow, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // One shape: where, how it is turned, how large, its form [upright, around, ring], its color, and [own light, gloss, edge light, shown].
  function put(at, q, size, form, color, light = 0, gloss = 0.25, rim = 0, shown = 1) {
    const sort = sorts[Math.max(...size) > 0.9 ? 1 : 0],
      { data, count } = sort;
    if (count === sort.most) return;
    data.set(at, count * WIDE);
    data.set(q, count * WIDE + 3);
    data.set(size, count * WIDE + 7);
    data.set(form, count * WIDE + 10);
    data[count * WIDE + 13] = light;
    data[count * WIDE + 14] = gloss;
    data[count * WIDE + 15] = rim;
    data[count * WIDE + 16] = shown;
    data.set(color, count * WIDE + 17);
    sort.count += 1;
  }
  function shine(at, wide, color, strong = 1) {
    if (lit === LIGHTS) return;
    lights.set([...at, wide, color[0] * strong, color[1] * strong, color[2] * strong], lit * 7);
    lit += 1;
  }

  function paint({ now, view, lens, eye, sun, dense, light, w, h }) {
    const wide = Math.max(2, Math.round(w * dense)),
      high = Math.max(2, Math.round(h * dense));
    if (canvas.width !== wide || canvas.height !== high) {
      canvas.width = wide;
      canvas.height = high;
    }
    const use = (name) => {
      const { made, at } = parts[name];
      gl.useProgram(made);
      gl.uniformMatrix4fv(at("view"), false, view);
      gl.uniformMatrix4fv(at("lens"), false, lens);
      gl.uniformMatrix4fv(at("sun"), false, sun);
      gl.uniform3fv(at("eye"), eye);
      gl.uniform1f(at("time"), (now / 1000) % 3600);
      return at;
    };
    for (const { things, data, count } of sorts) {
      gl.bindBuffer(gl.ARRAY_BUFFER, things);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, count * WIDE);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    // On a slower card the shadows follow every third picture.
    if (!light || turns % 3 === 0) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, parts.dark);
      gl.viewport(0, 0, SHADOW, SHADOW);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      use("shade");
      solids();
    }
    turns += 1;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, wide, high);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.depthMask(false);
    gl.bindVertexArray(parts.empty);
    use("sky");
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthMask(true);
    const at = use("solid");
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, parts.shadow);
    gl.uniform1i(at("shadow"), 0);
    solids();
    gl.bindBuffer(gl.ARRAY_BUFFER, parts.lights);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, lights, 0, lit * 7);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindVertexArray(parts.lamps);
    use("glow");
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, lit);
    gl.bindVertexArray(null);
    gl.depthMask(true);
    lit = 0;
    for (const sort of sorts) sort.count = 0;
  }
  return { put, shine, paint, ready: () => !gl.isContextLost() };
}
