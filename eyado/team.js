// The agents around the core. Each one lights up while it works, and a press gives it the next request.
const TEAM = [
  ["planner", "Planner"],
  ["research", "Researcher"],
  ["architect", "Architect"],
  ["code", "Backend"],
  ["frontend", "Frontend"],
  ["ml", "AI / ML"],
  ["data", "Data"],
  ["review", "Reviewer"],
  ["qa", "QA"],
  ["security", "Security"],
  ["ops", "DevOps"],
  ["github", "GitHub"],
  ["auto", "n8n"],
  ["voice", "Voice"],
  ["cv", "CV"],
  ["linkedin", "LinkedIn"],
  ["jobs", "Job Hunter"],
  ["mail", "Email"],
  ["coach", "Interview Coach"],
  ["scheduler", "Scheduler"],
  ["judge", "Judge"],
];
const HALF = Math.ceil(TEAM.length / 2);
const WARM = "255, 183, 132",
  MARKS = { ok: "✓", look: "!", bad: "×" };

export function setupTeam({ element, box, list, onPick, onAsk, onClose }) {
  const canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d"),
    nodes = new Map(),
    awake = new Map();
  let shown = 0,
    wanted = false,
    place = null,
    picked = "",
    frame = 0,
    born = 0;
  canvas.setAttribute("aria-hidden", "true");
  box.append(
    canvas,
    ...TEAM.map(([id, label]) => {
      const node = element("button", label);
      node.dataset.agent = id;
      node.setAttribute("aria-pressed", false);
      node.addEventListener("click", () => pick(picked === id ? "" : id));
      nodes.set(id, node);
      return node;
    }),
  );

  function pick(id) {
    picked = id;
    nodes.forEach((node, key) => node.setAttribute("aria-pressed", key === id));
    onPick(id, TEAM.find(([key]) => key === id)?.[1] || "");
  }

  // Middle and room come from the page, so the team moves with the core.
  function arrange(middle, room) {
    const height = innerHeight - 256,
      wide = Math.min(room * 0.33, 400),
      tall = Math.min(height * 0.37, 300);
    place = { x: middle, y: height * 0.45, wide, tall, fits: room > 640 && height > 380 };
    TEAM.forEach(([id], i) => {
      const side = i < HALF ? 1 : -1,
        row = side > 0 ? i : i - HALF,
        many = side > 0 ? HALF : TEAM.length - HALF,
        turn = -1.2 + (row / (many - 1)) * 2.4;
      const x = middle + side * (Math.cos(turn) * wide * 0.72 + wide * 0.42),
        y = place.y + Math.sin(turn) * tall * 1.08,
        node = nodes.get(id);
      node.style.transform = `translate(${x}px, ${y}px) translate(${side > 0 ? "0" : "-100%"}, -50%)`;
      node.dataset.side = side > 0 ? "right" : "left";
      Object.assign(node, { spot: { x, y, side } });
    });
    see();
  }

  function see() {
    const visible = wanted && place?.fits;
    if (visible && !shown) {
      born = performance.now();
      frame ||= requestAnimationFrame(draw);
    }
    shown = visible ? 1 : 0;
    box.hidden = !visible;
    return visible;
  }

  function draw(now) {
    frame = 0;
    if (!shown) return;
    frame = requestAnimationFrame(draw);
    if (getComputedStyle(box).display === "none") return;
    const ratio = Math.min(2, devicePixelRatio || 1),
      w = box.clientWidth,
      h = box.clientHeight,
      time = now / 1000;
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const core = Math.min(place.wide, place.tall) * 0.66;
    TEAM.forEach(([id], i) => {
      const node = nodes.get(id),
        { x, y, side } = node.spot,
        grown = Math.max(0, Math.min(1, (now - born) / 420 - i * 0.22)),
        busy = (awake.get(id) || 0) > now || picked === id;
      node.style.opacity = grown;
      node.classList.toggle("busy", busy);
      if (!grown) return;
      const angle = Math.atan2(y - place.y, x - place.x),
        from = { x: place.x + Math.cos(angle) * core, y: place.y + Math.sin(angle) * core },
        bend = { x: from.x + (x - from.x) * 0.45, y },
        tint = busy ? WARM : window.orb.red ? "255, 128, 108" : "143, 196, 255";
      const at = (t) => {
        const u = 1 - t;
        return [u * u * from.x + 2 * u * t * bend.x + t * t * x, u * u * from.y + 2 * u * t * bend.y + t * t * y];
      };
      ctx.strokeStyle = `rgba(${tint}, ${busy ? 0.75 : 0.28})`;
      ctx.lineWidth = busy ? 1.8 : 1;
      ctx.beginPath();
      for (let step = 0; step <= 24; step++) ctx.lineTo(...at((step / 24) * grown));
      ctx.stroke();
      for (let k = 0; k < (busy ? 4 : 1); k++) {
        const t = (time * (busy ? 0.75 : 0.16) + k / 4 + i * 0.37) % 1,
          [px, py] = at(t * grown),
          glow = ctx.createRadialGradient(px, py, 0, px, py, busy ? 9 : 6);
        glow.addColorStop(0, `rgba(${busy ? "255, 226, 190" : "214, 236, 255"}, 0.95)`);
        glow.addColorStop(1, `rgba(${tint}, 0)`);
        ctx.fillStyle = glow;
        ctx.fillRect(px - 9, py - 9, 18, 18);
      }
      ctx.fillStyle = `rgba(${tint}, 1)`;
      ctx.beginPath();
      ctx.arc(x - side * 2, y, busy ? 5.5 : 4, 0, 6.2832);
      ctx.fill();
    });
  }

  // The list of the self-check. Every line fills in when its result is there.
  function openList(names) {
    const lines = new Map(),
      head = element("div", ""),
      rows = document.createElement("ul"),
      count = element("small", `0 of ${names.length}`),
      title = element("h2", "SYSTEM CHECK ");
    const shut = element("button", "Close", "plain");
    shut.addEventListener("click", closeList);
    title.append(count);
    head.append(title, shut);
    rows.append(
      ...names.map((name) => {
        const row = element("li", ""),
          words = element("div", "");
        words.append(element("b", name), element("small", "Checking"));
        row.append(element("i", ""), words);
        lines.set(name, row);
        return row;
      }),
    );
    list.replaceChildren(head, rows);
    list.hidden = false;
    document.body.dataset.checking = "yes";
    let done = 0;
    return ({ name, state, detail, ask }) => {
      const row = lines.get(name);
      if (!row) return;
      done += 1;
      count.textContent = `${done} of ${names.length}`;
      row.dataset.state = state;
      row.firstChild.textContent = MARKS[state];
      row.querySelector("small").textContent = detail;
      if (ask) {
        const why = element("button", "Find out why", "plain");
        why.addEventListener("click", () => {
          closeList();
          onAsk(ask);
        });
        row.append(why);
      }
    };
  }
  function closeList() {
    list.hidden = true;
    delete document.body.dataset.checking;
    onClose();
  }

  return {
    arrange,
    openList,
    closeList,
    pick,
    picked: () => picked,
    show(on) {
      wanted = on;
      return see();
    },
    // The agent of the tool that Claude uses right now.
    light(id, time = 3500) {
      if (nodes.has(id)) awake.set(id, performance.now() + time);
    },
    wave() {
      TEAM.forEach(([id], i) => setTimeout(() => awake.set(id, performance.now() + 500), i * 110));
    },
  };
}
