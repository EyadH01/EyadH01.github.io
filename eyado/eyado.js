import { followHand } from "./hands.js";
import { setupPanels } from "./panels.js";
import { setupNetwork } from "./network.js";
import { setupDive } from "./dive.js";
import { copyButton, markdown, spoken } from "./markdown.js";
import { setupTasks } from "./tasks.js";

const USUAL_GESTURES = { Thumb_Up: "stack", Victory: "cluster", ILoveYou: "lab", Pointing_Up: "volume_up", Thumb_Down: "volume_down", Closed_Fist: "mute", Open_Palm: "voice" };
const GESTURES = { ...USUAL_GESTURES };
try { Object.assign(GESTURES, JSON.parse(localStorage.getItem("eyado-gestures") || "{}")); } catch { /* the usual gestures stay */ }
const gestureLabel = (id) => (id === "ILoveYou" ? "Love sign" : id.replace("_", " ").toLowerCase().replace(/^./, (c) => c.toUpperCase()));
const SIGNS = { Thumb_Up: "👍", Thumb_Down: "👎", Victory: "✌️", ILoveYou: "🤟", Pointing_Up: "☝️", Closed_Fist: "✊", Open_Palm: "✋" };
const LABELS = { tasks: "Tasks", github: "GitHub", camera: "Camera", voice: "Voice", none: "Nothing", stack: "Stack", cluster: "Cluster", lab: "AI lab", incident: "Incident", n8n: "n8n", grafana: "Grafana", terminal: "Terminal", drafts: "Drafts",
  f1: "TF-IDF and F1", notebook: "Notebook", volume_up: "Volume up", volume_down: "Volume down", mute: "Mute", lock: "Lock" };
const DOCK = ["tasks", "camera", "github", "stack", "cluster", "incident", "lab", "grafana", "n8n", "drafts", "terminal"];
const INSIDE = { tasks: ["tasks"], github: ["github"], camera: ["camera"], stack: ["stack"], cluster: ["cluster"], incident: ["incident"], f1: ["lab", "f1"] };
const SPOKEN = { WhatsApp: /واتس/, Jira: /جيرا/, Gmail: /جيميل|جي ميل/, Drive: /درايف/, Calendar: /كالندر|تقويم/, Claude: /كلود/, "Google Chrome": /كروم/, "Visual Studio Code": /في ?اس ?كود|vs ?code/i, Postman: /بوست ?مان/, Files: /الملفات/ };
const ICONS = {
  home: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', map: '<circle cx="12" cy="5" r="2.2"/><circle cx="5.5" cy="18" r="2.2"/><circle cx="18.5" cy="18" r="2.2"/><path d="M12 7.2V12M12 12l-5 4.4M12 12l5 4.4"/>',
  network: '<circle cx="5" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="12" cy="12" r="2.4"/><circle cx="19" cy="5" r="2"/><circle cx="19" cy="12" r="2"/><circle cx="19" cy="19" r="2"/><path d="M6.7 7.2l3.4 3M6.7 16.8l3.4-3M14.2 10.8l3.2-4.2M14.4 12H17M14.2 13.2l3.2 4.2"/>',
  stack: '<path d="M4 6l6 6-6 6M12.5 18H20"/>', cluster: '<path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z"/><circle cx="12" cy="12" r="2.6"/>', grafana: '<path d="M4 20V4M4 20h16M8 16l3.5-5 3 3L20 7"/>',
  github: '<circle cx="6" cy="5.5" r="2.2"/><circle cx="6" cy="18.5" r="2.2"/><circle cx="18" cy="18.5" r="2.2"/><path d="M6 7.7v8.6M18 16.3V9a3 3 0 00-3-3h-3.5M13.5 3.5L11 6l2.5 2.5"/>',
  tasks: '<path d="M4 6.5l1.6 1.6L8.6 5M4 12.5l1.6 1.6 3-3.1M4 18.5l1.6 1.6 3-3.1M12 7h8M12 13h8M12 19h8"/>',
  camera: '<rect x="3" y="6.5" width="18" height="12.5" rx="2.5"/><circle cx="12" cy="12.8" r="3.4"/><path d="M8.5 6.5L10 4h4l1.5 2.5"/>',
  incident: '<path d="M12 4l9 16H3zM12 10v4.5M12 17.2v.1"/>', drafts: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>',
  lab: '<circle cx="5" cy="7" r="1.8"/><circle cx="5" cy="17" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/><path d="M6.6 8l3.8 3M6.6 16l3.8-3M13.8 12h3.4"/>',
  n8n: '<rect x="3" y="9.5" width="5" height="5" rx="1.2"/><rect x="16" y="4" width="5" height="5" rx="1.2"/><rect x="16" y="15" width="5" height="5" rx="1.2"/><path d="M8 12h4M16 6.5h-4v11h4"/>',
  terminal: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M7 9.5l3 2.7-3 2.8M12.5 15H17"/>', voice: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v3"/>',
  language: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c5 5 5 12 0 17M12 3.5c-5 5-5 12 0 17"/>',
};
const WORDS = [
  [/^(tasks?|التاسكات|تاسكات|المهام)$/i, "tasks"],
  [/camera|كاميرا|الكاميره/i, "camera"], [/github|جيت ?هب|بول ?ريكوست|pull requests?/i, "github"], [/stack|ستاك/i, "stack"], [/cluster|production|برودكشن|كلستر/i, "cluster"], [/n8n|automation|اتمت|أتمت/i, "n8n"], [/grafana|غرافانا|جرافانا/i, "grafana"],
  [/شو تعلمت|what.*learn|^learning$/i, "learning"], [/\brag\b|\bllm\b|وثائقي|مستنداتي/i, "rag"], [/f1|tf.?idf/i, "f1"], [/notebook|نوتبوك/i, "notebook"], [/draft|درافت|مسودات/i, "drafts"], [/lab|neural|dive|swim|مختبر|الشبكة العصبية|ذكاء|غوص|اسبح/i, "lab"], [/incident|مشكلة|ايرور|إيرور/i, "incident"],
  [/terminal|تيرمنال|ترمنال/i, "terminal"], [/louder|volume up|علي الصوت|علّي|ارفع/i, "volume_up"], [/quieter|volume down|وطي|وطّي|نزل الصوت/i, "volume_down"], [/^(mute|اسكت|ميوت)$/i, "mute"], [/^(lock|اقفل|قفل)/i, "lock"],
];
const PLANETS = [[/خدمات|services/i, "Services"], [/مشاريع|projects/i, "Projects"], [/مواقع|sites/i, "Sites"], [/تطبيقات|apps/i, "Apps"], [/ادوات|أدوات|tools/i, "Tools"], [/حركات|gestures/i, "Gestures"], [/شبكة|شبكه|فضاء|كواكب|space|network/i, null]];
const NAME = /(eyado|eiado|iyado|ayado|[إاأ]يادو|عيادو|يادو)[\s،,.!؟?]*/i;
const AWAKE = 25000;

const $ = (id) => document.getElementById(id);
const element = (tag, text, className = "") => Object.assign(document.createElement(tag), { textContent: text, className });
let started = "", token = "", listening = false, awakeUntil = 0, meter = null, speaking = false, currentTask = null;

function toast(text) {
  $("toast").textContent = text;
  $("toast").classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => $("toast").classList.remove("show"), 2600);
}

function setMode(mode) {
  document.body.dataset.mode = mode;
  window.orb.mode = mode;
  window.galaxy.thinking = mode === "thinking";
}
const rest = () => setMode(listening && Date.now() < awakeUntil ? "listening" : "idle");

// After an update or a restart the page picks up the new session by itself.
async function send(path, body, signal) {
  const once = () => fetch(path, { signal, method: "POST", headers: { "Content-Type": "application/json", "X-Token": token }, body: JSON.stringify(body) });
  const reply = await once();
  if (reply.status !== 403) return reply;
  token = (await (await fetch("/token")).json()).token;
  return once();
}

async function post(path, body) {
  const reply = await send(path, body), answer = await reply.json();
  if (!reply.ok) throw new Error(answer.error);
  return answer;
}

// Calls onEvent for every line the server writes, as soon as it is written.
async function stream(path, body, onEvent, signal) {
  const reply = await send(path, body, signal);
  if (!reply.ok) throw new Error("Eyado did not answer. Run: systemctl --user restart eyado");
  const reader = reply.body.pipeThrough(new TextDecoderStream()).getReader();
  let waiting = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    const lines = (waiting + value).split("\n");
    waiting = lines.pop();
    lines.filter(Boolean).forEach((line) => onEvent(JSON.parse(line)));
  }
}

async function run(action) {
  if (action === "voice") return toggleVoice();
  if (action === "lab") return setView("dive");
  if (action === "learning") return panels.open("learning");
  if (action === "rag") { setView("dive"); return dive.bench.open(); }
  if (INSIDE[action]) return panels.open(...INSIDE[action]);
  try {
    await post("/action", { action });
    window.orb.kick(0.5);
    toast(LABELS[action]);
  } catch (error) {
    toast(error.message);
  }
}

const work = async (what, details = {}) => (await post("/work", { do: what, ...details })).result;
async function startOutside(action) {
  try { await post("/action", { action }); toast(LABELS[action]); } catch (error) { toast(error.message); }
}
const gestures = {
  list: () => Object.entries(GESTURES).map(([id, action]) => ({ id, action, label: gestureLabel(id), does: LABELS[action] })),
  choices: () => Object.entries(LABELS),
  change(id, action) {
    GESTURES[id] = action;
    try { localStorage.setItem("eyado-gestures", JSON.stringify(GESTURES)); } catch { /* it lasts until the page closes */ }
    showGestures();
    network.rebuild();
  },
};
const checkNow = () => work("check-now").then((said) => { toast(said); [8, 25, 60, 120].forEach((wait) => setTimeout(refreshToday, wait * 1000)); }, (error) => toast(error.message));
const reviewPull = (repo, number) => { panels.close(); setView("home"); prepare({ kind: "review", repo, number }, `Review ${repo} #${number}`); };
const panels = setupPanels({ tasks: setupTasks({ element, post, toast, markdown, copyButton }), work, post, toast, element, startOutside, reviewPull, gestures, camera: { get stream() { return video.srcObject; }, open: (id) => openCamera(id), start: () => (face ? openCamera(savedCamera()) : startCamera()), stop: () => { video.srcObject?.getTracks().forEach((track) => track.stop()); video.srcObject = null; } }, showNetwork: () => setView("network"), changed: () => network.refresh() });
const network = setupNetwork({ work, toast, element, run, panels, gestures, checkNow, listen: toggleVoice, openSun: () => setView("home"), showProject: (name) => { setView("map"); window.galaxy.focus(name); }, grown: (groups, relations) => dive.load(groups.map((group) => (group.title === "AI" ? { ...group, items: [...ideas(), ...group.items] } : group)), relations) });

// What the AI level of the lab holds: the lab's own tools, ideas Eyado explains, and sites.
function ideas() {
  const tool = (name, about, tab) => ({ name, about, act: () => panels.open("lab", tab) }), idea = (name, about) => ({ name, about, act: () => ask(`اشرحلي ${name} بشكل بسيط مع مثال من شغلي`) });
  return [
    tool("Neural network", "Train a small network and watch it learn", "network"), tool("Dimensions", "Shapes from 3 to 7 dimensions", "dimensions"), tool("TF-IDF", "Turns words into numbers, then classifies text", "f1"),
    tool("F1 score", "Measure the classifier: precision, recall and F1", "f1"), { name: "RAG", about: "Ask your own documents, with every option", act: () => dive.bench.open() }, { name: "LLM", about: "Choose a model and its settings", act: () => dive.bench.open() }, { name: "Notebook", about: "Open Jupyter", act: () => startOutside("notebook") },
    idea("Attention", "Press and Eyado explains it"), { name: "Embeddings", about: "Search by meaning with a local embedding model", act: () => dive.bench.open() }, idea("AI agents", "Press and Eyado explains it"), idea("Fine-tuning", "Press and Eyado explains it"),
  ];
}

const dive = setupDive({ element, toast, panels, post, stream, markdown, leave: () => setView("home") });

// Speaking
function show(question, answer) {
  if (!$("chat").hidden) { if (answer) addTurn(question).write(answer, true); return; }
  $("asked").textContent = question;
  $("answer").textContent = answer;
}

function addTurn(question) {
  const turn = element("article", ""), body = element("div", "", "answer"), foot = element("div", "", "foot");
  if (question) turn.append(Object.assign(element("p", question, "question"), { dir: "auto" }));
  const cards = element("div", "");
  turn.append(body, cards, foot);
  $("turns").append(turn);
  while ($("turns").childElementCount > 40) $("turns").firstChild.remove();
  turn.scrollIntoView({ block: "start" });
  return {
    note(text) { if (!body.childElementCount || body.dataset.note) { body.dataset.note = "yes"; body.replaceChildren(element("p", text, "note")); } },
    write(text, finished = false) {
      delete body.dataset.note;
      body.replaceChildren(markdown(text));
      if (finished) foot.replaceChildren(copyButton(text, "Copy answer"));
    },
    learned(note) {
      const line = element("p", "", "learned"), undo = element("button", "Undo", "plain");
      undo.addEventListener("click", () => post("/learning", { do: "remove", note }).then(() => line.replaceChildren("Forgotten"), (error) => toast(error.message)));
      line.append(Object.assign(element("span", `Learned: ${note}`), { dir: "auto" }), undo);
      cards.append(line);
    },
    permit({ id, title, detail, lasting }) {
      const card = element("section", "", "permit"), row = element("div", "", "row"), pre = element("pre", "");
      pre.append(...detail.split("\n").map((line) => element("span", `${line}\n`, /^\+ /.test(line) ? "added" : /^- /.test(line) ? "removed" : "")));
      const settle = (said) => { card.classList.add("settled"); pre.remove(); row.replaceChildren(element("span", said)); };
      const choose = (label, answer, look) => { const made = element("button", label, look); made.addEventListener("click", () => { settle(answer === "no" ? "You said no" : "Allowed"); post("/permit", { id, answer }).catch((error) => toast(error.message)); }); return made; };
      row.append(choose("Allow", "yes", "main"), ...(lasting ? [choose(`Always allow ${lasting}`, "always", "plain")] : []), choose("No", "no", "plain"));
      card.dataset.id = id;
      card.append(Object.assign(element("h3", title), { dir: "auto" }), ...(detail ? [pre] : []), row);
      cards.append(card);
      card.scrollIntoView({ block: "nearest" });
      speak(voice?.lang.startsWith("ar") ? "بدي موافقتك" : "I need your approval");
    },
    settled(id) { const row = cards.querySelector(`[data-id="${id}"] .row`); if (row?.querySelector("button")) { row.parentElement.classList.add("settled"); row.parentElement.querySelector("pre")?.remove(); row.replaceChildren(element("span", "No answer, so it was not done")); } },
  };
}

function closeChat() {
  $("chat").hidden = true;
  delete document.body.dataset.chat;
}

function openChat() {
  $("chat").hidden = false;
  document.body.dataset.chat = "open";
  $("asked").textContent = $("answer").textContent = "";
}

async function newChat() {
  await post("/stop", {}).catch(() => {});
  speechSynthesis?.cancel();
  $("turns").replaceChildren();
  closeChat();
}

function speak(text) {
  if (!text || !window.speechSynthesis) return rest();
  const arabic = /[\u0600-\u06FF]/.test(text), line = new SpeechSynthesisUtterance(text);
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(arabic ? "ar" : "en"));
  if (!voices.length) return rest();
  line.voice = voices.find((v) => /google|natural/i.test(v.name)) || voices[0];
  line.lang = line.voice.lang;
  speaking = true;
  if (listening) voice.abort();
  line.onstart = () => setMode("speaking");
  line.onboundary = () => window.orb.kick(0.28);
  line.onend = line.onerror = () => {
    speaking = false;
    awakeUntil = Date.now() + AWAKE;
    if (listening) startVoice();
    rest();
  };
  speechSynthesis.cancel();
  speechSynthesis.speak(line);
}

async function ask(text) {
  if (!text) return;
  setView("home");
  openChat();
  setMode("thinking");
  speechSynthesis?.cancel();
  const turn = addTurn(text);
  turn.note("Thinking");
  $("stop").hidden = false;
  try {
    let answer = "", due = 0, end = null;
    const read = (event) => {
      if (event.doing) turn.note(event.doing);
      if (event.ask) turn.permit(event.ask);
      if (event.asked) turn.settled(event.asked);
      if (event.text) {
        answer = event.text;
        window.orb.kick(0.05);
        due ||= requestAnimationFrame(() => { due = 0; if (!end) turn.write(answer); });
      }
      if ("done" in event) end = event;
    };
    await stream("/ask", { text }, read);
    if (!end) throw new Error("The answer stopped before it was complete");
    turn.write(end.done || (end.action || end.open || end.task || end.remembered ? "تمام" : "ما وصلني رد"), true);
    if (end.remembered) turn.learned(end.remembered);
    if (end.action === "tasks") panels.open("tasks", text); else if (end.action) run(end.action);
    if (end.open) network.openNamed(end.open);
    speak(spoken(end.done));
    if (end.task) await prepare(end.task, "");
  } catch (error) {
    turn.write(error.message, true);
    rest();
  } finally {
    $("stop").hidden = true;
  }
}

// Work that needs approval
async function prepare(task, question) {
  setMode("thinking");
  toast({ push: "Preparing the push", review: "Reading the pull request", documents: "Reading your documents" }[task.kind]);
  try {
    const ready = await post("/prepare", task);
    if (ready.answer) { show(question, ready.answer); return rest(); }
    openTask(ready);
  } catch (error) {
    show(question, error.message);
  }
  rest();
}

function openTask(task) {
  currentTask = task;
  const list = document.createElement("ul"), buttons = element("div", "", "row"), confirm = element("button", task.button, "main"), cancel = element("button", "Cancel", "plain");
  list.append(...task.details.map((detail) => Object.assign(element("li", detail), { dir: "auto" })));
  buttons.append(confirm, cancel);
  $("task").replaceChildren(Object.assign(element("h2", task.title), { id: "taskTitle" }), list, buttons);
  $("task").hidden = false;
  cancel.focus();
  cancel.addEventListener("click", closeTask);
  confirm.addEventListener("click", async () => {
    confirm.disabled = true;
    try {
      const { done } = await post("/finish", { id: task.id });
      show("", done);
    } catch (error) {
      show("", error.message);
    }
    closeTask();
  });
}

function closeTask() {
  $("task").hidden = true;
  currentTask = null;
}

// Listening
const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
const voice = Speech ? Object.assign(new Speech(), { lang: "ar-JO", continuous: true, interimResults: false }) : null;
if (voice) {
  voice.onresult = (event) => hear(event.results[event.results.length - 1][0].transcript.trim());
  voice.onerror = (event) => {
    if (event.error !== "not-allowed" && event.error !== "service-not-allowed") return;
    if (listening) toggleVoice();
    toast("Chrome is not allowed to use the microphone");
  };
  voice.onend = () => setTimeout(() => { if (listening && !speaking) startVoice(); }, 300);
}
function startVoice() { try { voice.start(); } catch { /* it is already listening */ } }

function hear(text) {
  if (!text || speaking || currentTask) return;
  const called = NAME.test(text);
  if (!called && Date.now() > awakeUntil) return;
  awakeUntil = Date.now() + AWAKE;
  const request = text.replace(NAME, "").trim();
  if (!request) {
    const answer = voice.lang.startsWith("ar") ? "أنا هون يا إياد" : "I'm here, Eyad";
    show(text, answer);
    return speak(answer);
  }
  if (dive.active() && dive.say(request, SPOKEN)) return rest();
  const planet = request.split(/\s+/).length <= 4 && !/عصبية|neural/i.test(request) && PLANETS.find(([pattern]) => pattern.test(request));
  if (planet) { setView("dive"); dive.show(planet[1]); toast(planet[1] || "Space"); return rest(); }
  const place = request.split(/\s+/).length <= 5 && network.names().find((name) => request.toLowerCase().includes(name.toLowerCase()) || SPOKEN[name]?.test(request));
  if (place && /افتح|فتح|شغل|شغّل|روح|open|launch|go to/i.test(request)) { show(request, ""); network.openNamed(place); return rest(); }
  const closer = /^(قر[ّ]?ب|كب[ّ]?ر|zoom in)/i.test(request), farther = /^(بع[ّ]?د|صغ[ّ]?ر|zoom out)/i.test(request);
  if (large() && (closer || farther)) { setZoom(zoom + (closer ? 0.3 : -0.3)); return rest(); }
  const match = request.split(/\s+/).length <= 4 && WORDS.find(([pattern]) => pattern.test(request));
  if (match) { show(request, ""); run(match[1]); rest(); } else ask(request);
}

async function toggleVoice() {
  if (!voice) return toast("Voice needs Google Chrome");
  listening = !listening;
  try { localStorage.setItem("eyado-voice", listening ? "on" : "off"); } catch { /* storage can be blocked */ }
  $("dock-voice").setAttribute("aria-pressed", listening);
  light("voice", listening);
  if (!listening) {
    voice.abort();
    meter?.getTracks().forEach((track) => track.stop());
    meter = null;
    window.orb.level = 0;
    return setMode("idle");
  }
  awakeUntil = Date.now() + AWAKE;
  startVoice();
  setMode("listening");
  toast("Say Eyado, then what you need");
  try {
    meter = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true } });
    const audio = new AudioContext(), analyser = audio.createAnalyser(), samples = new Uint8Array(512), source = meter;
    analyser.fftSize = 512;
    audio.createMediaStreamSource(meter).connect(analyser);
    const measure = () => {
      if (meter !== source) return audio.close();
      analyser.getByteTimeDomainData(samples);
      const power = Math.sqrt(samples.reduce((sum, v) => sum + (v - 128) ** 2, 0) / samples.length) / 128;
      window.orb.level = document.body.dataset.mode === "listening" ? Math.min(1, power * 5) : 0;
      if (document.body.dataset.mode === "listening" && Date.now() > awakeUntil) rest();
      requestAnimationFrame(measure);
    };
    measure();
  } catch { /* the orb still works without the level meter */ }
}

// Screen
const light = (id, up) => { $(id).className = `service ${up ? "up" : "down"}`; };

function setView(view) {
  document.body.classList.remove("focus");
  document.body.dataset.view = view;
  if (view === "dive") { network.refresh(); dive.enter(); }
  panels.close();
  if (view === "network") network.refresh();
  for (const name of ["home", "network", "map"]) $(`dock-${name}`)?.setAttribute("aria-pressed", name === view || (name === "network" && view === "dive"));
}

function dockButton(id, label, onClick) {
  const button = element("button", "");
  button.id = `dock-${id}`;
  button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[id]}</svg>`;
  button.append(element("span", label));
  button.addEventListener("click", onClick);
  document.querySelector("nav").append(button);
  return button;
}

function showGestures() {
  $("gestures").replaceChildren(...gestures.list().map(({ id, label, does }) => {
    const row = Object.assign(element("div", ""), { id });
    row.append(element("dt", label), element("dd", does));
    return row;
  }));
  const moves = [...gestures.list().map(({ id, label, does }) => [SIGNS[id], label, does, id]), ["👋", "Swipe an open hand", "Close or change screen", "swipe"], ["🤏", "Pinch, then move up or down", "Zoom the camera", "pinch"], ["🤏", "Pinch and move, camera small", "Turn the space", "turn"]];
  $("moves").replaceChildren(element("li", "Hold a sign still for half a second"), ...moves.map(([sign, label, does, id]) => {
    const row = element("li", "");
    row.dataset.move = id;
    row.append(element("i", sign), element("b", does), element("small", label));
    return row;
  }));
}

function setupDock(actions) {
  dockButton("home", "Eyado", () => setView("home"));
  dockButton("network", "Network", () => { setView("dive"); dive.shape("network"); });
  dockButton("map", "Projects", () => setView("map"));
  for (const action of DOCK.filter((name) => INSIDE[name] || actions.includes(name))) dockButton(action, LABELS[action], () => run(action === "lab" ? "rag" : action));
  dockButton("voice", "Voice", toggleVoice).setAttribute("aria-pressed", false);
  const language = dockButton("language", "Arabic", () => {
    if (!voice) return;
    voice.lang = voice.lang === "ar-JO" ? "en-US" : "ar-JO";
    language.lastChild.textContent = voice.lang === "ar-JO" ? "Arabic" : "English";
    if (listening) voice.abort();
  });
  language.title = "Listening language";
  [...document.querySelectorAll("nav button")].forEach((button, i, all) => {
    const off = (i - (all.length - 1) / 2) / ((all.length - 1) / 2);
    button.style.transform = `translateY(${off * off * 22}px)`;
  });
  setView("home");
  showGestures();
  const fit = () => { $("ask").style.height = "auto"; $("ask").style.height = `${Math.min(220, $("ask").scrollHeight + 2)}px`; };
  $("ask").addEventListener("input", fit);
  $("ask").addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    ask($("ask").value.trim());
    $("ask").value = "";
    fit();
  });
  $("stop").addEventListener("click", () => { speechSynthesis?.cancel(); post("/stop", {}).catch(() => {}); });
  $("newChat").addEventListener("click", newChat);
  $("learning").addEventListener("click", () => panels.open("learning"));
  $("permissions").addEventListener("click", () => panels.open("permissions"));
  $("closeChat").addEventListener("click", closeChat);
  document.addEventListener("keydown", (event) => {
    if (event.key === "/" && document.activeElement !== $("ask")) { event.preventDefault(); $("ask").focus(); }
    if (event.key !== "Escape") return;
    if ($("panel").hidden && $("task").hidden) closeChat();
    speechSynthesis?.cancel();
    panels.close();
    document.body.classList.remove("focus");
    closeTask();
    window.galaxy.focus(null);
    if (document.body.dataset.view === "network" && $("network").dataset.mode === "space") network.planet(null);
  });
  $("view").addEventListener("click", () => document.body.classList.toggle("focus"));
  setupZoom();
}

function showRows(id, rows) {
  $(id).replaceChildren(...rows.flatMap(([name, value, tone = ""]) => [element("dt", name), element("dd", value, tone)]));
}

function weatherName(code) {
  return code === 0 ? "Clear" : code < 3 ? "Partly cloudy" : code === 3 ? "Cloudy" : code < 50 ? "Fog" : code < 70 || (code >= 80 && code < 83) ? "Rain" : code < 90 ? "Snow" : "Storm";
}

async function refreshMachine() {
  try {
    const now = await (await fetch("/status")).json();
    if (started && now.started !== started && $("stop").hidden && $("task").hidden && $("chat").hidden && !$("ask").value) location.reload();
    started ||= now.started;
    const level = (value) => (value > 90 ? "bad" : value > 75 ? "warn" : "");
    light("docker", now.running > 0);
    light("n8n", now.n8n);
    $("weather").replaceChildren(...(now.weather ? [element("b", `${now.weather.degrees}°C`), element("span", `Amman, ${weatherName(now.weather.code).toLowerCase()}`)] : []));
    showRows("machine", [["CPU load", `${now.load}%`, level(now.load)], ["Memory", `${now.memory}%`, level(now.memory)],
      ["Containers", `${now.running} of ${now.containers}`], ...now.unhealthy.map((name) => [name, "unhealthy", "bad"])]);
  } catch {
    light("docker", false);
  }
  setTimeout(refreshMachine, 6000);
}

const KINDS = { review: "Review", draft: "Reply draft ready", email: "Email", mine: "Yours", task: "Task", git: "Not pushed", server: "Server" };
async function refreshToday() {
  let today;
  try { today = await work("today"); } catch { return; }
  const top = element("div", ""), heading = element("h2", "For you "), check = element("button", "Check now", "plain"), list = document.createElement("ul");
  heading.append(element("small", today.checked ? `checked ${today.checked}` : ""));
  check.addEventListener("click", checkNow);
  top.append(heading, check);
  list.append(...today.items.slice(0, 20).map((item) => {
    const row = element("li", "", item.urgent ? "urgent" : ""), button = element("button", "");
    button.dir = "auto";
    button.append(element("b", item.title), element("small", item.detail), element("small", KINDS[item.kind] || ""));
    button.addEventListener("click", () => {
      if (item.kind === "draft" || item.kind === "email") run("drafts");
      else if (item.kind === "task") panels.open("tasks");
      else if (item.kind === "git") { setView("map"); window.galaxy.focus(item.repo); }
      else if (item.kind === "server") panels.open(item.id.startsWith("pod ") ? "cluster" : "stack");
      else panels.open("github", item.url);
    });
    row.append(button);
    return row;
  }));
  if (today.daily) {
    const row = element("li", ""), button = element("button", "");
    button.append(element("b", "Your daily"), element("small", `${today.daily.day}, ${today.daily.count} commits`));
    button.addEventListener("click", () => { openChat(); addTurn("Your daily").write(`## ${today.daily.day}\n\n${today.daily.text}`, true); });
    row.append(button);
    list.append(row);
  }
  const notes = today.problems.map((problem) => element("p", problem));
  if (!today.items.length) notes.push(element("p", today.checked ? "Nothing is waiting for you" : "Press Check now to look at GitHub, Gmail, your code and the servers"));
  $("today").replaceChildren(top, list, ...notes);
}

function showRepo(repo) {
  const box = $("repo");
  box.hidden = !repo;
  for (const button of $("repos").children) button.setAttribute("aria-pressed", button.dataset.name === repo?.name);
  if (!repo) return;
  const commits = document.createElement("ul"), buttons = element("div", "", "row");
  for (const { when, subject } of repo.commits) {
    const line = element("li", subject);
    line.append(element("small", when));
    commits.append(line);
  }
  const push = element("button", "Prepare push", "main"), review = element("button", "Review a PR", "plain"), code = element("button", "VS Code", "plain");
  code.addEventListener("click", () => work("open-repo", { name: repo.name }).then(toast, (error) => toast(error.message)));
  push.addEventListener("click", () => { setView("home"); prepare({ kind: "push", repo: repo.name }, `Push ${repo.name}`); });
  review.addEventListener("click", () => { setView("home"); prepare({ kind: "review", repo: repo.name }, `Review ${repo.name}`); });
  buttons.append(push, review, code);
  box.replaceChildren(element("h3", repo.name), element("p", `${repo.branch}, ${repo.total} files, ${repo.changed} changed`), commits, buttons);
}

async function refreshMap() {
  try {
    const map = await (await fetch("/map")).json();
    window.galaxy.load(map);
    network.setProjects(map.repos.map((repo) => repo.name));
    $("project").textContent = `${map.repos.length} repositories`;
    const open = $("repos").querySelector('[aria-pressed="true"]')?.dataset.name;
    $("repos").replaceChildren(...map.repos.map((repo) => {
      const button = document.createElement("button");
      button.dataset.name = repo.name;
      button.setAttribute("aria-pressed", repo.name === open);
      button.append(element("span", repo.name), element("span", repo.changed ? `${repo.branch} ~${repo.changed}` : repo.branch, repo.changed ? "warn" : ""));
      button.addEventListener("click", () => window.galaxy.focus(button.getAttribute("aria-pressed") === "true" ? null : repo.name));
      return button;
    }));
    if (!map.repos.length) $("repos").textContent = "No git repositories in ~/projects";
  } catch { /* the next refresh tries again */ }
  setTimeout(refreshMap, 60000);
}

function tick() {
  const now = new Date(), hour = now.getHours();
  $("greeting").textContent = `Good ${hour >= 5 && hour < 12 ? "morning" : hour >= 12 && hour < 17 ? "afternoon" : "evening"}, Eyad`;
  $("clock").firstChild.textContent = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  $("clock").lastChild.textContent = now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

function drawSky() {
  const sky = $("sky"), ctx = sky.getContext("2d"), ratio = devicePixelRatio || 1;
  sky.width = innerWidth * ratio;
  sky.height = innerHeight * ratio;
  ctx.scale(ratio, ratio);
  for (let i = 0; i < 190; i++) {
    const near = i % 14 === 0, size = near ? 1.5 + Math.random() : 0.4 + Math.random() * 0.7;
    ctx.fillStyle = near ? "rgba(130, 205, 255, 0.85)" : "rgba(200, 222, 255, 0.5)";
    ctx.shadowColor = "#6fc0ff";
    ctx.shadowBlur = near ? 8 : 0;
    ctx.beginPath();
    ctx.arc(Math.random() * innerWidth, Math.random() * innerHeight, size, 0, 6.2832);
    ctx.fill();
  }
}

// Camera
const video = $("camera"), canvas = $("overlay"), ctx = canvas.getContext("2d");
let lastLook = 0, darkSince = 0, vision, draw, face, hands, faceSeen = 0, failures = 0;

function headPose(matrix) {
  const m = matrix.data, degrees = 180 / Math.PI;
  return { yaw: Math.atan2(-m[8], Math.hypot(m[9], m[10])) * degrees, pitch: Math.atan2(m[9], m[10]) * degrees, roll: Math.atan2(m[4], m[0]) * degrees };
}

function followFace(pose, now) {
  if (!pose) { window.orb.look = { x: 0, y: 0 }; return; }
  window.orb.look = { x: pose.yaw / 45, y: pose.pitch / 60 };
  const away = now - faceSeen;
  faceSeen = now;
  if (away > 600000 && document.body.dataset.mode === "idle" && !$("answer").textContent) { show("", "أهلا إياد"); speak("أهلا إياد"); }
}

const SCREENS = ["home", "map"];
const hand = followHand({
  repeats: (name) => (GESTURES[name] || "").startsWith("volume"),
  onHold(name) {
    if (!GESTURES[name] || GESTURES[name] === "none") return;
    network.gesture(name);
    run(GESTURES[name]);
  },
  onSwipe(way) {
    if (!$("task").hidden) return;
    if (!$("panel").hidden) return panels.close();
    if (document.body.classList.contains("focus")) return document.body.classList.remove("focus");
    const next = SCREENS.indexOf(document.body.dataset.view) + (way === "left" ? 1 : -1);
    setView(SCREENS[(next + SCREENS.length) % SCREENS.length]);
    toast($(`dock-${document.body.dataset.view}`).textContent);
  },
  onDrag(dx, dy) {
    if (large()) setZoom(zoom * Math.exp(-dy * 3));
    else (document.body.dataset.view === "network" ? network : window.galaxy).turn(-dx * 4, dy * 3);
  },
});

function showHand({ state, name, progress }) {
  const does = LABELS[GESTURES[name]] || "Nothing", chip = $("hand");
  for (const row of $("gestures").children) row.className = row.id === name ? "active" : "";
  for (const row of $("moves").children) row.className = row.dataset.move === (state === "pinch" ? "pinch" : name) ? "active" : "";
  const said = { none: "No hand in the picture", hand: "Hand seen, make a sign", pinch: large() ? `Zoom ${Math.round(zoom * 100)}%` : "Pinch: move your hand", hold: `${does}: hold still`, done: does }[state];
  if ($("hud").textContent !== said) $("hud").textContent = said;
  chip.classList.toggle("show", state === "hold" || state === "done" || state === "pinch");
  if (state === "none" || state === "hand") return;
  chip.firstChild.textContent = state === "pinch" ? "🤏" : SIGNS[name];
  chip.children[1].textContent = said;
  chip.style.setProperty("--done", progress);
}

function showSteering({ sign, said, progress, hud }) {
  $("hud").textContent = hud || said;
  $("hand").classList.toggle("show", !hud);
  if (hud) return;
  $("hand").firstChild.textContent = SIGNS[sign] || sign;
  $("hand").children[1].textContent = said;
  $("hand").style.setProperty("--done", progress);
}

// The zoom of the large camera picture: buttons, mouse wheel, + and - keys, or a pinch that moves up or down.
const large = () => document.body.classList.contains("focus");
let zoom = 1;
function setZoom(value) {
  zoom = Math.max(0.4, Math.min(3, value));
  $("view").style.setProperty("--zoom", zoom);
  $("zoomNow").textContent = `${Math.round(zoom * 100)}%`;
  try { localStorage.setItem("eyado-zoom", zoom); } catch { /* it lasts until the page closes */ }
}

function setupZoom() {
  let saved = 1;
  try { saved = Number(localStorage.getItem("eyado-zoom")) || 1; } catch { /* storage can be blocked */ }
  setZoom(saved);
  $("zoomOut").addEventListener("click", () => setZoom(zoom - 0.1));
  $("zoomIn").addEventListener("click", () => setZoom(zoom + 0.1));
  $("zoomNow").addEventListener("click", () => setZoom(1));
  $("view").addEventListener("wheel", (event) => {
    if (!large() || event.ctrlKey) return;
    event.preventDefault();
    setZoom(zoom * Math.exp(-event.deltaY * 0.001));
  }, { passive: false });
  document.addEventListener("keydown", (event) => {
    const step = { "+": 0.1, "=": 0.1, "-": -0.1 }[event.key];
    if (!step || !large() || event.ctrlKey || event.target.matches("input, textarea, select")) return;
    setZoom(zoom + step);
  });
}

const probe = Object.assign(document.createElement("canvas"), { width: 16, height: 9 }).getContext("2d", { willReadFrequently: true });
let nextProbe = 0;
function warnIfDark(now) {
  if (now < nextProbe) return;
  nextProbe = now + 1000;
  probe.drawImage(video, 0, 0, 16, 9);
  const dark = Math.max(...probe.getImageData(0, 0, 16, 9).data.filter((_, i) => i % 4 !== 3)) < 12;
  darkSince = dark ? darkSince || now : 0;
  if (!dark) $("status").textContent = "";
  else if (now - darkSince > 2000) offerCameras("The camera picture is black. Press Camera below to find out why.");
}

async function offerCameras(message) {
  const cameras = (await navigator.mediaDevices.enumerateDevices()).filter((device) => device.kind === "videoinput");
  const inUse = video.srcObject?.getVideoTracks()[0]?.getSettings().deviceId;
  if ($("status").childElementCount === cameras.length + 1) return;
  $("status").replaceChildren(element("p", message), ...cameras.map((camera) => {
    const button = element("button", camera.label || "Camera", "plain");
    button.setAttribute("aria-pressed", camera.deviceId === inUse);
    button.addEventListener("click", () => openCamera(camera.deviceId).catch((error) => toast(error.message)));
    return button;
  }));
}

function savedCamera() {
  try { return localStorage.getItem("eyado-camera") || ""; } catch { return ""; }
}

async function openCamera(deviceId) {
  video.srcObject?.getTracks().forEach((track) => track.stop());
  video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, ...(deviceId && { deviceId }) } });
  $("status").textContent = "";
  darkSince = 0;
  try { if (deviceId) localStorage.setItem("eyado-camera", deviceId); } catch { /* storage can be blocked */ }
}

function lookAtPicture(now) {
  if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) { canvas.width = video.videoWidth; canvas.height = video.videoHeight; }
  warnIfDark(now);
  const faces = face.detectForVideo(video, now), found = hands.recognizeForVideo(video, now), size = canvas.width / 640;
  // The picture is drawn together with its own lines, so the lines never trail behind the face.
  ctx.drawImage(video, 0, 0);
  ctx.fillStyle = "rgba(6, 10, 26, 0.32)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const points of faces.faceLandmarks) {
    draw.drawConnectors(points, vision.FaceLandmarker.FACE_LANDMARKS_TESSELATION, { color: "rgba(143, 196, 255, 0.24)", lineWidth: 0.6 * size });
    draw.drawConnectors(points, vision.FaceLandmarker.FACE_LANDMARKS_FACE_OVAL, { color: "#e6ecfb", lineWidth: 1.2 * size });
  }
  for (const points of found.landmarks) {
    draw.drawConnectors(points, vision.GestureRecognizer.HAND_CONNECTIONS, { color: "#e6ecfb", lineWidth: 2 * size });
    draw.drawLandmarks(points, { color: "#ffb784", radius: 2.6 * size });
  }
  const best = found.gestures[0]?.[0], name = best && best.score > 0.5 && best.categoryName !== "None" ? best.categoryName : "";
  followFace(faces.facialTransformationMatrixes?.length ? headPose(faces.facialTransformationMatrixes[0]) : null, now);
  if (dive.active()) showSteering(dive.hand(found.landmarks[0], name, now));
  else showHand(hand(found.landmarks[0], name, now));
}

async function frame() {
  const now = performance.now();
  if (video.readyState >= 2 && now - lastLook > 40) {
    lastLook = now;
    try {
      lookAtPicture(now);
      failures = 0;
    } catch (error) {
      failures += 1;
      if (failures === 5) await loadModels("CPU").catch(() => {});
      if (failures > 5) $("status").textContent = `Face and hand tracking stopped: ${error.message}`;
      if (failures > 20) return;
    }
  }
  requestAnimationFrame(frame);
}

async function loadModels(delegate) {
  const files = await vision.FilesetResolver.forVisionTasks("./vendor/wasm");
  const options = (name) => ({ baseOptions: { modelAssetPath: `./models/${name}.task`, delegate }, runningMode: "VIDEO" });
  face = await vision.FaceLandmarker.createFromOptions(files, { ...options("face_landmarker"), numFaces: 1, outputFacialTransformationMatrixes: true });
  hands = await vision.GestureRecognizer.createFromOptions(files, { ...options("gesture_recognizer"), numHands: 1, minHandDetectionConfidence: 0.4 });
}

async function startCamera() {
  vision = await import("./vendor/vision_bundle.mjs");
  await loadModels("GPU").catch(() => loadModels("CPU"));
  draw = new vision.DrawingUtils(ctx);
  await openCamera(savedCamera());
  faceSeen = -1e9;
  failures = 0;
  requestAnimationFrame(frame);
}

async function start() {
  drawSky();
  addEventListener("resize", drawSky);
  tick();
  setInterval(tick, 1000);
  window.galaxy.onFocus = showRepo;
  const data = await (await fetch("/token")).json();
  token = data.token;
  setupDock(data.actions);
  network.refresh();
  refreshMachine();
  refreshMap();
  refreshToday();
  setInterval(refreshToday, 60000);
  fetch("/gmail").then((reply) => reply.json()).then(({ gmail }) => light("gmail", gmail)).catch(() => light("gmail", false));
  let wanted = "off";
  try { wanted = localStorage.getItem("eyado-voice"); } catch { /* storage can be blocked */ }
  if (wanted === "on") toggleVoice();
  $("status").textContent = "The camera and hand signs work in the installed version";
}
start().catch(() => toast("Eyado is not running. Start it with: systemctl --user restart eyado"));
