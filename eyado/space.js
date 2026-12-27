// The working network as a solar system: Eyado is the sun, each group is a planet, and everything that opens is a moon.
// Nerve fibres join the things that really work together, and pulses run along them.
export function createSpace(canvas, { openSun, onFocus }) {
  const ctx = canvas.getContext("2d");
  const LOOKS = {
    Services: { size: 30, light: "#9fe8ff", mid: "#2f8fd8", dark: "#0a2350", bands: true },
    Projects: { size: 34, light: "#ffe0bd", mid: "#d98a52", dark: "#3b1a16", bands: true, ring: true },
    Tools: { size: 26, light: "#e3dcff", mid: "#8d76e8", dark: "#231a55" },
    Sites: { size: 28, light: "#c9f5e4", mid: "#38a98f", dark: "#0b3440" },
    Apps: { size: 24, light: "#ffd2cf", mid: "#cf5d62", dark: "#3c1430" },
    Gestures: { size: 19, light: "#f2f5ff", mid: "#8d9cc4", dark: "#232c4e" },
  };
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const camera = { yaw: 0.3, pitch: 0.62, zoom: 1, x: 0, y: 0, z: 0 },
    goal = { ...camera };
  let planets = [],
    focused = null,
    hovered = null,
    pointer = null,
    drag = null,
    flights = [],
    time = 40,
    last = 0,
    seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const stars = Array.from({ length: 700 }, () => {
    const a = random() * 6.283,
      h = random() * 2 - 1,
      r = 1500 + random() * 1300,
      flat = Math.sqrt(1 - h * h);
    return {
      x: Math.cos(a) * flat * r,
      y: h * r,
      z: Math.sin(a) * flat * r,
      size: random() < 0.06 ? 2 : 0.5 + random() * 0.8,
      tone: random() < 0.15 ? "#ffd9bf" : "#cfe2ff",
    };
  });
  const dust = Array.from({ length: 420 }, () => ({
    angle: random() * 6.283,
    far: 340 + random() * 30,
    high: (random() - 0.5) * 12,
    size: 0.5 + random() * 1.1,
  }));

  const ORDER = ["Gestures", "Tools", "Services", "Projects", "Sites", "Apps"];
  let nerves = [],
    pulses = [];

  function load(groups, pairs) {
    const chosen = focused?.title;
    planets = groups.map((group) => {
      const i = ORDER.indexOf(group.title),
        rings = Math.ceil(group.items.length / 10),
        look = LOOKS[group.title];
      return {
        ...group,
        look,
        far: 158 + i * 70 + (i > 2 ? 40 : 0),
        start: i * 2.4 + 0.9,
        moons: group.items.map((node, k) => {
          const ring = k % rings,
            inRing = Math.ceil((group.items.length - ring) / rings);
          return {
            node,
            far: look.size * 1.75 + 17 + ring * 21,
            start: (Math.floor(k / rings) / inRing) * 6.283 + ring * 0.35,
            speed: (ring % 2 ? -1 : 1) * 0.05,
            tilt: 0.12 * (ring - 1),
          };
        }),
      };
    });
    focused = planets.find((planet) => planet.title === chosen) || null;
    const moons = new Map(planets.flatMap((planet) => planet.moons.map((moon) => [moon.node, { moon, planet }])));
    nerves = pairs
      .map(([from, to]) => ({ from: moons.get(from), to: moons.get(to) }))
      .filter((nerve) => nerve.from && nerve.to);
    pulses = [];
  }

  function focus(title) {
    focused = planets.find((planet) => planet.title === title) || null;
    const widest = focused ? Math.max(...focused.moons.map((moon) => moon.far), 60) : 0;
    goal.zoom = focused ? 360 / widest : 1;
    goal.pitch = focused ? 0.95 : 0.62;
    onFocus(focused?.title || "");
  }

  function makeView(w, h) {
    const cy = Math.cos(camera.yaw),
      sy = Math.sin(camera.yaw),
      cp = Math.cos(camera.pitch),
      sp = Math.sin(camera.pitch),
      scale = Math.min(w / 1360, h / 930) * camera.zoom;
    return (x, y, z) => {
      x -= camera.x;
      y -= camera.y;
      z -= camera.z;
      const x1 = x * cy - z * sy,
        z1 = x * sy + z * cy,
        y1 = y * cp - z1 * sp,
        z2 = y * sp + z1 * cp,
        depth = 1700 / Math.max(200, 1700 + z2);
      return { x: w / 2 + x1 * depth * scale, y: h * 0.47 + y1 * depth * scale, z: z2, size: depth * scale };
    };
  }

  function path(view, center, far, tilt, color) {
    ctx.beginPath();
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * 6.2832,
        p = view(center.x + Math.cos(a) * far, center.y + Math.sin(a) * far * tilt, center.z + Math.sin(a) * far);
      i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y);
    }
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function sphere(p, r, look, sun) {
    const away = Math.hypot(sun.x - p.x, sun.y - p.y) || 1,
      lx = (sun.x - p.x) / away,
      ly = (sun.y - p.y) / away;
    const air = ctx.createRadialGradient(p.x, p.y, r * 0.9, p.x, p.y, r * 1.45);
    air.addColorStop(0, `${look.mid}66`);
    air.addColorStop(1, `${look.mid}00`);
    ctx.fillStyle = air;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 1.45, 0, 6.2832);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, 6.2832);
    ctx.clip();
    const body = ctx.createRadialGradient(
      p.x + lx * r * 0.5,
      p.y + ly * r * 0.5,
      r * 0.05,
      p.x + lx * r * 0.15,
      p.y + ly * r * 0.15,
      r * 1.35,
    );
    body.addColorStop(0, look.light);
    body.addColorStop(0.42, look.mid);
    body.addColorStop(1, look.dark);
    ctx.fillStyle = body;
    ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
    if (look.bands) {
      for (let i = -3; i <= 3; i++) {
        ctx.strokeStyle = i % 2 ? `${look.light}22` : `${look.dark}55`;
        ctx.lineWidth = r * 0.13;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + i * r * 0.27, r * 1.1, r * 0.16, 0, 0, Math.PI);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function ring(p, r, look, front) {
    ctx.lineWidth = r * 0.17;
    for (const [far, alpha] of [
      [1.65, "66"],
      [1.92, "44"],
    ]) {
      ctx.strokeStyle = look.light + alpha;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r * far, r * far * 0.36, -0.25, front ? 0 : Math.PI, front ? Math.PI : 6.2832);
      ctx.stroke();
    }
    ctx.lineWidth = 1;
  }

  function drawSun(p) {
    const beat = 1 + 0.03 * Math.sin(time * 1.7),
      r = 46 * p.size * beat;
    for (const [far, tone] of [
      [3.6, "255, 150, 90"],
      [2, "255, 196, 140"],
    ]) {
      const glow = ctx.createRadialGradient(p.x, p.y, r * 0.6, p.x, p.y, r * far);
      glow.addColorStop(0, `rgba(${tone}, 0.38)`);
      glow.addColorStop(1, `rgba(${tone}, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * far, 0, 6.2832);
      ctx.fill();
    }
    const body = ctx.createRadialGradient(p.x - r * 0.2, p.y - r * 0.2, r * 0.1, p.x, p.y, r);
    body.addColorStop(0, "#fffaf0");
    body.addColorStop(0.5, "#ffd49b");
    body.addColorStop(1, "#ff8d4f");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, 6.2832);
    ctx.fill();
    return r;
  }

  function label(text, x, y, { size = 14, weight = 500, color = "#e6ecfb", align = "center" } = {}) {
    ctx.font = `${weight} ${size}px Inter, system-ui, sans-serif`;
    ctx.textAlign = align;
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(5, 9, 26, 0.85)";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.lineWidth = 1;
  }

  function place(view) {
    for (const planet of planets) {
      const a = planet.start + time * 0.014;
      Object.assign(planet, {
        x: Math.cos(a) * planet.far,
        y: Math.sin(a) * planet.far * 0.05,
        z: Math.sin(a) * planet.far,
      });
      planet.p = view(planet.x, planet.y, planet.z);
      planet.r = planet.look.size * planet.p.size;
      for (const moon of planet.moons) {
        const b = moon.start + time * moon.speed;
        moon.p = view(
          planet.x + Math.cos(b) * moon.far,
          planet.y + Math.sin(b) * moon.far * moon.tilt,
          planet.z + Math.sin(b) * moon.far,
        );
        moon.r = Math.max(1.4, 4.4 * moon.p.size);
      }
    }
  }

  const between = (a, b, t, bend) => {
    const k = 1 - t;
    return { x: k * k * a.x + 2 * k * t * bend.x + t * t * b.x, y: k * k * a.y + 2 * k * t * bend.y + t * t * b.y };
  };
  const bendOf = (a, b, sun) => ({
    x: (a.x + b.x) / 2 + (sun.x - (a.x + b.x) / 2) * 0.45,
    y: (a.y + b.y) / 2 + (sun.y - (a.y + b.y) / 2) * 0.45,
  });

  function fibre(a, b, bend, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(bend.x, bend.y, b.x, b.y);
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  function drawNerves(sun, passed) {
    ctx.globalCompositeOperation = "lighter";
    for (const planet of planets) {
      const faded = focused && focused !== planet,
        middle = {
          x: (sun.x + planet.p.x) / 2 + (planet.p.y - sun.y) * 0.16,
          y: (sun.y + planet.p.y) / 2 - (planet.p.x - sun.x) * 0.16,
        };
      if (!faded)
        for (const moon of planet.moons)
          fibre(
            planet.p,
            moon.p,
            {
              x: (planet.p.x + moon.p.x) / 2 + (moon.p.y - planet.p.y) * 0.14,
              y: (planet.p.y + moon.p.y) / 2 - (moon.p.x - planet.p.x) * 0.14,
            },
            `${planet.look.light}55`,
            focused ? 1.4 : 0.9,
          );
      fibre(sun, planet.p, middle, `rgba(255, 196, 140, ${faded ? 0.06 : 0.42})`, 1.6);
      if (!faded && !still && Math.random() < 0.012)
        pulses.push({ a: () => sun, b: () => planet.p, bend: () => middle, at: 0, warm: true });
      planet.middle = middle;
    }
    for (const nerve of nerves) {
      const { from, to } = nerve,
        near = focused && (from.planet === focused || to.planet === focused);
      if (focused && !near) continue;
      const lit =
        hovered &&
        (hovered.moon
          ? hovered.moon === from.moon || hovered.moon === to.moon
          : hovered.planet && (hovered.planet === from.planet || hovered.planet === to.planet));
      fibre(
        from.moon.p,
        to.moon.p,
        bendOf(from.moon.p, to.moon.p, sun),
        lit ? "rgba(255, 183, 132, 0.75)" : `rgba(143, 196, 255, ${near ? 0.24 : 0.17})`,
        lit ? 1.5 : 0.8,
      );
    }
    if (!still && nerves.length && pulses.length < 46 && Math.random() < 0.4) {
      const { from, to } = nerves[Math.floor(Math.random() * nerves.length)];
      if (!focused || from.planet === focused || to.planet === focused)
        pulses.push({
          a: () => from.moon.p,
          b: () => to.moon.p,
          bend: () => bendOf(from.moon.p, to.moon.p, sun),
          at: 0,
        });
    }
    pulses = pulses.filter((pulse) => {
      pulse.at += passed * 0.55;
      for (let tail = 0; tail < 4; tail++) {
        const p = between(pulse.a(), pulse.b(), Math.max(0, pulse.at - tail * 0.018), pulse.bend());
        ctx.fillStyle = `rgba(${pulse.warm ? "255, 206, 160" : "220, 236, 255"}, ${0.95 - tail * 0.24})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.3 - tail * 0.4, 0, 6.2832);
        ctx.fill();
      }
      return pulse.at < 1;
    });
    ctx.globalCompositeOperation = "source-over";
  }

  function moonColor({ node }, planet) {
    return node.state === "failing"
      ? "#ff7a66"
      : node.state === "stopped"
        ? "#56679f"
        : node.state === "add"
          ? "#ffb784"
          : planet.look.light;
  }

  function drawMoon(moon, planet, middle) {
    const on = hovered?.moon === moon,
      near = planet === focused,
      { p } = moon,
      r = moon.r * (on ? 1.5 : 1);
    ctx.globalAlpha = focused && !near ? 0.35 : 1;
    ctx.fillStyle = moonColor(moon, planet);
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = near || on ? 14 : 0;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, 6.2832);
    ctx.fill();
    ctx.shadowBlur = 0;
    if (near || on) {
      const left = p.x < middle,
        name = moon.node.name.length > 26 ? `${moon.node.name.slice(0, 25)}…` : moon.node.name;
      label(
        on && moon.node.about ? `${moon.node.name}, ${moon.node.about}`.slice(0, 70) : name,
        p.x + (left ? -r - 8 : r + 8),
        p.y + 5,
        { align: left ? "right" : "left", color: on ? "#ffb784" : "#e6ecfb", weight: on ? 600 : 500 },
      );
    }
    ctx.globalAlpha = 1;
  }

  function findUnder(sun, sunSize) {
    if (!pointer || drag?.moved) return null;
    const away = (p) => Math.hypot(p.x - pointer.x, p.y - pointer.y);
    let best = null,
      nearest = 28;
    for (const moon of focused?.moons || [])
      if (away(moon.p) < nearest) {
        nearest = away(moon.p);
        best = { planet: focused, moon };
      }
    if (best) return best;
    const planet = (focused ? [focused] : [...planets])
      .sort((a, b) => away(a.p) - away(b.p))
      .find((one) => away(one.p) < one.r + 10);
    return planet ? { planet } : away(sun) < sunSize ? { sun: true } : null;
  }

  function fly(name) {
    const planet = planets.find((one) => one.moons.some((moon) => moon.node.name === name)),
      moon = planet?.moons.find((one) => one.node.name === name);
    if (moon) flights.push({ planet, moon, at: 0 });
  }

  function draw(stamp) {
    requestAnimationFrame(draw);
    if (stamp - last < 20 || !canvas.clientWidth) return;
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      ratio = Math.min(2, devicePixelRatio || 1),
      passed = Math.min(0.05, (stamp - last) / 1000);
    last = stamp;
    if (!w || !planets.length) return;
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (!still && !hovered && !drag) time += passed * (focused ? 0.45 : 1);
    Object.assign(goal, focused?.p ? { x: focused.x, y: focused.y, z: focused.z } : { x: 0, y: 0, z: 0 });
    for (const key of Object.keys(camera)) camera[key] += (goal[key] - camera[key]) * (still ? 1 : 0.08);
    const view = makeView(w, h),
      sun = view(0, 0, 0);
    for (const star of stars) {
      const p = view(star.x * 0.8 + camera.x, star.y * 0.8 + camera.y, star.z * 0.8 + camera.z);
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = star.tone;
      const x = w / 2 + (p.x - w / 2) / camera.zoom,
        y = h * 0.47 + (p.y - h * 0.47) / camera.zoom;
      ctx.fillRect(x, y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
    place(view);
    for (const planet of planets)
      path(
        view,
        { x: 0, y: 0, z: 0 },
        planet.far,
        0.05,
        focused
          ? "rgba(143, 196, 255, 0.08)"
          : hovered?.planet === planet
            ? "rgba(255, 183, 132, 0.6)"
            : "rgba(143, 196, 255, 0.2)",
      );
    ctx.fillStyle = "rgba(201, 214, 246, 0.45)";
    for (const rock of dust) {
      const a = rock.angle + time * 0.012,
        p = view(Math.cos(a) * rock.far, rock.high, Math.sin(a) * rock.far);
      ctx.fillRect(p.x, p.y, rock.size * Math.min(2, p.size), rock.size * Math.min(2, p.size));
    }
    if (focused)
      for (const far of new Set(focused.moons.map((moon) => moon.far)))
        path(view, focused, far, focused.moons.find((moon) => moon.far === far).tilt, "rgba(143, 196, 255, 0.24)");

    drawNerves(sun, passed);
    let sunSize = 46 * sun.size;
    const bodies = [
      {
        z: sun.z,
        draw: () => {
          sunSize = drawSun(sun);
        },
      },
    ];
    for (const planet of planets) {
      bodies.push({
        z: planet.p.z,
        draw: () => {
          ctx.globalAlpha = focused && focused !== planet ? 0.3 : 1;
          if (planet.look.ring) ring(planet.p, planet.r, planet.look, false);
          sphere(
            planet.p,
            planet.r,
            planet.look,
            focused === planet ? { x: planet.p.x + (sun.x - planet.p.x), y: sun.y } : sun,
          );
          if (planet.look.ring) ring(planet.p, planet.r, planet.look, true);
          ctx.globalAlpha = 1;
        },
      });
      if (!focused || focused === planet)
        for (const moon of planet.moons) bodies.push({ z: moon.p.z, draw: () => drawMoon(moon, planet, planet.p.x) });
    }
    bodies.sort((a, b) => b.z - a.z).forEach((body) => body.draw());

    if (!focused) {
      label("Eyado", sun.x, sun.y + sunSize + 22, { size: 16, weight: 600 });
      for (const planet of planets) {
        const failing = planet.moons.filter((moon) => moon.node.state === "failing").length,
          y = planet.p.y + planet.r + 22;
        label(planet.title, planet.p.x, y, {
          size: 16,
          weight: 600,
          color: hovered?.planet === planet ? "#ffb784" : "#ffffff",
        });
        label(failing ? `${failing} with a problem` : `${planet.moons.length}`, planet.p.x, y + 18, {
          size: 13,
          color: failing ? "#ff9b8b" : "#a9b9e4",
        });
      }
    }
    flights = flights.filter((flight) => {
      flight.at += passed * 1.5;
      const first = Math.min(1, flight.at),
        second = Math.min(1, Math.max(0, flight.at - 1)),
        a = second ? flight.planet.p : sun,
        b = second ? flight.moon.p : flight.planet.p,
        t = second || first;
      for (let tail = 0; tail < 9; tail++) {
        const u = Math.max(0, t - tail * 0.022);
        ctx.fillStyle = `rgba(255, 214, 170, ${0.95 - tail * 0.1})`;
        ctx.beginPath();
        ctx.arc(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * 26, 4.5 - tail * 0.4, 0, 6.2832);
        ctx.fill();
      }
      return flight.at < 2;
    });
    hovered = findUnder(sun, sunSize);
    canvas.style.cursor = drag?.moved ? "grabbing" : hovered ? "pointer" : "grab";
  }
  requestAnimationFrame(draw);

  function turn(dx, dy) {
    goal.yaw += dx;
    goal.pitch = Math.max(0.08, Math.min(1.45, goal.pitch + dy));
  }
  const at = (event) => {
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  canvas.addEventListener("pointerdown", (event) => {
    drag = { ...at(event), moved: false };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    pointer = at(event);
    if (!drag) return;
    const dx = pointer.x - drag.x,
      dy = pointer.y - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    turn(-dx * 0.005, dy * 0.004);
    drag = { ...pointer, moved: true };
  });
  canvas.addEventListener("pointerup", () => {
    const pressed = drag && !drag.moved;
    drag = null;
    if (!pressed) return;
    if (hovered?.moon) {
      flights.push({ ...hovered, at: 1 });
      hovered.moon.node.act();
    } else if (hovered?.sun) openSun();
    else focus(hovered?.planet && hovered.planet !== focused ? hovered.planet.title : null);
  });
  canvas.addEventListener("pointercancel", () => {
    drag = null;
  });
  canvas.addEventListener("pointerleave", () => {
    pointer = null;
    hovered = null;
  });
  canvas.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      goal.zoom = Math.max(0.4, Math.min(14, goal.zoom * Math.exp(-event.deltaY * 0.0012)));
    },
    { passive: false },
  );
  return {
    load,
    focus,
    turn,
    fly,
    titles: () => planets.map((planet) => planet.title),
    where: (name) => {
      const p = [
        ...planets.map((planet) => ({ name: planet.title, p: planet.p })),
        ...planets.flatMap((planet) => planet.moons.map((moon) => ({ name: moon.node.name, p: moon.p }))),
      ].find((one) => one.name === name)?.p;
      return p && { x: p.x, y: p.y };
    },
  };
}
