// The first shape of the neural network section: a brain of light, and five chapters that build a network from zero with real digits.
import { buildBrain } from "./brain.js";
import { CHAPTERS, COVER } from "./chapters.js";
import { PIXELS, TEST, WEIGHTS, judge, openDigits, readDrawing } from "./digits.js";
import { gatherFacts } from "./facts.js";
import { NOTHING, setupScenes } from "./scenes.js";
import { values } from "./settings.js";
import { unmarked } from "./speaker.js";
import { createStage } from "./stage.js";
import { language } from "./words.js";

const KEPT = "eyado-chapters",
  CAMERA = new Set(["turn", "tilt", "wide", "high", "x", "y"]),
  LENS = 1 / Math.tan(0.3),
  RATES = [
    ["Small", 1 / 30],
    ["Right", 1],
    ["Too big", 5],
  ];
const CODE =
    /("[^"]*"|f"[^"]*")|(#.*$)|\b(import|from|as|def|return|for|in|class|if|else)\b|\b(np|range|len|print|self)\b|(\b\d[\d.,]*\b)|([A-Za-z_]\w*)(?=\()/gm,
  LOOKS = ["", "text", "note", "word", "known", "number", "call"];
const limit = (value, low, high) => Math.max(low, Math.min(high, value));

export function setupScratch({ element, toast, voice, onStory }) {
  const box = element("section", "", "scratch"),
    canvas = element("canvas", ""),
    tags = element("div", "", "tags"),
    room = element("div", "", "room"),
    cover = element("div", "", "cover"),
    story = element("div", "", "story");
  const parts = element("div", "", "parts"),
    words = element("div", "", "words"),
    title = element("h2", ""),
    figure = element("output", "", "figure"),
    said = element("p", "", "said"),
    way = element("div", "", "way"),
    desk = element("div", "", "desk"),
    code = element("div", "", "lines"),
    ask = element("p", "", "ask"),
    tools = element("div", "", "tools"),
    pad = element("canvas", "", "pad"),
    note = element("p", "", "drawing-note");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const now = { ...NOTHING, ...COVER, brain: 0, apart: 1 },
    area = { left: 0, top: 0, wide: 1, high: 1 },
    drag = { turn: 0, tilt: 0, near: 1, held: null },
    labels = new Map(),
    place = { chapter: -1, step: 0, since: 0, playing: false, over: false };
  const told = { words: [], from: 0, to: 0, since: 0, seconds: 0, done: false };
  let stage = null,
    facts = null,
    scenes = null,
    growing = null,
    step = { look: COVER, share: 1 },
    goal = { ...NOTHING, ...COVER },
    camera = null,
    last = 0,
    running = false,
    loading = null,
    flow = 0,
    slow = 0,
    sharp = 1,
    turn = 0,
    spin = 0.35,
    checkAt = 0,
    aloud = true,
    ring = 0,
    strokes = [],
    parade = 0;
  const waves = new Float32Array(12).fill(9);
  try {
    aloud = localStorage.getItem("eyado-chapters-voice") !== "off";
  } catch {
    /* storage can be blocked */
  }

  const own = (node) => {
      node.dataset.asIs = "";
      return node;
    },
    arabic = () => language() === "ar",
    textOf = (one) => (arabic() ? one.ar : one.en);
  const button = (text, act, look = "plain") => {
    const made = element("button", text, look);
    made.type = "button";
    made.addEventListener("click", act);
    return made;
  };
  const icon = (path, name, act) => {
    const made = button("", act, "round");
    made.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
    made.setAttribute("aria-label", name);
    made.title = name;
    return made;
  };
  const SIGNS = {
    play: '<path d="M8 5.5v13l10.500-6.500z"/>',
    pause: '<path d="M8.500 5.500v13M15.500 5.500v13"/>',
    back: '<path d="M14.500 6l-6 6 6 6"/>',
    next: '<path d="M9.500 6l6 6-6 6"/>',
    voice:
      '<path d="M4.500 9.500v5h3.500l4.500 3.800V5.700L8 9.500zM16 9.200a4 4 0 010 5.600M18.600 6.800a7.500 7.500 0 010 10.400"/>',
    quiet: '<path d="M4.500 9.500v5h3.500l4.500 3.800V5.700L8 9.500zM16.500 10l4 4M20.500 10l-4 4"/>',
    close: '<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>',
  };

  // Loading. The digits, the code and the letters come from the page's own folder, and the brain grows while you look.
  function load() {
    loading ??= (async () => {
      stage = createStage(canvas);
      if (!stage) throw new Error("this browser has no WebGL 2");
      const [digits, text] = await Promise.all([
        fetch("./digits.bin").then((reply) => reply.arrayBuffer()),
        fetch("./from_scratch.py").then((reply) => reply.text()),
        document.fonts.load("600 90px Handjet", "0123456789"),
        document.fonts.load("600 90px Handjet", "ابت"),
      ]);
      const data = openDigits(digits);
      facts = gatherFacts(data);
      stage.loadDigits(data.ink, data.count);
      stage.writeNumbers("Handjet, monospace");
      scenes = setupScenes(stage, facts);
      openMine();
      growing = buildBrain(data.picture(7));
      writeCode(text);
    })().catch((error) => {
      note.textContent = `Drawing: ${error.message}`;
      stage = null;
    });
    return loading;
  }

  function writeCode(text) {
    code.replaceChildren(
      ...text
        .trimEnd()
        .split("\n")
        .map((line, i) => {
          const row = element("div", ""),
            number = element("i", String(i + 1)),
            body = element("code", "");
          let at = 0;
          for (const match of line.matchAll(CODE)) {
            const kind = match.findIndex((part, k) => k && part !== undefined);
            body.append(line.slice(at, match.index), element("span", match[0], LOOKS[kind]));
            at = match.index + match[0].length;
          }
          body.append(line.slice(at) || (at ? "" : " "));
          row.append(number, body);
          row.dataset.line = line.trim();
          return row;
        }),
    );
    code.dataset.text = text;
  }
  function lightCode(lines) {
    const rows = [...code.children],
      from = rows.findIndex((row) => row.dataset.line.startsWith(lines[0])),
      to = lines[1] ? rows.findIndex((row, i) => i >= from && row.dataset.line.startsWith(lines[1])) : from;
    rows.forEach((row, i) => row.classList.toggle("lit", i >= from && i <= to));
    const middle = rows[Math.floor((from + to) / 2)];
    if (middle)
      code.scrollTo({
        top: middle.offsetTop - code.clientHeight / 2 + middle.offsetHeight / 2,
        behavior: calm ? "auto" : "smooth",
      });
  }

  // Moving between the steps
  const chapter = () => CHAPTERS[place.chapter],
    steps = () => chapter()?.steps ?? [],
    isLast = () => place.step === steps().length - 1;
  function go(toChapter, toStep = 0, play = place.playing) {
    if (!stage || !CHAPTERS[toChapter]) return;
    const fresh = place.chapter !== toChapter;
    Object.assign(place, {
      chapter: toChapter,
      step: limit(toStep, 0, CHAPTERS[toChapter].steps.length - 1),
      since: performance.now(),
      playing: play,
      over: false,
    });
    step = { ...steps()[place.step], share: 1, tall: upright() };
    Object.assign(drag, { turn: 0, tilt: 0, near: 1 });
    const { scene } = scenes;
    if (step.shown !== undefined) scene.shown = step.shown;
    if (toChapter === 0 && !step.hands) choose(0, false);
    scene.drawn = step.drawing ? readStrokes() : null;
    if (step.again) scenes.restart(1);
    scene.landAt = null;
    parade = 0;
    aim(step.look);
    if (step.look.brain && now.brain < 0.02) now.apart = 1;
    show(fresh);
    tell();
    try {
      localStorage.setItem(KEPT, `${place.chapter}.${place.step}`);
    } catch {
      /* it lasts until the page closes */
    }
  }
  const upright = () => box.clientWidth < box.clientHeight * 0.95;
  function aim(look) {
    goal = { ...NOTHING, ...look, ...(upright() ? step.upright : null) };
    if (calm) Object.assign(now, goal);
  }
  function next() {
    if (!isLast()) go(place.chapter, place.step + 1);
    else if (CHAPTERS[place.chapter + 1]) go(place.chapter + 1, 0, true);
  }
  function back() {
    if (place.step) go(place.chapter, place.step - 1);
    else if (place.chapter > 0) go(place.chapter - 1, CHAPTERS[place.chapter - 1].steps.length - 1);
  }
  function play(on = !place.playing) {
    place.playing = on;
    if (on && told.done) next();
    else if (on) tell();
    else voice.hush();
    showControls();
  }
  function start(at) {
    if (!stage) return;
    box.dataset.story = "";
    onStory(true);
    go(at[0], at[1] ?? 0, true);
    canvas.focus({ preventScroll: true });
  }
  function close() {
    if (!("story" in box.dataset)) return;
    voice.hush();
    turn += 1;
    delete box.dataset.story;
    onStory(false);
    Object.assign(place, { chapter: -1, playing: false });
    step = { look: COVER, share: 1 };
    Object.assign(drag, { turn: 0, tilt: 0, near: 1 });
    aim(COVER);
    if (now.brain < 0.02) now.apart = 1;
    showCover();
  }

  // The sentence, word by word, with the voice or at reading speed
  async function tell() {
    const mine = ++turn,
      [, sentence] = textOf(step),
      shown = unmarked(sentence).split(/\s+/);
    told.words = shown.map((word) => element("span", word));
    said.replaceChildren(...told.words.flatMap((word) => [word, " "]));
    Object.assign(told, { from: 0, to: 0, since: 0, seconds: 0, done: false });
    const read = () =>
      Object.assign(told, {
        from: told.to,
        to: shown.length,
        since: performance.now(),
        seconds: Math.max(1.6, (shown.length - told.to) * 0.38),
      });
    voice.hush();
    if (!aloud || !place.playing) return read();
    const giveUp = setTimeout(() => {
      if (mine === turn && !told.seconds) read();
    }, 7000);
    const heard = await voice.read(sentence, (text, seconds) => {
      if (mine === turn)
        Object.assign(told, {
          from: told.to,
          to: Math.min(shown.length, told.to + unmarked(text).split(/\s+/).length),
          since: performance.now(),
          seconds: seconds || text.split(/\s+/).length * 0.38,
        });
    });
    clearTimeout(giveUp);
    if (mine !== turn) return;
    if (!heard || !told.seconds) return told.to < shown.length && read();
    Object.assign(told, { to: shown.length, seconds: 0.01, done: true });
  }
  function prepareNext() {
    const after = isLast() ? null : steps()[place.step + 1];
    if (after && aloud && place.playing) voice.prepare(textOf(after)[1]);
  }

  // What stands beside the stage
  function show(fresh) {
    const [heading] = textOf(step);
    title.textContent = unmarked(heading);
    title.classList.remove("come");
    void title.offsetWidth;
    title.classList.add("come");
    figure.dataset.tone = step.tone || "";
    figure.hidden = !step.figure;
    ask.hidden = !step.ask;
    ask.replaceChildren(element("b", ">>>"), element("span", step.ask || ""), element("output", ""));
    box.dataset.side = step.drawing ? "pad" : "code";
    if (step.lines) lightCode(step.lines);
    if (fresh || !parts.childElementCount) showParts();
    showControls();
    showTools();
  }
  const partName = (one) => own(element("b", textOf(one)));
  function showParts() {
    parts.replaceChildren(
      ...CHAPTERS.map((one, i) => {
        const made = button("", () => go(i, 0, true), "part");
        made.append(partName(one), element("i", ""));
        made.setAttribute("aria-current", i === place.chapter ? "step" : "false");
        return made;
      }),
      icon(aloud ? SIGNS.voice : SIGNS.quiet, aloud ? "Voice on" : "Voice off", () => {
        aloud = !aloud;
        try {
          localStorage.setItem("eyado-chapters-voice", aloud ? "on" : "off");
        } catch {
          /* it lasts until the page closes */
        }
        if (!aloud) voice.hush();
        showParts();
        showControls();
        if (place.playing) tell();
      }),
      icon(SIGNS.close, "Close", close),
    );
  }
  function showControls() {
    if (place.chapter < 0) return;
    [...parts.children]
      .slice(0, CHAPTERS.length)
      .forEach((part, i) =>
        part.style.setProperty(
          "--done",
          i < place.chapter ? 1 : i > place.chapter ? 0 : (place.step + 1) / steps().length,
        ),
      );
    const after = CHAPTERS[place.chapter + 1],
      flip = arabic() ? [SIGNS.next, SIGNS.back] : [SIGNS.back, SIGNS.next],
      dots = element("div", "", "dots");
    dots.append(
      ...steps().map((one, i) => {
        const dot = button("", () => go(place.chapter, i), "dot");
        dot.setAttribute("aria-label", textOf(one)[0]);
        dot.title = textOf(one)[0];
        dot.dataset.asIs = "";
        dot.setAttribute("aria-current", i === place.step ? "step" : "false");
        dot.classList.toggle("done", i < place.step);
        return dot;
      }),
    );
    const last = isLast() && after ? button("", () => go(place.chapter + 1, 0, true), "main next") : null;
    if (last) last.append(element("span", "Next chapter"), partName(after));
    way.replaceChildren(
      icon(flip[0], "Back", back),
      icon(place.playing ? SIGNS.pause : SIGNS.play, place.playing ? "Pause" : "Play", () => play()),
      icon(flip[1], "Next", next),
      dots,
      ...(last ? [last] : []),
    );
  }

  // The things to try. Using one stops the chapter from running on.
  function choose(digit, touched = true) {
    const { scene } = scenes,
      neuron = facts.neuron(digit);
    Object.assign(scene, { digit, neuron, judged: judge(facts.data, neuron) });
    if (touched) {
      scene.shown = firstOf(digit);
      hold();
      showTools();
    } else scene.shown = 7;
  }
  const firstOf = (digit, after = -1) => {
    for (let i = 1; i <= TEST; i++) {
      const at = (after + i) % TEST;
      if (facts.data.labels[at] === digit) return at;
    }
    return 0;
  };
  function hold() {
    if (place.playing) {
      place.playing = false;
      voice.hush();
      told.done = true;
      showControls();
    }
  }
  function showTools() {
    const { scene } = scenes,
      row = (...all) => {
        const made = element("div", "", "row");
        made.append(...all);
        return made;
      },
      chosen = (made, on) => {
        made.setAttribute("aria-pressed", on);
        return made;
      };
    const MADE = {
      digits: () =>
        row(
          ...Array.from({ length: 10 }, (_, digit) =>
            chosen(
              button(String(digit), () => choose(digit), "digit"),
              digit === scene.digit,
            ),
          ),
        ),
      another: () =>
        row(
          button("Another handwriting", () => {
            scene.shown = step.hands ? firstOf(scene.digit, scene.shown) : (scene.shown + 1) % TEST;
            hold();
          }),
        ),
      weights: () =>
        row(
          button("Random weights", () => {
            setWeights(Float64Array.from(scenes.randomWeights()));
          }),
          button("Its own weights", () => choose(scene.digit)),
        ),
      folds: () => {
        const input = Object.assign(document.createElement("input"), {
            type: "range",
            min: 0,
            max: 12,
            value: scene.folds,
          }),
          label = element("label", "", "slider"),
          shown = element("output", String(scene.folds));
        input.addEventListener("input", () => {
          scene.folds = Number(input.value);
          shown.textContent = input.value;
          hold();
        });
        label.append(element("span", "Folds"), input, shown);
        return label;
      },
      rate: () => {
        const made = row(
          element("span", "Step size", "quiet"),
          ...RATES.map(([name, size]) =>
            chosen(
              button(name, () => {
                scenes.restart(size);
                hold();
                showTools();
              }),
              Math.abs(scene.rate - size) < 1e-6,
            ),
          ),
        );
        return made;
      },
      again: () =>
        row(
          button("Learn again", () => {
            scenes.restart(scene.rate);
            hold();
          }),
        ),
      pad: () =>
        row(
          button("Wipe", () => {
            strokes = [];
            drawPad();
            readPad();
          }),
        ),
      teach: () => {
        const made = element("div", "");
        made.append(
          element("p", "Not right? Press the digit you wrote, and it learns from you", "quiet"),
          row(
            ...Array.from({ length: 10 }, (_, digit) =>
              button(
                String(digit),
                () => {
                  if (!strokes.length) return toast("Write a digit first");
                  toast(`It learned your hand in ${scenes.teach(digit)} steps`);
                  keepMine();
                },
                "digit",
              ),
            ),
          ),
        );
        return made;
      },
    };
    tools.replaceChildren(...(step.tools || []).map((name) => MADE[name]()));
    if (step.drawing) drawPad();
  }
  function setWeights(w) {
    const { scene } = scenes,
      neuron = { ...scene.neuron, w };
    Object.assign(scene, { neuron, judged: judge(facts.data, neuron) });
    hold();
  }

  // What it learned from his own hand stays for the next time.
  const MINE = "eyado-my-network";
  function keepMine() {
    try {
      localStorage.setItem(
        MINE,
        JSON.stringify(Array.from(scenes.scene.mine, (value) => Math.round(value * 1e4) / 1e4)),
      );
    } catch {
      /* it lasts until the page closes */
    }
  }
  function openMine() {
    try {
      const kept = JSON.parse(localStorage.getItem(MINE) || "null");
      if (kept?.length === WEIGHTS) scenes.scene.mine = Float64Array.from(kept);
    } catch {
      /* it starts with what it learned from the others */
    }
  }

  // Writing a digit. The pad keeps the lines, and the network reads them the way it reads every other digit.
  function readStrokes() {
    return strokes.length ? readDrawing(strokes) : new Uint8Array(PIXELS);
  }
  let asked = false;
  function readPad() {
    if (asked) return;
    asked = true;
    requestAnimationFrame(() => {
      asked = false;
      scenes.scene.drawn = readStrokes();
      scenes.scene.wrote = strokes.length > 0;
    });
  }
  function drawPad() {
    const pen = pad.getContext("2d");
    pad.width = pad.height = 320;
    Object.assign(pen, { lineWidth: 24, lineCap: "round", lineJoin: "round", strokeStyle: "#ffb784" });
    for (let i = 1; i < 8; i++) {
      pen.fillStyle = "rgba(143, 184, 255, 0.12)";
      pen.fillRect(i * 40, 0, 1, 320);
      pen.fillRect(0, i * 40, 320, 1);
    }
    for (const stroke of strokes) {
      pen.beginPath();
      stroke.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
      if (stroke.length === 1) pen.lineTo(stroke[0][0] + 0.1, stroke[0][1]);
      pen.stroke();
    }
  }
  function listenToPad() {
    let drawing = false;
    const at = (event) => {
      const place = pad.getBoundingClientRect();
      return [((event.clientX - place.left) / place.width) * 320, ((event.clientY - place.top) / place.height) * 320];
    };
    const hold = (event) => {
      try {
        pad.setPointerCapture(event.pointerId);
      } catch {
        /* the hand in the air is no real pointer */
      }
    };
    pad.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      drawing = true;
      hold(event);
      strokes.push([at(event)]);
      drawPad();
      readPad();
    });
    pad.addEventListener("pointermove", (event) => {
      if (!drawing) return;
      const every = event.getCoalescedEvents?.() || [];
      strokes.at(-1).push(...(every.length ? every : [event]).map(at));
      drawPad();
      readPad();
    });
    for (const name of ["pointerup", "pointercancel"])
      pad.addEventListener(name, () => {
        drawing = false;
      });
  }

  // The camera. It looks at the free part of the page, so nothing is hidden behind the words.
  function look(w, h) {
    const { turn: t, tilt, wide, high, x, y } = now,
      sway = calm || !values.turning ? 0 : 0.035 * Math.sin(last * 0.00035),
      a = t + drag.turn + sway,
      b = limit(tilt + drag.tilt, -1.2, 1.45),
      far = LENS * Math.max(high / 2, wide / 2 / (area.wide / area.high)) * drag.near,
      out = [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)],
      eye = [x + out[0] * far, y + out[1] * far, out[2] * far];
    const right = [Math.cos(a), 0, -Math.sin(a)],
      up = [
        out[1] * right[2] - out[2] * right[1],
        out[2] * right[0] - out[0] * right[2],
        out[0] * right[1] - out[1] * right[0],
      ],
      dot = (v) => -(v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2]),
      cx = ((area.left + area.wide / 2) / w) * 2 - 1,
      cy = 1 - ((area.top + area.high / 2) / h) * 2,
      near = 0.4,
      end = 500;
    return {
      eye,
      far,
      right,
      up,
      out,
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
        dot(right),
        dot(up),
        dot(out),
        1,
      ],
      lens: [
        (LENS * area.high) / w,
        0,
        0,
        0,
        0,
        (LENS * area.high) / h,
        0,
        0,
        -cx,
        -cy,
        (end + near) / (near - end),
        -1,
        0,
        0,
        (2 * end * near) / (near - end),
        0,
      ],
      middle: [(cx + 1) / 2, (cy + 1) / 2],
      w,
      h,
    };
  }
  function label(id, text, x, y, z, kind = "") {
    const { view: v, lens: l, w, h } = camera,
      ex = v[0] * x + v[4] * y + v[8] * z + v[12],
      ey = v[1] * x + v[5] * y + v[9] * z + v[13],
      ez = v[2] * x + v[6] * y + v[10] * z + v[14];
    if (ez > -0.5) return;
    let kept = labels.get(id);
    if (!kept) {
      kept = { node: own(element("span", "")), text: "", kind: "" };
      labels.set(id, kept);
      tags.append(kept.node);
    }
    if (kept.text !== text) kept.node.textContent = kept.text = text;
    if (kept.kind !== kind) kept.node.className = kept.kind = kind;
    kept.node.style.transform = `translate(${(((l[0] * ex + l[8] * ez) / -ez / 2 + 0.5) * w).toFixed(1)}px, ${((0.5 - (l[5] * ey + l[9] * ez) / -ez / 2) * h).toFixed(1)}px) translate(-50%, -50%)`;
    kept.seen = true;
  }

  // Which weight lies under the pointer, on the front of the board
  function weightAt(event) {
    if (!step.hands || !camera || now.weights < 0.8) return null;
    const { eye, right, up, out, lens, w, h } = camera,
      frame = canvas.getBoundingClientRect(),
      nx = ((event.clientX - frame.left) / w) * 2 - 1,
      ny = 1 - ((event.clientY - frame.top) / h) * 2,
      a = (nx + lens[8]) / lens[0],
      b = (ny + lens[9]) / lens[5],
      way = [0, 1, 2].map((k) => right[k] * a + up[k] * b - out[k]),
      t = (0.55 - eye[2]) / way[2],
      x = eye[0] + way[0] * t - now.wx + 4,
      y = 4 - (eye[1] + way[1] * t);
    if (t < 0 || x < 0 || x >= 8 || y < 0 || y >= 8) return null;
    return { pixel: Math.floor(y) * 8 + Math.floor(x), up: y % 1 < 0.5 };
  }

  function listen() {
    let held = null;
    canvas.tabIndex = 0;
    canvas.setAttribute(
      "aria-label",
      "The stage of the chapter. Drag to turn it, the wheel zooms, space plays and pauses, the arrows change the step.",
    );
    canvas.addEventListener("pointerdown", (event) => {
      held = { x: event.clientX, y: event.clientY, moved: 0 };
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        /* the hand in the air is no real pointer */
      }
    });
    canvas.addEventListener("pointermove", (event) => {
      if (!held) {
        const at = weightAt(event);
        if (scenes) scenes.scene.near = at?.pixel;
        canvas.style.cursor = at ? "pointer" : "";
        canvas.title = at ? (at.up ? "+1" : "−1") : "";
        return;
      }
      const dx = event.clientX - held.x,
        dy = event.clientY - held.y;
      Object.assign(held, { x: event.clientX, y: event.clientY, moved: held.moved + Math.abs(dx) + Math.abs(dy) });
      if (held.moved < 6) return;
      drag.turn -= dx * 0.006;
      drag.tilt = limit(drag.tilt + dy * 0.005, -1.2, 1.3);
    });
    canvas.addEventListener("pointerup", (event) => {
      const at = held?.moved < 6 ? weightAt(event) : null;
      held = null;
      if (!at) return;
      const w = Float64Array.from(scenes.scene.neuron.w);
      w[at.pixel] = limit(w[at.pixel] + (at.up ? 1 : -1), -9, 9);
      setWeights(w);
    });
    canvas.addEventListener("pointercancel", () => {
      held = null;
    });
    canvas.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault();
        drag.near = limit(drag.near * Math.exp(event.deltaY * 0.001), 0.35, 2.2);
      },
      { passive: false },
    );
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      note.textContent = "The graphics card dropped the drawing. Refresh the page to start it again";
      stage = null;
    });
    addEventListener(
      "keydown",
      (event) => {
        if (
          !running ||
          event.ctrlKey ||
          event.metaKey ||
          event.altKey ||
          event.target.matches?.("input, textarea, select")
        )
          return;
        const inStory = place.chapter >= 0,
          forward = arabic() ? "ArrowLeft" : "ArrowRight",
          KEYS = {
            " ": () => play(),
            [forward]: next,
            [arabic() ? "ArrowRight" : "ArrowLeft"]: back,
            Escape: close,
            1: () => start([0]),
            2: () => start([1]),
            3: () => start([2]),
            4: () => start([3]),
            5: () => start([4]),
          };
        if (event.key === " " && event.target.matches?.("button")) return;
        const act = KEYS[event.key];
        if (!act || (!inStory && !/^[1-5]$/.test(event.key))) return;
        event.preventDefault();
        event.stopPropagation();
        act();
      },
      true,
    );
    addEventListener("language", () => {
      if (place.chapter >= 0) {
        show(true);
        tell();
      }
      showCover();
    });
    listenToPad();
  }

  // The front page: the brain, the name and the five chapters
  function showCover() {
    let kept = null;
    try {
      kept = localStorage.getItem(KEPT)?.split(".").map(Number);
    } catch {
      /* storage can be blocked */
    }
    const go = kept && CHAPTERS[kept[0]] && (kept[0] || kept[1]) ? kept : null,
      list = element("ol", ""),
      row = element("div", "", "row");
    list.append(
      ...CHAPTERS.map((one, i) => {
        const item = element("li", ""),
          made = button("", () => start([i]), "part");
        made.append(partName(one), element("i", ""));
        made.style.setProperty(
          "--done",
          !kept ? 0 : i < kept[0] ? 1 : i > kept[0] ? 0 : (kept[1] + 1) / one.steps.length,
        );
        item.append(made);
        return item;
      }),
    );
    row.append(
      button(go ? "Carry on" : "Begin", () => start(go || [0]), "main"),
      ...(go ? [button("From the beginning", () => start([0]))] : []),
    );
    cover.replaceChildren(
      element("h2", "From zero"),
      element(
        "p",
        "Five chapters build a neural network out of nothing but multiplying and adding. Real handwriting, real numbers, all worked out here while you watch.",
      ),
      row,
      list,
      element("small", "Digits: Alpaydin and Kaynak, UCI, CC BY 4.0"),
    );
    box.dir = arabic() ? "rtl" : "ltr";
  }

  function draw(at) {
    if (!running) return;
    requestAnimationFrame(draw);
    if (at - last < 14) return;
    const spent = at - last,
      passed = Math.min(0.2, spent / 1000),
      w = box.clientWidth,
      h = box.clientHeight;
    last = at;
    if (!stage?.ready() || !scenes || !w) return;
    slow = slow * 0.95 + (spent > 26 ? 0.05 : 0);
    if (slow > 0.7 && sharp > 0.5) {
      sharp -= 0.17;
      slow = 0;
    }
    const until = performance.now() + (step.learn ? 1 : limit(spent * 0.25, step.look.land ? 14 : 5, 40));
    if (growing) {
      for (let i = 0; i < 2 && growing; i++) {
        const { done, value } = growing.next();
        if (done) growing = null;
        else stage.addPoints(value);
      }
    } else if (!step.learn || scenes.scene.live?.steps > 1400) facts.work(until);
    const t = place.chapter < 0 ? 0 : (at - place.since) / 1000,
      ease = 1 - Math.exp(-passed * 3.6),
      pan = 1 - Math.exp(-passed * 2.6),
      light = values.detail === "fast";
    if (step.later && t > step.later.at && goal.later !== step) {
      aim({ ...step.look, ...step.later.look });
      goal.later = step;
    }
    for (const key in now) now[key] += (goal[key] - now[key]) * (CAMERA.has(key) ? pan : ease);
    const free = room.getBoundingClientRect(),
      frame = box.getBoundingClientRect(),
      wanted = {
        left: free.left - frame.left,
        top: free.top - frame.top,
        wide: Math.max(60, free.width),
        high: Math.max(60, free.height),
      };
    for (const key in area) area[key] += (wanted[key] - area[key]) * (area.wide === 1 ? 1 : pan);
    Object.assign(step, { share: ease, spent: Math.min(400, spent) });
    flow = (flow + passed * 0.32 * (values.speed / 100)) % 1000;
    const loud = window.orb?.voice || 0;
    spin += passed * (calm || !values.turning ? 0 : 0.16);
    if (at > ring) {
      const n = Math.floor(Math.random() * 3) * 4;
      ring = at + 900 + Math.random() * 900;
      waves.set([(Math.random() - 0.5) * 2, (Math.random() - 0.4) * 1.4, Math.random() - 0.5, 0], n);
    }
    for (let i = 3; i < 12; i += 4) waves[i] += passed * 0.95;
    if (step.parade && t > (parade + 1) * step.parade) {
      parade += 1;
      scenes.scene.shown = (scenes.scene.shown + 1) % TEST;
    }
    camera = look(w, h);
    for (const kept of labels.values()) kept.seen = false;
    const sheet = scenes.play(now, t, step, label);
    for (const [, kept] of labels) if (kept.node.hidden === kept.seen) kept.node.hidden = !kept.seen;
    stage.paint({
      now: at,
      ...camera,
      flow,
      course: now.course,
      dense: light ? 0.7 : Math.min(devicePixelRatio || 1, 1.75) * (values.detail === "high" ? 1 : sharp),
      floor: { amount: now.floor, level: -6.2 },
      glow: 0.85 * (values.glow / 100),
      brain: { amount: now.brain, apart: now.apart, voice: loud, spin: -spin, big: 4.4, waves },
      sheet,
      light,
    });
    if (at > checkAt) {
      checkAt = at + 1500;
      const trouble = stage.check();
      if (trouble) note.textContent = `Drawing: ${trouble}`;
    }
    if (place.chapter >= 0) follow(at, t);
  }

  // The numbers and the sentence keep up with the stage, and the chapter goes on by itself.
  let shownFigure = "",
    shownAnswer = "";
  function follow(at, t) {
    const { scene } = scenes,
      [number, en, ar] = step.figure?.(scene, facts, t) ?? ["", "", ""],
      small = arabic() ? ar : en,
      now = `${number}|${small}|${figure.hidden}`;
    if (now !== shownFigure) {
      shownFigure = now;
      figure.replaceChildren(
        own(Object.assign(element("b", String(number)), { dir: "ltr" })),
        own(element("span", small)),
      );
    }
    const answer = step.answer?.(scene, facts, t) ?? "";
    if (answer !== shownAnswer || !ask.lastChild?.textContent) {
      shownAnswer = answer;
      if (ask.lastChild) ask.lastChild.textContent = answer;
    }
    if (told.seconds) {
      const share = (at - told.since) / 1000 / told.seconds,
        lit = told.from + (told.to - told.from) * limit(share, 0, 1);
      told.words.forEach((word, i) => {
        const look = i < lit - 1 ? "past" : i < lit ? "here" : "";
        if (word.className !== look) word.className = look;
      });
      if (share >= 1 && told.to === told.words.length && !(aloud && place.playing && !told.done && share < 1.6))
        told.done = true;
    }
    if (told.done && !told.ready) {
      told.ready = true;
      prepareNext();
    }
    if (!told.done) told.ready = false;
    if (place.playing && told.done && !isLast() && t > (step.time ?? 3.6) + 0.5) next();
    if (place.playing && told.done && isLast()) {
      place.playing = false;
      showControls();
    }
  }

  // The hand without the touch screen: hold a sign, or turn it with an open palm.
  const SIGNED = {
    Thumb_Up: ["Next", next],
    Thumb_Down: ["Back", back],
    Closed_Fist: ["Pause", () => play(false)],
    Victory: ["Play", () => (place.chapter < 0 ? start([0]) : play(true))],
  };
  function hand(shape) {
    if (!shape) return;
    drag.turn += (0.5 - shape.palm.x) * 0.05;
    drag.tilt = limit(drag.tilt + (0.52 - shape.palm.y) * 0.03, -1.2, 1.3);
  }

  function say(request) {
    const number = request.match(
        /(?:فصل|chapter)\s*(?:ال)?\s*(\d|[أا]ول|ثاني|ثالث|رابع|خامس|one|two|three|four|five)/i,
      )?.[1],
      named = { اول: 1, أول: 1, ثاني: 2, ثالث: 3, رابع: 4, خامس: 5, one: 1, two: 2, three: 3, four: 4, five: 5 };
    const orders = [
      [/^(التالي|اللي بعده|بعده|كم[ّ]?ل|next|continue)/i, () => (place.chapter < 0 ? start([0]) : next())],
      [/^(ارجع|السابق|قبله|back|previous)/i, back],
      [/^(وقف|استنى|pause|wait)/i, () => play(false)],
      [/^(شغ[ّ]?ل|ابد[أا]|start|play|begin)/i, () => (place.chapter < 0 ? start([0]) : play(true))],
      [/^([اإ]?خرج|سكر|leave|exit|close)/i, close],
    ];
    if (number) {
      const at = (Number(number) || named[number.toLowerCase()]) - 1;
      if (CHAPTERS[at]) {
        start([at]);
        return true;
      }
    }
    const order = orders.find(([pattern]) => pattern.test(request));
    if (order) order[1]();
    return Boolean(order);
  }

  const copy = button(
      "Copy the code",
      () =>
        navigator.clipboard.writeText(code.dataset.text).then(
          () => toast("Copied"),
          () => toast("The browser did not allow copying"),
        ),
      "plain copy-code",
    ),
    head = element("div", "", "row"),
    sheet = element("div", "", "sheet");
  head.append(own(element("b", "from_scratch.py")), copy);
  sheet.append(head, code, pad);
  own(title);
  own(said);
  own(ask);
  code.dir = ask.dir = "ltr";
  words.append(element("div", "", "headline"), said, way);
  words.firstChild.append(title, figure);
  desk.append(sheet, ask, tools);
  story.append(parts, words, desk);
  box.append(canvas, tags, room, cover, story, note);
  box.dataset.side = "code";
  listen();
  showCover();
  return {
    element: box,
    load,
    close,
    say,
    hand,
    signs: SIGNED,
    reading: () => place.chapter >= 0,
    run(on) {
      if (on === running) return;
      running = on;
      if (on) {
        last = performance.now();
        load();
        requestAnimationFrame(draw);
      } else voice.hush();
    },
    where: () => ({
      chapter: place.chapter,
      step: place.step,
      playing: place.playing,
      points: stage?.points(),
      grown: facts?.grown,
      said: told.done,
      sharp,
    }),
  };
}
