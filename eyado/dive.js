// The AI lab: one neural network in three shapes, a network that learns, a solar system and a deep sea. Turn it, fly through it, or open what its neurons stand for.
import { followHand, handShape } from "./hands.js";
import { LAYERS, Network, features, macroF1, makeSpirals } from "./learning.js";
import { CENTER, GAP, LEVELS, SHAPES, createDrawing, grow, limit, minus, placeOf, size } from "./neurons.js";
import { setupBench } from "./bench.js";
import { setupScratch } from "./scratch.js";
import { slider, tick, values } from "./settings.js";

const EYE = 3.2,
  REACH = 24,
  EDGE = 74,
  WHOLE = { network: 98, space: 98 },
  FRONT = 0.34;
const KEYS = {
  KeyW: "ahead",
  ArrowUp: "ahead",
  KeyS: "back",
  ArrowDown: "back",
  KeyA: "left",
  KeyD: "right",
  ArrowLeft: "turnLeft",
  ArrowRight: "turnRight",
  KeyE: "up",
  Space: "up",
  KeyQ: "down",
  KeyC: "down",
  ShiftLeft: "fast",
  ShiftRight: "fast",
};
const KEPT_SHAPE = "eyado-network-shape",
  SHAPE_NAMES = { brain: "Brain", network: "Network", space: "Space", sea: "Sea" },
  SAMPLE_COLORS = ["#ffb784", "#8fc4ff", "#c9baff"],
  REGION_COLORS = ["#43302f", "#1c3a70", "#33305f"];
const HELP = {
  orbit: [
    ["Drag", "Turn it"],
    ["Wheel", "Closer or farther"],
    ["W A S D", "Turn and zoom"],
    ["Click", "Go to a neuron"],
    ["Enter", "Open it"],
    ["✋", "Your hand turns it"],
    ["☝️", "Closer"],
    ["✌️", "Farther"],
    ["🤏", "Open"],
    ["✊", "Stop"],
    ["👎", "Next shape"],
    ["🤟", "Leave"],
  ],
  swim: [
    ["W A S D", "Move"],
    ["Drag", "Look around"],
    ["E / Q", "Up and down"],
    ["Shift", "Faster"],
    ["Enter", "Open"],
    ["✋", "Swim, your hand steers"],
    ["✊", "Stop"],
    ["✌️", "Go back"],
    ["🤏", "Open"],
    ["👎", "Dive deeper"],
    ["☝️", "Rise"],
    ["🤟", "Leave"],
  ],
};

export function setupDive({ element, toast, panels, post, stream, markdown, voice, leave }) {
  const box = document.getElementById("dive"),
    canvas = element("canvas", ""),
    names = element("div", "", "names"),
    card = element("div", "", "card"),
    gauge = element("div", "", "gauge"),
    bar = element("div", "", "modes"),
    help = element("dl", "", "help"),
    note = element("p", "", "drawing-note"),
    lesson = element("div", "", "lesson");
  const tuner = element("div", "", "tuner");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let drawing = null,
    checkAt = 0;
  startDrawing();
  const me = { at: [40, -68, 150], turn: 0.62, tilt: -0.16, speed: [0, 0, 0] },
    view = { turn: 0.62, tilt: -0.16, far: 84, spot: [...CENTER], grip: 0.05, idle: 0 },
    pressed = new Set(),
    steer = { ahead: 0, turn: 0, tilt: 0, until: 0 };
  const form = { before: [0, 1, 0], after: [0, 1, 0], turning: 1, shape: "network" },
    pointer = { x: 0, y: 0, on: false };
  let world = { named: [], hearts: [], all: [] },
    mode = "orbit",
    trip = null,
    touring = false,
    aimed = null,
    near = null,
    last = 0,
    sharp = 1,
    slow = 0,
    step = 0,
    flow = 0,
    busy = 0,
    wantBusy = 0,
    focus = 0,
    wasPinched = false,
    handUntil = 0;
  let points = makeSpirals(110),
    net = new Network(LAYERS),
    learning = true,
    rounds = 0,
    loss = 0,
    ticks = 0,
    lessons = 0;
  canvas.tabIndex = 0;
  canvas.setAttribute(
    "aria-label",
    "A neural network in three dimensions. Drag to turn it, the wheel zooms, Enter opens the chosen neuron. The names are buttons.",
  );
  const button = (text, act, className = "plain") => {
    const made = element("button", text, className);
    made.addEventListener("click", () => {
      act();
      canvas.focus();
    });
    return made;
  };
  const active = () =>
    document.body.dataset.view === "dive" &&
    !document.body.classList.contains("focus") &&
    document.getElementById("panel").hidden &&
    document.getElementById("task").hidden;
  const scratch = setupScratch({
    element,
    toast,
    voice,
    onStory: (open) => document.body.classList.toggle("in-story", open),
  });
  const inBrain = () => form.shape === "brain",
    steered = () => active() && !inBrain();
  const bench = setupBench({
    element,
    toast,
    post,
    stream,
    markdown,
    box,
    onWork: (working) => {
      wantBusy = working ? 1 : 0;
    },
    onOpen: (open) => {
      box.classList.toggle("working", open);
    },
  });

  // Starts the drawing, also after the graphics card dropped it, and says in words what went wrong.
  function startDrawing() {
    try {
      drawing = createDrawing(canvas);
      if (!drawing) tellDrawing("this browser has no WebGL 2");
    } catch (error) {
      drawing = null;
      tellDrawing(error.message);
    }
  }

  function tellDrawing(trouble) {
    let card = "";
    try {
      card = drawing ? drawing.about() : "";
    } catch {
      /* the name is only extra */
    }
    note.textContent = `Drawing: ${trouble}. ${card || ""}`;
    console.warn(note.textContent);
  }

  // The sea is only grown again when it is open and something in it really changed.
  let waiting = null,
    grown = "";
  function load(groups, relations) {
    waiting = { groups, relations };
    if (active()) settle();
  }

  function settle() {
    const key = JSON.stringify(
      waiting?.groups.map((group) => [group.title, group.items.map((item) => [item.name, item.state])]),
    );
    if (!drawing || !waiting || key === grown) return;
    grown = key;
    world = grow(waiting.groups, waiting.relations);
    drawing.load(world);
    aimed = near = trip = null;
    names.replaceChildren(
      ...world.hearts.map((heart) => {
        heart.label = button(heart.title, () => visit(heart), "heart");
        heart.label.hidden = true;
        return heart.label;
      }),
      ...world.named.map((node) => {
        node.label = button(node.item.name, () => use(node), "");
        node.label.hidden = true;
        node.label.addEventListener("pointerenter", () => {
          near = node;
        });
        node.label.addEventListener("pointerleave", () => {
          if (near === node) near = null;
        });
        return node.label;
      }),
    );
  }

  // Shapes
  function setShape(shape) {
    if (inBrain() && shape !== "brain") {
      scratch.close();
      form.shape = "network";
    }
    if (shape === "brain") form.shape = shape;
    else if (shape !== form.shape) {
      const share = form.turning,
        now = form.before.map((value, k) => value + (form.after[k] - value) * share);
      Object.assign(form, {
        before: now,
        after: SHAPES.map((name) => (name === shape ? 1 : 0)),
        turning: calm ? 1 : 0,
        shape,
      });
    }
    try {
      localStorage.setItem(KEPT_SHAPE, shape);
    } catch {
      /* storage can be blocked */
    }
    touring = false;
    if (shape === "brain") mode = "orbit";
    else if (shape === "sea") {
      mode = "swim";
      trip = { to: [0, -GAP * 0 + 8, 50], down: -0.01 };
    } else {
      whole();
    }
    showBar();
  }

  function whole() {
    if (form.shape === "sea" || inBrain()) return setShape("network");
    mode = "orbit";
    trip = null;
    Object.assign(view, {
      node: null,
      spot: [...CENTER],
      far: WHOLE[form.shape],
      tilt: form.shape === "space" ? -0.42 : -0.12,
      turn: form.shape === "space" ? me.turn : FRONT,
      grip: 0.05,
    });
    showBar();
  }

  function visit(node) {
    if (form.shape === "sea") return swimTo(node);
    mode = "orbit";
    trip = null;
    Object.assign(view, { node, far: node.hub ? 34 : 15, grip: 0.05 });
    showBar();
  }

  // Moving
  const levelNow = () => limit(Math.floor((42 - me.at[1]) / GAP), 0, LEVELS.length - 1);
  const halt = () => {
    trip = null;
    touring = false;
    Object.assign(steer, { ahead: 0, turn: 0, tilt: 0, until: 0 });
    view.idle = performance.now() + 60000;
  };

  function setMode(next) {
    if (next === "walk" && form.shape !== "sea") setShape("sea");
    if (next === "orbit" && form.shape === "sea") return setShape("network");
    halt();
    if (next === "orbit") {
      mode = "orbit";
      return whole();
    }
    mode = next;
    if (next === "walk") me.tilt *= 0.3;
    showBar();
  }

  function swimTo(node, then) {
    const from = minus(me.at, node.here),
      far = size(from) || 1,
      stop = Math.min(far, 12);
    mode = "swim";
    trip = { to: node.here.map((value, k) => value + (from[k] / far) * stop), node, then };
    showBar();
  }

  function diveTo(level) {
    if (form.shape !== "sea") setShape("sea");
    const goal = limit(level, 0, LEVELS.length - 1);
    mode = "swim";
    touring = false;
    const r = Math.hypot(me.at[0], me.at[2]),
      keep = r > 40 ? 40 / r : 1;
    trip = { to: [me.at[0] * keep, -GAP * goal + 8, me.at[2] * keep], down: Math.sign(-GAP * goal + 8 - me.at[1]) };
    toast(LEVELS[goal].title);
    showBar();
  }

  function use(node) {
    if (!node) return;
    if (node.far > REACH) {
      touring = false;
      return mode === "orbit" ? visit(node) : swimTo(node);
    }
    halt();
    pressed.clear();
    node.item.act();
  }

  function tour() {
    touring = !touring;
    trip = null;
    showBar();
  }

  function face(goalTurn, goalTilt, share) {
    me.turn += Math.atan2(Math.sin(goalTurn - me.turn), Math.cos(goalTurn - me.turn)) * share;
    me.tilt += (goalTilt - me.tilt) * share;
  }

  function travel(passed, now) {
    const away = minus(trip.to, me.at),
      far = size(away),
      pace = Math.min(44, far * 1.7 + 1.5);
    away.forEach((value, k) => {
      me.speed[k] += ((value / (far || 1)) * pace - me.speed[k]) * Math.min(1, passed * 3);
    });
    if (trip.node) {
      const way = minus(trip.node.here, me.at);
      face(Math.atan2(way[0], -way[2]), Math.atan2(way[1], Math.hypot(way[0], way[2])), Math.min(1, passed * 2.6));
    } else
      face(
        Math.hypot(me.at[0], me.at[2]) > 8 ? Math.atan2(-me.at[0], me.at[2]) : me.turn,
        far > 20 ? trip.down * 0.8 : 0.02,
        Math.min(1, passed * 2.8),
      );
    if (far > 0.8 || (trip.down && Math.abs(me.tilt - 0.02) > 0.05)) return;
    const { then } = trip;
    trip = null;
    if (then) then();
    else if (touring) steer.wait = now + 2600;
  }

  const has = (name) => (pressed.has(name) ? 1 : 0);
  function circle(passed, now) {
    const led = now < steer.until,
      fast = has("fast") ? 2 : 1,
      turn = (has("right") + has("turnRight") - has("left") - has("turnLeft")) * 1.1 * fast + (led ? steer.turn : 0),
      closer = has("ahead") - has("back") + (led ? steer.ahead : 0),
      rise = has("up") - has("down");
    if (turn || closer || rise) {
      view.idle = now + 5000;
      if (touring) {
        touring = false;
        showBar();
      }
    }
    if (touring && now > (steer.wait || 0)) {
      const next = world.named[Math.floor(Math.random() * world.named.length)];
      if (next) Object.assign(view, { node: next, far: 17, grip: 0.05 });
      steer.wait = now + 5200;
    }
    if (near || (pointer.on && aimed && !led)) view.idle = Math.max(view.idle, now + 1200);
    const resting = now > view.idle && !calm && values.turning,
      swaying = form.shape === "network" && !view.node && !touring;
    view.turn += (turn + (resting && !swaying ? (touring ? 0.12 : 0.055) : 0)) * passed;
    if (resting && swaying)
      view.turn +=
        (FRONT + 0.24 * Math.sin(now * 0.00016 * (values.speed / 100)) - view.turn) * Math.min(1, passed * 0.25);
    view.tilt = limit(view.tilt + ((led ? steer.tilt : 0) - rise * 0.8) * passed, -1.4, 1.4);
    view.far = limit(view.far * Math.exp(-closer * 1.1 * fast * passed), 9, 210);
    if (view.node) view.spot = view.node.here || view.spot;
    view.grip = Math.min(1, view.grip + passed * 0.45);
    const share = Math.min(1, passed * (1 + 13 * view.grip ** 2));
    face(view.turn, view.tilt, share);
    const back = [Math.sin(me.turn) * Math.cos(me.tilt), Math.sin(me.tilt), -Math.cos(me.turn) * Math.cos(me.tilt)];
    me.at = me.at.map((value, k) => value + (view.spot[k] - back[k] * view.far - value) * share);
    me.speed = [0, 0, 0];
  }

  function move(passed, now) {
    if (mode === "orbit") return circle(passed, now);
    const led = now < steer.until,
      walking = mode === "walk",
      sea = form.shape === "sea";
    if (pressed.size > has("fast")) {
      trip = null;
      if (touring) {
        touring = false;
        showBar();
      }
    }
    if (touring && !trip && now > (steer.wait || 0)) {
      const here = world.named.filter((node) => (!sea || node.depth === levelNow()) && node !== aimed);
      if (here.length) swimTo(here[Math.floor(Math.random() * here.length)]);
    }
    me.turn += ((has("turnRight") - has("turnLeft")) * 1.5 + (led ? steer.turn : 0)) * passed;
    me.tilt = limit(me.tilt + (led ? steer.tilt : 0) * passed, -1.45, 1.45);
    if (trip) travel(passed, now);
    else {
      const ahead = has("ahead") - has("back") + (led ? steer.ahead : 0),
        side = has("right") - has("left"),
        rise = has("up") - has("down");
      const pace = (walking ? 8 : sea ? 15 : 22) * (has("fast") ? 2.2 : 1),
        flat = walking ? 1 : Math.cos(me.tilt),
        s = Math.sin(me.turn),
        c = Math.cos(me.turn);
      const wish = [
          (s * flat * ahead + c * side) * pace,
          walking ? 0 : (Math.sin(me.tilt) * ahead + rise) * pace,
          (-c * flat * ahead + s * side) * pace,
        ],
        grip = Math.min(1, passed * (walking ? 9 : 2.4));
      wish.forEach((value, k) => {
        me.speed[k] += (value - me.speed[k]) * grip;
      });
      if (walking) {
        step += Math.hypot(me.speed[0], me.speed[2]) * passed;
        const ground = -GAP * levelNow() + EYE + (calm ? 0 : Math.sin(step * 1.7) * 0.13);
        me.at[1] += (ground - me.at[1]) * Math.min(1, passed * 5);
        if (rise) setMode("swim");
      }
    }
    me.speed.forEach((value, k) => {
      me.at[k] += value * passed;
    });
    if (sea && form.turning === 1 && !trip) {
      const r = Math.hypot(me.at[0], me.at[2]);
      if (r > EDGE) {
        me.at[0] *= EDGE / r;
        me.at[2] *= EDGE / r;
      }
      me.at[1] = limit(me.at[1], -GAP * (LEVELS.length - 1) + 1.5, 32);
    } else if (!sea) {
      const away = minus(me.at, CENTER),
        far = size(away);
      if (far > 190) me.at = CENTER.map((value, k) => value + (away[k] / far) * 190);
    }
    for (const node of world.named) {
      const away = minus(me.at, node.here),
        far = size(away) || 0.01;
      if (far < 3) me.at = node.here.map((value, k) => value + (away[k] / far) * 3);
    }
  }

  // Names, the card of the chosen neuron, and the depth gauge
  function matrices(w, h) {
    const [st, ct, sp, cp] = [Math.sin(me.turn), Math.cos(me.turn), Math.sin(me.tilt), Math.cos(me.tilt)];
    const right = [ct, 0, st],
      ahead = [st * cp, sp, -ct * cp],
      up = [-st * sp, cp, ct * sp],
      dot = (a) => -(a[0] * me.at[0] + a[1] * me.at[1] + a[2] * me.at[2]);
    const f = 1 / Math.tan(0.56),
      close = 0.1,
      far = 600;
    return {
      right,
      up,
      ahead,
      f,
      view: [
        right[0],
        up[0],
        -ahead[0],
        0,
        right[1],
        up[1],
        -ahead[1],
        0,
        right[2],
        up[2],
        -ahead[2],
        0,
        dot(right),
        dot(up),
        -dot(ahead),
        1,
      ],
      lens: [
        (f * h) / w,
        0,
        0,
        0,
        0,
        f,
        0,
        0,
        0,
        0,
        (far + close) / (close - far),
        -1,
        0,
        0,
        (2 * far * close) / (close - far),
        0,
      ],
    };
  }

  function mark(seen, w, h, now) {
    const orbit = mode === "orbit",
      sea = form.shape === "sea",
      sight = sea ? 62 : 260,
      byHand = now < handUntil,
      shown = [];
    let best = null,
      score = orbit && !byHand ? 46 : 0.34;
    for (const node of [...world.named, ...world.hearts]) {
      const way = minus(node.here, me.at),
        far = size(way),
        z = way[0] * seen.ahead[0] + way[1] * seen.ahead[1] + way[2] * seen.ahead[2];
      node.far = far;
      node.seen =
        z > 0.5 && far < sight && !(node.hub && sea)
          ? [
              w / 2 + (((way[0] * seen.right[0] + way[2] * seen.right[2]) / z) * seen.f * h) / 2,
              h / 2 - (((way[0] * seen.up[0] + way[1] * seen.up[1] + way[2] * seen.up[2]) / z) * seen.f * h) / 2,
              z,
            ]
          : null;
      if (!node.seen) {
        if (!node.label.hidden) node.label.hidden = true;
        continue;
      }
      shown.push(node);
      if (node.hub) continue;
      const value =
        orbit && !byHand
          ? pointer.on
            ? Math.hypot(node.seen[0] - pointer.x, node.seen[1] - pointer.y)
            : 1e9
          : Math.acos(Math.min(1, z / far)) + far * (sea ? 0.0028 : 0.0008);
      if (value < score) {
        best = node;
        score = value;
      }
    }
    if (orbit) best = near || best || (view.node?.item ? view.node : null);
    if (best !== aimed) {
      aimed = best;
      showCard();
    } else if (aimed && card.dataset.near !== String(aimed.far <= REACH)) showCard();
    const taken = [],
      left = box.classList.contains("working") ? 420 : 0,
      right = box.classList.contains("working") ? 500 : 280,
      small = shown.length > 40 && !sea ? 11.5 : 12;
    shown.sort((a, b) => (b === aimed) - (a === aimed) || (b.heart ? 1 : 0) - (a.heart ? 1 : 0) || a.far - b.far);
    const shape = SHAPES.indexOf(form.shape);
    for (const node of shown) {
      const text = node.hub ? node.title : node.item.name,
        [x, y, z] = node.seen,
        font = node.hub ? limit(1500 / node.far, 15, 26) : limit((sea ? 300 : 480) / node.far, small, 19),
        wide = text.length * font * 0.58 + 18,
        top = y - (node.big[shape] * seen.f * h) / 2 / z - font * 1.3;
      const covered =
        x < left + wide / 2 ||
        (x > w - right - wide / 2 && (top < 630 || left)) ||
        (x < 480 && top < 200) ||
        (sea && x < 270 && Math.abs(top - h / 2) < 240) ||
        (form.shape === "network" && !left && x < 300 && top > h - 460);
      const free =
        !covered &&
        (sea || node.hub || node === aimed || node.far < 62) &&
        x > 40 &&
        x < w - 40 &&
        top > 96 &&
        top < h - (aimed ? 290 : 200) &&
        !taken.some(([a, b, c, d]) => Math.abs(a - x) < (c + wide) / 2 && Math.abs(b - top) < (d + font * 1.7) / 2);
      node.label.hidden = !free;
      if (!free) continue;
      taken.push([x, top, wide, font * 1.7]);
      node.label.className = node.hub ? "heart" : node === aimed ? "aimed" : "";
      node.label.style.cssText = `transform: translate(${x.toFixed(1)}px, ${top.toFixed(1)}px) translate(-50%, -50%); font-size: ${font.toFixed(1)}px; opacity: ${node === aimed || node.hub ? 1 : limit(sea ? 1.6 - node.far / 52 : 1.7 - node.far / 62, 0.55, 1).toFixed(2)}`;
    }
    if (!sea) return;
    gauge.style.setProperty("--depth", limit((10 - me.at[1]) / (GAP * (LEVELS.length - 1)), 0, 1));
    gauge.lastChild.textContent = `${Math.max(0, Math.round(14 - me.at[1]))} m`;
    const level = levelNow();
    if (gauge.dataset.level !== String(level)) {
      gauge.dataset.level = level;
      [...gauge.querySelectorAll("button")].forEach((made, i) => made.setAttribute("aria-pressed", i === level));
    }
  }

  function showCard() {
    card.hidden = !aimed;
    if (!aimed) return;
    const node = aimed,
      close = node.far <= REACH,
      text = element("div", "");
    card.dataset.near = close;
    text.append(element("b", node.item.name), element("small", node.item.about || node.group));
    card.replaceChildren(
      text,
      button(
        "Open",
        () => {
          halt();
          node.item.act();
        },
        "main",
      ),
      ...(close ? [] : [button("Go to it", () => use(node))]),
    );
  }

  // The learning network
  function learn() {
    if (learning && values.training) {
      let total = 0;
      for (let i = 0; i < 24; i++) total += net.train(points[Math.floor(Math.random() * points.length)], 0.03);
      loss = loss ? loss * 0.95 + (total / 24) * 0.05 : total / 24;
      rounds++;
    }
    const sample = points[Math.floor(performance.now() / 900) % points.length];
    net.forward(features(sample.x, sample.y));
    drawing.feed(net);
    if (form.shape !== "network" || box.classList.contains("working") || lessons++ % 10) return;
    const map = lesson.querySelector("canvas").getContext("2d"),
      cells = 30,
      cell = 150 / cells,
      result = macroF1(points, net);
    for (let x = 0; x < cells; x++)
      for (let y = 0; y < cells; y++) {
        map.fillStyle = REGION_COLORS[net.predict((x / cells) * 2 - 1, (y / cells) * 2 - 1)];
        map.fillRect(x * cell, y * cell, cell + 0.5, cell + 0.5);
      }
    for (const point of points) {
      map.fillStyle = SAMPLE_COLORS[point.label];
      map.fillRect((point.x + 1) * 75 - 1, (point.y + 1) * 75 - 1, 2.4, 2.4);
    }
    [loss.toFixed(3), `${Math.round(result.accuracy * 100)}%`, result.f1.toFixed(2), rounds].forEach((value, i) => {
      lesson.querySelectorAll("b")[i].textContent = value;
    });
  }

  function buildLesson() {
    const map = Object.assign(document.createElement("canvas"), { width: 150, height: 150 }),
      facts = element("dl", ""),
      row = element("div", "", "row"),
      pause = button("Pause", () => {
        learning = !learning;
        pause.textContent = learning ? "Pause" : "Learn";
      });
    map.setAttribute("aria-label", "The three spirals and how the network divides them");
    for (const name of ["Loss", "Accuracy", "F1", "Rounds"]) {
      const part = element("div", "");
      part.append(element("b", "0"), element("span", name));
      facts.append(part);
    }
    row.append(
      pause,
      button("Start again", () => {
        points = makeSpirals(110);
        net = new Network(LAYERS);
        loss = rounds = 0;
      }),
    );
    lesson.append(facts, map, row);
  }

  function showBar() {
    const [shapes, modes] = bar.children;
    [...shapes.children].forEach((made) => made.setAttribute("aria-pressed", made.dataset.key === form.shape));
    [...modes.children].forEach((made) =>
      made.setAttribute("aria-pressed", made.dataset.key === "tour" ? touring : made.dataset.key === mode && !touring),
    );
    box.dataset.shape = form.shape;
    const kind = mode === "orbit" ? "orbit" : "swim";
    if (help.dataset.kind === kind) return;
    help.dataset.kind = kind;
    help.replaceChildren(
      ...HELP[kind].flatMap(([sign, does]) => [
        element("dt", sign, /^[\w ]/.test(sign) ? "" : "sign"),
        element("dd", does),
      ]),
    );
  }

  function build() {
    const group = (label, entries) => {
      const made = element("div", "", "choices-row");
      made.setAttribute("role", "group");
      made.setAttribute("aria-label", label);
      made.append(
        ...entries.map(([key, text, act]) => {
          const one = button(text, act);
          one.dataset.key = key;
          return one;
        }),
      );
      return made;
    };
    gauge.append(
      element("i", ""),
      ...LEVELS.map(({ title }, i) => {
        const made = button(title, () => diveTo(i), "");
        made.style.top = `${(i / (LEVELS.length - 1)) * 100}%`;
        return made;
      }),
      element("span", ""),
    );
    bar.append(
      group(
        "Shape",
        Object.entries(SHAPE_NAMES).map(([key, text]) => [key, text, () => setShape(key)]),
      ),
      group("Movement", [
        ["orbit", "Turn", () => setMode("orbit")],
        ["swim", "Swim", () => setMode("swim")],
        ["walk", "Walk", () => setMode("walk")],
        ["tour", "Tour", tour],
      ]),
      group("Tools", [
        ["bench", "LLM and RAG", () => bench.toggle()],
        ["whole", "See everything", whole],
        ["tools", "More tools", () => panels.open("lab")],
        [
          "tuner",
          "Adjust",
          () => {
            tuner.hidden = !tuner.hidden;
            lesson.classList.toggle("quiet", !tuner.hidden);
          },
        ],
      ]),
    );
    tuner.append(
      slider(element, "Speed", "speed", 0, 200),
      slider(element, "Glow", "glow", 20, 200),
      slider(element, "Connections", "links", 0, 200),
      slider(element, "Size of the neurons", "size", 50, 180),
      tick(element, "Show the names", "names"),
      tick(element, "Turn by itself", "turning"),
      tick(element, "Keep learning", "training"),
    );
    tuner.hidden = true;
    buildLesson();
    box.replaceChildren(canvas, names, gauge, scratch.element, bar, help, note, lesson, tuner, card, bench.element);
    card.hidden = true;
    let wanted = "brain";
    try {
      wanted = localStorage.getItem(KEPT_SHAPE) || wanted;
    } catch {
      /* storage can be blocked */
    }
    if (wanted === "brain") form.shape = wanted;
    else if (wanted !== "network" && SHAPE_NAMES[wanted]) {
      setShape(wanted);
      form.before = form.after;
      form.turning = 1;
    }
    showBar();
  }

  function listen() {
    let drag = null;
    const spot = (event) => {
      const place = canvas.getBoundingClientRect();
      Object.assign(pointer, { x: event.clientX - place.left, y: event.clientY - place.top, on: true });
    };
    canvas.addEventListener("pointerdown", (event) => {
      spot(event);
      drag = { x: event.clientX, y: event.clientY, moved: 0 };
      canvas.setPointerCapture(event.pointerId);
      canvas.focus();
    });
    canvas.addEventListener("pointerleave", () => {
      pointer.on = false;
    });
    canvas.addEventListener("pointermove", (event) => {
      spot(event);
      if (!drag) return;
      const dx = event.clientX - drag.x,
        dy = event.clientY - drag.y;
      Object.assign(drag, { x: event.clientX, y: event.clientY, moved: drag.moved + Math.abs(dx) + Math.abs(dy) });
      if (drag.moved < 5) return;
      trip = null;
      if (mode === "orbit") {
        view.turn -= dx * 0.005;
        view.tilt = limit(view.tilt - dy * 0.004, -1.4, 1.4);
        Object.assign(view, { grip: 1, idle: performance.now() + 5000 });
      } else {
        me.turn += dx * 0.0034;
        me.tilt = limit(me.tilt - dy * 0.0034, -1.45, 1.45);
      }
    });
    canvas.addEventListener("pointerup", (event) => {
      const start = drag,
        place = canvas.getBoundingClientRect();
      drag = null;
      if (!start || start.moved >= 5) return;
      const close = [...world.named, ...world.hearts]
        .filter((node) => node.seen)
        .map((node) => [
          Math.hypot(node.seen[0] + place.left - event.clientX, node.seen[1] + place.top - event.clientY),
          node,
        ])
        .sort((a, b) => a[0] - b[0])[0];
      if (close?.[0] < 46) (close[1].hub ? visit : use)(close[1]);
    });
    canvas.addEventListener("dblclick", () => {
      if (!aimed && mode === "orbit") whole();
    });
    canvas.addEventListener("pointercancel", () => {
      drag = null;
    });
    canvas.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault();
        if (mode === "orbit") {
          view.far = limit(view.far * Math.exp(event.deltaY * 0.0011), 9, 210);
          view.grip = Math.max(view.grip, 0.5);
          view.idle = performance.now() + 3000;
          return;
        }
        trip = null;
        const push = limit(-event.deltaY * 0.09, -16, 16),
          flat = mode === "walk" ? 1 : Math.cos(me.tilt);
        [Math.sin(me.turn) * flat, mode === "walk" ? 0 : Math.sin(me.tilt), -Math.cos(me.turn) * flat].forEach(
          (value, k) => {
            me.speed[k] += value * push;
          },
        );
      },
      { passive: false },
    );
    document.addEventListener("keydown", (event) => {
      if (
        !steered() ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.target.matches("input, textarea, select, summary")
      )
        return;
      if (event.code === "Enter" && event.target === canvas) return aimed && (halt(), aimed.item.act());
      if (!KEYS[event.code]) return;
      event.preventDefault();
      pressed.add(KEYS[event.code]);
    });
    document.addEventListener("keyup", (event) => {
      if (!KEYS[event.code]) return;
      pressed.delete(KEYS[event.code]);
      if (event.code === "Space" && active() && event.target.matches("button")) event.preventDefault();
    });
    addEventListener("blur", () => pressed.clear());
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      tellDrawing("the graphics card dropped it, starting again");
    });
    canvas.addEventListener("webglcontextrestored", () => {
      sharp = Math.min(sharp, 0.66);
      startDrawing();
      if (drawing) {
        drawing.load(world);
        note.textContent = "";
      }
    });
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (now - last < 14) return;
    const spent = now - last,
      w = box.clientWidth,
      h = box.clientHeight,
      passed = Math.min(0.05, spent / 1000);
    last = now;
    scratch.run(active() && inBrain());
    if (!steered() || !w || !drawing?.ready()) return;
    slow = slow * 0.95 + (spent > 26 ? 0.05 : 0);
    if (slow > 0.7 && sharp > 0.5) {
      sharp -= 0.17;
      slow = 0;
    }
    form.turning = Math.min(1, form.turning + passed / 2.4);
    busy += (Math.max(wantBusy, document.body.dataset.mode === "thinking" ? 1 : 0) - busy) * Math.min(1, passed * 3);
    flow += passed * (1 + busy * 2.5) * (values.speed / 100);
    focus += ((aimed && form.shape !== "sea" ? 1 : 0) - focus) * Math.min(1, passed * 5);
    if (ticks++ % (values.detail === "fast" ? 6 : 3) === 0) learn();
    names.classList.toggle("quiet", !values.names);
    for (const node of world.named) node.here = placeOf(node, form);
    for (const node of world.hearts) node.here = placeOf(node, form);
    move(passed, now);
    const seen = matrices(w, h);
    const scene = {
      now,
      flow,
      eye: me.at,
      view: seen.view,
      lens: seen.lens,
      before: form.before,
      after: form.after,
      turning: form.turning,
      aimed: aimed ? aimed.id : -1,
      focus,
      busy,
      dense:
        values.detail === "fast" ? 0.7 : Math.min(devicePixelRatio || 1, 1.5) * (values.detail === "high" ? 1 : sharp),
      w,
      h,
      glow: values.glow / 100,
      link: values.links / 100,
      big: values.size / 100,
      light: values.detail === "fast",
    };
    drawing.paint(scene);
    if (now > checkAt) {
      checkAt = now + 1500;
      const trouble = drawing.check(scene);
      if (trouble) {
        tellDrawing(trouble);
        drawing.paint(scene);
      }
    }
    mark(seen, w, h, now);
  }

  // Hands: an open palm moves, the other signs are held for a moment.
  const nextShape = () => {
    const all = Object.keys(SHAPE_NAMES);
    setShape(all[(all.indexOf(form.shape) + 1) % all.length]);
  };
  const held = followHand({
    repeats: () => false,
    onSwipe() {},
    onDrag() {},
    onHold(name) {
      if (name === "ILoveYou") leave();
      else if (inBrain()) scratch.signs[name]?.[1]();
      else if (mode === "orbit") nextShape();
      else if (name === "Thumb_Down") diveTo(form.shape === "sea" ? levelNow() + 1 : 0);
      else diveTo(levelNow() - 1);
    },
  });

  function hand(points21, name, now) {
    if (inBrain()) return handInBrain(points21, name, now);
    const said =
      mode === "orbit"
        ? { Thumb_Down: "Next shape", ILoveYou: "Leave" }
        : { Thumb_Down: "Dive deeper", Pointing_Up: "Rise", ILoveYou: "Leave" };
    const shape = points21 ? handShape(points21) : null,
      look = held(points21, said[name] ? name : "", now),
      pinched = look.state === "pinch";
    if (shape) handUntil = now + 1500;
    if (pinched && !wasPinched && aimed) use(aimed);
    wasPinched = pinched;
    if (pinched)
      return { sign: "🤏", said: aimed ? aimed.item.name : "Bring a neuron to the middle first", progress: 1 };
    if (said[name] && look.name) return { sign: name, said: said[look.name] || "", progress: look.progress };
    if (name === "Closed_Fist") {
      halt();
      showBar();
      return { sign: name, said: "Stop", progress: 1 };
    }
    if (mode === "orbit" && (name === "Pointing_Up" || name === "Victory")) {
      Object.assign(steer, { ahead: name === "Victory" ? -0.6 : 0.6, turn: 0, tilt: 0, until: now + 260 });
      return { sign: name, said: name === "Victory" ? "Farther" : "Closer", progress: 1 };
    }
    if (name === "Victory" || shape?.open) {
      const x = (0.5 - shape.palm.x) * 2,
        y = (0.52 - shape.palm.y) * 2,
        easy = (value) => Math.sign(value) * Math.max(0, Math.abs(value) - 0.16),
        back = name === "Victory";
      if (trip) {
        trip = null;
        touring = false;
        showBar();
      }
      Object.assign(
        steer,
        back
          ? { ahead: -0.7, turn: 0, tilt: 0 }
          : {
              ahead: mode === "orbit" ? 0 : 0.8,
              turn: easy(x) * (mode === "orbit" ? 2.2 : 1.7),
              tilt: mode === "walk" ? 0 : easy(y) * 1.1,
            },
        { until: now + 260 },
      );
      const way =
        Math.abs(steer.turn) > Math.abs(steer.tilt)
          ? steer.turn > 0
            ? "right"
            : "left"
          : steer.tilt > 0
            ? "up"
            : steer.tilt < 0
              ? "down"
              : "";
      return {
        sign: back ? name : "Open_Palm",
        said: back
          ? "Back"
          : `${{ orbit: "Turn", walk: "Walk", swim: "Swim" }[mode]} ${way || (mode === "orbit" ? "with your hand" : "ahead")}`,
        progress: 1,
      };
    }
    return shape ? { hud: "Hand seen, open your palm to move" } : { hud: "No hand in the picture" };
  }

  function handInBrain(points21, name, now) {
    const shape = points21 ? handShape(points21) : null,
      sign = scratch.signs[name] || name === "ILoveYou" ? name : "",
      look = held(points21, sign, now);
    if (sign && look.name) return { sign, said: scratch.signs[sign]?.[0] || "Leave", progress: look.progress };
    if (!shape?.open) return { hud: shape ? "Hand seen, open your palm to move" : "No hand in the picture" };
    scratch.hand(shape);
    return { sign: "Open_Palm", said: "Turn with your hand", progress: 1 };
  }

  // Voice, and the names other parts of Eyado use
  function show(title) {
    const hub = world.hearts.find((node) => node.title === title);
    if (form.shape === "sea" || !hub) setShape("space");
    if (hub) visit(hub);
  }

  const go = (ahead, turn, time) => {
    trip = null;
    touring = false;
    Object.assign(steer, { ahead, turn, tilt: 0, until: performance.now() + time });
    showBar();
  };
  function say(request, spoken) {
    if (/^(ال)?(دماغ|brain)$|من الصفر|from zero/i.test(request)) {
      setShape("brain");
      return true;
    }
    if (inBrain() && scratch.say(request)) return true;
    const orders = [
      [
        /^(وقف|قف|stop)/i,
        () => {
          halt();
          showBar();
        },
      ],
      [/^(قر[ّ]?ب|كب[ّ]?ر|closer|zoom in)/i, () => go(0.8, 0, 900)],
      [/^(بع[ّ]?د|صغ[ّ]?ر|farther|zoom out|ارجع|لورا|back)/i, () => go(-0.8, 0, 1500)],
      [/^(يمين|لف يمين|right)/i, () => go(mode === "orbit" ? 0 : 0.3, 0.9, 1000)],
      [/^(يسار|شمال|لف يسار|left)/i, () => go(mode === "orbit" ? 0 : 0.3, -0.9, 1000)],
      [/rag|راق|llm|نموذج|موديل/i, () => bench.open()],
      [/(شبكة|شبكه|network)$/i, () => setShape("network")],
      [/(فضاء|space|مجموعة شمسية)$/i, () => setShape("space")],
      [/(بحر|sea)$/i, () => setShape("sea")],
      [/^(كل اشي|كامل|everything|whole)/i, whole],
      [/^([اإ]?غوص|انزل|dive|deeper)/i, () => diveTo(form.shape === "sea" ? levelNow() + 1 : 0)],
      [/^([اإ]?طلع|ارتفع|rise|surface)/i, () => diveTo(levelNow() - 1)],
      [
        /^(جولة|لفلفني|tour)/i,
        () => {
          if (!touring) tour();
        },
      ],
      [/^([اإ]?خرج|سكر|leave|exit)/i, leave],
      [/^(افتحه|افتحها|افتح|open|open it)$/i, () => aimed && aimed.item.act()],
    ];
    const node = world.named.find(
      (one) =>
        one.item.name.length > 1 &&
        (request.toLowerCase().includes(one.item.name.toLowerCase()) || spoken[one.item.name]?.test(request)),
    );
    const order = orders.find(([pattern]) => pattern.test(request));
    if (order && !(node && /افتح|روح|open|go to/i.test(request) && request.split(/\s+/).length > 1)) {
      order[1]();
      return true;
    }
    if (node) {
      if (/افتح|open/i.test(request)) node.item.act();
      else if (mode === "orbit") visit(node);
      else swimTo(node);
      return true;
    }
    if (/^([اإ]?مشي|walk)/i.test(request)) {
      setMode("walk");
      go(0.9, 0, 4000);
      return true;
    }
    if (/^([اإ]?سبح|swim)/i.test(request)) {
      setMode("swim");
      go(0.9, 0, 4000);
      return true;
    }
    return false;
  }

  build();
  listen();
  requestAnimationFrame(frame);
  return {
    load,
    hand,
    say,
    active,
    steered,
    bench,
    show,
    shape: setShape,
    close: scratch.close,
    enter() {
      pressed.clear();
      settle();
      document.activeElement?.blur();
      canvas.focus();
    },
    where: () => ({
      ...(inBrain() && { story: scratch.where() }),
      at: [...me.at],
      turn: me.turn,
      level: LEVELS[levelNow()].title,
      mode,
      shape: form.shape,
      turning: form.turning,
      touring,
      aimed: aimed?.item.name,
      trip: Boolean(trip),
      rounds,
      loss,
      sharp,
    }),
  };
}
