// Grows the neurons of the AI lab in three shapes (sea, network, space) and draws them. The graphics card bends one shape into the next.
import { LAYERS } from "./learning.js";

export const GAP = 50,
  CENTER = [0, -75, 0],
  SHAPES = ["sea", "network", "space"];
export const LEVELS = [
  { title: "Sites and apps", groups: ["Sites", "Apps"] },
  { title: "Tools", groups: ["Tools"] },
  { title: "AI", groups: ["AI"] },
  { title: "Services and projects", groups: ["Services", "Projects"] },
];
// Tools and AI stand at the two ends of the network, and the others above and below them.
const SIDES = {
    Projects: [-70, 25],
    Services: [-70, -25],
    Tools: [-50, 0],
    AI: [50, 0],
    Sites: [70, 25],
    Apps: [70, -25],
  },
  ORBITS = ["AI", "Tools", "Sites", "Projects", "Services", "Apps"];
const TINTS = {
  Sites: [0.5, 0.76, 1],
  Apps: [0.72, 0.64, 1],
  Tools: [1, 0.72, 0.5],
  AI: [0.42, 0.92, 0.82],
  Services: [0.42, 0.92, 0.82],
  Projects: [0.62, 0.7, 1],
  down: [1, 0.46, 0.38],
};
const PARTS = 10,
  MOTES = 2600,
  LAYERS_DRAWN = ["water", "neurons", "cables", "floor", "glow", "dust"];

const COMMON = `#version 300 es
  precision highp float; precision highp int; precision highp sampler2D;
  uniform mat4 view, lens; uniform vec3 eye, before, after; uniform float time, flow, turning, busy, glowing, linking, sizing; uniform int aimed;
  vec3 sea(vec3 way, float y) {
    float deep = clamp((8.0 - y) / 165.0, 0.0, 1.0), up = way.y * 0.5 + 0.5;
    vec3 low = mix(vec3(0.02, 0.09, 0.27), vec3(0.008, 0.012, 0.045), deep), high = mix(vec3(0.16, 0.42, 0.82), vec3(0.03, 0.06, 0.2), sqrt(deep));
    return mix(low, high, up * up);
  }
  float fall(float low, float high, float x) { return 1.0 - smoothstep(low, high, x); }
  float bell(float x) { return exp(-min(x * x, 80.0)); }
  vec3 lit(vec3 c) { return min(max(vec3(0.0), c), vec3(4.0)); }
  float clear(float far) { return exp(-min(far * far * mix(0.0003, 0.000035, 1.0 - mix(before.x, after.x, turning)), 80.0)); }
  float step2(float late) { float t = clamp(turning * 1.7 - late * 0.7, 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
  vec3 bend(mat3 spots, float late) {
    float t = step2(late), lift = sin(t * 3.14159) * (late - 0.5) * 26.0;
    return mix(spots * before, spots * after, t) + vec3(0.0, lift, 0.0);
  }
`;
const PROGRAMS = {
  water: [
    `out vec2 at; void main() { at = vec2(gl_VertexID % 2, gl_VertexID / 2) * 4.0 - 1.0; gl_Position = vec4(at, 1.0, 1.0); }`,
    `in vec2 at; out vec4 color;
    void main() {
      vec3 way = normalize(transpose(mat3(view)) * vec3(at.x / lens[0][0], at.y / lens[1][1], -1.0));
      float turn = atan(way.x, way.z), rays = sin(turn * 9.0 + time * 0.13) * sin(turn * 23.0 - time * 0.09) * 0.5 + 0.5, wet = mix(before.x, after.x, turning);
      float shallow = clamp(1.0 + eye.y / 90.0, 0.0, 1.0);
      vec3 cloud = vec3(0.10, 0.16, 0.42) * pow(0.501 + 0.499 * sin(way.x * 3.0 + way.y * 4.0 + sin(way.z * 5.0 + time * 0.05)), 3.0) * 0.5 + vec3(0.30, 0.14, 0.10) * pow(0.501 + 0.499 * sin(way.z * 3.4 - way.y * 5.0 + 1.7), 6.0) * 0.4;
      color = vec4(lit(sea(way, eye.y) + vec3(0.35, 0.6, 0.9) * rays * pow(max(way.y, 0.0001), 1.6) * 0.5 * shallow * wet + cloud * (1.0 - wet)), 1.0);
    }`,
  ],
  soma: [
    `layout(location = 0) in vec3 one; layout(location = 1) in vec3 two; layout(location = 2) in vec3 three; layout(location = 3) in vec3 size; layout(location = 4) in vec3 look; layout(location = 5) in vec2 facts;
    uniform float grow; uniform sampler2D units; out vec2 at; out vec3 tint, way; out float far, seed, strong, live, big;
    void main() {
      at = (vec2(gl_VertexID % 2, gl_VertexID / 2) * 2.0 - 1.0) * 1.15;
      seed = facts.x; strong = gl_InstanceID == aimed ? 1.0 : 0.0;
      float value = facts.y < 0.0 ? 0.0 : texelFetch(units, ivec2(int(facts.y), 0), 0).r;
      live = facts.y < 0.0 ? -1.0 : min(1.0, abs(value));
      tint = facts.y < 0.0 ? look : mix(look, value > 0.0 ? vec3(1.0, 0.68, 0.44) : vec3(0.45, 0.74, 1.0), 0.78 + 0.22 * live);
      float t = step2(seed);
      big = mix(dot(size, before), dot(size, after), t) * (1.0 + max(live, 0.0) * 0.45) * sizing;
      vec3 held = bend(mat3(one, two, three), seed) + vec3(0.0, sin(time * 0.5 + seed * 6.28) * 0.2, 0.0);
      vec4 seen = view * vec4(held, 1.0);
      far = length(seen.xyz); way = normalize(held - eye);
      seen.xy += at * big * grow * (1.0 + strong * 0.12 * sin(time * 5.0) * step(1.5, grow));
      seen.z += big * step(grow, 1.5) * 0.9;
      gl_Position = big < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : lens * seen;
    }`,
    `in vec2 at; in vec3 tint, way; in float far, seed, strong, live, big; uniform float grow; out vec4 color;
    void main() {
      float r = length(at), turn = atan(at.y, at.x), glow = live < 0.0 ? 0.5 : 0.25 + live * 0.75;
      glow *= 1.0 + busy * (0.5 + 0.5 * sin(flow * 4.0 + seed * 20.0));
      if (grow > 1.5) { color = vec4(lit(tint * glowing * (exp(-r * r * 9.0) * glow + strong * exp(-r * r * 5.0) * 0.6) * fall(0.7, 1.1, r) * clear(far) * mix(0.35, 1.0, smoothstep(6.0, 30.0, far))), 0.0); return; }
      r *= 1.0 + 0.05 * sin(turn * 3.0 + seed * 20.0 + time * 0.7) + 0.03 * sin(turn * 7.0 - seed * 9.0);
      if (r > 1.0) discard;
      float front = sqrt(max(1.0 - r * r, 0.0)), rim = pow(max(1.0 - front, 0.0001), 1.7);
      float grain = 0.5 + 0.5 * sin(at.x * 11.0 + seed * 40.0 + sin(at.y * 9.0 + time * 0.3) * 2.0) * sin(at.y * 13.0 - seed * 30.0);
      vec3 cell = mix(sea(way, eye.y), tint, 0.3), body = cell * (0.55 + 0.3 * grain) + tint * (rim + 0.16 * max(at.y, 0.0));
      vec2 heart = at - vec2(0.1, 0.08) - 0.04 * vec2(sin(time * 0.6 + seed * 9.0), cos(time * 0.5 + seed * 5.0));
      float core = fall(0.3, 0.36, length(heart) * (1.0 + 0.04 * sin(turn * 5.0 + time)));
      body = mix(body, mix(tint, vec3(1.0), 0.35 + 0.4 * fall(0.0, 0.3, length(heart - 0.07))), core * 0.85) + tint * exp(-dot(heart, heart) * 7.0) * (glow * 0.7 + 0.12 * sin(time * 1.7 + seed * 12.0));
      color = vec4(lit(mix(sea(way, eye.y), body, clear(far))), fall(1.0 - clamp(fwidth(r) * 2.0, 0.001, 0.5), 1.0, r));
    }`,
  ],
  axon: [
    `layout(location = 0) in vec3 one; layout(location = 1) in vec3 oneNext; layout(location = 2) in vec3 two; layout(location = 3) in vec3 twoNext; layout(location = 4) in vec3 three; layout(location = 5) in vec3 threeNext;
    layout(location = 6) in vec4 kind; layout(location = 7) in vec4 more; layout(location = 8) in vec3 shown; layout(location = 9) in vec2 late;
    uniform sampler2D links; uniform float focus; out float across, along, seed, strong, far, seen, hot; out vec2 live;
    void main() {
      float t = mix(dot(shown, before), dot(shown, after), smoothstep(0.35, 0.65, turning));
      vec3 a = (view * vec4(bend(mat3(one, two, three), late.x), 1.0)).xyz, b = (view * vec4(bend(mat3(oneNext, twoNext, threeNext), late.y), 1.0)).xyz;
      far = length(a); across = kind.x; along = kind.y; seed = kind.z; strong = kind.w; live = more.y < 0.0 ? vec2(0.0, -1.0) : texelFetch(links, ivec2(int(more.y), 0), 0).rg;
      hot = aimed >= 0 && (int(more.z) == aimed || int(more.w) == aimed) ? 1.0 : 0.0;
      seen = mix(t * (1.0 - focus * 0.6), 1.0, hot * step(0.01, t));
      float wide = more.x * (live.y < 0.0 ? 1.0 : 0.5 + abs(live.x) * 1.1) * (1.0 + hot * 0.6);
      vec3 beside = cross(b - a, a); float reach = length(beside);
      a += (reach > 1e-9 ? beside / reach : vec3(1.0, 0.0, 0.0)) * across * max(wide, far * 0.0009);
      gl_Position = t < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : lens * vec4(a, 1.0);
    }`,
    `in float across, along, seed, strong, far, seen, hot; in vec2 live; out vec4 color;
    void main() {
      float soft = 1.0 - across * across, run = fract(flow * (0.10 + seed * 0.12) + seed * 7.0) * 1.5 - 0.25, spark = bell((along - run) * (live.y < 0.0 ? 26.0 : 14.0));
      vec3 cable = mix(vec3(0.16, 0.34, 0.72), vec3(0.42, 0.72, 1.0), strong) * (0.32 + 0.4 * strong), light = mix(vec3(0.75, 0.88, 1.0), vec3(1.0, 0.72, 0.46), strong) * 1.6;
      if (live.y >= 0.0) {
        vec3 hue = live.x > 0.0 ? vec3(1.0, 0.62, 0.36) : vec3(0.36, 0.66, 1.0);
        cable = hue * (0.05 + min(0.6, abs(live.x) * 0.24 + live.y * 0.36)); light = mix(hue, vec3(1.0), 0.35) * min(1.5, live.y * 2.2);
      }
      cable += hot * vec3(1.0, 0.72, 0.5) * 0.7;
      color = vec4(lit((cable * (1.0 + busy * 0.6) + light * spark * (1.0 + busy)) * linking * soft * seen * clear(far) * smoothstep(0.5, 9.0, far)), 0.0);
    }`,
  ],
  floor: [
    `uniform float level, reach; out vec3 spot; void main() { spot = vec3((vec2(gl_VertexID % 2, gl_VertexID / 2) * 2.0 - 1.0) * reach, level).xzy; gl_Position = lens * view * vec4(spot, 1.0); }`,
    `in vec3 spot; uniform float reach, amount, dotted; out vec4 color;
    void main() {
      float r = length(spot.xz), far = length(spot - eye), thin = fwidth(r) * 1.2;
      vec2 cell = abs(fract(spot.xz / 4.0) - 0.5) * 4.0, edge = fwidth(spot.xz);
      float ring = fall(0.0, thin + 0.05, abs(fract(r / 12.0 - 0.5) - 0.5) * 12.0) * 0.35, dots = fall(0.05, 0.16 + edge.x, length(cell)) * 0.7 * dotted;
      float shown = (r < 9.0 ? 0.0 : ring + dots) * fall(reach * 0.75, reach * 0.95, r) + fall(0.0, 0.5, abs(r - 9.0)) * 0.9 * dotted;
      color = vec4(lit(vec3(0.3, 0.55, 0.95) * shown * clear(far) * 0.75 * amount), 0.0);
    }`,
  ],
  drift: [
    `layout(location = 0) in vec3 spot; uniform float dense; out float far;
    void main() {
      vec3 p = mod(spot * 60.0 + vec3(sin(time * 0.2 + spot.y * 40.0), time * 0.35, cos(time * 0.17 + spot.x * 40.0)) - eye, 60.0) - 30.0;
      far = length(p); gl_Position = lens * view * vec4(p + eye, 1.0); gl_PointSize = clamp(34.0 * dense / max(far, 0.1), 1.0, 9.0 * dense);
    }`,
    `in float far; out vec4 color; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; color = vec4(vec3(0.6, 0.8, 1.0) * fall(0.0, 1.0, r) * 0.42 * fall(12.0, 30.0, far) * smoothstep(0.4, 2.0, far), 0.0); }`,
  ],
};

function randomFrom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  size = (v) => Math.hypot(...v),
  limit = (value, low, high) => Math.max(low, Math.min(high, value));
const plus = (a, b) => a.map((value, k) => value + b[k]);
const ball = (i, count, r) => {
  const y = count < 2 ? 0 : 1 - (2 * i) / (count - 1),
    flat = Math.sqrt(1 - y * y),
    turn = i * 2.39996;
  return [Math.cos(turn) * flat * r, y * r, Math.sin(turn) * flat * r];
};
const wheel = (i, count, r) => {
  const turn = (i / count) * 6.2832 + 0.4;
  return [0, Math.sin(turn) * r, Math.cos(turn) * r * 0.82];
};

// Every neuron has a place in each shape: [sea, network, space].
export function grow(groups, relations) {
  const random = randomFrom(11),
    named = [],
    hearts = [],
    units = [],
    dust = [],
    axons = [];
  const join = (from, to, facts) => axons.push({ from, to, strong: 0, bend: 0.16, shown: [1, 0, 0], ...facts });
  const known = groups.filter((group) => SIDES[group.title] && group.items.length);
  known.forEach(({ title, items }) => {
    const orbit = ORBITS.indexOf(title),
      away = 24 + orbit * 12,
      turn = orbit * 2.39996 + 0.6,
      planet = plus(CENTER, [Math.cos(turn) * away, Math.sin(orbit * 1.7) * 5, Math.sin(turn) * away]),
      side = plus(CENTER, [...SIDES[title], 0]);
    const depth = LEVELS.findIndex((level) => level.groups.includes(title)),
      heart = {
        title,
        group: title,
        hub: true,
        depth,
        at: [[0, -GAP * depth + 24, 0], side, planet],
        big: [0, 1.7, 2.6],
        tint: TINTS[title],
        seed: random(),
      };
    hearts.push(heart);
    items.forEach((item, i) => {
      const broken = title === "Services" && !["running", "app", undefined, ""].includes(item.state);
      const node = {
        item,
        group: title,
        depth,
        at: [
          null,
          plus(side, wheel(i, items.length, limit(items.length * 0.95, 7, 17))),
          plus(planet, ball(i, items.length, 4.4 + Math.sqrt(items.length) * 0.9)),
        ],
        big: [1.5, 1.15, 0.85],
        tint: broken ? TINTS.down : TINTS[title],
        seed: random(),
      };
      named.push(node);
      join(node, heart, { strong: 0.45, bend: 0.1, shown: [0, 1, 1] });
    });
  });
  LEVELS.forEach((level, depth) => {
    const mine = named.filter((node) => node.depth === depth);
    mine.forEach((node, i) => {
      const turn = i * 2.39996 + depth,
        r = 17 + 40 * Math.sqrt((i + 0.4) / mine.length);
      node.at[0] = [Math.cos(turn) * r, -GAP * depth + 4 + random() * 9, Math.sin(turn) * r];
    });
    for (let i = 0; i < 95; i++) {
      const turn = random() * 6.2832,
        r = 12 + 64 * Math.sqrt(random()),
        far = 95 + random() * 60,
        up = random() * 2 - 1,
        flat = Math.sqrt(1 - up * up),
        big = 0.22 + random() * 0.4,
        shell = plus(CENTER, [Math.cos(turn) * flat * far, up * far * 0.7, Math.sin(turn) * flat * far]);
      dust.push({
        at: [[Math.cos(turn) * r, -GAP * depth + 1.5 + random() * 30, Math.sin(turn) * r], shell, shell],
        big: [big, big * 0.55, big * 0.55],
        tint: [0.3, 0.5, 0.95],
        seed: random(),
        depth,
      });
    }
  });

  // The network in the middle is the one that learns.
  const total = LAYERS.reduce((a, b) => a + b, 0),
    layers = LAYERS.map((many, layer) =>
      Array.from({ length: many }, (_, i) => {
        const place = wheel(i + layer * 0.17, many, many < 5 ? 8 : 9 + many * 1.1),
          node = {
            at: [
              [(layer - 2.5) * 10, -GAP * 2 + 19 + place[1] * 0.56, place[2] * 0.56],
              plus(CENTER, [(layer - 2.5) * 14, place[1], place[2]]),
              plus(CENTER, ball(units.length, total, 9)),
            ],
            big: [0.75, 1.55, 0.95],
            tint: [0.45, 0.68, 0.95],
            seed: random(),
            depth: 2,
            unit: units.length,
          };
        units.push(node);
        return node;
      }),
    );
  let link = 0;
  layers
    .slice(1)
    .forEach((layer, l) =>
      layer.forEach((to) =>
        layers[l].forEach((from) => join(from, to, { link: link++, bend: 0.02, shown: [1, 1, 0.45] })),
      ),
    );
  const heart = (title) => hearts.find((node) => node.title === title),
    left = ["Projects", "Services", "Tools"].map(heart).filter(Boolean),
    right = ["AI", "Sites", "Apps"].map(heart).filter(Boolean);
  for (const [hub, others] of [
    [left.at(-1), left.slice(0, -1)],
    [right[0], right.slice(1)],
  ])
    others.forEach((from) => join(from, hub, { strong: 1, bend: 0.05, shown: [0, 1, 0] }));
  if (left.length) layers[0].forEach((to) => join(left.at(-1), to, { strong: 0.8, bend: 0.08, shown: [0, 1, 0] }));
  if (right.length)
    layers.at(-1).forEach((from) => join(from, right[0], { strong: 0.8, bend: 0.08, shown: [0, 1, 0] }));
  hearts.forEach((from, i) => {
    for (let k = 0; k < 4; k++)
      join(units[(i * 11 + k * 5) % total], from, { strong: 0.5, bend: 0.12, shown: [0, 0, 1] });
  });
  for (const [a, b] of relations) {
    const from = named.find((node) => node.item === a),
      to = named.find((node) => node.item === b);
    if (from && to) join(from, to, { strong: 0.6, bend: 0.18, shown: [0, 0.14, 0.3] });
  }

  const swimmers = [...named, ...units, ...dust],
    joined = new Set();
  swimmers.forEach((from, i) => {
    if (from.unit === undefined) {
      const near = swimmers
        .map((to, k) => [k === i ? 1e9 : size(minus(to.at[0], from.at[0])), k])
        .sort((a, b) => a[0] - b[0])
        .slice(0, from.item ? 4 : 2);
      for (const [far, k] of near) {
        const key = i < k ? `${i},${k}` : `${k},${i}`,
          to = swimmers[k];
        if (far < 34 && !joined.has(key)) {
          joined.add(key);
          join(from, to, { strong: from.item && to.item ? 0.9 : from.item ? 0.35 : 0 });
        }
      }
    }
  });
  const all = [...named, ...hearts, ...units, ...dust];
  all.forEach((node, id) => {
    node.id = id;
  });
  for (const from of all) {
    const arms = from.item || from.hub ? 9 : from.unit === undefined ? 3 : 5;
    for (let arm = 0; arm < arms; arm++) {
      const reach = 2.2 + random() * 2.6,
        a = random() * 6.2832,
        b = Math.acos(2 * random() - 1),
        way = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
      axons.push({
        from,
        to: {
          at: from.at.map((spot, k) => spot.map((value, n) => value + way[n] * reach * from.big[k])),
          big: [0, 0, 0],
          seed: from.seed,
          id: -1,
        },
        strong: 0.1,
        bend: 0.22,
        arm: true,
        shown: from.hub ? [0, 1, 1] : [1, 1, 1],
      });
    }
  }
  return { named, hearts, units, all, axons, links: link, random };
}

function cables(axons, random) {
  const points = [],
    order = [],
    WIDE = 32;
  for (const { from, to, strong, bend, arm, shown, link = -1 } of axons) {
    const seed = random(),
      middles = SHAPES.map((_, k) => {
        const long = size(minus(to.at[k], from.at[k]));
        return from.at[k].map((value, n) => (value + to.at[k][n]) / 2 + (random() - 0.5) * long * bend * 2);
      });
    const on = (k, t) =>
        from.at[k].map((value, n) => (1 - t) ** 2 * value + 2 * t * (1 - t) * middles[k][n] + t * t * to.at[k][n]),
      first = points.length / WIDE,
      big = Math.max(...from.big),
      other = Math.max(...to.big);
    for (let i = 0; i <= PARTS; i++) {
      const t = i / PARTS,
        next = t + 0.02,
        root = Math.max(big * (1 - t) ** 5, other * t ** 5),
        wide = arm ? big * 0.16 * (1 - t) ** 1.3 + 0.008 : link >= 0 ? 0.1 : 0.035 + strong * 0.03 + root * 0.3,
        late = (at) => from.seed + (to.seed - from.seed) * at;
      const spots = SHAPES.flatMap((_, k) => [...on(k, t), ...on(k, next)]);
      for (const side of [-1, 1])
        points.push(
          ...spots,
          side,
          arm ? -9 : t,
          seed,
          strong,
          wide,
          link,
          from.id,
          to.id,
          ...shown,
          late(t),
          late(next),
          0,
        );
      if (i < PARTS) {
        const k = first + i * 2;
        order.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
  }
  return { points: new Float32Array(points), order: new Uint32Array(order) };
}

export function createDrawing(canvas) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
  if (!gl) return null;
  const parts = {};
  let count = 0,
    somas = 0,
    kept = [];
  const broken = new Set();
  let told = 0;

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

  function buffer(data, sizes, stride, divisor = 0) {
    const shape = gl.createVertexArray(),
      held = gl.createBuffer();
    gl.bindVertexArray(shape);
    gl.bindBuffer(gl.ARRAY_BUFFER, held);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    sizes.reduce((offset, many, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, many, gl.FLOAT, false, stride * 4, offset);
      gl.vertexAttribDivisor(i, divisor);
      return offset + many * 4;
    }, 0);
    return { shape, held };
  }

  function picture(unit, width) {
    const made = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RG32F, width, 1);
    return { made, unit, data: new Float32Array(width * 2), width };
  }

  function fill(table) {
    gl.activeTexture(gl.TEXTURE0 + table.unit);
    gl.bindTexture(gl.TEXTURE_2D, table.made);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, table.width, 1, gl.RG, gl.FLOAT, table.data);
  }

  for (const [name, text] of Object.entries(PROGRAMS)) parts[name] = program(text);
  parts.empty = gl.createVertexArray();
  parts.motes = buffer(new Float32Array(Array.from({ length: MOTES * 3 }, Math.random)), [3], 3).shape;

  function load(world) {
    for (const { shape, held } of kept) {
      gl.deleteVertexArray(shape);
      gl.deleteBuffer(held);
    }
    if (parts.order) gl.deleteBuffer(parts.order);
    const { points, order } = cables(world.axons, world.random);
    const nodes = buffer(
      new Float32Array(
        world.all.flatMap((node) => [...node.at.flat(), ...node.big, ...node.tint, node.seed, node.unit ?? -1]),
      ),
      [3, 3, 3, 3, 3, 2],
      17,
      1,
    );
    const lines = buffer(points, [3, 3, 3, 3, 3, 3, 4, 4, 3, 2], 32);
    parts.order = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, parts.order);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    kept = [nodes, lines];
    count = order.length;
    somas = world.all.length;
    if (!parts.units) {
      parts.units = picture(0, world.units.length);
      parts.links = picture(1, world.links);
      fill(parts.units);
      fill(parts.links);
    }
  }

  // The values and weights of the learning network, so the cables and neurons show them.
  function feed(net) {
    let unit = 0,
      link = 0;
    for (const layer of net.values) for (const value of layer) parts.units.data[unit++ * 2] = value;
    net.weights.forEach((layer, l) =>
      layer.forEach((row) =>
        row.forEach((weight, i) => {
          parts.links.data[link * 2] = weight;
          parts.links.data[link++ * 2 + 1] = Math.abs(weight * net.values[l][i]);
        }),
      ),
    );
    fill(parts.units);
    fill(parts.links);
  }

  // The layers of the picture, from back to front. A layer that this graphics card draws wrong can be left out.
  function paint(
    {
      now,
      flow,
      eye,
      view,
      lens,
      before,
      after,
      turning,
      aimed,
      focus,
      busy,
      dense,
      w,
      h,
      glow = 1,
      link = 1,
      big = 1,
      light = false,
    },
    skip = broken,
  ) {
    if (canvas.width !== Math.round(w * dense) || canvas.height !== Math.round(h * dense)) {
      canvas.width = Math.round(w * dense);
      canvas.height = Math.round(h * dense);
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    const use = (name, extra = {}) => {
      const { made, at } = parts[name];
      gl.useProgram(made);
      gl.uniformMatrix4fv(at("view"), false, view);
      gl.uniformMatrix4fv(at("lens"), false, lens);
      gl.uniform3fv(at("eye"), eye);
      gl.uniform3fv(at("before"), before);
      gl.uniform3fv(at("after"), after);
      gl.uniform1i(at("aimed"), aimed);
      gl.uniform1i(at("units"), 0);
      gl.uniform1i(at("links"), 1);
      for (const [key, value] of Object.entries({
        time: now / 1000,
        flow,
        turning,
        busy,
        glowing: glow,
        linking: link,
        sizing: big,
        ...extra,
      }))
        gl.uniform1f(at(key), value);
    };
    const wet = before[0] + (after[0] - before[0]) * turning,
      orbits = before[2] + (after[2] - before[2]) * turning;
    gl.depthMask(true);
    gl.clearColor(0.02, 0.05, 0.16, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    if (!skip.has("water")) {
      gl.bindVertexArray(parts.empty);
      use("water");
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.enable(gl.DEPTH_TEST);
    if (!skip.has("neurons")) {
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      gl.bindVertexArray(kept[0].shape);
      use("soma", { grow: 1 });
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, somas);
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    }
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    if (!skip.has("cables")) {
      gl.bindVertexArray(kept[1].shape);
      use("axon", { focus });
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
    }
    if (!skip.has("floor")) {
      gl.bindVertexArray(parts.empty);
      if (wet > 0.01)
        LEVELS.forEach((_, i) => {
          use("floor", { level: -GAP * i, reach: 80, amount: wet, dotted: 1 });
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        });
      if (orbits > 0.01) {
        use("floor", { level: CENTER[1], reach: 105, amount: orbits, dotted: 0 });
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }
    if (!skip.has("glow")) {
      gl.bindVertexArray(kept[0].shape);
      use("soma", { grow: 4.5 });
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, somas);
    }
    if (!light && !skip.has("dust")) {
      gl.bindVertexArray(parts.motes);
      use("drift", { dense });
      gl.drawArrays(gl.POINTS, 0, MOTES);
    }
    gl.bindVertexArray(null);
  }

  // The background is never pure black, so five black points mean that a layer went wrong.
  function isBlack() {
    const point = new Uint8Array(4),
      w = canvas.width,
      h = canvas.height;
    return [
      [0.5, 0.5],
      [0.2, 0.3],
      [0.8, 0.3],
      [0.2, 0.7],
      [0.8, 0.7],
    ].every(([x, y]) => {
      gl.readPixels(Math.floor(w * x), Math.floor(h * y), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, point);
      return point[0] + point[1] + point[2] === 0;
    });
  }

  // Finds the layer that turns the picture black and leaves it out. Returns what happened, or nothing when all is well.
  function check(scene) {
    if (gl.isContextLost()) return "";
    const fault = gl.getError();
    if (!isBlack()) return fault && !told++ ? `error ${fault}` : "";
    const left = new Set(LAYERS_DRAWN);
    for (const layer of LAYERS_DRAWN) {
      left.delete(layer);
      paint(scene, new Set([...left, ...broken]));
      if (isBlack()) {
        broken.add(layer);
        return `the layer "${layer}" came out black${fault ? `, error ${fault}` : ""}, so it is left out`;
      }
    }
    return "";
  }

  return {
    load,
    feed,
    paint,
    check,
    ready: () => kept.length > 0 && !gl.isContextLost(),
    about: () => {
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      return gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    },
  };
}

// Where a neuron is at this moment, the same sum the graphics card does.
export function placeOf(node, { before, after, turning }) {
  const share = limit(turning * 1.7 - node.seed * 0.7, 0, 1),
    t = share * share * (3 - 2 * share),
    lift = Math.sin(t * Math.PI) * (node.seed - 0.5) * 26,
    mix = (weights, k) => weights.reduce((sum, weight, shape) => sum + weight * node.at[shape][k], 0);
  return [0, 1, 2].map((k) => mix(before, k) + (mix(after, k) - mix(before, k)) * t + (k === 1 ? lift : 0));
}
