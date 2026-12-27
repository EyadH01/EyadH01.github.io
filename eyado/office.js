// The floor of the team: 40 characters in eight places. Drag one to another place, press one to talk to it, or give a whole place its work.
import { createClay, onto, still, turnBy, turned } from "./clay.js";
import { BALL, BOX, DARK, GOLD, INK, PEOPLE, RED, STEEL, TUBE, WHITE, WOOD, bodyOf, hex, ring } from "./people.js";
import { markdown } from "./markdown.js";
import { READY } from "./ready.js";
import { values } from "./settings.js";
import { language } from "./words.js";

const KEPT = "eyado-floor-2",
  HALF = [5.3, 4.3],
  SPEED = 4.2,
  ZOOM = 1 / Math.tan(0.235);
export const PLACES = [
  {
    id: "workshop",
    en: "Workshop",
    ar: "الورشة",
    about: "Builds: backend, apps, databases, Odoo",
    color: hex("#c2683a"),
    wide: [-17.55, -5.3],
    tall: [-5.8, -17.1],
  },
  {
    id: "lab",
    en: "Lab",
    ar: "المختبر",
    about: "Plans, searches, measures and teaches",
    color: hex("#6a55c9"),
    wide: [-5.85, -5.3],
    tall: [5.8, -17.1],
  },
  {
    id: "check",
    en: "Checking room",
    ar: "غرفة الفحص",
    about: "Tests, reviews, secures, speeds up and judges",
    color: hex("#2f8fb8"),
    wide: [5.85, -5.3],
    tall: [-5.8, -5.7],
  },
  {
    id: "servers",
    en: "Server room",
    ar: "غرفة السيرفرات",
    about: "Servers, logs, GitHub and automation",
    color: hex("#5a6fa8"),
    wide: [17.55, -5.3],
    tall: [5.8, -5.7],
  },
  {
    id: "career",
    en: "Career office",
    ar: "مكتب الوظائف",
    about: "CV, jobs, scholarships, interviews, dates",
    color: hex("#3a9a66"),
    wide: [-17.55, 5.3],
    tall: [-5.8, 5.7],
  },
  {
    id: "business",
    en: "Business office",
    ar: "المكتب التجاري",
    about: "Customers, offers, accounting and messages",
    color: hex("#b8475f"),
    wide: [-5.85, 5.3],
    tall: [5.8, 5.7],
  },
  {
    id: "media",
    en: "Studio",
    ar: "الاستوديو",
    about: "Design, writing, video, voice and marketing",
    color: hex("#a8567f"),
    wide: [5.85, 5.3],
    tall: [-5.8, 17.1],
  },
  {
    id: "desk",
    en: "Your desk",
    ar: "مكتبك",
    about: "Whoever stands here answers your next message",
    color: hex("#c98f35"),
    wide: [17.55, 5.3],
    tall: [5.8, 17.1],
  },
];
const limit = (value, low, high) => Math.max(low, Math.min(high, value)),
  between = (a, b, t) => a + (b - a) * t,
  soft = (t) => {
    const a = limit(t, 0, 1);
    return a * a * (3 - 2 * a);
  };
const PALE = hex("#cfe0ff"),
  LEAF = hex("#4fae6a"),
  CLOTH = hex("#d9708f"),
  MINT = hex("#7dffb8"),
  SKY = hex("#8fc4ff");

// What stands in each place: where, how large, its form, its color, how it is turned, its own light.
const table = (x, z, wide, deep, color = WOOD) => [
  [[x, 0.92, z], [wide, 0.07, deep], BOX, color],
  ...[
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].map(([a, b]) => [[x + a * (wide - 0.16), 0.45, z + b * (deep - 0.14)], [0.07, 0.45, 0.07], TUBE, DARK]),
];
const screen = (x, z, color, wide = 0.62, y = 1.5) => [
  [[x, y, z], [wide, 0.4, 0.05], BOX, INK],
  [[x, y, z + 0.05], [wide - 0.07, 0.33, 0.02], BOX, color, null, 0.95],
  [[x, 1.05, z], [0.06, 0.12, 0.06], TUBE, DARK],
];
const plant = (x, z, big = 1) => [
  [[x, 0.25 * big, z], [0.26 * big, 0.26 * big, 0.26 * big], TUBE, hex("#d98f5f")],
  ...[
    [0, 0.95, 0, 0],
    [0.24, 0.8, 0.05, -0.5],
    [-0.24, 0.82, 0.02, 0.5],
    [0.04, 0.78, 0.22, 0],
  ].map(([a, y, b, lean]) => [
    [x + a * big, y * big, z + b * big],
    [0.14 * big, 0.44 * big, 0.1 * big],
    BALL,
    LEAF,
    [b ? 0.5 : 0, 0, lean],
  ]),
];
const rack = (x, z) => [
  [[x, 1.1, z], [0.52, 1.1, 0.42], BOX, INK],
  ...Array.from({ length: 6 }, (_, i) => [[x, 0.34 + i * 0.3, z + 0.42], [0.42, 0.1, 0.03], BOX, DARK]),
  ...Array.from({ length: 12 }, (_, i) => [
    [x - 0.28 + (i % 2) * 0.13, 0.34 + Math.floor(i / 2) * 0.3, z + 0.46],
    [0.035, 0.035, 0.02],
    BALL,
    i % 5 === 1 ? hex("#ffb784") : MINT,
    null,
    "blink",
  ]),
];
const FURNITURE = {
  workshop: [
    ...table(-1.7, -3.1, 2.2, 0.72),
    ...screen(-2.7, -3.35, SKY),
    ...screen(-1.2, -3.35, hex("#ffb784")),
    [[2.9, 1.1, -3.6], [1.35, 1.1, 0.08], BOX, hex("#3b4672")],
    ...[
      [-0.8, 1.7, "#ff6b57"],
      [-0.2, 1.4, "#ffcf6e"],
      [0.45, 1.75, "#8fc4ff"],
      [0.9, 1.3, "#7dffb8"],
      [-0.6, 0.9, "#8fa0c4"],
      [0.3, 0.85, "#ff9a6b"],
    ].map(([x, y, color]) => [[2.9 + x, y, -3.48], [0.09, 0.26, 0.05], [0.4, 0.6, 0], hex(color)]),
    [[4.3, 0.42, -1.6], [0.42, 0.42, 0.42], BOX, hex("#a8714a")],
    [[4.2, 1.12, -1.65], [0.28, 0.28, 0.28], BOX, hex("#c98a5a"), [0, 0.5, 0]],
    [[0.9, 1.16, -3.1], [0.34, 0.1, 0.34], ring(0.7, 0.4), GOLD, [1.57, 0, 0], "spin"],
  ],
  lab: [
    [[-2.6, 0.5, -2.7], [0.95, 0.5, 0.95], TUBE, hex("#4a4f86")],
    [[-2.6, 1.05, -2.7], [1.08, 0.06, 1.08], TUBE, hex("#7a80c4")],
    [[-2.6, 1.85, -2.7], [0.55, 0.5, 0.55], BALL, hex("#b08cff"), null, "breathe"],
    [[-2.6, 1.85, -2.7], [0.78, 0.05, 0.78], ring(0.95), hex("#ffb784"), [0.4, 0, 0.3], "orbit"],
    ...rack(1.3, -3.4),
    ...rack(2.6, -3.4),
    [[0, 1.7, -3.85], [0.62, 0.62, 0.05], BOX, WHITE],
    ...[0.18, 0.3, 0.24, 0.42].map((high, i) => [
      [-0.36 + i * 0.24, 1.28 + high, -3.76],
      [0.07, high, 0.03],
      BOX,
      [hex("#8fc4ff"), GOLD, hex("#ff9a6b"), hex("#7dffb8")][i],
      null,
      0.3,
    ]),
    ...plant(4.4, -3, 1.1),
  ],
  check: [
    [[-2.5, 1.35, -2.9], [1.25, 0.2, 1.25], ring(0.86, 0.6), STEEL, [1.57, 0, 0]],
    [[-2.5, 1.35, -2.9], [1.02, 0.03, 1.02], ring(0.97), MINT, [1.57, 0, 0], "blink"],
    [[-2.5, 0.14, -2.9], [1.1, 0.14, 0.6], BOX, DARK],
    ...table(1.6, -3.1, 1.7, 0.7, hex("#8a93b8")),
    ...screen(0.9, -3.3, hex("#7dffb8")),
    ...screen(2.3, -3.3, hex("#ff7a66")),
    ...[
      ["#ff6b57", 0],
      ["#ffcf6e", 0.34],
      ["#7dffb8", 0.68],
    ].map(([color, up]) => [
      [4.3, 1.35 + up, -3.3],
      [0.13, 0.13, 0.13],
      BALL,
      hex(color),
      null,
      up === 0.68 ? 1 : 0.25,
    ]),
    [[4.3, 1.65, -3.42], [0.24, 0.62, 0.1], [0.4, 0.4, 0], INK],
    [[4.3, 0.5, -3.42], [0.06, 0.6, 0.06], TUBE, DARK],
  ],
  career: [
    ...table(-2.7, -3, 1.45, 0.7, hex("#b98a5c")),
    ...screen(-2.7, -3.25, hex("#ffd9c9")),
    ...table(1.1, -3, 1.45, 0.7, hex("#b98a5c")),
    ...screen(1.1, -3.25, hex("#8fc4ff")),
    [[-0.8, 1.72, -3.9], [0.95, 0.6, 0.05], BOX, hex("#c99a6a")],
    ...[
      [-0.5, 0.25, 0.1],
      [0.05, 0.3, -0.08],
      [0.5, 0.18, 0.12],
      [-0.3, -0.3, -0.1],
      [0.32, -0.28, 0.05],
    ].map(([x, y, turn], i) => [
      [-0.8 + x, 1.72 + y * 0.85, -3.83],
      [0.16, 0.19, 0.015],
      BOX,
      i === 2 ? GOLD : WHITE,
      [0, 0, turn],
    ]),
    [[4.2, 0.55, -2.9], [0.07, 0.55, 0.07], TUBE, DARK],
    [[4.2, 1.3, -2.9], [0.32, 0.3, 0.46], [0.5, 0.4, 0], RED, null, 0],
    [[4.2, 1.36, -2.43], [0.2, 0.03, 0.03], BOX, INK],
    ...plant(3, -3.5, 0.9),
  ],
  servers: [
    ...rack(-3.4, -3.3),
    ...rack(-2.1, -3.3),
    ...rack(-0.8, -3.3),
    ...rack(0.5, -3.3),
    ...table(3, -3.1, 1.3, 0.65, hex("#8a93b8")),
    ...screen(3, -3.35, MINT, 0.9, 1.55),
  ],
  business: [
    ...table(-2.4, -3, 1.7, 0.75, hex("#8a4a3a")),
    ...screen(-3, -3.25, hex("#ffb784")),
    [[1.4, 1.6, -3.8], [1.3, 0.8, 0.05], BOX, WHITE],
    ...[0.2, 0.34, 0.28, 0.5, 0.62].map((high, i) => [
      [0.55 + i * 0.42, 0.95 + high, -3.72],
      [0.13, high, 0.03],
      BOX,
      [hex("#8fc4ff"), GOLD, hex("#ff9a6b"), hex("#7dffb8"), RED][i],
      null,
      0.25,
    ]),
    ...plant(4.2, -3.2, 1.1),
  ],
  desk: [
    [[0, 0.035, 0.5], [3.1, 0.04, 2.5], TUBE, hex("#2d3a78")],
    [[0, 0.05, 0.5], [3.2, 0.04, 2.6], ring(0.965), GOLD, null, 0.5],
    ...table(0, -2.9, 2.5, 0.8, hex("#5a3a2b")),
    ...screen(-1.05, -3.2, SKY, 0.8, 1.6),
    ...screen(0.75, -3.2, hex("#ffb784"), 0.8, 1.6),
    [[2, 1.12, -2.8], [0.13, 0.16, 0.13], TUBE, WHITE],
    [[3.1, 1.75, -3.1], [0.4, 0.4, 0.4], BALL, hex("#ffb784"), null, "breathe"],
    [[3.1, 1.75, -3.1], [0.66, 0.05, 0.66], ring(0.95), SKY, [0.5, 0, 0.35], "orbit"],
    [[3.1, 0.5, -3.1], [0.3, 0.5, 0.3], [0.5, 1, 0], hex("#3b4672")],
    ...plant(-3.6, -3.3, 1.15),
    ...plant(4.6, -2.9, 0.95),
  ],
  media: [
    [[0, 0.035, 0.7], [2.6, 0.04, 2.1], TUBE, hex("#7a4468")],
    [[-0.7, 0.36, -2.9], [2, 0.32, 0.72], [0.35, 0.35, 0], CLOTH],
    [[-0.7, 0.92, -3.42], [2, 0.5, 0.24], [0.4, 0.4, 0], CLOTH],
    [[-2.75, 0.62, -2.9], [0.24, 0.42, 0.74], [0.4, 0.4, 0], hex("#b85574")],
    [[1.35, 0.62, -2.9], [0.24, 0.42, 0.74], [0.4, 0.4, 0], hex("#b85574")],
    [[-1.7, 0.86, -2.95], [0.3, 0.3, 0.16], [0.6, 0.6, 0], GOLD, [0.2, 0, 0.2]],
    [[3.4, 0.6, -3.2], [0.8, 0.6, 0.45], BOX, hex("#4a3a5e")],
    [[3.1, 1.5, -3.2], [0.32, 0.34, 0.3], BOX, STEEL],
    [[3.1, 1.34, -2.94], [0.1, 0.09, 0.1], TUBE, WHITE],
    [[3.85, 1.32, -3.1], [0.1, 0.12, 0.1], TUBE, RED],
    ...plant(4.6, -1.2, 1),
    [[-3, 0.86, 1.5], [1.25, 0.06, 0.8], BOX, hex("#2f8f7a")],
    [[-3, 0.93, 1.5], [1.25, 0.012, 0.03], BOX, WHITE],
    [[-3, 1.02, 1.5], [0.02, 0.12, 0.84], BOX, WHITE],
    ...[
      [-1.1, -0.66],
      [1.1, -0.66],
      [-1.1, 0.66],
      [1.1, 0.66],
    ].map(([x, z]) => [[-3 + x, 0.42, 1.5 + z], [0.05, 0.42, 0.05], TUBE, DARK]),
    [[-3, 1.05, 1.5], [0.075, 0.075, 0.075], BALL, hex("#ffcf6e"), null, "rally"],
    [[-4.4, 1.3, -3.2], [0.05, 1.3, 0.05], TUBE, DARK],
    [[-4.4, 2.65, -3.2], [0.42, 0.3, 0.42], [0.5, 1, 0], hex("#ffe0b0"), null, "lamp"],
  ],
};

export function setupOffice({ element, box, toast, post, onPick, onTask, onTalk, waiting = () => [] }) {
  const canvas = element("canvas", ""),
    tags = element("div", "", "folk"),
    card = element("section", "", "floor-card"),
    hint = element("p", "Press anyone and choose what they do now", "floor-hint"),
    note = element("p", "", "drawing-note"),
    calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const folk = PEOPLE.map((person, i) => ({
      ...person,
      ...bodyOf(person),
      x: 0,
      z: 0,
      dx: 0,
      dz: 0,
      place: person.home,
      heading: 0,
      goal: null,
      lift: 0,
      lean: [0, 0],
      step: 0,
      walk: 0,
      phase: i * 1.7,
      blinkAt: 0,
      act: null,
      work: null,
      words: null,
      until: 0,
      gaze: [0, 0],
      roam: [0, 0],
      next: 0,
    })),
    byId = new Map(folk.map((one) => [one.id, one]));
  const view = { turn: 0, tilt: 0.7, near: 1, x: 0, z: 0 },
    wish = { ...view },
    names = {};
  let clay = null,
    pointer = null,
    running = false,
    last = 0,
    camera = null,
    upright = false,
    held = null,
    chosen = null,
    near = null,
    crew = [],
    done = [],
    known = null,
    wishes = {},
    inProject = "",
    askedAt = 0,
    projects = [],
    born = 0,
    sharp = 1,
    slow = 0;

  const arabic = () => language() === "ar",
    nameOf = (one) => names[one.id] || (arabic() ? one.ar : one.en),
    namesOf = (one) => (names[one.id] ? [names[one.id]] : [one.ar, one.en, one.ar.split(" ")[0], one.en.split(" ")[0]]),
    placeOf = (id) => PLACES.find((place) => place.id === id),
    spotOf = (place) => (upright ? place.tall : place.wide),
    pick = (pair) => pair[arabic() ? 1 : 0];
  const button = (text, act, look = "plain") => {
      const made = element("button", text, look);
      made.type = "button";
      made.addEventListener("click", act);
      return made;
    },
    own = (node) => {
      node.dataset.asIs = "";
      return node;
    };

  // Where everybody stands. Someone he moved stays where he left them.
  function keep() {
    try {
      localStorage.setItem(
        KEPT,
        JSON.stringify({
          names,
          answers: picked()?.id,
          stand: Object.fromEntries(
            folk.map((one) => [one.id, [one.place, Math.round(one.dx * 100) / 100, Math.round(one.dz * 100) / 100]]),
          ),
        }),
      );
    } catch {
      /* it lasts until the page closes */
    }
  }
  function remember() {
    let kept = {};
    try {
      kept = JSON.parse(localStorage.getItem(KEPT) || "{}");
    } catch {
      /* everybody starts at home */
    }
    Object.assign(names, kept.names);
    for (const one of folk) one.answers = one.id === kept.answers;
    for (const place of PLACES)
      line(
        place.id,
        folk.filter((one) => (placeOf(kept.stand?.[one.id]?.[0]) ? kept.stand[one.id][0] : one.home) === place.id),
      );
    for (const one of folk) {
      const [place, dx, dz] = kept.stand?.[one.id] || [];
      if (placeOf(place)) Object.assign(one, { place, dx, dz });
      const [x, z] = spotOf(placeOf(one.place));
      Object.assign(one, { x: x + one.dx, z: z + one.dz });
    }
  }
  function line(id, those) {
    const across = those.length < 7 ? 3 : those.length < 9 ? 4 : 5,
      wide = [0, 0, 0, 3.05, 2.4, 1.95][across];
    those.forEach((one, i) => {
      const row = Math.floor(i / across),
        many = Math.min(across, those.length - row * across);
      Object.assign(one, {
        place: id,
        dx:
          ((i % across) - (many - 1) / 2) * wide +
          (those.length <= across
            ? 0
            : (row % 2 ? 0.72 : -0.72) * (wide / 3.05) * (many === across ? 1 : (across - many) % 2 ? 1 : 0.3)),
        dz: -0.5 + row * (those.length > 10 ? 1.5 : 2.35),
      });
    });
  }

  // Moving somebody: by hand, with a button, or with the voice
  function send(one, id, at = null) {
    const place = placeOf(id),
      there = folk.filter((other) => other.place === id && other !== one);
    if (at)
      Object.assign(one, {
        place: id,
        dx: limit(at[0], -HALF[0] + 0.7, HALF[0] - 0.7),
        dz: limit(at[1], -1.4, HALF[1] - 0.7),
      });
    else {
      let best = [0, 0.4],
        free = -1;
      for (let i = 0; i < 40; i++) {
        const spot = [((i % 8) - 3.5) * 1.15, 0.1 + Math.floor(i / 8) * 0.8],
          room =
            Math.min(2.6, ...there.map((other) => Math.hypot(other.dx - spot[0], other.dz - spot[1]))) -
            Math.hypot(spot[0], spot[1] - 1.2) * 0.12;
        if (room > free) {
          free = room;
          best = spot;
        }
      }
      Object.assign(one, { place: id, dx: best[0], dz: best[1] });
    }
    one.goal = true;
    if (id === "desk") answerNext(one);
    else if (one.answers) {
      one.answers = false;
      onPick("", "");
    }
    keep();
    if (chosen) showCard();
    return place;
  }
  const picked = () => folk.find((one) => one.answers);
  function answerNext(one) {
    for (const other of folk) other.answers = other === one;
    onPick(one.id, nameOf(one));
  }
  function talk(one, text = "", time = 3800) {
    Object.assign(one, { words: text || pick(one.says), until: performance.now() + time });
  }
  function act(one, kind) {
    one.act = { kind, since: performance.now() };
  }
  function everyoneHome() {
    for (const place of PLACES)
      line(
        place.id,
        folk.filter((one) => one.home === place.id),
      );
    for (const one of folk) {
      one.goal = true;
      one.answers = false;
    }
    onPick("", "");
    keep();
    showCard();
  }

  // What they really do right now, and what they finished. Both come from the tasks, nothing here is made up.
  async function askCrew() {
    const reply = await post("/jobs", { do: "crew" }).catch(() => null);
    if (!reply) return;
    ({ crew, done } = reply.result);
    const told = new Set(),
      before = JSON.stringify(folk.map((one) => one.work));
    for (const one of folk) {
      const now = crew.find((busy) => busy.agent === one.id);
      if (!now) {
        if (!one.work?.brief) one.work = null;
        continue;
      }
      const same = `${now.job} ${now.what}`;
      one.work = {
        what: now.waits ? (arabic() ? "بستنى موافقتك" : "Waiting for your yes") : now.what,
        quiet: told.has(same),
        job: now.job,
        waits: now.waits,
      };
      told.add(same);
    }
    const fresh = known && done.filter((one) => !known.has(one.job));
    known = new Set(done.map((one) => one.job));
    for (const result of fresh || [])
      result.agents.forEach((id, i) => {
        const one = byId.get(id);
        act(one, result.state === "answered" ? "cheer" : "nod");
        if (!i) talk(one, short(result.text), 20000);
      });
    const now = new Set(crew.map((one) => one.agent)).size;
    hint.textContent =
      now || done.length
        ? arabic()
          ? `شغالين هسا ${now}، وخلصوا اليوم ${done.length}`
          : `${now} working now, ${done.length} finished today`
        : "Press anyone and choose what they do now";
    if (
      chosen &&
      !card.contains(document.activeElement) &&
      (fresh?.length || before !== JSON.stringify(folk.map((one) => one.work)))
    )
      showCard();
  }
  const short = (text) => {
    const line = text
      .replace(/[*_`#>|]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    return line.length > 180 ? `${line.slice(0, 177)}…` : line;
  };

  // The card of one agent or of one place
  function choose(what) {
    chosen = what;
    showCard();
  }
  function showCard() {
    card.hidden = !chosen;
    if (!chosen) return;
    const close = button("Close", () => choose(null)),
      head = element("header", ""),
      row = (...all) => {
        const made = element("div", "", "row");
        made.append(...all);
        return made;
      };
    if (chosen.pieces) {
      const one = chosen,
        title = own(element("h2", nameOf(one))),
        rename = Object.assign(element("input", ""), { value: nameOf(one), maxLength: 20 }),
        chips = row(
          ...PLACES.map((place) => {
            const chip = own(button(arabic() ? place.ar : place.en, () => send(one, place.id)));
            chip.setAttribute("aria-pressed", place.id === one.place);
            return chip;
          }),
        );
      const dot = element("i", "", "swatch");
      dot.style.background = one.look.color;
      head.append(dot, title, close);
      rename.setAttribute("aria-label", "Name");
      rename.addEventListener("focus", () => {
        rename.placeholder = nameOf(one);
        rename.value = "";
      });
      rename.addEventListener("blur", () => {
        rename.value ||= nameOf(one);
      });
      rename.addEventListener("change", () => {
        const wanted = rename.value.trim();
        if (wanted && ![one.ar, one.en].includes(wanted)) names[one.id] = wanted;
        else delete names[one.id];
        keep();
        showCard();
        label(one);
      });
      const jobs = row(
        ...READY[one.id].map(([en, ar, wish, needs]) =>
          own(
            button(arabic() ? ar : en, () =>
              needs && !inProject
                ? toast("Choose the project first")
                : begin([one], wish, needs ? inProject : "", arabic() ? ar : en),
            ),
          ),
        ),
      );
      card.replaceChildren(
        head,
        element("p", one.role, "role"),
        own(element("p", pick(one.about), "about")),
        ...state([one]),
        element("h3", "What should I do now?"),
        jobs,
        ...askFor([one]),
        row(
          button("Talk to them", () => {
            send(one, "desk");
            talk(one);
            act(one, "wave");
            onTalk?.(one.id);
            document.getElementById("ask").focus();
          }),
        ),
        element("h3", "Send to"),
        chips,
        element("h3", "Name"),
        rename,
      );
      return;
    }
    const place = chosen,
      here = folk.filter((one) => one.place === place.id);
    head.append(own(element("h2", arabic() ? place.ar : place.en)), close);
    const list = element("ul", "");
    list.append(
      ...here.map((one) => {
        const item = element("li", ""),
          made = button("", () => choose(one));
        const dot = element("i", "", "swatch");
        dot.style.background = one.look.color;
        made.append(dot, own(element("b", nameOf(one))), element("small", one.role));
        item.append(made);
        return item;
      }),
    );
    card.replaceChildren(
      head,
      element("p", place.about, "about"),
      here.length ? list : element("p", "Nobody is here. Drag someone in.", "about"),
      ...(here.length && true ? [...state(here), ...askFor(here)] : []),
      row(button("Everyone back home", everyoneHome)),
    );
  }

  // What they do at the moment and the last result, with the way to the whole task
  function state(those) {
    const busy = those.find((one) => one.work?.job),
      last = done.find((one) => those.some(({ id }) => one.agents.includes(id))),
      made = [];
    if (busy) {
      const box = element("div", "", "now-doing");
      box.append(
        own(element("p", busy.work.what)),
        button(
          busy.work.waits ? "Answer it" : "Watch it",
          () => onTask(busy.work.job),
          busy.work.waits ? "main" : "plain",
        ),
      );
      made.push(element("h3", "Working on"), box);
    }
    if (last) {
      const box = element("div", "", "last-result"),
        text = own(element("div", ""));
      text.dir = "auto";
      text.append(markdown(last.text));
      box.append(
        own(element("b", `${last.at}  ${last.title}`)),
        text,
        button("Open the task", () => onTask(last.job)),
      );
      made.push(element("h3", last.state === "answered" ? "Last result" : "It did not finish"), box);
    }
    return made;
  }

  // Any other work, in his own words
  function askFor(those) {
    const key = those.map((one) => one.id).join(),
      wish = Object.assign(element("textarea", ""), {
        rows: 3,
        dir: "auto",
        placeholder: "Or write it the way you would tell a person.",
        value: wishes[key] || "",
      }),
      where = document.createElement("select"),
      options = () => {
        where.replaceChildren(
          new Option(arabic() ? "بدون مشروع" : "No project", ""),
          ...projects.map((project) => new Option(project.name, project.path)),
        );
        where.value = inProject;
        if (where.selectedIndex < 0) where.value = "";
      };
    wish.addEventListener("input", () => {
      wishes[key] = wish.value;
    });
    where.dataset.asIs = "";
    where.setAttribute("aria-label", "Project");
    where.addEventListener("change", () => {
      inProject = where.value;
    });
    options();
    if (!projects.length)
      post("/jobs", { do: "list", projects: true })
        .then((reply) => {
          projects = reply.result.projects || [];
          options();
        })
        .catch(() => {});
    return [
      where,
      wish,
      button(
        "Start",
        () =>
          begin(those, wish.value, inProject).then((started) => {
            if (started) delete wishes[key];
          }),
        "main",
      ),
    ];
  }
  async function begin(those, wish, folder, title = "") {
    const list =
      waiting()
        .slice(0, 20)
        .map((line) => `- ${line}`)
        .join("\n") || "- nothing";
    try {
      const { result } = await post("/jobs", {
        do: "place",
        agents: those.map((one) => one.id),
        prompt: wish.replace("{waiting}", list),
        title,
        folder,
        language: language(),
      });
      those.forEach((one, i) => {
        one.work = { what: title || wish.trim().slice(0, 80), quiet: i > 0, job: result.id };
        act(one, "jump");
      });
      document.activeElement?.blur();
      showCard();
      askedAt = performance.now() + 1500;
      return true;
    } catch (error) {
      toast(error.message);
      return false;
    }
  }

  // Drawing
  function pieceAt(root, facing, bone, boneTurn, piece, squash, shown, light) {
    const q = onto(facing, boneTurn),
      [ax, ay, az] = turned(boneTurn, piece.at[0], piece.at[1] * squash, piece.at[2]),
      [x, y, z] = turned(facing, bone[0] + ax, bone[1] + ay, bone[2] + az),
      at = [root[0] + x, root[1] + y, root[2] + z];
    clay.put(
      at,
      piece.q ? onto(q, piece.q) : q,
      piece.size,
      piece.form,
      piece.color,
      piece.light + light,
      piece.gloss,
      shown.rim,
      shown.lit,
    );
    if (piece.light >= 0.6) clay.shine(at, Math.max(...piece.size) * 3.4, piece.color, 0.32);
  }
  for (const one of folk) for (const piece of one.pieces) if (piece.turn) piece.q = turnBy(...piece.turn);

  function drawOne(one, now, passed) {
    const t = now / 1000,
      [px, pz] = spotOf(placeOf(one.place)),
      goalX = px + one.dx + one.roam[0],
      goalZ = pz + one.dz + one.roam[1],
      wayX = goalX - one.x,
      wayZ = goalZ - one.z,
      far = Math.hypot(wayX, wayZ),
      mine = held?.one === one,
      pace = mine ? 0 : Math.min(SPEED * (one.goal ? 1.25 : 0.5), far * 3.2);
    if (!mine && far > 0.04) {
      one.x += (wayX / far) * pace * passed;
      one.z += (wayZ / far) * pace * passed;
    } else if (one.goal && !mine) {
      one.goal = false;
    }
    const going = mine ? 0 : limit(pace / 1.6, 0, 1),
      selected = chosen === one,
      facing =
        far > 0.15 && !mine
          ? Math.atan2(wayX, wayZ)
          : one.work
            ? Math.PI * 0.86
            : view.turn +
              (selected || one.answers ? 0 : Math.sin(one.phase * 3 + Math.floor(t / 7 + one.phase) * 2.1) * 0.65);
    one.walk += (going - one.walk) * Math.min(1, passed * 9);
    one.heading += Math.atan2(Math.sin(facing - one.heading), Math.cos(facing - one.heading)) * Math.min(1, passed * 7);
    one.step += passed * (4 + going * 6);
    one.lift += ((mine ? 1.7 : 0) - one.lift) * Math.min(1, passed * (mine ? 9 : 7));
    if (now > one.next) {
      one.next = now + 5000 + Math.random() * 11000 * (1.4 - one.lively);
      one.roam =
        calm || one.work || mine
          ? [0, 0]
          : [(Math.random() - 0.5) * one.lively * 1.5, (Math.random() - 0.5) * one.lively * 0.9];
      if (!calm && !one.act && Math.random() < one.lively * 0.35)
        act(one, ["wave", "jump", "nod"][Math.floor(Math.random() * 3)]);
    }
    const toX = pointer ? pointer[0] - one.x : 0,
      toZ = pointer ? pointer[1] - one.z : 0,
      close = pointer && !mine && !one.work && Math.hypot(toX, toZ) < 8,
      side = Math.atan2(toX, toZ) - one.heading,
      sees = close
        ? [limit(Math.atan2(Math.sin(side), Math.cos(side)), -1, 1), Math.hypot(toX, toZ) < 1.2 ? -0.25 : 0.04]
        : [0, 0];
    one.gaze = one.gaze.map((value, i) => value + (sees[i] - value) * Math.min(1, passed * 5));
    if (now > one.blinkAt + 160) one.blinkAt = now + 1800 + Math.random() * 3600;

    const w = Math.sin(one.step) * one.walk,
      breath = Math.sin(t * (1.5 + one.lively) + one.phase),
      doing = one.act && now - one.act.since < 1700 ? one.act.kind : (one.act = null),
      age = doing ? (now - one.act.since) / 1700 : 0,
      up = doing ? Math.sin(age * Math.PI) : 0,
      beat = Math.sin(age * 30),
      busy = one.work && far < 0.4 ? 1 : 0,
      blink = now > one.blinkAt ? 0.08 : 1;
    let hop = Math.abs(Math.sin(one.step)) * 0.13 * one.walk + breath * 0.012,
      armL = [w * 0.85, 0, 0.13 + breath * 0.02],
      armR = [-w * 0.85, 0, -0.13 - breath * 0.02],
      legL = [-w * 0.8, 0, 0],
      legR = [w * 0.8, 0, 0],
      head = [0.02 + breath * 0.015 + one.gaze[1], one.gaze[0], 0],
      lean = [0, 0],
      extra = 0;
    if (busy) {
      armL = [-1.05 + Math.sin(t * 13 + one.phase) * 0.14, 0, -0.12];
      armR = [-1.05 + Math.sin(t * 15 + one.phase) * 0.14, 0, 0.12];
      head = [0.22 + Math.sin(t * 1.3 + one.phase) * 0.06, Math.sin(t * 0.7 + one.phase) * 0.18, 0];
    }
    if (mine) {
      const swing = Math.sin(t * 7);
      armL = [-0.3, 0, 2.3 + swing * 0.25];
      armR = [-0.3, 0, -2.3 + swing * 0.25];
      legL = [swing * 0.55, 0, 0];
      legR = [-swing * 0.55, 0, 0];
      lean = [limit(-one.lean[1] * 0.05, -0.5, 0.5), limit(one.lean[0] * 0.05, -0.5, 0.5)];
    }
    if (doing === "wave") armR = [0.1, 0, -2.5 * up + beat * 0.28 * up];
    if (doing === "jump") {
      hop += up * 1.1;
      armL = [0, 0, 2.2 * up];
      armR = [0, 0, -2.2 * up];
    }
    if (doing === "cheer") {
      hop += Math.abs(Math.sin(age * 9.4)) * 0.4;
      armL = [0, 0, 2.6 * up];
      armR = [0, 0, -2.6 * up];
    }
    if (doing === "dance") {
      hop += Math.abs(Math.sin(age * 12.6)) * 0.16;
      lean = [0, Math.sin(age * 12.6) * 0.24];
      armL = [-1.2, 0, 1 + Math.sin(age * 12.6)];
      armR = [-1.2, 0, -1 + Math.sin(age * 12.6)];
      extra = Math.sin(age * 6.3) * 0.6;
    }
    if (doing === "spin") {
      extra = soft(age) * 6.2832;
      hop += up * 0.35;
    }
    if (doing === "nod") head = [0.2 + Math.sin(age * 19) * 0.2, 0, 0];
    if (one.until > now) head = [head[0] + Math.sin(t * 9) * 0.05, head[1], Math.sin(t * 5) * 0.04];

    const grow = soft((now - born) / 700 - one.phase * 0.028),
      root = [one.x, 0.32 + hop + one.lift, one.z],
      base = turnBy(lean[0], one.heading + extra, lean[1]),
      shown = { rim: selected || mine ? 0.9 : near === one ? 0.6 : one.answers ? 0.45 : 0, lit: grow },
      squash = 1,
      T = {
        body: still,
        back: still,
        head: turnBy(...head),
        eyes: turnBy(...head),
        armL: turnBy(...armL),
        armR: turnBy(...armR),
        legL: turnBy(...legL),
        legR: turnBy(...legR),
      };
    if (grow < 0.02) return;
    for (const piece of one.pieces) {
      if (piece.bone !== "eyes") {
        pieceAt(root, base, one.bones[piece.bone], T[piece.bone], piece, squash, shown, 0);
        continue;
      }
      const size = piece.size[1];
      piece.size[1] = size * blink;
      pieceAt(root, base, one.bones.eyes, T.eyes, piece, squash, shown, 0);
      piece.size[1] = size;
    }
  }

  function drawPlace(place, now) {
    const [x, z] = spotOf(place),
      t = now / 1000,
      over = held?.over === place || (near === place && !held),
      grow = soft((now - born) / 600 - PLACES.indexOf(place) * 0.08),
      tone = place.color.map((value) => 0.05 + value * (over ? 0.5 : 0.3));
    clay.put(
      [x, 0.02 - (1 - grow) * 2, z],
      still,
      [HALF[0], 0.28, HALF[1]],
      [0.22, 0.24, 0],
      tone,
      0,
      0.1,
      over ? 0.3 : 0,
      1,
    );
    clay.put(
      [x, 0.08 - (1 - grow) * 2, z],
      still,
      [HALF[0] + 0.12, 0.05, HALF[1] + 0.12],
      [0.3, 0.24, 0],
      place.color,
      over || chosen === place ? 0.95 : 0.35,
      0,
      0,
      1,
    );
    for (const [at, size, form, color, turn, live = 0] of FURNITURE[place.id]) {
      const beat = live === "rally" ? (t * 0.9) % 2 : 0,
        along = beat > 1 ? 2 - beat : beat,
        spot = [
          x + at[0] + (live === "rally" ? (along - 0.5) * 2.1 : 0),
          0.3 + (at[1] + (live === "rally" ? Math.sin(along * Math.PI) * 0.62 : 0)) * grow - (1 - grow) * 2,
          z + at[2] + (live === "rally" ? Math.sin(t * 0.7) * 0.4 : 0),
        ],
        strong =
          typeof live === "number"
            ? live
            : live === "blink"
              ? 0.35 + 0.65 * (Math.sin(t * 3 + at[0] * 40 + at[1] * 17) > -0.3)
              : live === "lamp"
                ? 1
                : live === "breathe"
                  ? 0.75 + 0.2 * Math.sin(t * 1.6)
                  : 0.6;
      const q =
          live === "orbit"
            ? turnBy(turn[0], t * 0.8, turn[2])
            : live === "spin"
              ? turnBy(1.57, 0, t)
              : turn
                ? turnBy(...turn)
                : still,
        big = live === "breathe" ? size.map((value) => value * (1 + 0.05 * Math.sin(t * 1.6))) : size;
      clay.put(
        spot,
        q,
        big.map((value) => value * Math.max(0.01, grow)),
        form,
        color,
        strong,
        0.35,
      );
      if (strong > 0.55 && grow > 0.9)
        clay.shine(
          spot,
          live === "lamp" ? 4 : Math.max(...size) * (live === "breathe" ? 3.6 : 2.3),
          color,
          live === "lamp" || live === "breathe" ? 0.5 : live === "blink" ? 0.5 * strong : 0.2,
        );
    }
  }

  // The camera, and from a place on the page to a place on the floor
  function lookAt(w, h) {
    const side = card.hidden || upright ? 0 : 352,
      room = [w - side - 24, h - (upright ? 250 : 286)],
      out = [Math.cos(view.tilt) * Math.sin(view.turn), Math.sin(view.tilt), Math.cos(view.tilt) * Math.cos(view.turn)],
      right = [Math.cos(view.turn), 0, -Math.sin(view.turn)],
      up = [
        out[1] * right[2] - out[2] * right[1],
        out[2] * right[0] - out[0] * right[2],
        out[0] * right[1] - out[1] * right[0],
      ],
      along = (v, x, y, z) => v[0] * x + v[1] * y + v[2] * z;
    // As close as possible while every corner of the floor, and the names above the last row, stay in the free part of the page
    const [wide, deep] = PLACES.reduce(
      (most, place) => spotOf(place).map((value, i) => Math.max(most[i], value + HALF[i])),
      [0, 0],
    );
    let far = 0;
    for (const x of [-wide, wide])
      for (const [y, z] of [
        [3.6, -deep + 2],
        [0, deep],
      ])
        far = Math.max(
          far,
          along(out, x, y, z) +
            ZOOM * h * Math.max(Math.abs(along(right, x, y, z)) / room[0], Math.abs(along(up, x, y, z)) / room[1]),
        );
    far *= view.near;
    const eye = [view.x + out[0] * far, out[1] * far, view.z + out[2] * far],
      from = (v) => -along(v, ...eye),
      close = 1,
      end = 260,
      slide = ((arabic() ? 1 : -1) * side) / w,
      rise = (upright ? 40 : 60) / h;
    return {
      eye,
      right,
      up,
      out,
      w,
      h,
      view: [
        right[0],
        up[0],
        out[0],
        0,
        right[1],
        up[1],
        out[1],
        0,
        right[2],
        up[2],
        out[2],
        0,
        from(right),
        from(up),
        from(out),
        1,
      ],
      lens: [
        (ZOOM * h) / w,
        0,
        0,
        0,
        0,
        ZOOM,
        0,
        0,
        -slide,
        -rise,
        (end + close) / (close - end),
        -1,
        0,
        0,
        (2 * end * close) / (close - end),
        0,
      ],
    };
  }
  // The light comes from the upper left and looks at the whole floor.
  const SUN = (() => {
    const key = [-0.42, 0.86, 0.5],
      size = Math.hypot(...key),
      out = key.map((value) => value / size),
      right = [out[2], 0, -out[0]].map((value) => value / Math.hypot(out[2], out[0])),
      up = [
        out[1] * right[2] - out[2] * right[1],
        out[2] * right[0] - out[0] * right[2],
        out[0] * right[1] - out[1] * right[0],
      ],
      r = 27,
      far = 42;
    return [
      right[0] / r,
      up[0] / r,
      -out[0] / far,
      0,
      right[1] / r,
      up[1] / r,
      -out[1] / far,
      0,
      right[2] / r,
      up[2] / r,
      -out[2] / far,
      0,
      0,
      0,
      0,
      1,
    ];
  })();
  function onPage(x, y, z) {
    const { view: v, lens: l, w, h } = camera,
      ex = v[0] * x + v[4] * y + v[8] * z + v[12],
      ey = v[1] * x + v[5] * y + v[9] * z + v[13],
      ez = v[2] * x + v[6] * y + v[10] * z + v[14];
    return [((l[0] * ex + l[8] * ez) / -ez / 2 + 0.5) * w, (0.5 - (l[5] * ey + l[9] * ez) / -ez / 2) * h];
  }
  function onFloor(event, high = 0.3) {
    const frame = canvas.getBoundingClientRect(),
      { eye, right, up, out, lens, w, h } = camera,
      a = (((event.clientX - frame.left) / w) * 2 - 1 + lens[8]) / lens[0],
      b = (1 - ((event.clientY - frame.top) / h) * 2 + lens[9]) / lens[5],
      way = [0, 1, 2].map((k) => right[k] * a + up[k] * b - out[k]),
      t = (high - eye[1]) / way[1];
    return [eye[0] + way[0] * t, eye[2] + way[2] * t];
  }
  const placeAt = ([x, z]) =>
    PLACES.find((place) => {
      const [px, pz] = spotOf(place);
      return Math.abs(x - px) < HALF[0] + 0.25 && Math.abs(z - pz) < HALF[1] + 0.25;
    });
  function someoneAt(event) {
    const frame = canvas.getBoundingClientRect(),
      x = event.clientX - frame.left,
      y = event.clientY - frame.top;
    let best = null,
      least = 1;
    for (const one of folk) {
      const [ax, ay] = onPage(one.x, 0.4 + one.lift, one.z),
        [bx, by] = onPage(one.x, 1 + one.tall + one.lift, one.z),
        high = Math.max(20, ay - by),
        off = Math.max(Math.abs(x - (ax + bx) / 2) / (high * 0.42), Math.abs(y - (ay + by) / 2) / (high * 0.62));
      if (off < least) {
        least = off;
        best = one;
      }
    }
    return best;
  }

  // Names above the heads, what they say, and the names of the places
  const tagOf = new Map();
  function label(one) {
    const { name } = tagOf.get(one.id);
    name.textContent = nameOf(one);
  }
  function buildTags() {
    tags.replaceChildren(
      ...PLACES.map((place) => {
        const made = own(button("", () => choose(place), "place-name"));
        made.append(element("b", ""), element("small", ""));
        tagOf.set(place.id, { node: made });
        return made;
      }),
      ...folk.map((one) => {
        const node = element("div", "", "person"),
          name = own(
            button(
              "",
              () => {
                choose(one);
                act(one, "wave");
              },
              "name",
            ),
          ),
          words = own(element("p", "", "bubble"));
        words.dir = "auto";
        words.hidden = true;
        node.append(words, name);
        tagOf.set(one.id, { node, name, words, shown: "" });
        label(one);
        return node;
      }),
    );
  }
  function placeTags(now) {
    for (const place of PLACES) {
      const { node } = tagOf.get(place.id),
        [x, z] = spotOf(place),
        [px, py] = onPage(x, 0.3, z + HALF[1] - 0.72),
        here = folk.filter((one) => one.place === place.id).length,
        text = `${arabic() ? place.ar : place.en}|${here}`;
      if (node.dataset.text !== text) {
        node.dataset.text = text;
        [node.firstChild.textContent, node.lastChild.textContent] = text.split("|");
      }
      node.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -50%)`;
    }
    for (const one of folk) {
      const tag = tagOf.get(one.id),
        [x, y] = onPage(one.x, 0.5 + one.tall + one.lift + 0.32, one.z),
        words = one.until > now ? one.words : one.work && !one.work.quiet ? one.work.what : "";
      if (tag.shown !== words) {
        tag.shown = words;
        tag.words.textContent = words;
        tag.words.hidden = !words;
      }
      const look = `person${chosen === one ? " chosen" : ""}${one.answers ? " answers" : ""}${one.work ? " busy" : ""}${near === one || held?.one === one ? " near" : ""}`;
      if (tag.node.className !== look) tag.node.className = look;
      tag.node.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      tag.node.style.zIndex = Math.round(100 + one.z * 4) + (words || chosen === one ? 200 : 0);
    }
  }

  function listen() {
    let grip = null;
    canvas.tabIndex = 0;
    canvas.setAttribute(
      "aria-label",
      "The floor of the team. Drag a character to another place, or press it. The names are buttons too.",
    );
    canvas.addEventListener("pointerdown", (event) => {
      if (!camera) return;
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        /* the hand in the air is no real pointer */
      }
      const one = someoneAt(event);
      grip = { x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, one, moved: false };
    });
    canvas.addEventListener("pointermove", (event) => {
      if (!camera) return;
      if (!grip) {
        near = someoneAt(event) || placeAt(onFloor(event)) || null;
        pointer = onFloor(event, 1.6);
        canvas.style.cursor = near ? (near.pieces ? "grab" : "pointer") : "";
        return;
      }
      const dx = event.clientX - grip.x,
        dy = event.clientY - grip.y;
      Object.assign(grip, {
        x: event.clientX,
        y: event.clientY,
        moved: grip.moved || Math.hypot(event.clientX - grip.startX, event.clientY - grip.startY) > 7,
      });
      if (!grip.moved) return;
      if (grip.one) {
        if (!held) {
          held = { one: grip.one };
          canvas.style.cursor = "grabbing";
        }
        const [x, z] = onFloor(event, 1.2);
        Object.assign(held.one, {
          x,
          z,
          lean: [between(held.one.lean[0], dx, 0.4), between(held.one.lean[1], dy, 0.4)],
        });
        held.over = placeAt([x, z]);
        return;
      }
      wish.turn = limit(wish.turn - dx * 0.003, -0.7, 0.7);
      wish.tilt = limit(wish.tilt + dy * 0.002, 0.42, 1.25);
    });
    const end = (event) => {
      const was = grip,
        up = held;
      grip = held = null;
      canvas.style.cursor = "";
      if (!was) return;
      if (up) {
        const place = up.over || placeOf(up.one.place),
          [px, pz] = spotOf(place),
          moved = place.id !== up.one.place;
        send(up.one, place.id, [up.one.x - px, up.one.z - pz]);
        if (moved) talk(up.one);
        act(up.one, "nod");
        return;
      }
      if (was.moved || event.type === "pointercancel") return;
      if (was.one) {
        choose(was.one);
        act(was.one, "wave");
        talk(was.one);
      } else choose(placeAt(onFloor(event)) || null);
    };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    canvas.addEventListener("pointerleave", () => {
      near = pointer = null;
    });
    canvas.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault();
        const before = wish.near;
        wish.near = limit(wish.near * Math.exp(event.deltaY * 0.0011), 0.3, 1.25);
        const [x, z] = onFloor(event),
          share = 1 - wish.near / before;
        wish.x = limit(wish.x + (x - wish.x) * share, -20, 20);
        wish.z = limit(wish.z + (z - wish.z) * share, -19, 19);
        if (wish.near > 0.98) wish.x = wish.z = 0;
      },
      { passive: false },
    );
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      clay = null;
      note.textContent = "The graphics card dropped the drawing. Refresh the page to start it again";
    });
    addEventListener("language", () => {
      for (const one of folk) label(one);
      showCard();
    });
    addEventListener(
      "keydown",
      (event) => {
        if (running && event.key === "Escape" && chosen) {
          event.stopPropagation();
          choose(null);
        }
      },
      true,
    );
  }

  function draw(now) {
    if (!running) return;
    requestAnimationFrame(draw);
    if (now - last < (sharp < 0.7 && !held ? 30 : 14)) return;
    const spent = now - last,
      passed = Math.min(0.1, spent / 1000),
      w = box.clientWidth,
      h = box.clientHeight;
    last = now;
    if (!clay?.ready() || !w) return;
    slow = slow * 0.93 + (spent > (sharp < 0.7 ? 45 : 24) ? 0.07 : 0);
    if (slow > 0.6 && sharp > 0.4) {
      sharp = Math.max(0.4, sharp - 0.2);
      slow = 0;
    }
    const tall = w < h * 0.95;
    if (tall !== upright) {
      upright = tall;
      wish.tilt = tall ? 0.95 : 0.7;
      for (const one of folk) {
        const [x, z] = spotOf(placeOf(one.place));
        Object.assign(one, { x: x + one.dx, z: z + one.dz });
      }
    }
    const sway = calm || !values.turning ? 0 : 0.03 * Math.sin(now * 0.0002);
    for (const key in view)
      view[key] += (wish[key] + (key === "turn" ? sway : 0) - view[key]) * Math.min(1, passed * 5);
    for (let i = 0; i < folk.length; i++)
      for (let k = i + 1; k < folk.length; k++) {
        const a = folk[i],
          b = folk[k],
          dx = a.x - b.x,
          dz = a.z - b.z,
          far = Math.hypot(dx, dz) || 0.01;
        if (far < 1.45 && held?.one !== a && held?.one !== b) {
          const push = ((1.45 - far) / far) * 0.5 * Math.min(1, passed * 6);
          a.x += dx * push;
          a.z += dz * push;
          b.x -= dx * push;
          b.z -= dz * push;
        }
      }
    camera = lookAt(w, h);
    for (const place of PLACES) drawPlace(place, now);
    for (const one of folk) drawOne(one, now, passed);
    clay.paint({
      now,
      ...camera,
      sun: SUN,
      dense: Math.min(devicePixelRatio || 1, Math.sqrt(2.1e6 / (w * h))) * (values.detail === "fast" ? 0.6 : sharp),
      light: sharp < 0.7 || values.detail === "fast",
      w,
      h,
    });
    placeTags(now);
    if (now > askedAt) {
      askedAt = now + 2500;
      askCrew();
    }
  }

  // Voice: call somebody, send somebody, or send everybody home.
  const plain = (text) =>
    text
      .replace(/[\u064b-\u0652\u0640]/g, "")
      .replace(/[أإآ]/g, "ا")
      .replace(/ة/g, "ه")
      .toLowerCase();
  function whoIn(request) {
    const said = ` ${plain(request)} `;
    return folk.find((one) =>
      namesOf(one).some((name) => new RegExp(`[\\s،](?:يا |و|ل|لـ)?${plain(name)}[\\s،?!.]`).test(said)),
    );
  }
  // "" when it was no order for somebody here, or what to answer.
  function say(request) {
    const said = plain(request),
      short = said.trim().split(/\s+/).length < 9,
      one = short ? whoIn(request) : null,
      ar = arabic();
    if (
      running &&
      short &&
      /(رجع|رجعهم|رجعوا|ارجعوا|back|home).*(كل|كلهم|الجميع|everyone|everybody|all)|(كل|الكل|everyone|everybody).*(رجع|مكان|back|home)/.test(
        said,
      )
    ) {
      everyoneHome();
      return ar ? "رجعوا كلهم لمكانهم" : "Everyone is back home";
    }
    if (!one) return "";
    const place = PLACES.find(
      (spot) =>
        said.includes(plain(spot.ar).replace(/^ال/, "")) ||
        said.includes(spot.en.toLowerCase()) ||
        (spot.id === "desk" && /مكتبي|my desk/.test(said)),
    );
    if (place && /روح|ارجع|رجع|انقل|ابعث|ابعت|ودي|خلي|حط|وقف|go|send|move|back|put|take|bring/.test(said)) {
      send(one, place.id);
      talk(one);
      return ar
        ? `${nameOf(one)} راح على ${place.ar}`
        : `${nameOf(one)} is on the way to the ${place.en.toLowerCase()}`;
    }
    if (/^\s*(نادي|تعال|جيب|هات|call|bring|come)/.test(said) || (running && said.trim().split(/\s+/).length === 1)) {
      send(one, "desk");
      choose(one);
      talk(one);
      act(one, "wave");
      return ar ? `${nameOf(one)} جاي عندك` : `${nameOf(one)} is coming to you`;
    }
    const trick =
      running &&
      [
        ["dance", /ارقص|dance/],
        ["jump", /نط|اقفز|jump/],
        ["spin", /لف|spin|turn around/],
        ["wave", /سلم|لوح|wave/],
      ].find(([, words]) => words.test(said));
    if (trick) {
      act(one, trick[0]);
      return ar ? "ولا يهمك" : "There you go";
    }
    return "";
  }

  for (const one of folk) one.roam = [0, 0];
  remember();
  buildTags();
  listen();
  card.hidden = true;
  hint.dir = "auto";
  box.append(canvas, tags, hint, card, note);
  return {
    say,
    whoIn,
    active: () => running,
    run(on) {
      if (on === running) return;
      running = on;
      if (!on) return;
      try {
        clay ??= createClay(canvas);
        if (!clay) note.textContent = "Drawing: this browser has no WebGL 2";
      } catch (error) {
        note.textContent = `Drawing: ${error.message}`;
      }
      last = born = performance.now();
      const one = picked();
      onPick(one?.id || "", one ? nameOf(one) : "");
      askedAt = 0;
      requestAnimationFrame(draw);
    },
    // The agent of the tool that Claude uses right now, and an answer that somebody gives.
    light(id, time = 3500) {
      const one = byId.get(id);
      if (one && !one.work) {
        one.work = { what: arabic() ? "بيشتغل معك" : "Working with you", brief: true };
        setTimeout(() => {
          if (one.work?.brief) one.work = null;
        }, time);
      }
    },
    answered(id, text) {
      const one = byId.get(id);
      if (!one) return;
      const short = text
        .replace(/[*_`#>]/g, "")
        .replace(/\s+/g, " ")
        .trim();
      one.work = null;
      talk(one, short.length > 180 ? `${short.slice(0, 177)}…` : short, 14000);
      act(one, "nod");
    },
    nameOf: (id) => (byId.has(id) ? nameOf(byId.get(id)) : ""),
    show(id) {
      const one = byId.get(id);
      if (one) {
        choose(one);
        act(one, "wave");
        talk(one);
      }
    },
    where: () => ({
      chosen: chosen?.id,
      folk: folk.map((one) => [
        one.id,
        one.place,
        Math.round(one.x * 10) / 10,
        Math.round(one.z * 10) / 10,
        Boolean(one.work),
      ]),
      sharp,
    }),
  };
}
