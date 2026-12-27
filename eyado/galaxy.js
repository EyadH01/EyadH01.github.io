// A 3D map of the real repositories: every hub is a repository, every dot a file, every arc a reference between services.
(() => {
  const canvas = document.getElementById("galaxy");
  const ctx = canvas.getContext("2d");
  const COLORS = { code: "#dbe6ff", test: "#5b93ff", docs: "#6fe0cf", config: "#b7a4ff", changed: "#ff7a66" };
  const WARM = "255, 183, 132",
    ICE = "143, 196, 255",
    PALE = "226, 236, 255";
  const RINGS = [
    { radius: 250, tilt: 0.12, turn: 0 },
    { radius: 370, tilt: -0.3, turn: 1.1 },
    { radius: 500, tilt: 0.34, turn: 2.3 },
  ];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const camera = { yaw: 0.5, pitch: 0.42, zoom: 0.82, x: 0, y: 0, z: 0 };
  const goal = { ...camera };
  let hubs = [],
    focused = null,
    hovered = null,
    pointer = null,
    drag = null,
    spin = 0,
    last = 0,
    energy = 0;

  const galaxy = (window.galaxy = {
    thinking: false,
    onFocus: null,
    load,
    focus,
    turn(dx, dy) {
      goal.yaw += dx;
      tilt(dy);
    },
  });

  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const stars = Array.from({ length: 420 }, () => {
    const a = random() * 6.283,
      h = random() * 2 - 1,
      r = 900 + random() * 900,
      flat = Math.sqrt(1 - h * h);
    return { x: Math.cos(a) * flat * r, y: h * r, z: Math.sin(a) * flat * r, size: 0.4 + random() * 1.1 };
  });

  const P = (1 + Math.sqrt(5)) / 2;
  const CORNERS = [
    [-1, P, 0],
    [1, P, 0],
    [-1, -P, 0],
    [1, -P, 0],
    [0, -1, P],
    [0, 1, P],
    [0, -1, -P],
    [0, 1, -P],
    [P, 0, -1],
    [P, 0, 1],
    [-P, 0, -1],
    [-P, 0, 1],
  ];
  const FACES = [
    [0, 11, 5],
    [0, 5, 1],
    [0, 1, 7],
    [0, 7, 10],
    [0, 10, 11],
    [1, 5, 9],
    [5, 11, 4],
    [11, 10, 2],
    [10, 7, 6],
    [7, 1, 8],
    [3, 9, 4],
    [3, 4, 2],
    [3, 2, 6],
    [3, 6, 8],
    [3, 8, 9],
    [4, 9, 5],
    [2, 4, 11],
    [6, 2, 10],
    [8, 6, 7],
    [9, 8, 1],
  ];

  function tilt(amount) {
    goal.pitch = Math.max(-1.3, Math.min(1.3, goal.pitch + amount));
  }

  function onRing(ring, angle) {
    const x = Math.cos(angle) * ring.radius,
      flat = Math.sin(angle) * ring.radius;
    const y = flat * Math.sin(ring.tilt),
      z = flat * Math.cos(ring.tilt);
    return {
      x: x * Math.cos(ring.turn) - z * Math.sin(ring.turn),
      y,
      z: x * Math.sin(ring.turn) + z * Math.cos(ring.turn),
    };
  }

  function load(map) {
    const old = focused && focused.repo.name;
    const repos = [...map.repos].sort((a, b) => b.total - a.total);
    const onEach = RINGS.map((_, ring) => repos.filter((_, i) => i % 3 === ring).length);
    hubs = repos.map((repo, i) => ({
      repo,
      ring: RINGS[i % 3],
      start: (Math.floor(i / 3) / Math.max(1, onEach[i % 3])) * 6.283 + (i % 3) * 0.9,
      speed: 0.022 - (i % 3) * 0.005,
      files: repo.files.map((file, k) => {
        const reach = 7.2 * Math.sqrt(k + 0.5),
          a = k * 2.39996;
        return { ...file, u: reach * Math.cos(a), v: reach * Math.sin(a), out: 92 - reach * reach * 0.0035 };
      }),
    }));
    focused = hubs.find((hub) => hub.repo.name === old) || null;
  }

  function focus(name) {
    focused = hubs.find((hub) => hub.repo.name === name) || null;
    goal.zoom = focused ? 2.1 : 0.82;
    galaxy.onFocus?.(focused && focused.repo);
  }

  function makeView(w, h) {
    const cy = Math.cos(camera.yaw),
      sy = Math.sin(camera.yaw),
      cp = Math.cos(camera.pitch),
      sp = Math.sin(camera.pitch);
    const scale = Math.min(w / 1000, h / 760) * camera.zoom;
    return (x, y, z) => {
      x -= camera.x;
      y -= camera.y;
      z -= camera.z;
      const x1 = x * cy - z * sy,
        z1 = x * sy + z * cy;
      const y1 = y * cp - z1 * sp,
        z2 = y * sp + z1 * cp;
      const depth = 1100 / Math.max(120, 1100 + z2);
      return { x: w / 2 + x1 * depth * scale, y: h / 2 + y1 * depth * scale, depth, size: depth * scale };
    };
  }

  function drawRings(view) {
    for (const ring of RINGS) {
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const spot = onRing(ring, (i / 120) * 6.2832),
          p = view(spot.x, spot.y, spot.z);
        i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y);
      }
      ctx.strokeStyle = `rgba(${PALE}, 0.2)`;
      ctx.stroke();
    }
  }

  function drawCore(view, time) {
    const middle = view(0, 0, 0),
      reach = 130 * middle.size;
    const glow = ctx.createRadialGradient(middle.x, middle.y, 0, middle.x, middle.y, reach);
    glow.addColorStop(0, `rgba(${WARM}, ${0.24 + energy * 0.3})`);
    glow.addColorStop(1, `rgba(${WARM}, 0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(middle.x - reach, middle.y - reach, reach * 2, reach * 2);
    for (const [size, pace, tone, alpha] of [
      [25, 0.35, PALE, 0.1],
      [18, -0.55, ICE, 0.16],
      [10, 0.9, WARM, 0.5],
    ]) {
      const a = (still ? 1 : time) * pace * (1 + energy),
        b = a * 0.7,
        grow = size * (1 + energy * 0.12 * Math.sin(time * 5));
      const points = CORNERS.map(([x, y, z]) => {
        const x1 = x * Math.cos(a) - z * Math.sin(a),
          z1 = x * Math.sin(a) + z * Math.cos(a);
        return view(
          x1 * grow,
          (y * Math.cos(b) - z1 * Math.sin(b)) * grow,
          (y * Math.sin(b) + z1 * Math.cos(b)) * grow,
        );
      });
      ctx.fillStyle = `rgba(${tone}, ${alpha})`;
      ctx.strokeStyle = `rgba(${tone}, ${alpha + 0.25})`;
      for (const face of FACES) {
        ctx.beginPath();
        face.forEach((k, i) => (i ? ctx.lineTo(points[k].x, points[k].y) : ctx.moveTo(points[k].x, points[k].y)));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  function placeHubs(view) {
    for (const hub of hubs) {
      const at = onRing(hub.ring, hub.start + spin * hub.speed * 10),
        far = Math.hypot(at.x, at.y, at.z);
      const d = { x: at.x / far, y: at.y / far, z: at.z / far };
      const flat = Math.hypot(d.x, d.z) || 1,
        u = { x: -d.z / flat, y: 0, z: d.x / flat };
      const v = { x: d.y * u.z, y: d.z * u.x - d.x * u.z, z: -d.y * u.x };
      Object.assign(hub, { at, p: view(at.x, at.y, at.z) });
      for (const file of hub.files) {
        file.p = view(
          at.x + d.x * file.out + u.x * file.u + v.x * file.v,
          at.y + d.y * file.out + v.y * file.v,
          at.z + d.z * file.out + u.z * file.u + v.z * file.v,
        );
      }
    }
  }

  function drawLinks(view, time) {
    for (const hub of hubs) {
      for (const link of hub.repo.links) {
        const other = hubs.find((h) => h.repo.name === link.to);
        if (!other) continue;
        const near = hub === focused || other === focused;
        const bend = view(
          (hub.at.x + other.at.x) * 0.3,
          (hub.at.y + other.at.y) * 0.3 - 50,
          (hub.at.z + other.at.z) * 0.3,
        );
        ctx.strokeStyle = `rgba(${ICE}, ${near ? 0.75 : focused ? 0.05 : Math.min(0.4, 0.14 + link.count * 0.004)})`;
        ctx.lineWidth = near ? 1.4 : 0.8;
        ctx.beginPath();
        ctx.moveTo(hub.p.x, hub.p.y);
        ctx.quadraticCurveTo(bend.x, bend.y, other.p.x, other.p.y);
        ctx.stroke();
        if (still || (focused && !near)) continue;
        const t = (time * 0.16 + hub.start) % 1,
          k = 1 - t;
        ctx.fillStyle = `rgba(${PALE}, 0.9)`;
        ctx.fillRect(
          k * k * hub.p.x + 2 * k * t * bend.x + t * t * other.p.x - 1,
          k * k * hub.p.y + 2 * k * t * bend.y + t * t * other.p.y - 1,
          2,
          2,
        );
      }
    }
    ctx.lineWidth = 1;
  }

  function drawRepo(hub) {
    const fade = focused && focused !== hub ? 0.28 : Math.min(1, 0.45 + (hub.p.depth - 0.7) * 1.1);
    ctx.globalAlpha = Math.max(0.2, fade);
    ctx.strokeStyle = `rgba(${ICE}, 0.1)`;
    ctx.beginPath();
    for (const { p } of hub.files) {
      ctx.moveTo(hub.p.x, hub.p.y);
      ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    for (const kind of Object.keys(COLORS)) {
      ctx.fillStyle = COLORS[kind];
      ctx.beginPath();
      for (const file of hub.files) {
        if (file.kind !== kind) continue;
        const r = Math.max(0.6, (kind === "changed" ? 3.4 : 2) * file.p.size);
        ctx.moveTo(file.p.x + r, file.p.y);
        ctx.arc(file.p.x, file.p.y, r, 0, 6.2832);
      }
      ctx.fill();
    }
    const r = 5.5 * hub.p.size;
    ctx.fillStyle = `rgba(${WARM}, 0.16)`;
    ctx.beginPath();
    ctx.arc(hub.p.x, hub.p.y, r * 2.4, 0, 6.2832);
    ctx.fill();
    ctx.fillStyle = `rgb(${WARM})`;
    ctx.beginPath();
    ctx.arc(hub.p.x, hub.p.y, r, 0, 6.2832);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawLabels() {
    const taken = [];
    ctx.textAlign = "center";
    const order = [...hubs].sort((a, b) => (b === focused) - (a === focused) || b.p.depth - a.p.depth);
    for (const hub of order) {
      if (focused && hub !== focused) continue;
      const { repo } = hub;
      const detail = `${repo.total} files${repo.changed ? `, ${repo.changed} changed` : ""}`;
      ctx.font = "600 13px Inter, system-ui, sans-serif";
      const width = Math.max(ctx.measureText(repo.name).width, detail.length * 6) + 22;
      const box = { x: hub.p.x - width / 2, y: hub.p.y + 14 * hub.p.size, w: width, h: 42 };
      if (
        taken.some(
          (t) => box.x < t.x + t.w + 6 && box.x + box.w + 6 > t.x && box.y < t.y + t.h + 4 && box.y + box.h + 4 > t.y,
        )
      )
        continue;
      taken.push(box);
      ctx.globalAlpha = Math.max(0.5, Math.min(1, hub.p.depth));
      ctx.fillStyle = "rgba(8, 14, 38, 0.85)";
      ctx.strokeStyle = hub === hovered ? `rgb(${WARM})` : "rgba(143, 184, 255, 0.28)";
      ctx.beginPath();
      ctx.roundRect(box.x, box.y, box.w, box.h, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#eef1f8";
      ctx.fillText(repo.name, hub.p.x, box.y + 18);
      ctx.font = "11.5px Inter, system-ui, sans-serif";
      ctx.fillStyle = repo.changed ? "#ffa394" : "#93a3cf";
      ctx.fillText(detail, hub.p.x, box.y + 33);
      ctx.globalAlpha = 1;
      hub.box = box;
    }
  }

  function findUnder() {
    hovered = null;
    let file = null,
      nearest = 9;
    if (!pointer || drag?.moved) return null;
    for (const hub of hubs) {
      const inBox =
        hub.box &&
        pointer.x > hub.box.x &&
        pointer.x < hub.box.x + hub.box.w &&
        pointer.y > hub.box.y &&
        pointer.y < hub.box.y + hub.box.h;
      if (inBox || Math.hypot(hub.p.x - pointer.x, hub.p.y - pointer.y) < 14) {
        hovered = hub;
        return null;
      }
      if (focused && hub !== focused) continue;
      for (const item of hub.files) {
        const away = Math.hypot(item.p.x - pointer.x, item.p.y - pointer.y);
        if (away < nearest) {
          nearest = away;
          file = item;
        }
      }
    }
    return file;
  }

  function drawFileName(file) {
    ctx.font = '12px "IBM Plex Mono", ui-monospace, monospace';
    ctx.textAlign = "left";
    const width = ctx.measureText(file.path).width + 18,
      x = Math.min(file.p.x + 12, canvas.clientWidth - width - 8),
      y = file.p.y - 30;
    ctx.fillStyle = "#0a1232";
    ctx.strokeStyle = COLORS[file.kind];
    ctx.beginPath();
    ctx.roundRect(x, y, width, 24, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#eef1f8";
    ctx.fillText(file.path, x + 9, y + 16);
  }

  function draw(stamp) {
    requestAnimationFrame(draw);
    if (stamp / 1000 - last < 0.02 || getComputedStyle(canvas).display === "none") return;
    const time = stamp / 1000,
      passed = Math.min(0.05, time - last);
    last = time;
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      ratio = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (!still && !focused && !drag && !hovered) {
      spin += passed;
      goal.yaw += passed * 0.025;
    }
    energy += ((galaxy.thinking ? 1 : 0) - energy) * 0.05;
    Object.assign(
      goal,
      focused && focused.at
        ? { x: focused.at.x * 1.12, y: focused.at.y * 1.12, z: focused.at.z * 1.12 }
        : { x: 0, y: 0, z: 0 },
    );
    for (const key of Object.keys(camera)) camera[key] += (goal[key] - camera[key]) * (still ? 1 : 0.09);

    const view = makeView(w, h);
    ctx.fillStyle = `rgba(${PALE}, 0.45)`;
    for (const star of stars) {
      const p = view(star.x, star.y, star.z);
      ctx.fillRect(p.x, p.y, star.size, star.size);
    }
    placeHubs(view);
    drawRings(view);
    drawLinks(view, time);
    hubs.filter((hub) => hub.p.depth <= 1).forEach(drawRepo);
    drawCore(view, time);
    hubs.filter((hub) => hub.p.depth > 1).forEach(drawRepo);
    hubs.forEach((hub) => {
      hub.box = null;
    });
    drawLabels();
    const file = findUnder();
    canvas.style.cursor = drag?.moved ? "grabbing" : hovered ? "pointer" : "grab";
    if (file) drawFileName(file);
  }

  const place = (event) => {
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  canvas.addEventListener("pointerdown", (event) => {
    drag = { ...place(event), moved: false };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    pointer = place(event);
    if (!drag) return;
    const dx = pointer.x - drag.x,
      dy = pointer.y - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    galaxy.turn(-dx * 0.006, dy * 0.005);
    drag = { ...pointer, moved: true };
  });
  canvas.addEventListener("pointerup", () => {
    if (drag && !drag.moved) focus(hovered && hovered !== focused ? hovered.repo.name : null);
    drag = null;
  });
  canvas.addEventListener("pointercancel", () => {
    drag = null;
  });
  canvas.addEventListener("pointerleave", () => {
    pointer = null;
  });
  canvas.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      goal.zoom = Math.max(0.5, Math.min(5, goal.zoom * Math.exp(-event.deltaY * 0.0012)));
    },
    { passive: false },
  );
  requestAnimationFrame(draw);
})();
