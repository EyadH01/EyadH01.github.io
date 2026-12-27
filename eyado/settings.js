// Everything he can set, in one place. Each value works at once and stays for the next time.
const KEPT = "eyado-settings";
export const values = {
  volume: 100,
  rate: 100,
  reach: 50,
  hold: 50,
  motion: 100,
  glow: 100,
  links: 100,
  size: 100,
  speed: 100,
  names: true,
  turning: true,
  training: true,
  detail: "auto",
};
try {
  Object.assign(values, JSON.parse(localStorage.getItem(KEPT) || "{}"));
} catch {
  /* the usual values stay */
}
const keep = () => {
  try {
    localStorage.setItem(KEPT, JSON.stringify(values));
  } catch {
    /* it lasts until the page closes */
  }
};
// The figure on the main screen is drawn by a script of its own, which reads its values from here.
const tellFigure = () => {
  if (window.orb) Object.assign(window.orb, { motion: values.motion / 100, detail: values.detail });
};
tellFigure();
export function setValue(name, value) {
  values[name] = value;
  keep();
  tellFigure();
}

export function slider(element, label, name, low, high, step = 5) {
  const row = element("label", "", "slider"),
    input = Object.assign(document.createElement("input"), {
      type: "range",
      min: low,
      max: high,
      step,
      value: values[name],
    }),
    shown = element("output", `${values[name]}%`);
  input.addEventListener("input", () => {
    shown.textContent = `${input.value}%`;
    setValue(name, Number(input.value));
  });
  row.append(element("span", label), input, shown);
  return row;
}
export function tick(element, label, name) {
  const row = element("label", "", "tick"),
    input = Object.assign(document.createElement("input"), { type: "checkbox", checked: values[name] });
  input.addEventListener("change", () => setValue(name, input.checked));
  row.append(input, element("span", label));
  return row;
}
export function choice(element, label, name, options) {
  const row = element("label", "", "slider"),
    input = document.createElement("select");
  input.append(...options.map(([value, words]) => new Option(words, value, false, value === values[name])));
  input.addEventListener("change", () => setValue(name, input.value));
  row.append(element("span", label), input);
  return row;
}

const WORK = { chat: "Chat", task: "Tasks", mail: "Email", review: "Reviews", learn: "Learning", small: "Small model" };
const short = (count) =>
  count >= 1e6 ? `${(count / 1e6).toFixed(1)}M` : count >= 1000 ? `${Math.round(count / 1000)}k` : String(count);

// What Claude used, counted by Eyado itself: today and the last seven days.
function meter({ element, post, toast }) {
  const box = element("div", "", "meter"),
    days = element("div", "", "starts"),
    table = document.createElement("table");
  box.append(days, table, element("p", "Read again costs a small part of new tokens", "hint"));
  post("/usage", {})
    .then(({ result }) => {
      const draw = (which) => {
        for (const one of days.children) one.setAttribute("aria-pressed", one.dataset.which === which);
        const rows = result[which],
          line = (tag, ...cells) => {
            const row = element("tr", "");
            row.append(...cells.map((text) => element(tag, text)));
            return row;
          };
        const sum = (name) => rows.reduce((all, row) => all + row[name], 0);
        table.replaceChildren(
          line("th", "", "New", "Read again", "Written", "Answers"),
          ...rows.map((row) =>
            line(
              "td",
              WORK[row.kind] || row.kind,
              short(row.fresh),
              short(row.again),
              short(row.written),
              String(row.answers),
            ),
          ),
          ...(rows.length
            ? [
                line(
                  "th",
                  "All",
                  ...["fresh", "again", "written"].map((name) => short(sum(name))),
                  String(sum("answers")),
                ),
              ]
            : [line("td", "Nothing yet", "", "", "", "")]),
        );
      };
      days.append(
        ...[
          ["today", "Today"],
          ["week", "Last 7 days"],
        ].map(([which, label]) => {
          const one = element("button", label, "plain");
          one.dataset.which = which;
          one.addEventListener("click", () => draw(which));
          return one;
        }),
      );
      draw("today");
    })
    .catch((error) => toast(error.message));
  return box;
}

// The lists of the main screen live here while the panel is open, so there is one of each.
export function openSettings(body, { element, toast, post, tryVoice, teachSnap, openGestures }) {
  const $ = (id) => document.getElementById(id),
    home = $("voices"),
    made = element("div", "", "settings"),
    group = (title, ...parts) => {
      const box = element("section", "");
      box.append(element("h3", title), ...parts);
      return box;
    };
  const place = (label, id) => {
      const row = element("label", "", "slider");
      row.append(element("span", label), $(id));
      return row;
    },
    paceHome = $("pace").parentElement,
    paceNext = $("pace").nextSibling;
  const moved = [
    ["Character", "persona"],
    ["Voice", "speaksAs"],
    ["Sound of the voice", "room"],
    ["Startup sound", "start"],
  ].map(([label, id]) => place(label, id));
  const button = (text, act) => {
      const one = element("button", text, "plain");
      one.addEventListener("click", act);
      return one;
    },
    buttons = (...all) => {
      const row = element("div", "", "starts");
      row.append(...all);
      return row;
    };
  made.append(
    group("Claude tokens", place("How Eyado thinks", "pace"), meter({ element, post, toast })),
    group(
      "Voice",
      ...moved,
      slider(element, "Volume", "volume", 0, 150),
      slider(element, "Speaking speed", "rate", 70, 140),
      buttons(button("Hear it", tryVoice)),
    ),
    group(
      "Hand and touch",
      slider(element, "Reach of the hand", "reach", 0, 100),
      slider(element, "Steadiness", "hold", 0, 100),
      buttons(button("Teach the snap", teachSnap), button("Hand gestures", openGestures)),
    ),
    group(
      "Look and speed",
      choice(element, "Detail", "detail", [
        ["auto", "Automatic"],
        ["high", "High"],
        ["fast", "Fast, for weaker machines"],
      ]),
      slider(element, "Motion", "motion", 0, 150),
    ),
    group(
      "Neural network",
      slider(element, "Speed", "speed", 0, 200),
      slider(element, "Glow", "glow", 20, 200),
      slider(element, "Connections", "links", 0, 200),
      slider(element, "Size of the neurons", "size", 50, 180),
      tick(element, "Show the names", "names"),
      tick(element, "Turn by itself", "turning"),
      tick(element, "Keep learning", "training"),
    ),
  );
  body.append(made);
  return () => {
    paceHome.insertBefore($("pace"), paceNext);
    for (const id of ["persona", "speaksAs", "room", "start"]) home.append($(id));
  };
}
