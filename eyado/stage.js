// Draws the chapters of the neural network: the brain, blocks with numbers, rays of light, neurons, pictures of digits and landscapes, with a soft glow over all of it.
import { MOST, NUMBERS } from "./brain.js";

const PARTS = 12,
  STARS = 700,
  GLOWS = 4,
  TILES = 64,
  COMMON = `#version 300 es
  precision highp float; precision highp int; precision highp sampler2D;
  uniform mat4 view, lens; uniform vec3 eye; uniform float time;
  const vec3 EMBER = vec3(1.0, 0.56, 0.27), ICE = vec3(0.3, 0.54, 1.0), GOLD = vec3(1.0, 0.83, 0.48);
  float bell(float x) { return exp(-min(x * x, 60.0)); }
  float power(float x, float y) { return pow(max(x, 0.0001), y); }
  vec4 light(vec3 c) { return vec4(clamp(c, 0.0, 6.0), 0.0); }
`;
const FULL = `out vec2 at; void main() { at = vec2(gl_VertexID % 2, gl_VertexID / 2) * 2.0; gl_Position = vec4(at * 2.0 - 1.0, 0.0, 1.0); }`;
const PROGRAMS = {
  sky: [
    FULL,
    `in vec2 at; uniform vec2 middle; uniform float wide; out vec4 color;
    void main() {
      vec2 p = (at - middle) * vec2(wide, 1.0); float r = length(p);
      vec3 c = mix(vec3(0.028, 0.045, 0.125), vec3(0.008, 0.014, 0.042), smoothstep(0.0, 0.95, r));
      c += vec3(0.05, 0.022, 0.012) * bell(length(p - vec2(-0.5, -0.42)) * 2.0) + vec3(0.024, 0.014, 0.055) * bell(length(p - vec2(0.45, 0.4)) * 1.8);
      color = vec4(c, 1.0);
    }`,
  ],
  stars: [
    `uniform float dense; out float shine;
    float dice(float n) { return fract(sin(n * 91.345) * 47453.5453); }
    void main() {
      float n = float(gl_VertexID); vec3 p = (vec3(dice(n), dice(n + 0.31), dice(n + 0.67)) - 0.5) * vec3(120.0, 70.0, 90.0) - vec3(0.0, 0.0, 26.0);
      p.y += sin(time * 0.05 + n) * 0.8; vec4 seen = view * vec4(p, 1.0); shine = (0.25 + 0.75 * dice(n + 0.9)) * (0.7 + 0.3 * sin(time * 0.8 + n));
      gl_Position = lens * seen; gl_PointSize = clamp((1.0 + 2.2 * dice(n + 0.5)) * dense * 30.0 / max(-seen.z, 1.0), 1.0, 5.0 * dense);
    }`,
    `in float shine; out vec4 color; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; color = light(vec3(0.55, 0.68, 1.0) * shine * (1.0 - smoothstep(0.2, 1.0, r)) * 0.5); }`,
  ],
  floor: [
    `uniform float level; out vec3 spot; void main() { spot = vec3((vec2(gl_VertexID % 2, gl_VertexID / 2) * 2.0 - 1.0) * 90.0, level).xzy; gl_Position = lens * view * vec4(spot, 1.0); }`,
    `in vec3 spot; out vec4 color;
    void main() { vec2 cell = spot.xz / 2.4, wide = fwidth(cell) * 1.1, line = 1.0 - smoothstep(vec2(0.0), wide + 0.004, abs(fract(cell - 0.5) - 0.5)); color = light(vec3(0.16, 0.26, 0.62) * max(line.x, line.y) * 0.22 * bell(length(spot.xz) / 34.0) / (1.0 + 6.0 * max(wide.x, wide.y))); }`,
  ],
  brain: [
    `layout(location = 0) in vec3 spot; layout(location = 1) in vec3 normal; layout(location = 2) in vec2 facts; layout(location = 3) in vec3 pixel;
    uniform float amount, apart, pixels, voice, spin, big; uniform vec4 waves[3]; out vec3 tint;
    void main() {
      float c = cos(spin), s = sin(spin), fold = facts.x, seed = facts.y; mat3 turn = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
      vec3 p = turn * spot * big * (1.0 + 0.008 * sin(time * 1.1) + voice * 0.05 * fold), n = turn * normal;
      float t = smoothstep(0.0, 1.0, clamp(apart * 1.9 - seed * 0.9, 0.0, 1.0)), loose = sin(t * 3.14159);
      p = mix(p, pixel, t) + loose * vec3(sin(seed * 40.0), cos(seed * 57.0) + 0.6, sin(seed * 91.0)) * big * 0.32;
      vec4 seen = view * vec4(p, 1.0); vec3 away = normalize(eye - p); float facing = dot(n, away), front = smoothstep(-0.12, 0.2, facing);
      float ring = 0.0; for (int i = 0; i < 3; i++) { float far = distance(spot, waves[i].xyz); ring += bell((far - waves[i].w) * 7.0) * max(0.0, 1.0 - waves[i].w / 2.2); }
      float x = clamp((spot.x + 1.25 - spot.y * 0.25) / 2.5, 0.0, 1.0);
      vec3 hue = mix(mix(vec3(0.68, 0.52, 1.0), vec3(1.0, 0.27, 0.56), smoothstep(0.0, 0.42, x)), mix(vec3(1.0, 0.42, 0.24), vec3(1.0, 0.64, 0.22), smoothstep(0.66, 1.0, x)), smoothstep(0.34, 0.74, x));
      float bright = power(fold, 1.4) * (0.34 + 1.05 * power(1.0 - abs(facing), 2.2)) * mix(0.05, 1.0, front) * (0.75 + 0.5 * sin(seed * 90.0 + time * 2.0) * sin(seed * 31.0)) + (ring * 0.9 + voice * 0.5) * (0.2 + fold) * front * 0.55;
      tint = mix(hue * bright, mix(hue, EMBER, 0.7) * 0.55, t) * amount * (1.0 + loose * 0.8);
      gl_Position = amount < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : lens * seen;
      gl_PointSize = clamp((0.6 + 0.55 * fract(seed * 17.0) + ring * 0.25) * big * 0.019 * pixels * lens[1][1] / max(-seen.z, 0.1), 1.0, 24.0);
    }`,
    `in vec3 tint; out vec4 color; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; color = light(tint * (1.0 - smoothstep(0.35, 1.0, r))); }`,
  ],
  boxes: [
    `layout(location = 0) in vec3 spot; layout(location = 1) in vec3 size; layout(location = 2) in vec3 tint; layout(location = 3) in vec2 facts;
    out vec2 at, wide; out vec3 hue, side; flat out vec2 told;
    void main() {
      int face = gl_VertexID / 6, k = gl_VertexID % 6; vec2 q = vec2(k == 1 || k == 2 || k == 4 ? 0.5 : -0.5, k == 2 || k == 4 || k == 5 ? 0.5 : -0.5); vec3 corner;
      if (face == 0) { corner = vec3(q, 0.5); side = vec3(0.0, 0.0, 1.0); wide = size.xy; } else if (face == 1) { corner = vec3(0.5, q.yx); side = vec3(1.0, 0.0, 0.0); wide = size.zy; } else if (face == 2) { corner = vec3(-0.5, q.yx); side = vec3(-1.0, 0.0, 0.0); wide = size.zy; }
      else if (face == 3) { corner = vec3(q.x, 0.5, q.y); side = vec3(0.0, 1.0, 0.0); wide = size.xz; } else { corner = vec3(q.x, -0.5, q.y); side = vec3(0.0, -1.0, 0.0); wide = size.xz; }
      at = q; hue = tint; told = facts; gl_Position = lens * view * vec4(spot + corner * size, 1.0);
    }`,
    `in vec2 at, wide; in vec3 hue, side; flat in vec2 told; uniform sampler2D numbers; out vec4 color;
    void main() {
      vec2 edge = (0.5 - abs(at)) * wide; float rim = min(edge.x, edge.y), line = 1.0 - smoothstep(0.0, fwidth(rim) * 1.2 + 0.035, rim), front = side.z > 0.5 ? 1.0 : side.y > 0.5 ? 0.6 : 0.3;
      vec3 body = hue * front * (0.9 + 0.2 * at.y) + line * (hue * 0.45 + vec3(0.055, 0.085, 0.2)) * front;
      if (side.z > 0.5 && told.x >= 0.0) {
        float glyph = floor(told.x), ink = texture(numbers, (vec2(mod(glyph, 8.0), floor(glyph / 8.0)) + vec2(at.x + 0.5, 0.5 - at.y)) / vec2(8.0, 5.0)).r * min(1.0, fract(told.x) * 1.02), bright = dot(hue, vec3(0.4, 0.45, 0.15));
        body = mix(body, bright > 0.4 ? vec3(0.13, 0.05, 0.02) : vec3(0.36, 0.44, 0.68) + hue * 1.5 + smoothstep(0.03, 0.12, bright) * 0.35, ink);
      }
      color = vec4(clamp(body + hue * told.y * front, 0.0, 6.0), 1.0);
    }`,
  ],
  rays: [
    `layout(location = 0) in vec3 from; layout(location = 1) in vec3 to; layout(location = 2) in vec3 tint; layout(location = 3) in vec4 facts; out float across, along; out vec3 hue; out float phase;
    vec3 way(float t) { float reach = (to.x - from.x) * 0.5 * facts.w, s = 1.0 - t; vec3 a = from + vec3(reach, 0.0, 0.0), b = to - vec3(reach, 0.0, 0.0); return s * s * s * from + 3.0 * s * s * t * a + 3.0 * s * t * t * b + t * t * t * to; }
    void main() {
      along = float(gl_VertexID / 2) / ${PARTS}.0; across = float(gl_VertexID % 2) * 2.0 - 1.0; hue = tint * facts.y; phase = facts.z;
      vec3 p = (view * vec4(way(along), 1.0)).xyz, q = (view * vec4(way(along + 0.01), 1.0)).xyz, beside = cross(q - p, p); float size = length(beside);
      p += (size > 1e-7 ? beside / size : vec3(0.0, 1.0, 0.0)) * across * max(facts.x, -p.z * 0.0011);
      gl_Position = facts.y <= 0.001 ? vec4(2.0, 2.0, 2.0, 1.0) : lens * vec4(p, 1.0);
    }`,
    `in float across, along, phase; in vec3 hue; uniform float flow, course; out vec4 color;
    void main() {
      float soft = power(1.0 - across * across, 1.6), run = fract(flow + phase) * 1.4 - 0.2, spark = phase < 0.0 ? 0.5 : bell((along - (course > 0.0 ? run : 1.0 - run)) * 8.0) * 2.4;
      color = light((hue * (phase < 0.0 ? 1.0 : 0.42) + mix(hue, vec3(dot(hue, vec3(0.4))), 0.35) * spark) * soft);
    }`,
  ],
  cells: [
    `layout(location = 0) in vec4 spot; layout(location = 1) in vec3 tint; layout(location = 2) in vec3 facts; out vec2 at; out vec3 hue; out float level, seed, kind;
    void main() {
      at = (vec2(gl_VertexID % 2, gl_VertexID / 2) * 2.0 - 1.0) * 1.7; hue = tint; level = facts.x; seed = facts.y; kind = facts.z;
      vec4 seen = view * vec4(spot.xyz, 1.0); seen.xy += at * spot.w; seen.z += spot.w * 0.4; gl_Position = spot.w < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : lens * seen;
    }`,
    `in vec2 at; in vec3 hue; in float level, seed, kind; out vec4 color;
    void main() {
      float r = length(at), turn = atan(at.y, at.x + 0.00001);
      if (kind > 0.5) { color = light(hue * ((1.0 - smoothstep(0.42, 0.56, r)) * (0.75 + 0.45 * (at.y - at.x)) + bell(r * 1.9) * 0.55 * level)); return; }
      float skin = 0.66 + 0.035 * sin(turn * 3.0 + time * 0.9 + seed * 20.0) + 0.026 * sin(turn * 5.0 - time * 0.7 + seed * 9.0) + 0.012 * sin(turn * 11.0 + time * 1.3 + seed * 5.0), inside = 1.0 - smoothstep(skin - 0.03, skin, r);
      vec2 b = at / skin; float deep = sqrt(max(1.0 - dot(b, b), 0.0)), along = atan(b.x, deep + 0.0001) + time * 0.25, net = power(abs(sin(along * 6.0 + sin(b.y * 5.0 + seed * 9.0) * 0.9)), 12.0) + power(abs(sin(b.y * 8.0 + sin(along * 3.0 + seed * 4.0) * 0.7)), 12.0);
      float edge = bell((r - skin) * 17.0) + bell((r - skin) * 5.0) * 0.3, ring = bell((r - 1.02) * 60.0) * 0.4 + bell((length(at * vec2(1.0, 3.4 + sin(seed * 9.0))) - 1.02) * 26.0) * 0.12;
      vec3 c = hue * (edge * (0.5 + 0.8 * level) + inside * (net * (0.16 + 0.34 * level) + 0.05) + ring * (0.5 + 0.5 * level)) + mix(hue, vec3(1.0), 0.3) * bell(r * 2.6) * level * 0.7;
      color = light(c * (1.0 - smoothstep(1.4, 1.7, r)));
    }`,
  ],
  cards: [
    `layout(location = 0) in vec4 spot; layout(location = 1) in vec3 tint; layout(location = 2) in vec3 facts; out vec2 at; out vec3 hue; flat out float tile; out float frame, shown;
    void main() { at = vec2(gl_VertexID % 2, gl_VertexID / 2) * 1.24 - 0.12; hue = tint; tile = facts.x; frame = facts.y; shown = facts.z; gl_Position = shown < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : lens * view * vec4(spot.xyz + vec3((at - 0.5) * spot.w, 0.0), 1.0); }`,
    `in vec2 at; in vec3 hue; flat in float tile; in float frame, shown; uniform sampler2D digits; out vec4 color;
    void main() {
      int n = int(tile + 0.5); ivec2 p = ivec2(clamp(vec2(at.x, 1.0 - at.y), 0.0, 0.999) * 8.0); bool inside = all(greaterThan(at, vec2(0.0))) && all(lessThan(at, vec2(1.0)));
      float ink = inside ? texelFetch(digits, ivec2(n % ${TILES}, n / ${TILES}) * 8 + p, 0).r : 0.0; vec2 edge = 0.62 - abs(at - 0.5); float line = 1.0 - smoothstep(0.02, 0.05, min(edge.x, edge.y));
      color = vec4(clamp(hue * (ink * 1.1 + line * frame + 0.05 * frame), 0.0, 6.0) * shown, shown * frame * 0.82);
    }`,
  ],
  sheet: [
    `uniform sampler2D heights; uniform float many, reach, tall, right, up; out vec2 at; out float high; out vec3 spot;
        void main() {
      ivec2 p = ivec2(gl_VertexID % int(many), gl_VertexID / int(many)); at = vec2(p) / (many - 1.0); high = texelFetch(heights, p, 0).r;
      spot = vec3((at.x * 2.0 - 1.0) * reach + right, high * tall + up, (at.y * 2.0 - 1.0) * reach); gl_Position = lens * view * vec4(spot, 1.0);
    }`,
    `in vec2 at; in float high; in vec3 spot; uniform float amount, mood, level, answer, grown, reach, highest; out vec4 color;
    void main() {
      if (at.y > grown + 0.002) discard;
      vec3 n = normalize(cross(dFdx(spot), dFdy(spot)) + vec3(0.0, 1e-6, 0.0)); float shade = 0.55 + 0.45 * abs(dot(n, normalize(vec3(0.4, 0.8, 0.45))));
      vec2 cell = at * (mood > 0.5 ? 31.5 : 24.0), wide = fwidth(cell) * 1.1, line = 1.0 - smoothstep(vec2(0.0), wide + 0.015, abs(fract(cell - 0.5) - 0.5)); float net = max(line.x, line.y), share = clamp(high / highest, 0.0, 1.0);
      vec3 hue; float glow;
      if (mood > 0.5) {
        hue = share < 0.34 ? mix(vec3(0.1, 0.32, 0.95), vec3(0.45, 0.26, 0.95), share / 0.34) : share < 0.68 ? mix(vec3(0.45, 0.26, 0.95), vec3(1.0, 0.3, 0.52), (share - 0.34) / 0.34) : mix(vec3(1.0, 0.3, 0.52), vec3(1.0, 0.66, 0.3), (share - 0.68) / 0.32);
        float step = share * 18.0, thin = fwidth(step) + 0.0001; glow = 0.75 * (1.0 - smoothstep(0.0, thin * 1.4, abs(fract(step - 0.5) - 0.5))) + 0.35 * net + bell((at.y - grown) * 40.0) * 3.0 * (grown < 1.0 ? 1.0 : 0.0);
      } else {
        float gap = high - level, thin = fwidth(high) + 0.0005; vec3 side = mix(EMBER, ICE, smoothstep(-thin, thin, gap));
        hue = mix(vec3(0.2, 0.32, 0.72), side, answer); glow = 0.32 * net; hue += GOLD * answer * 1.6 * (1.0 - smoothstep(thin * 0.8, thin * 2.2, abs(gap)));
      }
      float edge = smoothstep(0.0, 0.01, min(min(at.x, 1.0 - at.x), min(at.y, 1.0 - at.y)));
      color = vec4(clamp((hue * (0.16 * shade + glow) + hue * (1.0 - edge) * 0.6 + vec3(0.006, 0.01, 0.03)) * amount, 0.0, 6.0), 1.0);
    }`,
  ],
  shrink: [
    FULL,
    `in vec2 at; uniform sampler2D picture; uniform float least; out vec4 color;
    void main() {
      vec2 d = 1.0 / vec2(textureSize(picture, 0)); vec3 c = texture(picture, at).rgb * 0.25 + (texture(picture, at + d * vec2(1.0, 1.0)).rgb + texture(picture, at + d * vec2(-1.0, 1.0)).rgb + texture(picture, at + d * vec2(1.0, -1.0)).rgb + texture(picture, at - d).rgb) * 0.1875;
      float most = max(c.r, max(c.g, c.b)); color = vec4(clamp(c * max(0.0, most - least) / max(most, 0.0001), 0.0, 6.0), 1.0);
    }`,
  ],
  spread: [
    FULL,
    `in vec2 at; uniform sampler2D picture; uniform float share; out vec4 color;
    void main() {
      vec2 d = 1.0 / vec2(textureSize(picture, 0)); vec3 c = texture(picture, at).rgb * 4.0 + (texture(picture, at + vec2(d.x, 0.0)).rgb + texture(picture, at - vec2(d.x, 0.0)).rgb + texture(picture, at + vec2(0.0, d.y)).rgb + texture(picture, at - vec2(0.0, d.y)).rgb) * 2.0 + texture(picture, at + d).rgb + texture(picture, at - d).rgb + texture(picture, at + vec2(d.x, -d.y)).rgb + texture(picture, at + vec2(-d.x, d.y)).rgb;
      color = vec4(c / 16.0 * share, 0.0);
    }`,
  ],
  finish: [
    FULL,
    `in vec2 at; uniform sampler2D picture, glow; uniform float strong; out vec4 color;
    void main() {
      vec3 c = texture(picture, at).rgb + texture(glow, at).rgb * strong; vec3 over = max(c - 0.72, 0.0); c = min(c, 0.72) + 0.28 * (1.0 - exp(-over * 1.7));
      float r = length((at - 0.5) * vec2(1.1, 1.0)); color = vec4(c * (1.0 - 0.28 * smoothstep(0.45, 0.85, r)) + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0, 1.0);
    }`,
  ],
};
// What one thing of each kind is made of: numbers per part, and how many there can be.
const LISTS = {
  boxes: [[3, 3, 3, 2], 1900],
  rays: [[3, 3, 3, 4], 2000],
  cells: [[4, 3, 3], 420],
  cards: [[4, 3, 3], 620],
};

export function createStage(canvas) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
  if (!gl) return null;
  const parts = {},
    lists = {},
    empty = gl.createVertexArray();
  let soft = Boolean(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float")),
    room = null,
    points = 0,
    sheetSize = 0,
    sheetCount = 0,
    looks = 0;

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

  function buffer(room, sizes, each) {
    const shape = gl.createVertexArray(),
      held = gl.createBuffer(),
      wide = sizes.reduce((sum, many) => sum + many, 0);
    gl.bindVertexArray(shape);
    gl.bindBuffer(gl.ARRAY_BUFFER, held);
    gl.bufferData(gl.ARRAY_BUFFER, room * wide * 4, gl.DYNAMIC_DRAW);
    sizes.reduce((offset, many, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, many, gl.FLOAT, false, wide * 4, offset);
      gl.vertexAttribDivisor(i, each);
      return offset + many * 4;
    }, 0);
    gl.bindVertexArray(null);
    return { shape, held, wide };
  }

  function picture(unit, format, wide, high, kind, data, filter) {
    const made = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, format, wide, high, 0, format === gl.RGBA16F ? gl.RGBA : gl.RED, kind, data);
    for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, filter);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    return made;
  }

  for (const [name, text] of Object.entries(PROGRAMS)) parts[name] = program(text);
  for (const [name, [sizes, most]] of Object.entries(LISTS)) {
    const kept = buffer(most, sizes, 1),
      data = new Float32Array(most * kept.wide);
    lists[name] = { ...kept, data, count: 0, most };
  }
  const cloud = buffer(MOST, [3, 3, 2, 3], 0);

  // Each of these puts one thing into the picture that is drawn next. They run thousands of times a second, so they write straight into the list.
  function next(list) {
    return list.count === list.most ? -1 : list.count++ * list.wide;
  }
  function box(x, y, z, wide, high, deep, color, bright = 1, number = NaN, shown = 1, glow = 0) {
    const { data } = lists.boxes,
      at = next(lists.boxes);
    if (at < 0) return;
    data[at] = x;
    data[at + 1] = y;
    data[at + 2] = z;
    data[at + 3] = wide;
    data[at + 4] = high;
    data[at + 5] = deep;
    data[at + 6] = color[0] * bright;
    data[at + 7] = color[1] * bright;
    data[at + 8] = color[2] * bright;
    data[at + 9] = number >= -16 && number <= 16 && shown > 0.01 ? number + 16 + Math.min(1, shown) * 0.97 : -1;
    data[at + 10] = glow;
  }
  function ray(x, y, z, toX, toY, toZ, color, thick, power, phase = -1, bend = 0) {
    const { data } = lists.rays,
      at = power > 0.004 ? next(lists.rays) : -1;
    if (at < 0) return;
    data[at] = x;
    data[at + 1] = y;
    data[at + 2] = z;
    data[at + 3] = toX;
    data[at + 4] = toY;
    data[at + 5] = toZ;
    data[at + 6] = color[0];
    data[at + 7] = color[1];
    data[at + 8] = color[2];
    data[at + 9] = thick;
    data[at + 10] = power;
    data[at + 11] = phase;
    data[at + 12] = bend;
  }
  function cell(x, y, z, big, color, level, seed = 0, kind = 0) {
    const { data } = lists.cells,
      at = big > 0.004 ? next(lists.cells) : -1;
    if (at < 0) return;
    data[at] = x;
    data[at + 1] = y;
    data[at + 2] = z;
    data[at + 3] = big;
    data[at + 4] = color[0];
    data[at + 5] = color[1];
    data[at + 6] = color[2];
    data[at + 7] = level;
    data[at + 8] = seed;
    data[at + 9] = kind;
  }
  function card(x, y, z, big, tile, color, frame = 0, shown = 1) {
    const { data } = lists.cards,
      at = shown > 0.01 ? next(lists.cards) : -1;
    if (at < 0) return;
    data[at] = x;
    data[at + 1] = y;
    data[at + 2] = z;
    data[at + 3] = big;
    data[at + 4] = color[0];
    data[at + 5] = color[1];
    data[at + 6] = color[2];
    data[at + 7] = tile;
    data[at + 8] = frame;
    data[at + 9] = shown;
  }

  // The numbers that stand on the blocks, from -16 to 16.
  function writeNumbers(font) {
    const paper = Object.assign(document.createElement("canvas"), { width: 1024, height: 640 }),
      pen = paper.getContext("2d"),
      cell = 128;
    pen.fillRect(0, 0, 1024, 640);
    Object.assign(pen, { fillStyle: "#fff", font: `600 92px ${font}`, textAlign: "center", textBaseline: "middle" });
    for (let i = 0; i <= 32; i++)
      pen.fillText(String(i - 16).replace("-", "\u2212"), (i % 8) * cell + 64, Math.floor(i / 8) * cell + 68, 112);
    const pixels = pen.getImageData(0, 0, 1024, 640).data,
      one = new Uint8Array(1024 * 640);
    for (let i = 0; i < one.length; i++) one[i] = pixels[i * 4];
    if (parts.numbers) gl.deleteTexture(parts.numbers);
    parts.numbers = picture(0, gl.R8, 1024, 640, gl.UNSIGNED_BYTE, one, gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }

  function loadDigits(ink, count) {
    const wide = TILES * 8,
      high = Math.ceil((count + 1) / TILES) * 8,
      all = new Uint8Array(wide * high);
    for (let i = 0; i < count; i++)
      for (let p = 0; p < 64; p++)
        all[(Math.floor(i / TILES) * 8 + (p >> 3)) * wide + (i % TILES) * 8 + (p % 8)] = Math.min(
          255,
          ink[i * 64 + p] * 16,
        );
    if (parts.digits) gl.deleteTexture(parts.digits);
    parts.digits = picture(1, gl.R8, wide, high, gl.UNSIGNED_BYTE, all, gl.NEAREST);
  }

  function addPoints(piece) {
    gl.bindBuffer(gl.ARRAY_BUFFER, cloud.held);
    gl.bufferSubData(gl.ARRAY_BUFFER, points * NUMBERS * 4, piece);
    points += piece.length / NUMBERS;
  }

  function setHeights(heights, many) {
    if (sheetSize !== many) {
      if (parts.heights) {
        gl.deleteTexture(parts.heights);
        gl.deleteBuffer(parts.order);
      }
      sheetSize = many;
      parts.heights = picture(2, gl.R32F, many, many, gl.FLOAT, heights, gl.NEAREST);
      const order = new Uint16Array((many - 1) ** 2 * 6);
      for (let row = 0, k = 0; row < many - 1; row++)
        for (let column = 0; column < many - 1; column++) {
          const at = row * many + column;
          for (const step of [0, 1, many, 1, many + 1, many]) order[k++] = at + step;
        }
      parts.order = gl.createBuffer();
      gl.bindVertexArray(empty);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, parts.order);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      sheetCount = order.length;
      return;
    }
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, parts.heights);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, many, many, gl.RED, gl.FLOAT, heights);
  }

  // The places where the glow is made: the picture itself, then smaller and smaller copies of it.
  function makeRoom(wide, high) {
    if (room) {
      for (const made of room.pictures) gl.deleteTexture(made.picture);
      for (const frame of [room.scene, ...room.pictures.map((made) => made.frame)]) gl.deleteFramebuffer(frame);
      for (const store of room.stores) gl.deleteRenderbuffer(store);
    }
    const many = Math.min(
        4,
        ...gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES).slice(0, 1),
        gl.getParameter(gl.MAX_SAMPLES),
      ),
      scene = gl.createFramebuffer(),
      stores = [gl.RGBA16F, gl.DEPTH_COMPONENT24].map((format, i) => {
        const store = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, store);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, format, wide, high);
        gl.bindFramebuffer(gl.FRAMEBUFFER, scene);
        gl.framebufferRenderbuffer(
          gl.FRAMEBUFFER,
          i ? gl.DEPTH_ATTACHMENT : gl.COLOR_ATTACHMENT0,
          gl.RENDERBUFFER,
          store,
        );
        return store;
      });
    let good = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    const pictures = Array.from({ length: GLOWS + 1 }, (_, i) => {
      const w = Math.max(2, Math.round(wide / 2 ** i)),
        h = Math.max(2, Math.round(high / 2 ** i)),
        made = picture(3, gl.RGBA16F, w, h, gl.HALF_FLOAT, null, gl.LINEAR),
        frame = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, made, 0);
      good &&= gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      return { picture: made, frame, w, h };
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    room = { wide, high, scene, stores, pictures };
    if (!good) soft = false;
  }

  // Draws everything that was put into the lists, and empties them.
  function paint({ now, view, lens, eye, middle, flow, course, dense, w, h, floor, glow, brain, sheet, light }) {
    const wide = Math.max(2, Math.round(w * dense)),
      high = Math.max(2, Math.round(h * dense)),
      glowing = soft && !light;
    if (canvas.width !== wide || canvas.height !== high) {
      canvas.width = wide;
      canvas.height = high;
    }
    if (glowing && (room?.wide !== wide || room?.high !== high)) makeRoom(wide, high);
    const useGlow = glowing && soft;
    const use = (name, extra = {}) => {
      const { made, at } = parts[name];
      gl.useProgram(made);
      gl.uniformMatrix4fv(at("view"), false, view);
      gl.uniformMatrix4fv(at("lens"), false, lens);
      gl.uniform3fv(at("eye"), eye);
      gl.uniform1f(at("time"), (now / 1000) % 3600);
      for (const [key, value] of Object.entries(extra)) gl.uniform1f(at(key), value);
      return at;
    };
    const instances = (name, kind, corners) => {
      const list = lists[name];
      if (!list.count) return;
      gl.bindVertexArray(list.shape);
      gl.bindBuffer(gl.ARRAY_BUFFER, list.held);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, list.data, 0, list.count * list.wide);
      gl.drawArraysInstanced(kind, 0, corners, list.count);
      list.count = 0;
    };
    const paper = (name, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, parts[name]);
    };

    gl.bindFramebuffer(gl.FRAMEBUFFER, useGlow ? room.scene : null);
    gl.viewport(0, 0, wide, high);
    gl.depthMask(true);
    gl.clearColor(0.01, 0.016, 0.05, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(empty);
    gl.uniform2f(use("sky", { wide: w / h })("middle"), middle[0], middle[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.DEPTH_TEST);
    if (sheet?.amount > 0.01 && sheetCount) {
      gl.bindVertexArray(empty);
      const at = use("sheet", { many: sheetSize, ...sheet });
      paper("heights", 2);
      gl.uniform1i(at("heights"), 2);
      gl.drawElements(gl.TRIANGLES, sheetCount, gl.UNSIGNED_SHORT, 0);
    }
    if (lists.boxes.count) {
      const at = use("boxes");
      paper("numbers", 0);
      gl.uniform1i(at("numbers"), 0);
      instances("boxes", gl.TRIANGLES, 30);
    }

    // Everything from here on is light: it is added, and hides nothing.
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindVertexArray(empty);
    use("stars", { dense });
    gl.drawArrays(gl.POINTS, 0, light ? 200 : STARS);
    if (floor.amount > 0.01) {
      gl.blendColor(floor.amount, floor.amount, floor.amount, 1);
      gl.blendFunc(gl.CONSTANT_COLOR, gl.ONE);
      use("floor", { level: floor.level });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.blendFunc(gl.ONE, gl.ONE);
    }
    if (lists.cards.count) {
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const at = use("cards");
      paper("digits", 1);
      gl.uniform1i(at("digits"), 1);
      instances("cards", gl.TRIANGLE_STRIP, 4);
      gl.blendFunc(gl.ONE, gl.ONE);
    }
    use("rays", { flow, course });
    instances("rays", gl.TRIANGLE_STRIP, (PARTS + 1) * 2);
    use("cells");
    instances("cells", gl.TRIANGLE_STRIP, 4);
    if (brain.amount > 0.01 && points) {
      const { waves, ...facts } = brain,
        at = use("brain", { pixels: high / 2, ...facts });
      gl.uniform4fv(at("waves"), waves);
      gl.bindVertexArray(cloud.shape);
      gl.drawArrays(gl.POINTS, 0, points);
    }
    gl.bindVertexArray(empty);
    if (useGlow) finish(wide, high, use, glow);
    gl.bindVertexArray(null);
  }

  function finish(wide, high, use, glow) {
    const { scene, pictures } = room,
      draw = (name, from, to, extra) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, to?.frame ?? null);
        gl.viewport(0, 0, to?.w ?? wide, to?.h ?? high);
        const at = use(name, extra);
        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D, from.picture);
        gl.uniform1i(at("picture"), 3);
        return at;
      };
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, scene);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, pictures[0].frame);
    gl.blitFramebuffer(0, 0, wide, high, 0, 0, wide, high, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    for (let i = 1; i <= GLOWS; i++) {
      draw("shrink", pictures[i - 1], pictures[i], { least: i === 1 ? 0.6 : 0 });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.enable(gl.BLEND);
    for (let i = GLOWS; i > 1; i--) {
      draw("spread", pictures[i], pictures[i - 1], { share: 0.85 });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND);
    const at = draw("finish", pictures[0], null, { strong: glow });
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, pictures[1].picture);
    gl.uniform1i(at("glow"), 4);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // The background is never pure black. If five points are, this graphics card cannot make the glow, so it is drawn without it.
  function check() {
    if (looks > 3 || gl.isContextLost()) return "";
    looks += 1;
    const point = new Uint8Array(4),
      black = [
        [0.5, 0.5],
        [0.2, 0.3],
        [0.8, 0.3],
        [0.2, 0.7],
        [0.8, 0.7],
      ].every(([x, y]) => {
        gl.readPixels(
          Math.floor(canvas.width * x),
          Math.floor(canvas.height * y),
          1,
          1,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          point,
        );
        return point[0] + point[1] + point[2] === 0;
      });
    if (!black || !soft) return "";
    soft = false;
    return "the glow came out black, so it is left out";
  }

  return {
    paint,
    check,
    addPoints,
    setHeights,
    loadDigits,
    writeNumbers,
    box,
    ray,
    cell,
    card,
    ready: () => !gl.isContextLost(),
    points: () => points,
  };
}
