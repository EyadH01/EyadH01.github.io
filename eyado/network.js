// The working network, in layers: what Eyad does, what Eyado can do, then his services, projects, sites and apps. Pressing a neuron opens the real thing.
import { createSpace } from "./space.js";

export function setupNetwork({
  work,
  toast,
  element,
  run,
  panels,
  showProject,
  gestures,
  checkNow,
  listen,
  openSun,
  grown,
}) {
  const box = document.getElementById("network"),
    canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d");
  const mesh = document.createElement("canvas"),
    meshCtx = mesh.getContext("2d");
  const ACTION_NODE = {
    stack: "Stack",
    cluster: "Cluster",
    incident: "Incident reports",
    lab: "Neural network",
    f1: "TF-IDF and F1",
    github: "GitHub work",
    drafts: "Email replies",
    n8n: "n8n",
    voice: "Voice",
  };
  const sky = document.createElement("canvas"),
    bar = element("div", "", "bar");
  const button = (text, onClick) => {
    const made = element("button", text, "plain");
    made.addEventListener("click", onClick);
    return made;
  };
  const back = button("All planets", () => space.focus(null)),
    spaceButton = button("Space", () => setMode("space")),
    layersButton = button("Layers", () => setMode("layers"));
  const space = createSpace(sky, {
    openSun,
    onFocus: (title) => {
      back.hidden = !title;
    },
  });
  back.hidden = true;
  sky.className = "sky";
  sky.setAttribute(
    "aria-label",
    "Solar system of everything Eyado can open. The Layers button shows the same things as buttons.",
  );
  bar.append(back, spaceButton, layersButton);

  function setMode(mode) {
    box.dataset.mode = mode;
    spaceButton.setAttribute("aria-pressed", mode === "space");
    layersButton.setAttribute("aria-pressed", mode === "layers");
    try {
      localStorage.setItem("eyado-network", mode);
    } catch {
      /* storage can be blocked */
    }
    if (mode === "layers") place();
  }
  let layers = [],
    links = [],
    signals = [],
    repos = [],
    data = { sites: [], apps: [], services: [], ai: [] },
    last = 0;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const open = (promise) => promise.then(toast, (error) => toast(error.message));
  const openSite = (name) => open(work("open-site", { name })),
    openApp = (id) => open(work("open-app", { name: id }));
  const short = (name) => name.replace(/^platform-(compose-)?/, "").replace(/-1$/, "");

  function build() {
    const add = { name: "Add a site or app", state: "add", act: () => panels.open("links") };
    layers = [
      {
        title: "You",
        items: [
          { name: "Voice", act: listen },
          ...gestures
            .list()
            .map((g) => ({
              name: g.label,
              about: `Does: ${g.does}`,
              gesture: g.id,
              goal: ACTION_NODE[g.action],
              act: () => panels.open("gestures"),
            })),
        ],
      },
      {
        title: "Eyado can",
        items: [
          { name: "Email replies", act: () => run("drafts") },
          { name: "GitHub work", act: () => panels.open("github") },
          { name: "Check now", act: checkNow },
          { name: "Stack", act: () => panels.open("stack") },
          { name: "Cluster", act: () => panels.open("cluster") },
          { name: "Incident reports", act: () => panels.open("incident") },
          { name: "Neural network", act: () => panels.open("lab", "network") },
          { name: "Dimensions", act: () => panels.open("lab", "dimensions") },
          { name: "TF-IDF and F1", act: () => panels.open("lab", "f1") },
          { name: "Ask my documents", act: () => run("rag") },
          { name: "Learning", act: () => panels.open("learning") },
          { name: "n8n", act: () => run("n8n") },
          { name: "Terminal", act: () => run("terminal") },
        ],
      },
      {
        title: "Services",
        items: data.services.map((s) => ({
          name: short(s.name),
          state: s.state,
          about: `${s.name}, ${s.status}`,
          act: () => panels.open("stack", s.name),
        })),
      },
      { title: "Projects", items: repos.map((name) => ({ name, act: () => showProject(name) })) },
      {
        title: "Sites and apps",
        items: [
          ...data.sites.map((s) => ({ name: s.name, about: s.url, act: () => openSite(s.name) })),
          ...data.apps.map((a) => ({ name: a.name, about: "App", state: "app", act: () => openApp(a.id) })),
          add,
        ],
      },
    ].filter((layer) => layer.items.length);
    const items = (title) => layers.find((layer) => layer.title === title)?.items || [],
      outside = items("Sites and apps");
    const groups = [
      { title: "Gestures", items: items("You") },
      { title: "Tools", items: items("Eyado can") },
      { title: "Services", items: items("Services") },
      { title: "Projects", items: items("Projects") },
      { title: "Sites", items: outside.filter((node) => node.state !== "app") },
      { title: "Apps", items: outside.filter((node) => node.state === "app") },
    ].filter((group) => group.items.length);
    space.load(groups, relations());
    grown(
      [
        ...groups,
        {
          title: "AI",
          items: data.ai.map((site) => ({ name: site.name, about: site.url, act: () => openSite(site.name) })),
        },
      ],
      relations(),
    );
    box.replaceChildren(
      sky,
      bar,
      canvas,
      ...layers.flatMap((layer) => [
        (layer.heading = element("h3", layer.title)),
        ...layer.items.map((node) => {
          const button = element("button", "", node.state || "");
          button.append(element("span", node.name));
          button.title = node.about ? `${node.name}: ${node.about}` : node.name;
          button.addEventListener("click", () => {
            fire(node);
            node.act();
          });
          node.button = button;
          return button;
        }),
      ]),
    );
    place();
  }

  // Which things really work together: gestures start tools, tools reach services and sites, services belong to projects, projects open in GitHub and VS Code.
  function relations() {
    const all = (title) => layers.find((layer) => layer.title === title)?.items || [],
      tools = all("Eyado can"),
      services = all("Services"),
      projects = all("Projects"),
      outside = all("Sites and apps");
    const tool = (name) => tools.find((node) => node.name === name),
      places = (...names) => outside.filter((node) => names.includes(node.name));
    return [
      ...all("You").flatMap((node) =>
        node.name === "Voice" ? tools.map((goal) => [node, goal]) : [[node, tool(node.goal)]],
      ),
      ...services.map((node) => [tool("Stack"), node]),
      ...services.flatMap((node) =>
        projects.filter((project) => project.name.endsWith(`-${node.name}`)).map((project) => [node, project]),
      ),
      ...projects.flatMap((node) => places("GitHub", "Visual Studio Code").map((goal) => [node, goal])),
      ...places("GitHub", "Pull requests", "Review requests").map((goal) => [tool("GitHub work"), goal]),
      ...places("Gmail").map((goal) => [tool("Email replies"), goal]),
      ...places("Gmail", "GitHub").map((goal) => [tool("Check now"), goal]),
      ...places("Grafana").flatMap((goal) => [
        [tool("Cluster"), goal],
        [tool("Incident reports"), goal],
      ]),
    ].filter(([from, to]) => from && to);
  }

  const find = (name) => layers.flatMap((layer) => layer.items).find((node) => node.name === name);

  function curve(context, { from, to }) {
    const bend = (to.x - from.x) * 0.5;
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.bezierCurveTo(from.x + bend, from.y, to.x - bend, to.y, to.x, to.y);
    context.stroke();
  }

  function place() {
    const w = box.clientWidth,
      h = box.clientHeight,
      ratio = devicePixelRatio || 1;
    if (!w || !layers.length || box.dataset.mode !== "layers") return;
    const gap = w / layers.length,
      top = 40;
    layers.forEach((layer, column) => {
      const step = Math.min(44, (h - top) / layer.items.length),
        start = top + (h - top - step * layer.items.length) / 2 + step / 2,
        x = gap * column + 26;
      layer.heading.style.cssText = `left: ${x - 6}px; top: 0`;
      layer.items.forEach((node, i) => {
        Object.assign(node, { x, y: start + i * step, column });
        node.button.style.cssText = `left: ${x - 7}px; top: ${node.y}px; max-width: ${gap - 34}px; height: ${Math.min(28, step)}px; font-size: ${step < 19 ? 12 : 14}px`;
      });
    });
    links = layers
      .slice(1)
      .flatMap((layer, i) => layers[i].items.flatMap((from) => layer.items.map((to) => ({ from, to }))));
    for (const node of layers.flatMap((layer) => layer.items)) {
      const goal = node.goal && find(node.goal);
      if (goal && goal !== node && goal.column > node.column)
        Object.assign(links.find((link) => link.from === node && link.to === goal) || {}, { real: true });
    }
    const join = (skill, column, test = () => true) =>
      links.forEach((link) => {
        if (link.from.name === skill && link.to.column === column && test(link.to)) link.real = true;
      });
    join("Stack", 2);
    links.forEach((link) => {
      if (layers[link.from.column].title === "Services" && link.to.name.endsWith(`-${link.from.name}`))
        link.real = true;
    });
    links.forEach((link) => {
      if (layers[link.from.column].title === "Projects" && ["GitHub", "Visual Studio Code"].includes(link.to.name))
        link.real = true;
    });
    links
      .filter((link) => link.from.name === "Voice")
      .forEach((link) => {
        link.real = true;
      });
    mesh.width = canvas.width = Math.round(w * ratio);
    mesh.height = canvas.height = Math.round(h * ratio);
    meshCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
    for (const link of links) {
      meshCtx.strokeStyle = link.real ? "rgba(143, 196, 255, 0.36)" : "rgba(143, 196, 255, 0.08)";
      meshCtx.lineWidth = link.real ? 1.1 : 0.8;
      curve(meshCtx, link);
    }
  }

  function fire(node) {
    let from = node;
    for (const link of links)
      if (link.to === node && link.real) {
        signals.push({ link, at: 0, strong: true });
        from = null;
        break;
      }
    if (from)
      links
        .filter((link) => link.from === from && link.real)
        .slice(0, 14)
        .forEach((link) => signals.push({ link, at: 0, strong: true }));
  }

  const along = ({ from, to }, t) => {
    const k = 1 - t,
      bend = (to.x - from.x) * 0.5;
    return [
      k ** 3 * from.x + 3 * k * k * t * (from.x + bend) + 3 * k * t * t * (to.x - bend) + t ** 3 * to.x,
      k * k * (1 + 2 * t) * from.y + t * t * (3 - 2 * t) * to.y,
    ];
  };

  function draw(stamp) {
    requestAnimationFrame(draw);
    if (stamp - last < 20 || !box.clientWidth) return;
    const w = box.clientWidth,
      h = box.clientHeight,
      passed = Math.min(0.05, (stamp - last) / 1000),
      ratio = devicePixelRatio || 1;
    last = stamp;
    if (!w || box.dataset.mode !== "layers") return;
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) place();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(mesh, 0, 0);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const over = layers.flatMap((layer) => layer.items).find((node) => node.button.matches(":hover, :focus-visible"));
    if (over) {
      for (const link of links) {
        if (link.from !== over && link.to !== over) continue;
        ctx.strokeStyle = `rgba(255, 183, 132, ${link.real ? 0.95 : 0.22})`;
        ctx.lineWidth = link.real ? 1.8 : 1;
        curve(ctx, link);
      }
    }
    if (!still && links.length && signals.length < 60 && Math.random() < 0.5)
      signals.push({ link: links[Math.floor(Math.random() * links.length)], at: 0 });
    signals = signals.filter((signal) => {
      signal.at += passed * (signal.strong ? 1.8 : 0.5);
      if (signal.at >= 1) {
        const { to } = signal.link;
        to.button.classList.add("lit");
        setTimeout(() => to.button.classList.remove("lit"), signal.strong ? 700 : 160);
        return false;
      }
      const [x, y] = along(signal.link, signal.at);
      ctx.fillStyle = signal.strong ? "#ffb784" : "rgba(226, 236, 255, 0.8)";
      ctx.beginPath();
      ctx.arc(x, y, signal.strong ? 4 : 1.6, 0, 6.2832);
      ctx.fill();
      return true;
    });
  }
  requestAnimationFrame(draw);

  async function refresh() {
    try {
      const fresh = await work("network"),
        changed = JSON.stringify(fresh) !== JSON.stringify(data);
      data = fresh;
      if (changed || !layers.length) build();
    } catch (error) {
      toast(error.message);
    }
  }
  setInterval(() => {
    if (box.clientWidth) refresh();
  }, 10000);

  function openNamed(name) {
    const app = data.apps.find((a) => a.name === name);
    if (data.sites.some((site) => site.name === name)) openSite(name);
    else if (app) openApp(app.id);
  }
  let wanted = "space";
  try {
    wanted = localStorage.getItem("eyado-network") || "space";
  } catch {
    /* storage can be blocked */
  }
  setMode(wanted);
  return {
    refresh,
    openNamed,
    rebuild: build,
    names: () => [...data.sites, ...data.apps].map((item) => item.name),
    gesture(id) {
      const node = layers[0]?.items.find((item) => item.gesture === id);
      if (node) {
        node.button.classList.add("lit");
        setTimeout(() => node.button.classList.remove("lit"), 900);
        fire(node);
        space.fly(node.goal || node.name);
      }
    },
    turn: (dx, dy) => space.turn(dx, dy),
    planet(title) {
      setMode("space");
      space.focus(title);
    },
    where: (name) => space.where(name),
    setProjects(names) {
      if (names.join() !== repos.join()) {
        repos = names;
        build();
      }
    },
  };
}
