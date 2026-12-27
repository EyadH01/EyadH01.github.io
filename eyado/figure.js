// Eyado's body: one cloud of particles that takes the shape of a person, a whole body, a core of rings, or a cloud.
(() => {
  const canvas = document.getElementById("orb");
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
    powerPreference: "high-performance",
  });
  let push = 0;
  const orb = (window.orb = {
    mode: "idle",
    level: 0,
    voice: null,
    room: 0,
    size: 1,
    light: null,
    checking: false,
    look: { x: 0, y: 0 },
    side: 0,
    shape: "human",
    onMade: null,
    kick(amount) {
      push = Math.min(1, push + amount);
    },
    become() {},
    scan() {},
  });
  if (!gl) {
    orb.trouble = "no WebGL";
    return;
  }
  const COUNT = 196000,
    PART = { skin: 122000, face: 24000, core: 6000, strand: 5000, land: 48000 };
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SKIN = 0,
    CORE = 1,
    STRAND = 2,
    DUST = 4,
    RING = 5,
    FACE = 6,
    LAND = 7,
    FLOW = 8,
    GLOW = 9;

  // Solid shapes. Each gives the distance from a point to its surface.
  const ball = (x, y, z, r) => (p) => Math.hypot(p[0] - x, p[1] - y, p[2] - z) - r;
  const egg = (x, y, z, a, b, c) => (p) => {
    const u = (p[0] - x) / a,
      v = (p[1] - y) / b,
      w = (p[2] - z) / c,
      k = Math.hypot(u, v, w);
    return (k * (k - 1)) / (Math.hypot(u / a, v / b, w / c) || 1);
  };
  const limb = (a, b, r, s = r) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      long = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
    return (p) => {
      const u = [p[0] - a[0], p[1] - a[1], p[2] - a[2]],
        t = Math.max(0, Math.min(1, (u[0] * d[0] + u[1] * d[1] + u[2] * d[2]) / long));
      return Math.hypot(u[0] - d[0] * t, u[1] - d[1] * t, u[2] - d[2] * t) - (r + (s - r) * t);
    };
  };
  const both = (make) => [make(-1), make(1)];
  // Joins the shapes softly, the way muscles join. A shape with "cut" is pressed in instead of added.
  const join = (parts) => (p) => {
    let d = 9;
    for (const { of, soft, cut } of parts) {
      const e = of(p);
      if (cut) {
        const h = Math.max(0, soft - Math.abs(d + e)) / soft;
        d = Math.max(d, -e) + (h * h * soft) / 4;
      } else {
        const h = Math.max(0, soft - Math.abs(d - e)) / soft;
        d = Math.min(d, e) - (h * h * soft) / 4;
      }
    }
    return d;
  };
  const add = (of, soft = 0.1) => ({ of, soft }),
    press = (of, soft = 0.06) => ({ of, soft, cut: true });
  // A smooth head without features. The face itself is made of light, further down.
  const HEAD = [
    add(egg(0, 0.72, -0.07, 0.37, 0.43, 0.45)),
    add(egg(0, 0.47, 0.04, 0.29, 0.43, 0.345), 0.14),
    add(ball(0, 0.135, 0.2, 0.1), 0.18),
    ...both((s) => add(limb([s * 0.2, 0.3, 0.02], [s * 0.05, 0.13, 0.2], 0.085), 0.14)),
    add(limb([0, 0.6, 0.33], [0, 0.45, 0.36], 0.035, 0.05), 0.12),
    ...both((s) => add(egg(s * 0.372, 0.55, -0.05, 0.03, 0.095, 0.06), 0.03)),
  ];
  const BUST = join([
    ...HEAD,
    add(limb([0, 0.2, -0.1], [0, -0.4, -0.12], 0.175, 0.2), 0.12),
    ...both((s) => add(limb([s * 0.08, 0.02, -0.14], [s * 0.62, -0.5, -0.14], 0.09, 0.14), 0.26)),
    ...both((s) => add(limb([s * 0.12, -0.42, -0.08], [s * 0.9, -0.86, -0.12], 0.15, 0.24), 0.26)),
    add(egg(0, -0.98, -0.08, 0.7, 0.52, 0.34), 0.2),
    ...both((s) => add(egg(s * 0.3, -0.86, 0.08, 0.3, 0.2, 0.17), 0.14)),
    ...both((s) => add(limb([s * 0.92, -0.9, -0.12], [s * 1.2, -2.1, -0.1], 0.24, 0.3), 0.3)),
  ]);

  // The whole body, 1.8 high, feet at -0.95. The head is the same head, made small.
  const tiny = 0.245,
    high = 0.585;
  const HEAD_SMALL = join(HEAD),
    small = (p) => HEAD_SMALL([p[0] / tiny, (p[1] - high) / tiny, p[2] / tiny]) * tiny;
  const ARM = (s) => [
    [[s * 0.19, 0.44, -0.02], [s * 0.285, 0.17, -0.03], 0.05, 0.04],
    [[s * 0.285, 0.17, -0.03], [s * 0.345, -0.07, 0.04], 0.04, 0.026],
    [[s * 0.35, -0.09, 0.045], [s * 0.365, -0.175, 0.065], 0.031, 0.024],
  ];
  const LEG = (s) => [
    [[s * 0.085, -0.03, 0], [s * 0.1, -0.46, 0.012], 0.086, 0.052],
    [[s * 0.1, -0.46, 0.012], [s * 0.112, -0.87, -0.02], 0.054, 0.03],
    [[s * 0.112, -0.9, -0.03], [s * 0.132, -0.922, 0.095], 0.036, 0.026],
  ];
  const LIMBS = [...both(ARM), ...both(LEG)].flat();
  const BODY = join([
    { of: small, soft: 0.02 },
    add(limb([0, 0.64, -0.025], [0, 0.49, -0.03], 0.05), 0.05),
    ...both((s) => add(limb([s * 0.02, 0.53, -0.03], [s * 0.18, 0.455, -0.03], 0.035, 0.055), 0.07)),
    add(egg(0, 0.33, -0.01, 0.165, 0.18, 0.1), 0.08),
    ...both((s) => add(egg(s * 0.075, 0.375, 0.055, 0.08, 0.055, 0.045), 0.04)),
    add(egg(0, 0.13, -0.005, 0.12, 0.16, 0.08), 0.08),
    add(egg(0, 0, -0.01, 0.148, 0.1, 0.095), 0.08),
    ...LIMBS.map(([a, b, r, s]) => add(limb(a, b, r, s), 0.035)),
  ]);

  const slope = (of, p) => {
    const e = 0.004,
      n = [0, 1, 2].map((i) => {
        const a = [...p],
          b = [...p];
        a[i] += e;
        b[i] -= e;
        return of(a) - of(b);
      }),
      k = Math.hypot(...n) || 1;
    return n.map((v) => v / k);
  };
  // Walks from the axis outwards until it leaves the solid.
  function edge(of, from, way, far) {
    let inside = 0,
      outside = far;
    if (of(from) > 0) return null;
    for (let t = far / 14; t < far; t += far / 14) {
      if (of([from[0] + way[0] * t, from[1] + way[1] * t, from[2] + way[2] * t]) > 0) {
        outside = t;
        break;
      }
      inside = t;
    }
    for (let i = 0; i < 9; i++) {
      const t = (inside + outside) / 2;
      if (of([from[0] + way[0] * t, from[1] + way[1] * t, from[2] + way[2] * t]) > 0) outside = t;
      else inside = t;
    }
    return [from[0] + way[0] * inside, from[1] + way[1] * inside, from[2] + way[2] * inside];
  }
  // Rings of points around an axis. The surface is measured on a grid, and the particles sit between its points.
  function rings(of, a, b, lines, far, steps = 96) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      k = Math.hypot(...d),
      up = d.map((v) => v / k),
      side = Math.abs(up[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const u = [up[1] * side[2] - up[2] * side[1], up[2] * side[0] - up[0] * side[2], up[0] * side[1] - up[1] * side[0]],
      m = Math.hypot(...u),
      x = u.map((v) => v / m),
      y = [up[1] * x[2] - up[2] * x[1], up[2] * x[0] - up[0] * x[2], up[0] * x[1] - up[1] * x[0]],
      found = [];
    for (let i = 0; i < lines; i++) {
      const t = (i + 0.5) / lines,
        from = [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t],
        ring = [];
      for (let j = 0; j < steps; j++) {
        const g = (j / steps) * 6.28318,
          way = x.map((v, n) => v * Math.cos(g) + y[n] * Math.sin(g)),
          p = edge(of, from, way, far);
        ring.push(p && { p, n: slope(of, p) });
      }
      let long = 0;
      for (let j = 0; j < steps; j++) {
        const p = ring[j],
          q = ring[(j + 1) % steps];
        ring[j] && (ring[j].long = p && q ? Math.hypot(p.p[0] - q.p[0], p.p[1] - q.p[1], p.p[2] - q.p[2]) : 0);
        long += p?.long || 0;
      }
      found.push({ ring, long });
    }
    return found;
  }
  // The chest: arcs around each side that rise into the neck, laid on the surface from the front and from behind.
  function chest() {
    const found = [];
    for (const s of [-1, 1])
      for (let line = 0; line < 33; line++) {
        const radius = 0.09 + line * 0.0385,
          ring = [],
          steps = 150;
        for (let j = 0; j < steps; j++) {
          const g = -0.5 + (j / (steps - 1)) * 4.15,
            x = s * (0.66 + Math.cos(g) * radius * 1.02),
            y = -1.36 + Math.sin(g) * radius * 1.12,
            p = x * s < 0.004 || y > -0.13 ? null : edge(BUST, [x, y, -0.1], [0, 0, 1], 0.8);
          ring.push(p && { p, n: slope(BUST, p) });
        }
        let long = 0;
        ring.forEach((p, j) => {
          const q = ring[j + 1];
          if (p) {
            p.long = q ? Math.hypot(p.p[0] - q.p[0], p.p[1] - q.p[1], p.p[2] - q.p[2]) : 0;
            long += p.long;
          }
        });
        found.push({ ring, long: long * 0.8 });
      }
    // The outline of the shoulders: thin at the skin, and spraying off it.
    for (const s of [-1, 1])
      for (let line = 0; line < 16; line++) {
        const ring = [],
          steps = 130,
          off = Math.pow(line / 15, 2.2) * 0.07;
        for (let j = 0; j < steps; j++) {
          const y0 = -0.03 - (j / (steps - 1)) * 1.4,
            p = edge(BUST, [0, y0, -0.1], [s, 0, 0], 1.7);
          ring.push(
            p && {
              p: [p[0] + s * off, p[1] + off * 0.6, p[2] + (Math.random() - 0.5) * 0.04],
              n: [s, 0.3, 0.12 + off * 3],
            },
          );
        }
        let long = 0;
        ring.forEach((p, j) => {
          const q = ring[j + 1],
            d = p && q ? Math.hypot(p.p[0] - q.p[0], p.p[1] - q.p[1]) : 0;
          if (p) {
            p.long = d < 0.12 ? d : 0;
            long += p.long * (1 - line / 24) * 1.3;
          }
        });
        found.push({ ring, long });
      }
    return found;
  }
  function scatter(sets, count, write) {
    const all = sets.flat().filter((set) => set.long > 0),
      total = all.reduce((sum, set) => sum + set.long, 0);
    let made = 0;
    all.forEach((set, index) => {
      const many = index === all.length - 1 ? count - made : Math.round((set.long / total) * count);
      let j = 0,
        walked = 0;
      for (let i = 0; i < many && made < count; i++) {
        const goal = ((i + Math.random() * 0.4) / many) * set.long;
        while (j < set.ring.length - 1 && walked + (set.ring[j]?.long || 0) < goal) {
          walked += set.ring[j]?.long || 0;
          j += 1;
        }
        const p = set.ring[j],
          q = set.ring[(j + 1) % set.ring.length],
          t = p?.long ? Math.min(1, (goal - walked) / p.long) : 0;
        if (!p || !q) continue;
        write(
          made,
          p.p.map((v, n) => v + (q.p[n] - v) * t),
          p.n,
        );
        made += 1;
      }
    });
    return made;
  }

  // One shape: place and kind, then direction and a value of its own (how much the jaw moves it, how fast it turns).
  const SCALE = { human: 1, body: 1.36, agent: 1, cloud: 1 };
  // Mountains of light on both sides. The height is a sum of folded waves, so it has sharp ridges.
  const fold = (x) => 1 - Math.abs(2 * (x - Math.floor(x + 0.5)));
  const height = (x, z) => {
    let h = 0,
      a = 0.5,
      f = 0.62;
    for (let k = 0; k < 5; k++) {
      h +=
        a *
        Math.pow(
          fold(x * f + 0.31 * k + 0.4 * Math.sin(z * f * 1.7 + k * 2)) * 0.62 +
            fold(z * f * 0.9 + 0.17 * k + x * f * 0.35) * 0.38,
          1.6,
        );
      a *= 0.5;
      f *= 2.03;
    }
    return h;
  };
  const land = (x, z) => [x, -1.3 + height(x, z) * (0.72 + 0.34 * Math.min(2, Math.abs(x) - 0.6)) + 0.1 * -z, z];
  // Rivers of gold that run down from the ridges.
  function rivers(many) {
    const all = [];
    for (let k = 0; k < many; k++) {
      let x = (k % 2 ? 1 : -1) * (1.1 + Math.random() * 2),
        z = -1.9 + Math.random() * 0.7,
        path = [];
      for (let j = 0; j < 26; j++) {
        path.push([x, z]);
        let best = null;
        for (let g = 0; g < 7; g++) {
          const u = x + (Math.random() - 0.5) * 0.2,
            v = z + 0.015 + Math.random() * 0.075,
            h = height(u, v);
          if (!best || h < best[2]) best = [u, v, h];
        }
        [x, z] = best;
      }
      all.push(path);
    }
    return all;
  }
  function build(shape) {
    const data = new Float32Array(COUNT * 8),
      r = Math.random,
      bell = () => (r() + r() + r() - 1.5) / 1.5;
    const set = (i, p, kind, n, own) => {
      data.set([p[0], p[1], p[2], kind, n[0], n[1], n[2], own], i * 8);
    };
    let i = 0;
    if (shape === "cloud") {
      // A ball of silk. The shader folds it while it turns, and the folds become its bright edges.
      for (; i < PART.skin; i++) {
        if (i < 9000) {
          const g = r() * 6.28318;
          set(i, [Math.cos(g) * 1.02, Math.sin(g) * 1.02, 0], RING, [0, 0, 1], 0.12);
          continue;
        }
        const y = 1 - 2 * r(),
          g = r() * 6.28318,
          f = Math.sqrt(1 - y * y),
          shell = i % 3 ? 1 : 0.62;
        set(i, [Math.cos(g) * f * shell, y * shell, Math.sin(g) * f * shell], FLOW, [0, 0, 1], r());
      }
    } else if (shape === "agent") {
      const RINGS = [
        [0.42, 0.9, 5],
        [0.55, -0.5, 9],
        [0.62, 0.35, 3],
        [0.74, -0.22, 14],
        [0.86, 0.6, 4],
        [0.92, -0.3, 22],
        [1.04, 0.16, 6],
      ];
      for (; i < PART.skin; i++) {
        if (i < 22000) {
          const y = 1 - 2 * r(),
            a = (Math.round(r() * 16) / 16) * 6.283,
            line = r() < 0.55,
            h = line ? y : Math.round((y + 1) * 8) / 8 - 1,
            g = line ? a : r() * 6.283,
            f = Math.sqrt(Math.max(0, 1 - h * h));
          set(
            i,
            [Math.cos(g) * f * 0.33, h * 0.33, Math.sin(g) * f * 0.33],
            SKIN,
            [Math.cos(g) * f, h, Math.sin(g) * f],
            0,
          );
          continue;
        }
        const [radius, turn, parts] = RINGS[i % RINGS.length],
          part = Math.floor(r() * parts),
          open = 0.62 + 0.3 * Math.abs(Math.sin(part * 12.9 + radius * 40)),
          g = ((part + r() * open) / parts) * 6.283,
          thick = radius + (Math.round(r() * 3) / 3 - 0.5) * (i % 2 ? 0.05 : 0.02);
        set(i, [Math.cos(g) * thick, Math.sin(g) * thick, (r() - 0.5) * 0.02], RING, [0, 0, 1], turn);
      }
    } else {
      const sets =
        shape === "human"
          ? [rings(BUST, [0, 1.13, -0.05], [0, -0.16, -0.05], 52, 0.62, 168), chest()]
          : [
              rings(BODY, [0, 0.865, -0.015], [0, -0.09, -0.015], 86, 0.27, 100),
              ...LIMBS.map(([a, b]) =>
                rings(BODY, a, b, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 88), 0.12, 40),
              ),
            ];
      const k = SCALE[shape],
        front = (p) => {
          const x = shape === "human" ? p[0] : p[0] / tiny,
            y = shape === "human" ? p[1] : (p[1] - high) / tiny,
            z = shape === "human" ? p[2] : p[2] / tiny,
            out = Math.hypot(x / 0.3, (y - 0.45) / 0.39);
          return z > 0.05 ? Math.max(0, Math.min(1, (1.05 - out) / 0.35)) : 0;
        };
      i = scatter(sets, PART.skin - PART.face, (at, p, n) =>
        set(
          at,
          p.map((v) => v * k),
          SKIN,
          n,
          front(p),
        ),
      );
      for (; i < PART.skin - PART.face; i++) {
        const from = Math.floor(r() * i) * 8;
        data.copyWithin(i * 8, from, from + 8);
      }
    }
    const heart = { human: [0, -0.78, 0.2], body: [0, 0.37 * 1.36, 0.02] }[shape] || [0, 0, 0],
      mind = { human: [0, 0.8, -0.1, 0.25], body: [0, (high + 0.8 * tiny) * 1.36, -0.02, 0.075] }[shape] || [
        0, 0, 0, 0.2,
      ];
    if (shape === "cloud") {
      for (; i < COUNT; i++) {
        const y = 1 - 2 * r(),
          g = r() * 6.28318,
          f = Math.sqrt(1 - y * y),
          shell = 0.3 + 0.7 * r();
        set(i, [Math.cos(g) * f * shell, y * shell, Math.sin(g) * f * shell], FLOW, [0, 0, 1], r());
      }
      return data;
    }
    // Thoughts: small knots with threads between them, inside the head.
    const knots = Array.from({ length: 46 }, () => {
      let p;
      do p = [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1];
      while (Math.hypot(...p) > 1);
      return [mind[0] + p[0] * mind[3], mind[1] + p[1] * mind[3], mind[2] + p[2] * mind[3]];
    });
    for (const stop = i + PART.core; i < stop; i++) {
      const a = knots[Math.floor(r() * 46)],
        b = knots
          .filter((k) => k !== a)
          .sort(
            (k, l) =>
              Math.hypot(k[0] - a[0], k[1] - a[1], k[2] - a[2]) - Math.hypot(l[0] - a[0], l[1] - a[1], l[2] - a[2]),
          )[Math.floor(r() * 3)],
        t = r() < 0.22 ? Math.abs(bell()) * 0.06 : r();
      set(
        i,
        a.map((v, n) => v + (b[n] - v) * t + bell() * mind[3] * 0.022),
        CORE,
        [0, 0, 1],
        t,
      );
    }
    // A soft light behind the lines of the face.
    if (shape !== "agent")
      for (let k = 0; k < 260; k++) {
        const g = r() * 6.28318,
          out = Math.sqrt(r());
        set(
          i - 1 - k,
          shape === "body"
            ? [Math.cos(g) * out * 0.13 * tiny * 1.36, (0.45 * tiny + high) * 1.36, 0.1]
            : [Math.cos(g) * out * 0.13, 0.45 + Math.sin(g) * out * 0.17, 0.3],
          GLOW,
          [0, 0, 1],
          out,
        );
      }
    // The face: the lines of the head go on in warm light, and every word sends a wave through them.
    if (shape !== "agent") {
      const lines = 46,
        across = 60,
        grid = [];
      for (let line = 0; line < lines; line++)
        for (let step = 0; step <= across; step++)
          grid.push(
            edge(HEAD_SMALL, [(step / across - 0.5) * 0.6, 0.1 + (line / (lines - 1)) * 0.76, 0.02], [0, 0, 1], 0.6),
          );
      for (const stop = i + PART.face; i < stop; ) {
        const line = Math.floor(r() * lines),
          u = r() * across,
          k = Math.floor(u),
          a = grid[line * (across + 1) + k],
          b = grid[line * (across + 1) + Math.min(across, k + 1)];
        if (!a || !b) continue;
        const at = [0, 1, 2].map((n) => a[n] + (b[n] - a[n]) * (u - k)),
          out = Math.hypot(at[0] / 0.275, (at[1] - 0.45) / 0.37);
        if (out > 1 || r() > 1.15 - out * 0.8) continue;
        at[2] += 0.01;
        set(
          i,
          shape === "body" ? [at[0] * tiny * 1.36, (at[1] * tiny + high) * 1.36, at[2] * tiny * 1.36] : at,
          FACE,
          [0, 0, 1],
          out,
        );
        i += 1;
      }
    }
    // Two strands that carry the voice from the chest to the head.
    for (const stop = i + PART.strand; i < stop; i++) {
      const t = r(),
        way = i % 2 ? 3.1416 : 0,
        wide = (shape === "body" ? 0.022 : 0.085) * (1 + 0.5 * Math.sin(t * 3.1416)),
        g = t * 15 + way;
      if (shape === "agent") {
        const mark = (Math.round(t * 120) / 120) * 6.283,
          out = 1.13 + r() * (Math.round(t * 120) % 10 ? 0.02 : 0.05);
        set(i, [Math.cos(mark) * out, Math.sin(mark) * out, 0], RING, [0, 0, 1], 0.05);
        continue;
      }
      if (shape === "human") {
        // Branches of gold, like lightning, from the heart up to the jaw.
        const side = i % 2 ? 1 : -1,
          branch = Math.floor(r() * 5),
          jag = (k) =>
            Math.sin(k * 12.9898 + branch * 78.2 + side * 3.1) * 0.5 + Math.sin(k * 5.3 + branch * 11 + side) * 0.5,
          step = t * 9,
          k = Math.floor(step),
          mix = step - k;
        const root = branch < 2 ? 0 : 0.28 + 0.13 * branch,
          up = branch < 2 ? t : root + t * (0.3 + 0.05 * branch),
          wide = branch < 2 ? 0.02 + 0.13 * up : 0.02 + 0.13 * root + (branch % 2 ? 1 : -0.7) * t * 0.1,
          bend = (jag(k) * (1 - mix) + jag(k + 1) * mix) * 0.034;
        const x = side * wide * (branch === 1 ? 0.55 : 1) + bend,
          y = -0.74 + up * 0.8,
          on = edge(BUST, [x, y, -0.1], [0, 0, 1], 0.7);
        set(i, [x + bell() * 0.004, y + bell() * 0.004, (on ? on[2] : 0.05) + 0.012], STRAND, [0, 0, 1], up);
        continue;
      }
      const from = heart,
        to = shape === "human" ? [0, -0.1, 0.02] : [0, (high + 0.05 * tiny) * 1.36, -0.02];
      set(
        i,
        [
          from[0] + (to[0] - from[0]) * t + Math.cos(g) * wide,
          from[1] + (to[1] - from[1]) * t,
          from[2] + (to[2] - from[2]) * t + Math.sin(g) * wide * 0.7,
        ],
        STRAND,
        [0, 0, 1],
        t,
      );
    }
    const gold = shape === "agent" ? [] : rivers(34);
    for (const stop = i + PART.land; i < stop; i++) {
      if (shape === "agent") {
        const g = r() * 6.28318,
          out = 1.3 + r() * 1.6;
        set(
          i,
          [Math.cos(g) * out, -0.92 - 0.12 * out + 0.02 * bell(), Math.sin(g) * out * 0.6 - 0.9],
          LAND,
          [0, 0, 1],
          0.12 * r(),
        );
        continue;
      }
      if (i % 6 === 0) {
        const path = gold[Math.floor(r() * gold.length)],
          at = r() * (path.length - 1.001),
          k = Math.floor(at),
          x = path[k][0] + (path[k + 1][0] - path[k][0]) * (at - k),
          z = path[k][1] + (path[k + 1][1] - path[k][1]) * (at - k),
          p = land(x, z);
        set(i, [p[0] + bell() * 0.008, p[1] + 0.006 + bell() * 0.006, p[2]], LAND, [0, 0, 1], 2 + at / path.length);
        continue;
      }
      const side = r() < 0.5 ? -1 : 1,
        x = side * (0.72 + 2.9 * Math.pow(r(), 0.9)),
        line = r() < 0.6,
        z = line ? -2.1 + (Math.floor(r() * 34) / 34) * 1.8 : -2.1 + r() * 1.8,
        p = land(x, z),
        crest = height(x, z);
      const spray = r() < 0.12 ? Math.pow(r(), 2) * 0.22 : 0;
      set(
        i,
        [p[0], p[1] + spray, p[2]],
        LAND,
        [0, 0, 1],
        spray ? 0.35 : Math.min(1, 0.12 + Math.pow(crest, 2.6) * 1.6),
      );
    }
    for (; i < COUNT; i++) {
      let at = 0;
      do at = Math.floor(r() * PART.skin) * 8;
      while (shape !== "agent" && data[at + 7] > 0.05 && data[at + 3] !== RING);
      if (shape === "human" && i % 5 < 3)
        for (let k = 0; k < 40 && !(data[at + 1] > 0.62 && data[at + 7] < 0.05); k++)
          at = Math.floor(r() * PART.skin * 0.7) * 8;
      const out = 0.03 + Math.pow(r(), 2.4) * (shape === "human" && data[at + 1] > 0.62 ? 0.36 : 0.26);
      set(
        i,
        [0, 1, 2].map((n) => data[at + n] + (data[at + 4 + n] * 0.8 + bell() * 0.5) * out),
        DUST,
        [0, 1, 0],
        r(),
      );
    }
    return data;
  }

  const vertex = `
    precision highp float;
    attribute vec4 spotA, moreA, spotB, moreB; attribute vec2 seed;
    uniform vec3 iceTo, warmTo; uniform float red, time, loud, talk, busy, awake, made, turnTo, ratio, size, scan, neckA, neckB, spinA, spinB; uniform vec2 look, place; uniform float zoom;
    varying vec3 tint; varying float glow;
    vec3 ice = vec3(0.24, 0.62, 1.0), snow = vec3(0.80, 0.93, 1.0), warm = vec3(1.0, 0.58, 0.22), gold = vec3(1.0, 0.84, 0.52);
    mat2 spin(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
    float wide = 1.0;
    vec3 spin2(vec3 p, float neck, float whole) { p.y -= neck; p.yz = spin(look.y) * p.yz; p.y += neck; p.xz = spin(look.x + whole) * p.xz; return p; }
    // Moves one particle of one shape, and gives its colour and light.
    vec4 shapeOf(vec4 spot, vec4 more, float neck, float whole, out vec3 colour) {
      vec3 p = spot.xyz, n = more.xyz; float kind = spot.w, own = more.w, light = 1.0;
      colour = ice;
      if (kind < 0.5) {
        p += n * 0.006 * sin(time * 1.3 + p.y * 2.0);
        
      } else if (kind < 1.5) {
        p += 0.012 * vec3(sin(time * 1.7 + seed.x * 30.0), cos(time * 1.3 + seed.y * 30.0), sin(time + seed.x * 50.0)) * (1.0 + 3.0 * busy);
        float spark = pow(0.5 + 0.5 * sin(own * 6.0 - time * (2.0 + busy * 7.0) + seed.y * 5.0), 6.0);
        colour = mix(warm, gold, spark); light = (neck > 5.0 ? 0.35 : 0.02) + spark * (0.06 + 0.9 * busy);
      } else if (kind < 2.5) {
        float pulse = pow(0.5 + 0.5 * sin(own * 14.0 - time * (3.0 + talk * 7.0)), 5.0);
        colour = mix(warm, gold, pulse); light = (neck < 0.3 ? 0.75 : 0.12) + pulse * (0.45 + talk * 1.1);
      } else if (kind < 4.5) {
        float drift = fract(time * (0.05 + 0.05 * own) + seed.x);
        p.y += drift * 0.16; p.xz += 0.03 * vec2(sin(time + seed.y * 40.0), cos(time * 0.8 + seed.x * 40.0));
        light = 0.8 * sin(drift * 3.1416); colour = mix(ice, snow, seed.y * 0.6);
      } else if (kind > 8.5) {
        colour = vec3(1.0, 0.42, 0.08); wide = (neck > 0.3 && neck < 5.0 ? 13.0 : 40.0);
        return vec4(spin2(p, neck, whole), 0.02 * (0.75 + 0.6 * talk + 0.3 * loud + 0.12 * sin(time * 1.1)) * (1.0 - 0.4 * own));
      } else if (kind > 7.5) {
        // Silk that folds into itself. Where the folds meet it is bright.
        vec3 q = p; float t = time * 0.42, rush = 1.0 + 0.5 * busy;
        q.xz = spin(t * 0.6) * q.xz;
        q += 0.42 * rush * sin(q.yzx * 2.1 + vec3(t, t * 1.3, t * 0.7) + 1.3);
        q += 0.24 * rush * sin(q.zxy * 3.7 + vec3(-t * 1.4, t, t * 1.1));
        q += (0.12 + 0.12 * talk + 0.1 * loud) * sin(q.yzx * 7.3 + vec3(t * 2.1, -t * 1.7, t * 2.4));
        float shade = sin(q.x * 1.9 - q.y * 1.4 + t * 0.8) * 0.6 + sin(q.z * 2.6 + t) * 0.4;
        q *= 0.92 / (1.0 + 0.42 * dot(q, q)) + 0.12; q.y *= 0.88; wide = 0.62 + 0.5 * step(0.93, seed.x);
        colour = mix(ice, warm, smoothstep(-0.05, 0.45, shade) * (1.0 - 0.8 * busy)); colour = mix(colour, snow, 0.12 + 0.3 * smoothstep(0.1, 0.9, q.z + 0.2));
        return vec4(q, 0.24 + 0.2 * smoothstep(-0.4, 0.7, q.z) + 0.14 * talk + 0.06 * own + 0.5 * step(0.985, seed.x));
      } else if (kind > 6.5) {
        float gild = step(1.5, own), far = abs(p.x), edgeOf = smoothstep(0.78, 1.25, far);
        p.y += edgeOf * (0.012 * sin(time * 0.8 + p.x * 3.0 + p.z * 4.0) + (0.10 * talk + 0.14 * loud) * sin(far * 9.0 - time * 7.0) * smoothstep(3.6, 1.0, far));
        p.x += look.x * 0.10 * p.z;
        float flow = pow(0.5 + 0.5 * sin(own * 21.0 - time * (1.6 + 4.0 * talk) + seed.y * 1.5), 3.0), twinkle = 0.55 + 0.45 * sin(time * (0.8 + 2.0 * seed.x) + seed.y * 40.0);
        colour = gild > 0.5 ? mix(warm, gold, 0.35 + 0.65 * flow) : mix(ice * vec3(0.55, 0.8, 1.0), snow, own * own * 0.7);
        light = gild > 0.5 ? 1.0 + 1.9 * flow : (0.4 + 2.3 * own) * twinkle;
        return vec4(p, light * edgeOf * (0.72 + 0.4 * talk));
      } else if (kind > 5.5) {
        // own: how far from the middle of the face, 0 to 1
        float unit = neck > 0.3 && neck < 5.0 ? 0.333 : 1.0, x = p.x / unit, y = (p.y - neck) / unit, calm = 1.0 - own * own;
        float swell = sin(x * 11.0 + time * 0.9 + y * 5.0) * 0.6 + sin(x * 23.0 - time * 1.4 + y * 13.0) * 0.4, wave = sin(own * 11.0 - time * (1.8 + talk * 6.0));
        p.y += unit * calm * swell * (0.011 + 0.02 * talk + 0.012 * loud);
        p.z += unit * calm * (swell * 0.02 + wave * (0.012 + 0.05 * talk));
        float ember = 0.5 + 0.5 * wave, fade = pow(1.0 - own, 0.8);
        colour = mix(vec3(1.0, 0.34, 0.07), vec3(1.0, 0.62, 0.18), clamp(calm * 0.75 + 0.35 * swell + 0.3 * talk, 0.0, 1.0));
        light = 1.6 * fade * (0.55 + 0.22 * ember + 0.22 * swell + 0.4 * talk + 0.25 * loud + 0.35 * busy * ember);
      } else {
        p.xy = spin(time * own * (0.6 + busy * 2.2)) * p.xy; p.xy *= 1.0 + 0.05 * loud * sin(time * 9.0 + length(p.xy) * 12.0) + 0.05 * talk;
        colour = mix(ice, warm, step(0.55, own)); light = 0.95 + 0.5 * talk;
      }
      float head = smoothstep(neck - 0.16, neck + 0.16, p.y), yaw = look.x * head + whole;
      p.y -= neck; p.yz = spin(look.y * head) * p.yz; n.yz = spin(look.y * head) * n.yz; p.y += neck;
      p.xz = spin(yaw) * p.xz; n.xz = spin(yaw) * n.xz;
      if (kind < 0.5) {
        float facing = dot(normalize(n), normalize(vec3(0.0, 0.05, 1.0))), rim = pow(1.0 - abs(facing), 2.4);
        vec3 m = normalize(n);
        float key = max(0.0, dot(m, normalize(vec3(-0.55, 0.62, 0.56)))), fill = max(0.0, dot(m, normalize(vec3(0.8, 0.1, 0.45)))), shade = pow(key, 3.0) * 1.05 + pow(fill, 4.0) * 0.4;
        light = facing > 0.0 ? 0.26 + shade * 0.5 * (1.0 - 0.75 * own) + 1.05 * rim : 0.02 + 0.3 * rim;
        p.y += rim * (seed.y - 0.5) * 0.022; p += n * rim * 0.055 * pow(seed.x, 3.0) * (0.4 + seed.y); wide = 1.0 + 0.35 * rim;
        light *= 1.0 - 0.95 * own;
        colour = mix(ice, snow, clamp(rim * 0.45 * seed.y * seed.y + pow(key, 4.0) * 0.25 + 0.08, 0.0, 0.8)); light *= 0.55 + 0.45 * seed.y;
        float band = exp(-pow((p.y - mix(-1.3, 1.3, fract(time * 0.55))) * 14.0, 2.0)) * busy;
        light += band * 1.3; colour = mix(colour, gold, band * 0.8);
      }
      if (kind > 5.5 && kind < 6.5) light *= smoothstep(0.1, 0.6, n.z);
      return vec4(p, light);
    }
    // Where a particle waits before the shape is made: a stream that winds up from the ground.
    vec3 stream(float t) { float a = t * 7.0 + time * 0.9; return vec3(cos(a) * (0.15 + 0.95 * t), -1.35 + 2.2 * t, sin(a) * (0.15 + 0.8 * t)) + 0.14 * vec3(sin(seed.x * 91.0 + time), sin(seed.y * 77.0), cos(seed.x * 53.0)); }
    void main() {
      ice = mix(ice, iceTo, red); snow = mix(snow, iceTo * 0.45 + 0.55, red); warm = mix(warm, warmTo, red); gold = mix(gold, warmTo * 0.5 + 0.5 * vec3(1.0, 0.95, 0.8), red);
      vec3 colourA, colourB;
      vec4 a = shapeOf(spotA, moreA, neckA, spinA, colourA), b = shapeOf(spotB, moreB, neckB, spinB, colourB);
      float t = smoothstep(0.0, 1.0, clamp(turnTo * 1.7 - seed.x * 0.7, 0.0, 1.0)), away = sin(t * 3.1416);
      vec4 q = mix(a, b, t);
      q.xyz += away * 0.5 * vec3(sin(q.y * 4.0 + time * 2.0 + seed.y * 6.0), 0.35 * cos(q.x * 5.0 + time), cos(q.y * 4.0 + seed.x * 6.0));
      float here = smoothstep(0.0, 1.0, clamp(made * 1.8 - (0.45 * seed.x + 0.35 * clamp(0.5 - q.y * 0.4 + q.x * 0.25, 0.0, 1.0)), 0.0, 1.0));
      vec3 p = mix(stream(seed.y), q.xyz, here);
      float breath = 1.0 + 0.012 * sin(time * 1.3) + 0.03 * loud;
      p *= breath; p.y -= p.z * 0.16 * step(neckB, 5.0);
      float depth = 4.6 / (4.6 - p.z);
      vec2 screen = p.xy * depth * zoom;
      gl_Position = vec4(screen.x / ratio + place.x, screen.y + place.y, 0.0, 1.0);
      tint = mix(mix(colourA, colourB, t), snow, 0.35 * away + 0.4 * (1.0 - here));
      float low = smoothstep(-1.3, -0.92, screen.y / zoom);
      glow = mix(0.5, q.w, here) * (0.55 + 0.75 * seed.y) * mix(0.85, 1.12, awake) * mix(1.0, low, step(-1.0, neckB) * step(neckB, 0.3) * here);
      glow += scan * exp(-pow((screen.y / zoom - mix(1.2, -1.2, scan)) * 9.0, 2.0)) * 1.2;
      gl_PointSize = wide > 6.0 ? size * wide * zoom * 1.4 : wide * size * (0.95 + 1.5 * seed.x * seed.x) * depth * (1.0 + 0.6 * away);
    }`;
  const fragment =
    "precision mediump float; varying vec3 tint; varying float glow; void main() { float d = length(gl_PointCoord - 0.5); float a = (smoothstep(0.5, 0.0, d) * 0.55 + smoothstep(0.2, 0.0, d) * 0.6) * glow; gl_FragColor = vec4(tint * a, min(1.0, a * (0.22 + 0.7 * smoothstep(0.1, 0.6, tint.r - tint.b)))); }";
  const program = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) orb.trouble = gl.getShaderInfoLog(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    orb.trouble ||= gl.getProgramInfoLog(program);
    console.error(orb.trouble);
    return;
  }
  gl.useProgram(program);
  const place = Object.fromEntries(
    ["spotA", "moreA", "spotB", "moreB", "seed"].map((name) => [name, gl.getAttribLocation(program, name)]),
  );
  const uniform = Object.fromEntries(
    [
      "iceTo",
      "warmTo",
      "red",
      "time",
      "loud",
      "talk",
      "busy",
      "awake",
      "made",
      "turnTo",
      "ratio",
      "size",
      "scan",
      "neckA",
      "neckB",
      "spinA",
      "spinB",
      "look",
      "place",
      "zoom",
    ].map((name) => [name, gl.getUniformLocation(program, name)]),
  );
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const seeds = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, seeds);
  gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: COUNT * 2 }, Math.random), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(place.seed);
  gl.vertexAttribPointer(place.seed, 2, gl.FLOAT, false, 0, 0);

  const buffers = {},
    NECK = { human: 0.02, body: 0.52 * 1.36, agent: 9, cloud: 12 },
    ZOOM = { human: 0.76, body: 0.62, agent: 0.7, cloud: 0.86 },
    LIFT = { human: 0.03, body: 0.1, agent: 0.08, cloud: 0.05 };
  function ready(shape) {
    if (buffers[shape]) return buffers[shape];
    buffers[shape] = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[shape]);
    gl.bufferData(gl.ARRAY_BUFFER, build(shape), gl.STATIC_DRAW);
    return buffers[shape];
  }
  function bind(shape, spot, more) {
    gl.bindBuffer(gl.ARRAY_BUFFER, ready(shape));
    for (const [at, offset] of [
      [place[spot], 0],
      [place[more], 16],
    ]) {
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 32, offset);
    }
  }

  let iceTo = [1, 0, 0],
    warmTo = [1, 0, 0],
    was = "human",
    saved = "human",
    bodyTurn = 0;
  try {
    saved = localStorage.getItem("eyado-shape") || "human";
  } catch {
    /* storage can be blocked */
  }
  if (saved in NECK) was = orb.shape = saved;
  const now = {
    red: 0,
    loud: 0,
    talk: 0,
    busy: 0,
    awake: 0,
    x: 0,
    y: 0,
    made: 0,
    turnTo: 1,
    scan: 0,
    side: 0,
    zoom: ZOOM[was],
    lift: LIFT[was],
  };
  const ease = (key, goal, pace) => {
    now[key] += (goal - now[key]) * pace;
    return now[key];
  };
  orb.become = (shape, keep = true) => {
    if (!(shape in NECK) || shape === orb.shape) return;
    was = orb.shape;
    orb.shape = shape;
    now.turnTo = 0;
    bodyTurn = 0;
    bind(was, "spotA", "moreA");
    bind(shape, "spotB", "moreB");
    if (keep)
      try {
        localStorage.setItem("eyado-shape", shape);
      } catch {
        /* it lasts until the page closes */
      }
  };
  let pace = 3.2,
    born = 0;
  orb.again = (seconds = 3.2) => {
    now.made = 0;
    pace = seconds;
    born = performance.now();
  };
  orb.scan = () => {
    now.scan = 1;
  };
  bind(was, "spotA", "moreA");
  bind(was, "spotB", "moreB");
  setTimeout(() => Object.keys(NECK).forEach((shape, i) => setTimeout(() => ready(shape), i * 700)), 4500);

  // Forty pictures a second look the same as 144, and fifteen are enough while he works in another window. A slow graphics card gets fewer points.
  let last = 0,
    clock = 0,
    late = 0,
    light = false;
  function draw(stamp) {
    requestAnimationFrame(draw);
    const spent = stamp - last;
    if (
      spent < (document.hasFocus() || orb.mode === "speaking" ? 20 : 62) ||
      getComputedStyle(canvas.parentElement).display === "none"
    )
      return;
    if (document.hasFocus() && spent < 400) {
      late += ((spent > 42 ? 1 : 0) - late) * 0.03;
      if (late > 0.6 && orb.detail !== "high") light = true;
    }
    const step = Math.min(0.05, (stamp - last) / 1000),
      time = still ? 4 : (clock += ((stamp - last < 1000 ? stamp - last : 16) / 1000) * (orb.motion ?? 1)),
      ratio = Math.min(orb.detail === "fast" || light ? 1 : 1.5, devicePixelRatio || 1),
      w = Math.round(canvas.clientWidth * ratio),
      h = Math.round(canvas.clientHeight * ratio);
    last = stamp;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    push *= 0.92;
    if (now.made < 1) {
      now.made = still ? 1 : Math.min(1, (performance.now() - (born ||= performance.now())) / 1000 / pace);
      orb.onMade?.(now.made);
    }
    now.turnTo = still ? 1 : Math.min(1, now.turnTo + step / 1.9);
    now.scan = Math.max(0, now.scan - step / 1.3);
    // The voice of Chrome cannot be measured, so the mouth follows its words with a rhythm of its own.
    const speaking = orb.mode === "speaking",
      rhythm =
        speaking && orb.voice !== null
          ? orb.voice
          : speaking
            ? 0.16 + 0.5 * Math.abs(Math.sin(time * 8.3) * Math.sin(time * 5.1 + 1)) + push * 0.6
            : 0;
    bodyTurn += step * 0.42;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uniform.time, time);
    if (orb.light)
      [iceTo, warmTo] = orb.light.map((goal, k) =>
        [iceTo, warmTo][k].map((v, n) => v + (goal[n] - v) * (now.red < 0.05 ? 1 : 0.06)),
      );
    gl.uniform3fv(uniform.iceTo, iceTo);
    gl.uniform3fv(uniform.warmTo, warmTo);
    gl.uniform1f(uniform.red, ease("red", orb.light ? 1 : 0, 0.05));
    gl.uniform1f(uniform.loud, still ? 0 : ease("loud", Math.min(1, orb.level + (speaking ? 0 : push * 0.6)), 0.2));
    gl.uniform1f(uniform.talk, still ? 0 : ease("talk", Math.min(1, rhythm), 0.35));
    gl.uniform1f(uniform.busy, ease("busy", orb.mode === "thinking" || orb.checking ? 1 : 0, 0.05));
    gl.uniform1f(uniform.awake, ease("awake", orb.mode === "idle" ? 0 : 1, 0.06));
    gl.uniform1f(uniform.made, now.made);
    gl.uniform1f(uniform.turnTo, now.turnTo);
    gl.uniform1f(uniform.scan, now.scan);
    gl.uniform1f(uniform.ratio, w / h);
    const room = Math.min(
      1,
      (orb.room * ratio || w) /
        h /
        (orb.shape === "body" ? 0.55 : ["agent", "cloud"].includes(orb.shape) ? 0.95 : 0.92),
    );
    gl.uniform1f(uniform.zoom, ease("zoom", ZOOM[orb.shape] * room * (orb.shape === "agent" ? orb.size : 1), 0.05));
    gl.uniform2f(uniform.place, ease("side", orb.side, 0.07), ease("lift", LIFT[orb.shape], 0.05));
    gl.uniform1f(uniform.size, (h / 460) * (orb.shape === "body" ? 0.8 : 1));
    gl.uniform1f(uniform.neckA, NECK[was]);
    gl.uniform1f(uniform.neckB, NECK[orb.shape]);
    gl.uniform1f(uniform.spinA, was === "body" ? 0.55 * Math.sin(bodyTurn) : 0);
    gl.uniform1f(uniform.spinB, orb.shape === "body" ? bodyTurn : 0);
    const seen = Math.abs(orb.look.x) + Math.abs(orb.look.y) > 0.001;
    gl.uniform2f(
      uniform.look,
      ease("x", seen ? Math.max(-0.7, Math.min(0.7, orb.look.x)) : 0.22 * Math.sin(time * 0.45), 0.07),
      ease(
        "y",
        (seen ? Math.max(-0.35, Math.min(0.35, orb.look.y)) : 0.05 * Math.sin(time * 0.7)) +
          (orb.mode === "thinking" ? -0.1 : 0) +
          now.talk * 0.05,
        0.07,
      ),
    );
    gl.drawArrays(gl.POINTS, 0, orb.detail === "fast" || light ? Math.round(COUNT * 0.55) : COUNT);
  }
  requestAnimationFrame(draw);
})();
