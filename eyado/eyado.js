import { followHand } from "./hands.js";
import { setupTouch } from "./touch.js";
import { personFinder, setupMirror } from "./mirror.js";
import { language, languageList, said as inWords, setLanguage } from "./words.js";
import { setupChats } from "./chats.js";
import { values } from "./settings.js";
import { setupPanels } from "./panels.js";
import { setupNetwork } from "./network.js";
import { setupDive } from "./dive.js";
import { copyButton, markdown } from "./markdown.js";
import { setupTasks } from "./tasks.js";
import { isStop, understand } from "./commands.js";
import { sentences, unmarked, setupSpeaker } from "./speaker.js";
import { OPENINGS } from "./hall.js";
import { setupEyes } from "./eyes.js";
import { setupSnap } from "./snap.js";
import { setupTeam } from "./team.js";
import { setupOffice } from "./office.js";
import { setupLive } from "./live.js";

const USUAL_GESTURES = {
  Thumb_Up: "stack",
  Victory: "cluster",
  ILoveYou: "lab",
  Pointing_Up: "volume_up",
  Thumb_Down: "volume_down",
  Closed_Fist: "mute",
  Open_Palm: "voice",
};
const GESTURES = { ...USUAL_GESTURES };
try {
  Object.assign(GESTURES, JSON.parse(localStorage.getItem("eyado-gestures") || "{}"));
} catch {
  /* the usual gestures stay */
}
const gestureLabel = (id) =>
  id === "ILoveYou"
    ? "Love sign"
    : id
        .replace("_", " ")
        .toLowerCase()
        .replace(/^./, (c) => c.toUpperCase());
const SIGNS = {
  Thumb_Up: "👍",
  Thumb_Down: "👎",
  Victory: "✌️",
  ILoveYou: "🤟",
  Pointing_Up: "☝️",
  Closed_Fist: "✊",
  Open_Palm: "✋",
};
const LABELS = {
  number: "My number",
  chats: "Chats",
  services: "Connections",
  settings: "Settings",
  studio: "Studio",
  tasks: "Tasks",
  github: "GitHub",
  camera: "Camera",
  mirror: "Mirror",
  voice: "Voice",
  none: "Nothing",
  stack: "Stack",
  cluster: "Cluster",
  lab: "AI lab",
  incident: "Incident",
  n8n: "n8n",
  grafana: "Grafana",
  terminal: "Terminal",
  drafts: "Drafts",
  f1: "TF-IDF and F1",
  notebook: "Notebook",
  volume_up: "Volume up",
  volume_down: "Volume down",
  mute: "Mute",
  lock: "Lock",
};
const DOCK = [
  "chats",
  "studio",
  "number",
  "tasks",
  "camera",
  "mirror",
  "github",
  "stack",
  "cluster",
  "incident",
  "lab",
  "grafana",
  "n8n",
  "drafts",
  "terminal",
];
const INSIDE = {
  number: ["number"],
  chats: ["chats"],
  services: ["services"],
  settings: ["settings"],
  studio: ["studio"],
  tasks: ["tasks"],
  github: ["github"],
  camera: ["camera"],
  stack: ["stack"],
  cluster: ["cluster"],
  incident: ["incident"],
  f1: ["lab", "f1"],
};
const SPOKEN = {
  WhatsApp: /واتس/,
  Jira: /جيرا/,
  Gmail: /جيميل|جي ميل/,
  Drive: /درايف/,
  Calendar: /كالندر|تقويم/,
  Claude: /كلود/,
  "Google Chrome": /كروم/,
  "Visual Studio Code": /في ?اس ?كود|vs ?code/i,
  Postman: /بوست ?مان/,
  Files: /الملفات/,
};
const ICONS = {
  home: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  map: '<circle cx="12" cy="5" r="2.2"/><circle cx="5.5" cy="18" r="2.2"/><circle cx="18.5" cy="18" r="2.2"/><path d="M12 7.2V12M12 12l-5 4.4M12 12l5 4.4"/>',
  network:
    '<circle cx="5" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="12" cy="12" r="2.4"/><circle cx="19" cy="5" r="2"/><circle cx="19" cy="12" r="2"/><circle cx="19" cy="19" r="2"/><path d="M6.7 7.2l3.4 3M6.7 16.8l3.4-3M14.2 10.8l3.2-4.2M14.4 12H17M14.2 13.2l3.2 4.2"/>',
  stack: '<path d="M4 6l6 6-6 6M12.5 18H20"/>',
  cluster: '<path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z"/><circle cx="12" cy="12" r="2.6"/>',
  grafana: '<path d="M4 20V4M4 20h16M8 16l3.5-5 3 3L20 7"/>',
  github:
    '<circle cx="6" cy="5.5" r="2.2"/><circle cx="6" cy="18.5" r="2.2"/><circle cx="18" cy="18.5" r="2.2"/><path d="M6 7.7v8.6M18 16.3V9a3 3 0 00-3-3h-3.5M13.5 3.5L11 6l2.5 2.5"/>',
  chats: '<path d="M4 5h16v11H9l-5 4zM8 9h8M8 12.5h5"/>',
  services: '<path d="M9 7V3M15 7V3M7 7h10v4a5 5 0 01-10 0zM12 16v5"/>',
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  studio: '<path d="M4 20h16M6 20V9l6-5 6 5v11M10 20v-6h4v6"/>',
  tasks: '<path d="M4 6.5l1.6 1.6L8.6 5M4 12.5l1.6 1.6 3-3.1M4 18.5l1.6 1.6 3-3.1M12 7h8M12 13h8M12 19h8"/>',
  camera:
    '<rect x="3" y="6.5" width="18" height="12.5" rx="2.5"/><circle cx="12" cy="12.8" r="3.4"/><path d="M8.5 6.5L10 4h4l1.5 2.5"/>',
  mirror:
    '<path d="M7 20.5v-8M7 12.500V6.300a1.400 1.400 0 012.800 0V11M9.800 11V4.700a1.400 1.400 0 012.800 0V11M12.600 11V5.700a1.400 1.400 0 012.800 0V12M15.400 12V8.300a1.400 1.400 0 012.800 0V14.500a6.500 6.500 0 01-2.700 6"/>',
  incident: '<path d="M12 4l9 16H3zM12 10v4.5M12 17.2v.1"/>',
  drafts: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>',
  lab: '<circle cx="5" cy="7" r="1.8"/><circle cx="5" cy="17" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/><path d="M6.6 8l3.8 3M6.6 16l3.8-3M13.8 12h3.4"/>',
  n8n: '<rect x="3" y="9.5" width="5" height="5" rx="1.2"/><rect x="16" y="4" width="5" height="5" rx="1.2"/><rect x="16" y="15" width="5" height="5" rx="1.2"/><path d="M8 12h4M16 6.5h-4v11h4"/>',
  terminal: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M7 9.5l3 2.7-3 2.8M12.5 15H17"/>',
  voice: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v3"/>',
  clients:
    '<path d="M12 21s-6.500-6.200-6.500-11.200a6.500 6.500 0 0113 0C18.500 14.800 12 21 12 21z"/><circle cx="12" cy="9.800" r="2.300"/>',
  number: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M10 14.500l1.600 1.600 2.900-3.300M11 6h2"/>',
  office:
    '<circle cx="12" cy="6.500" r="2.800"/><path d="M7 19v-3.500a5 5 0 0110 0V19"/><circle cx="5" cy="9" r="1.900"/><circle cx="19" cy="9" r="1.900"/><path d="M2 18v-2.500a3.200 3.200 0 013.800-3.100M22 18v-2.500a3.200 3.200 0 00-3.800-3.100"/>',
  language: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c5 5 5 12 0 17M12 3.5c-5 5-5 12 0 17"/>',
};
const WORDS = [
  [
    /^(?:(?:افتح|ورجيني|open|show)\s+)?(?:ال)?(?:زبائن|زباين|عملاء|محلات)(?: (?:حواليي|حوالي|القريبين|القريبة))?$|^(?:open |show )?customers(?: around me)?$/i,
    "clients",
  ],
  [/^(?:(?:افتح|افحص|شوف|open|check)\s+)?(?:رقمي|حسابات رقمي|my number)$/i, "number"],
  [
    /^(?:open |افتح |شغ[ّ]?ل )?(?:the |my )?(?:mirror|(?:ال)?مر(?:[آا][ةه]|[آا]ي[ةها])|x-?ray|(?:ال)?[أا]شع[ةه]|(?:ال)?مؤثرات(?: الكاميرا)?|camera effects)$/i,
    "mirror",
  ],
  [/^(studio|(?:ال)?[اإ]ستوديو|(?:ال)?[اأ]قسام)$/i, "studio"],
  [/^(?:(?:earlier |old )?chats|(?:ال)?محادثات(?: ال(?:سابقة|قديمة))?|سجل (?:ال)?محادثات|history)$/i, "chats"],
  [/^(settings|(?:ال)?[اإ]عدادات|(?:ال)?ضبط)$/i, "settings"],
  [/^(connections|(?:ال)?ربط|(?:ال)?خدمات المربوطة|(?:ال)?اتصالات)$/i, "services"],
  [/^(tasks?|التاسكات|تاسكات|المهام)$/i, "tasks"],
  [/camera|كاميرا|الكاميره/i, "camera"],
  [/github|جيت ?هب|بول ?ريكوست|pull requests?/i, "github"],
  [/\bstack\b|ستاك/i, "stack"],
  [/cluster|production|برودكشن|كلستر/i, "cluster"],
  [/n8n|automation|اتمت|أتمت/i, "n8n"],
  [/grafana|غرافانا|جرافانا/i, "grafana"],
  [/شو تعلمت|what.*learn|^learning$/i, "learning"],
  [/\brag\b|\bllm\b|وثائقي|مستنداتي/i, "rag"],
  [/f1|tf.?idf/i, "f1"],
  [/notebook|نوتبوك/i, "notebook"],
  [/draft|درافت|مسودات/i, "drafts"],
  [/\blab\b|neural|dive|swim|مختبر|الشبكة العصبية|ذكاء|غوص|اسبح/i, "lab"],
  [/incident|مشكلة|ايرور|إيرور/i, "incident"],
  [/terminal|تيرمنال|ترمنال/i, "terminal"],
  [/louder|volume up|علي الصوت|علّي|ارفع/i, "volume_up"],
  [/quieter|volume down|وطي|وطّي|نزل الصوت/i, "volume_down"],
  [/^(mute|اسكت|ميوت)$/i, "mute"],
  [/^(lock|اقفل|قفل)/i, "lock"],
];
const PLANETS = [
  [/خدمات|services/i, "Services"],
  [/مشاريع|projects/i, "Projects"],
  [/مواقع|sites/i, "Sites"],
  [/تطبيقات|apps/i, "Apps"],
  [/ادوات|أدوات|tools/i, "Tools"],
  [/حركات|gestures/i, "Gestures"],
  [/شبكة|شبكه|فضاء|كواكب|space|network/i, null],
];
const NAME = /(eyado|eiado|iyado|ayado|hey orion|[إاأ]يادو|عيادو|يادو)[\s،,.!؟?]*/i;
const ASIDE = "\u2063",
  AWAKE = 25000,
  CALLED = 10000;
const SHAPES = { human: "Human", body: "Body", cloud: "Cloud", agent: "Core" };
const VOICES = {
  auto: "By character",
  mohamed: "Mohamed + George",
  badr: "Badr + Lewis",
  rami: "Rami + Daniel",
  saad: "Saad + Onyx",
  fadi: "Fadi + Fable",
  amina: "Amina + Emma",
  mona: "Mona + Emma",
  samir: "Samir, Amman",
  "samir-best": "Samir, expressive",
  bilal: "Bilal, deep",
  "bilal-best": "Bilal, expressive",
  gemini: "Gemini voice",
  florian: "Florian",
  remy: "Remy",
  hamed: "Hamed",
  seraphina: "Seraphina",
  vivienne: "Vivienne",
  taim: "Taim",
  sana: "Sana",
  muse: "Muse, live (English)",
  offline: "Offline voice",
};
const ROOMS = { ai: "AI echo", grand: "Grand echo", clear: "No echo" };
// The characters. Each has its own voice, manner and light, and says in one line that it is here.
const CHARACTERS = {
  orion: { label: "Orion", light: null, ar: "أنا هنا، إياد", en: "At your service, Eyad" },
  titan: {
    label: "Titan",
    light: [
      [1, 0.13, 0.1],
      [1, 0.36, 0.05],
    ],
    ar: "أنا هنا. تَكَلَّم",
    en: "I am here. Speak",
  },
  atlas: {
    label: "Atlas",
    light: [
      [0.1, 0.78, 0.62],
      [1, 0.72, 0.24],
    ],
    ar: "أطلس معك. ماذا نُنْجِز الآن؟",
    en: "Atlas here. What are we working on?",
  },
  apex: {
    label: "Apex",
    light: [
      [1, 0.62, 0.12],
      [1, 0.9, 0.55],
    ],
    ar: "أيبِكس جاهِز",
    en: "Apex. Ready",
  },
  mira: {
    label: "Mira",
    light: [
      [0.66, 0.42, 1],
      [1, 0.45, 0.66],
    ],
    ar: "مَرحباً إياد، أنا ميرا",
    en: "Hi Eyad, it's Mira",
  },
  kora: {
    label: "Kora",
    light: [
      [0.62, 0.86, 1],
      [0.55, 0.9, 1],
    ],
    ar: "كالمِكس متّصِل",
    en: "Kora online",
  },
};
const HERE = { ar: ["تَفَضَّل إياد", "معك إياد", "نعم إياد، أسمعك"], en: ["Yes, Eyad?", "Go ahead, Eyad"] };
const PACES = { auto: "Automatic", saver: "Save tokens", quick: "Fastest", best: "Strongest" };
const arabic = (text) => /[\u0600-\u06FF]/.test(text);

const $ = (id) => document.getElementById(id);
const element = (tag, text, className = "") =>
  Object.assign(document.createElement(tag), { textContent: text, className });
let started = "",
  token = "",
  listening = false,
  awakeUntil = 0,
  meter = null,
  speaking = false,
  currentTask = null,
  asking = null,
  attached = "",
  pace = "auto",
  speaksAs = "auto",
  greeting = false,
  staysAwake = true,
  booted = false,
  usable = ["auto"],
  room = "ai",
  startSound = 2,
  otherWays = [],
  liveToken = "",
  onPhone = false,
  toldOffline = false,
  checking = null,
  spokenTurn = 0,
  assembled = 0,
  doingNow = "";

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
  if (mode !== "thinking") doingNow = "";
  showState();
}

function showState(words = "") {
  const mode = document.body.dataset.mode,
    said =
      words ||
      (assembled < 1 && !window.orb.trouble
        ? `Assembling ${Math.round(assembled * 100)}%`
        : { listening: "Listening", thinking: doingNow || "Thinking", speaking: "Speaking" }[mode] ||
          (onPhone
            ? "On the phone with you"
            : listening
              ? "Snap, clap or say Eyado"
              : "Voice is off: press Voice below"));
  if ($("state").textContent !== said) $("state").textContent = said;
  $("signal").textContent =
    `${CHARACTERS[persona]?.label.toUpperCase() || "EYADO"}\nSTATUS: ${checking ? "SYSTEM CHECK" : mode.toUpperCase()}`;
}
window.orb.onMade = (progress) => {
  assembled = progress;
  showState();
};
const rest = () => setMode(listening && Date.now() < awakeUntil ? "listening" : "idle");

async function freshTokens() {
  const now = await (await fetch("/token")).json();
  token = now.token;
  liveToken = now.liveToken;
}
// After an update or a restart the page picks up the new session by itself.
async function send(path, body, signal) {
  const once = () =>
    fetch(path, {
      signal,
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Token": token },
      body: JSON.stringify(body),
    });
  const reply = await once();
  if (reply.status !== 403) return reply;
  await freshTokens();
  return once();
}

async function post(path, body) {
  const reply = await send(path, body),
    answer = await reply.json();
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
  if (action === "mirror") return withCamera(() => mirror.show(true));
  if (INSIDE[action]) mirror.show(false);
  if (action === "learning") return panels.open("learning");
  if (action === "rag") {
    setView("dive");
    return dive.bench.open();
  }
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
  try {
    await post("/action", { action });
    toast(LABELS[action]);
  } catch (error) {
    toast(error.message);
  }
}
const gestures = {
  list: () =>
    Object.entries(GESTURES).map(([id, action]) => ({ id, action, label: gestureLabel(id), does: LABELS[action] })),
  choices: () => Object.entries(LABELS),
  change(id, action) {
    GESTURES[id] = action;
    try {
      localStorage.setItem("eyado-gestures", JSON.stringify(GESTURES));
    } catch {
      /* it lasts until the page closes */
    }
    showGestures();
    network.rebuild();
  },
};
const checkNow = () =>
  work("check-now").then(
    (said) => {
      toast(said);
      [8, 25, 60, 120].forEach((wait) => setTimeout(refreshToday, wait * 1000));
    },
    (error) => toast(error.message),
  );
const reviewPull = (repo, number) => {
  panels.close();
  setView("home");
  prepare({ kind: "review", repo, number }, `Review ${repo} #${number}`);
};
const taskList = setupTasks({ element, post, toast, markdown, copyButton });
const chatList = setupChats({ element, post, toast, markdown, show: showChat });
const panels = setupPanels({
  chats: chatList,
  settings: {
    tryVoice: () => {
      hush();
      speak(CHARACTERS[persona][language()]);
    },
    teachSnap: () => {
      panels.close();
      teachSnap();
    },
  },
  tasks: taskList,
  work,
  post,
  toast,
  element,
  startOutside,
  reviewPull,
  gestures,
  camera: {
    get stream() {
      return video.srcObject;
    },
    open: (id) => openCamera(id),
    start: () => (face ? openCamera(savedCamera()) : startCamera()),
    stop: () => {
      video.srcObject?.getTracks().forEach((track) => track.stop());
      video.srcObject = null;
    },
  },
  showNetwork: () => setView("network"),
  changed: () => network.refresh(),
});
const network = setupNetwork({
  work,
  toast,
  element,
  run,
  panels,
  gestures,
  checkNow,
  listen: toggleVoice,
  openSun: () => setView("home"),
  showProject: (name) => {
    setView("map");
    window.galaxy.focus(name);
  },
  grown: (groups, relations) =>
    dive.load(
      groups.map((group) => (group.title === "AI" ? { ...group, items: [...ideas(), ...group.items] } : group)),
      relations,
    ),
});

// What the AI level of the lab holds: the lab's own tools, ideas Eyado explains, and sites.
function ideas() {
  const tool = (name, about, tab) => ({ name, about, act: () => panels.open("lab", tab) }),
    idea = (name, about) => ({ name, about, act: () => ask(`اشرحلي ${name} بشكل بسيط مع مثال من شغلي`) });
  return [
    tool("Neural network", "Train a small network and watch it learn", "network"),
    tool("Dimensions", "Shapes from 3 to 7 dimensions", "dimensions"),
    tool("TF-IDF", "Turns words into numbers, then classifies text", "f1"),
    tool("F1 score", "Measure the classifier: precision, recall and F1", "f1"),
    { name: "RAG", about: "Ask your own documents, with every option", act: () => dive.bench.open() },
    { name: "LLM", about: "Choose a model and its settings", act: () => dive.bench.open() },
    { name: "Notebook", about: "Open Jupyter", act: () => startOutside("notebook") },
    idea("Attention", "Press and Eyado explains it"),
    { name: "Embeddings", about: "Search by meaning with a local embedding model", act: () => dive.bench.open() },
    idea("AI agents", "Press and Eyado explains it"),
    idea("Fine-tuning", "Press and Eyado explains it"),
  ];
}

// Reads a text aloud for the chapters of the neural network. It tells how long each piece takes, and whether it was heard to the end.
let reading = null;
function read(text, onPiece) {
  hush();
  if (live.on()) return Promise.resolve(false);
  return new Promise((done) => {
    reading = { onPiece, done };
    speaker.say(text);
  });
}
const dive = setupDive({
  element,
  toast,
  panels,
  post,
  stream,
  markdown,
  voice: {
    read,
    hush: () => {
      if (reading) {
        hush();
        rest();
      }
    },
    prepare: (text) => speaker.prepare(sentences(text)),
  },
  leave: () => setView("home"),
});

// The floor of the team. Whoever stands at his desk answers the next message.
let atDesk = "";
let waitingNow = [];
const office = setupOffice({
  element,
  box: $("office"),
  toast,
  post,
  onPick(id, name) {
    atDesk = id;
    if (office?.active())
      $("ask").placeholder = id ? (language() === "ar" ? `اطلب من ${name}` : `Ask ${name}`) : "Ask Eyado";
  },
  waiting: () => waitingNow,
  onTask: (id) => {
    taskList.pick(id);
    panels.open("tasks");
  },
});

// Speaking
function show(question, answer) {
  if (!$("chat").hidden) {
    if (answer) addTurn(question).write(answer, true);
    return;
  }
  $("asked").textContent = question;
  $("answer").textContent = unmarked(answer);
}

function addTurn(question, picture = "") {
  const turn = element("article", ""),
    body = element("div", "", "answer"),
    foot = element("div", "", "foot");
  if (picture)
    turn.append(
      Object.assign(document.createElement("img"), {
        src: picture,
        alt: "The picture you showed Eyado",
        className: "shown",
      }),
    );
  if (question) turn.append(Object.assign(element("p", question, "question"), { dir: "auto" }));
  const cards = element("div", "");
  turn.append(body, cards, foot);
  $("turns").append(turn);
  while ($("turns").childElementCount > 40) $("turns").firstChild.remove();
  turn.scrollIntoView({ block: "start" });
  return {
    note(text) {
      if (!body.childElementCount || body.dataset.note) {
        body.dataset.note = "yes";
        body.replaceChildren(element("p", text, "note"));
      }
    },
    write(text, finished = false) {
      delete body.dataset.note;
      body.replaceChildren(markdown(text));
      if (finished) foot.replaceChildren(copyButton(text, "Copy answer"));
    },
    offer(...choices) {
      foot.append(
        ...choices.map(([label, act]) => {
          const made = element("button", label, "copy");
          made.addEventListener("click", act);
          return made;
        }),
      );
    },
    visit(url) {
      const card = element("section", "", "permit"),
        row = element("div", "", "row"),
        go = element("button", "Open it", "main"),
        no = element("button", "No", "plain");
      const settle = (said) => {
        card.classList.add("settled");
        row.replaceChildren(element("span", said));
      };
      go.addEventListener("click", () => {
        settle("Opened");
        work("open-address", { url }).catch((error) => toast(error.message));
      });
      no.addEventListener("click", () => settle("You said no"));
      row.append(go, no);
      card.append(element("h3", "Open this address in Chrome?"), element("pre", url), row);
      cards.append(card);
    },
    learned(note) {
      const line = element("p", "", "learned"),
        undo = element("button", "Undo", "plain");
      undo.addEventListener("click", () =>
        post("/learning", { do: "remove", note }).then(
          () => line.replaceChildren("Forgotten"),
          (error) => toast(error.message),
        ),
      );
      line.append(Object.assign(element("span", `Learned: ${note}`), { dir: "auto" }), undo);
      cards.append(line);
    },
    permit({ id, title, detail, lasting }) {
      const card = element("section", "", "permit"),
        row = element("div", "", "row"),
        pre = element("pre", "");
      pre.append(
        ...detail
          .split("\n")
          .map((line) => element("span", `${line}\n`, /^\+ /.test(line) ? "added" : /^- /.test(line) ? "removed" : "")),
      );
      const settle = (said) => {
        card.classList.add("settled");
        pre.remove();
        row.replaceChildren(element("span", said));
      };
      const choose = (label, answer, look) => {
        const made = element("button", label, look);
        made.addEventListener("click", () => {
          settle(answer === "no" ? "You said no" : "Allowed");
          post("/permit", { id, answer }).catch((error) => toast(error.message));
        });
        return made;
      };
      row.append(
        choose("Allow", "yes", "main"),
        ...(lasting ? [choose(`Always allow ${lasting}`, "always", "plain")] : []),
        choose("No", "no", "plain"),
      );
      card.dataset.id = id;
      card.append(Object.assign(element("h3", title), { dir: "auto" }), ...(detail ? [pre] : []), row);
      cards.append(card);
      card.scrollIntoView({ block: "nearest" });
      speak(voice?.lang.startsWith("ar") ? "أحتاج موافقتك" : "I need your approval");
    },
    settled(id) {
      const row = cards.querySelector(`[data-id="${id}"] .row`);
      if (row?.querySelector("button")) {
        row.parentElement.classList.add("settled");
        row.parentElement.querySelector("pre")?.remove();
        row.replaceChildren(element("span", "No answer, so it was not done"));
      }
    },
  };
}

const team = setupTeam({
  element,
  box: $("team"),
  list: $("check"),
  onPick(id, label) {
    $("ask").placeholder = id ? (language() === "ar" ? `اطلب من ${label}` : `Ask ${label}`) : "Ask Eyado";
    if (id) $("ask").focus();
  },
  onAsk: (question) => ask(question),
  onClose: () => placeFigure(),
});

// The system comes up: the particles gather while the sound climbs, and the figure stands when the hit rings.
function powerUp() {
  const hit = OPENINGS[startSound][1] * 1000;
  speaker
    .opening(startSound)
    .catch(() => false)
    .then(() => {
      window.orb.again(Math.max(0.6, hit / 1000));
      setTimeout(() => {
        window.orb.kick(1);
        window.orb.scan();
        document.body.classList.remove("called");
        requestAnimationFrame(() => document.body.classList.add("called"));
      }, hit);
    });
  return hit;
}

// Looks at everything he works with, shows it line by line, and says only what needs him.
async function selfCheck(aloud) {
  if (checking) return checking;
  setView("home");
  closeChat();
  const before = window.orb.shape;
  setTimeout(() => become("cloud", false), powerUp() + 1000);
  window.orb.checking = true;
  const began = Date.now(),
    english = voice?.lang.startsWith("en");
  let fill = null;
  const problems = [];
  checking = stream("/check", {}, (event) => {
    if (event.names) fill = team.openList(event.names);
    else {
      fill?.(event);
      if (event.state !== "ok") problems.push(event);
    }
  })
    .then(
      () => {
        problems.sort((a, b) => (a.state === "bad" ? 0 : 1) - (b.state === "bad" ? 0 : 1));
        const said = problems.map((one) => one.say).filter(Boolean),
          words = english
            ? problems.length
              ? `Check complete. ${problems.length === 1 ? "One thing needs" : `${problems.length} things need`} you: ${problems
                  .slice(0, 3)
                  .map((one) => one.name)
                  .join(", ")}.`
              : "Check complete. All systems are online."
            : said.length
              ? `انتهى الفحص. ${said.length === 1 ? "أمر واحد يحتاج انتباهك" : said.length === 2 ? "أمران يحتاجان انتباهك" : `${said.length} أمور تحتاج انتباهك`}. ${said.slice(0, 3).join(". ")}.`
              : "انتهى الفحص. كل الأنظمة تعمل بشكل ممتاز.";
        if ($("chat").hidden) show("", words);
        if (aloud && !asking && !speaking && !live.on()) speak(words);
        if (!problems.length)
          setTimeout(() => {
            if (!checking) team.closeList();
          }, 9000);
        return words;
      },
      (error) => toast(error.message),
    )
    .finally(() => {
      checking = null;
      window.orb.checking = false;
      setTimeout(
        () => {
          if (window.orb.shape === "cloud" && before !== "cloud") become(before, false);
        },
        Math.max(1200, 6500 - (Date.now() - began)),
      );
    });
  return checking;
}

// The figure stands in the middle, and steps aside when the conversation opens.
function placeFigure() {
  const width = innerWidth,
    open = !$("chat").hidden && document.body.dataset.chat !== "wide",
    chat = open ? $("chat").getBoundingClientRect().left : width;
  const left = getComputedStyle($("today")).display !== "none" || !$("check").hidden ? 368 : 20,
    right = open ? chat - 20 : width - (width > 1100 ? 288 : 20),
    middle = open && right - left > 160 ? (left + right) / 2 : width / 2;
  window.orb.side = (middle / width) * 2 - 1;
  window.orb.room = Math.max(220, 2 * Math.min(middle - left, right - middle));
  $("state").style.left = `${middle}px`;
  $("signal").style.left =
    `${middle + Math.min(innerHeight * 0.24, window.orb.room * 0.4) * (window.orb.shape === "cloud" ? 1.5 : 1)}px`;
  team.arrange(middle, window.orb.room);
  showTeam();
}

// With the agents around it the core is smaller. Without room for them it stands alone.
function showTeam() {
  window.orb.size = team.show(window.orb.shape === "agent" && document.body.dataset.chat !== "wide") ? 0.6 : 1;
}

function closeChat() {
  $("chat").hidden = true;
  delete document.body.dataset.chat;
  placeFigure();
}

function openChat() {
  if (!$("check").hidden && !checking) team.closeList();
  if (!$("chat").hidden) return;
  $("chat").hidden = false;
  document.body.dataset.chat = $("wide").getAttribute("aria-pressed") === "true" ? "wide" : "open";
  $("asked").textContent = $("answer").textContent = "";
  placeFigure();
}

// A chat from the list, open again with everything that was said.
function showChat(turns, project = "") {
  hush();
  panels.close();
  setView("home");
  $("turns").replaceChildren(...(project ? [Object.assign(element("p", project, "in-project"), { dir: "auto" })] : []));
  $("turns").querySelector(".in-project")?.setAttribute("data-as-is", "");
  for (const { you, eyado } of turns.slice(-30)) addTurn(you).write(eyado, true);
  openChat();
  $("ask").focus();
}

async function newChat() {
  hush();
  await post("/chats", { do: "new" }).catch(() => {});
  $("turns").replaceChildren();
  closeChat();
}

const speaker = setupSpeaker({
  async fetchSound(text) {
    const reply = await send("/say", { text, voice: speaksAs, persona });
    if (reply.ok) {
      $("version").dataset.voice = reply.headers.get("X-Voice");
      toldOffline = false;
      return reply.blob();
    }
    if (!toldOffline) {
      toldOffline = true;
      toast(`No voice: ${(await reply.json()).error}`);
    }
    return null;
  },
  onStart(text, seconds) {
    reading?.onPiece(text, seconds);
    if (!speaking && listening) voice.abort(); // listening starts again with the sound of his own voice taken out
    speaking = true;
    setMode("speaking");
  },
  onEnd() {
    reading?.done(true);
    reading = null;
    speaking = greeting = false;
    if (staysAwake) awakeUntil = Date.now() + AWAKE;
    staysAwake = true;
    if (listening) voice.abort();
    rest();
  },
  onMissing: toast,
});
const speak = (text) => speaker.say(text);
// Live talking. Muse is the ear and the mouth, and everything he asks for is still done here.
let didAlready = null;
const talked = [];
// The rules and the knowledge are the same for every character.
let persona = "orion";
function setPersona(name) {
  const changed = name !== persona;
  persona = name in CHARACTERS ? name : "orion";
  window.orb.light = CHARACTERS[persona].light;
  document.body.dataset.persona = persona;
  $("persona").value = persona;
  try {
    localStorage.setItem("eyado-persona", persona);
  } catch {
    /* it lasts until the page closes */
  }
  const talking = changed && live.on();
  if (talking) setTimeout(wake, 400);
  if (changed) {
    live.stop();
    speaker.renew();
    speaker.prepare([...HERE.ar, ...HERE.en]);
  }
}
const live = setupLive({
  token: () => liveToken,
  persona: () => persona,
  room: () => room,
  history: () => talked.slice(-8),
  onMode(mode) {
    speaking = mode === "speaking";
    setMode(mode);
  },
  onHeard(text, final) {
    $("live").textContent = final ? "" : text;
    if (!final || !text.trim()) return;
    talked.push({ role: "user", text });
    if (isStop(text)) {
      live.hush();
      post("/stop", {}).catch(() => {});
      return;
    }
    // A clear command happens at once. When Muse hands over the same words, it gets this result.
    if (clear(understand(text))) didAlready = { text, result: doLive(text) };
  },
  onSaid(text) {
    if (text) {
      talked.push({ role: "assistant", text });
      if ($("chat").hidden) show(talked.at(-2)?.text || "", text);
    }
  },
  onWork(text) {
    const done = didAlready?.text === text ? didAlready.result : doLive(text);
    didAlready = null;
    return done;
  },
  onEnd(reason) {
    speaking = false;
    $("live").textContent = "";
    if (reason) toast(`Muse: ${reason}`);
    if (listening) startVoice();
    awakeUntil = 0;
    rest();
  },
});
// Does what he asked and gives back the sentence that Muse says.
const doLive = (text) => act(text, { aloud: true, live: true });

// Silence at once. The answer that is still being written is not read out any more.
function hush() {
  if (live.on()) live.hush();
  const talked = speaking;
  spokenTurn += 1;
  speaker.stop();
  reading?.done(false);
  reading = null;
  speaking = false;
  if (talked && listening) voice.abort();
}

const eyes = setupEyes({
  camera: $("camera"),
  onShare(on) {
    $("screen").setAttribute("aria-pressed", on);
    $("screen").textContent = on ? "Stop sharing" : "Screen";
  },
});

function attach(picture) {
  attached = picture;
  $("attached").hidden = !picture;
  if (picture) $("attached").firstElementChild.src = picture;
}

function become(shape, keep = true) {
  const names = Object.keys(SHAPES),
    next = shape || names[(names.indexOf(window.orb.shape) + 1) % names.length];
  window.orb.become(next, keep);
  document.body.dataset.shape = next;
  placeFigure();
  for (const name of names) $(`shape-${name}`).setAttribute("aria-pressed", name === next);
  return next;
}

async function ask(text, { picture = "", aloud = false, live: spoken = false } = {}) {
  if (!text) return;
  if (!spoken) hush();
  while (asking) {
    await post("/stop", {}).catch(() => {});
    await asking;
  }
  let result = "";
  const mine = spoken ? -1 : spokenTurn,
    onFloor = document.body.dataset.view === "office" && Boolean(atDesk),
    agent = onFloor ? atDesk : team.picked();
  if (agent) {
    team.light(agent, 60000);
    office.light(agent, 90000);
    team.pick("");
  }
  let over;
  asking = new Promise((done) => {
    over = done;
  });
  if (!onFloor) {
    setView("home");
    openChat();
  }
  setMode("thinking");
  if (picture) window.orb.scan();
  const turn = addTurn(text, picture);
  turn.note("Thinking");
  $("stop").hidden = false;
  try {
    let answer = "",
      due = 0,
      end = null;
    const read = (event) => {
      if (event.doing) {
        turn.note(event.doing);
        doingNow = event.doing;
        if (!speaking) setMode("thinking");
      }
      if (event.agent) {
        team.light(event.agent);
        office.light(event.agent);
      }
      if (event.ask) {
        if (onFloor) {
          setView("home");
          openChat();
        }
        turn.permit(event.ask);
      }
      if (event.asked) turn.settled(event.asked);
      if (event.text) {
        answer = event.text;
        window.orb.kick(0.05);
        if (mine === spokenTurn) speaker.follow(answer, false);
        due ||= requestAnimationFrame(() => {
          due = 0;
          if (!end) turn.write(unmarked(answer));
        });
      }
      if ("done" in event) end = event;
    };
    await stream(
      "/ask",
      { text, picture, aloud, pace, language: language(), agent, persona, heard: otherWays.splice(0) },
      read,
    );
    if (!end) throw new Error("The answer stopped before it was complete");
    const did =
      end.action || end.open || end.task || end.remembered || end.search || end.visit || end.shape || end.build;
    turn.write(unmarked(end.done || "") || (did ? "تمام" : "ما وصلني رد"), true);
    result = end.done;
    if (end.done && mine === spokenTurn) speaker.follow(end.done, true);
    else if (!spoken) rest();
    if (end.remembered) turn.learned(end.remembered);
    if (end.shape) become(end.shape);
    if (end.action === "tasks") panels.open("tasks", text);
    else if (end.action) run(end.action);
    if (end.open) work("open-any", { name: end.open }).then(toast, (error) => toast(error.message));
    if (end.search)
      work("search", { where: end.search.on, words: end.search.for }).then(toast, (error) => toast(error.message));
    if (end.visit?.known) work("open-address", { url: end.visit.url }).then(toast, (error) => toast(error.message));
    else if (end.visit) turn.visit(end.visit.url);
    if (end.build) buildSite(end.build);
    if (end.task) await prepare(end.task, "");
  } catch (error) {
    result = error.message;
    turn.write(error.message, true);
    if (!spoken) rest();
  } finally {
    $("stop").hidden = true;
    if (agent) team.light(agent, 800);
    if (onFloor) office.answered(agent, unmarked(result || ""));
    asking = null;
    over();
  }
  return result;
}

// A page he asks for in words: an agent builds it in a new folder, and it opens in Chrome when it is ready.
async function buildSite(wish) {
  setView("home");
  openChat();
  const turn = addTurn(wish),
    jobs = async (facts) => (await post("/jobs", facts)).result;
  turn.note("Making a folder for it");
  try {
    const { id } = await jobs({ do: "site", language: language(), prompt: wish }),
      open = () => {
        taskList.pick(id);
        panels.open("tasks");
      };
    speak(language() === "ar" ? "تمام، ببلش أبنيه هسا" : "On it, I am building it now");
    turn.offer(["Watch it work", open]);
    let next = 0,
      said = "",
      asked = false;
    for (;;) {
      await new Promise((done) => setTimeout(done, 1500));
      const now = await jobs({ do: "read", id, since: next });
      next = now.next;
      for (const entry of now.log) {
        if (entry.kind === "says") said = entry.text;
        if (entry.kind === "does") turn.note(entry.text);
      }
      if (now.state === "waiting" && !asked) {
        asked = true;
        turn.note("It needs your approval");
        open();
      }
      if (now.state !== "waiting") asked = false;
      if (now.state === "working" || now.state === "waiting") continue;
      turn.write(said || "It stopped before the page was ready", true);
      turn.offer(
        ["Open the page", () => jobs({ do: "show", id }).catch((error) => toast(error.message))],
        ["Change something", open],
      );
      if (now.state === "answered" && !asking) speak(said);
      return;
    }
  } catch (error) {
    turn.write(error.message, true);
  }
}

// Work on his own screen. He watches it, and one word stops it.
let driving = "";
async function driveScreen(wish, aloud) {
  const jobs = async (facts) => (await post("/jobs", facts)).result,
    ar = language() === "ar";
  let id;
  try {
    ({ id } = await jobs({ do: "screen", prompt: wish, language: language() }));
  } catch (error) {
    show(wish, error.message);
    if (aloud) speak(error.message);
    return error.message;
  }
  driving = id;
  $("driving").hidden = false;
  if (aloud) speak(ar ? "تمام، شاشتك معي" : "I have your screen");
  toast("GNOME asks once whether Eyado may use the screen. Press Share");
  let said = "",
    next = 0,
    waits = "",
    state = "working";
  while (["working", "waiting"].includes(state)) {
    await new Promise((done) => setTimeout(done, 700));
    const now = await jobs({ do: "read", id, since: next }).catch(() => null);
    if (!now) break;
    ({ next, state } = now);
    for (const entry of now.log) {
      if (entry.kind === "says") said = entry.text;
      if (entry.kind === "asks") {
        waits = entry.id;
        taskList.pick(id);
        panels.open("tasks");
        speak(ar ? "في خطوة بتستنى موافقتك" : "A step waits for your yes");
      }
    }
    $("drivingNow").textContent =
      now.now || now.live || (waits && state === "waiting" ? "Waiting for you" : "Working on your screen");
  }
  driving = "";
  $("driving").hidden = true;
  show(wish, said || "It stopped before it was done");
  if (said) speak(said);
  return said;
}

// What he says or types: the quick things happen at once, and the rest goes to Claude.
async function act(request, { aloud = false, picture = "", aside = false, live: spoken = false } = {}) {
  if (picture) return ask(request, { picture, aloud, live: spoken });
  const plan = understand(request),
    inArabic = language() === "ar",
    count = request.split(/\s+/).length;
  const answer = (words) => {
    show(request, words);
    if (aloud && !spoken) speak(words);
    else if (!spoken) rest();
    return words;
  };
  const order = office.say(request),
    floor =
      /^(?:(?:افتح|ورجيني|فرجيني|show me|show|open)\s+)?(?:ال|the )?(?:فريق|شخصيات|طابق)(?: الفريق)?$|^(?:(?:show me|show|open)\s+)?(?:the |my )?(?:team|characters)$/i.test(
        request.trim(),
      );
  if (order || floor) {
    if (!office.active()) setView("office");
    return answer(order || (inArabic ? "هذا فريقك" : "Here is your team"));
  }
  const word = WORDS.find(([pattern]) => pattern.test(plan?.do === "open" ? plan.name : request));
  if (
    word &&
    (plan?.do === "open" ? !/\.\w{2,}/.test(plan.name) : !plan && count <= (/volume/.test(word[1]) ? 4 : 2))
  ) {
    show(request, "");
    run(word[1]);
    if (!spoken) rest();
    return `${LABELS[word[1]]} is open`;
  }
  // Music, sound and messages to people take a second. Only a sentence that is none of these goes to the big model.
  if (!plan || plan.do === "open" || plan.do === "search") {
    const fast = await post("/quick", { text: request, think: !plan, language: language() }).catch(() => ({
      think: true,
    }));
    if (!fast.think) {
      answer(fast.done);
      if (fast.message) sendCard(fast.message);
      if (fast.task) {
        taskList.pick(fast.task);
        panels.open("tasks");
      }
      return fast.done;
    }
  }
  if (!plan) return ask(request, { aloud, live: spoken });
  try {
    if (plan.do === "control") return driveScreen(plan.wish, aloud && !spoken);
    if (plan.do === "stop") {
      if (driving) post("/jobs", { do: "stop", id: driving }).catch(() => {});
      hush();
      $("live").textContent = "";
      rest();
      await post("/stop", {});
      return rest();
    }
    if (plan.do === "time")
      return answer(
        new Date().toLocaleTimeString(inArabic ? "ar-JO-u-nu-latn" : "en-GB", {
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        }),
      );
    if (plan.do === "date")
      return answer(
        new Date().toLocaleDateString(inArabic ? "ar-JO-u-nu-latn" : "en-GB", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
      );
    if (plan.do === "persona") {
      const back = spoken;
      setPersona(plan.persona);
      if (back) return "";
      return answer(CHARACTERS[persona][inArabic ? "ar" : "en"]);
    }
    if (plan.do === "check") {
      if (spoken) return selfCheck(false);
      selfCheck(true);
      if (aloud) speak("لحظة، أفحص النظام");
      return;
    }
    if (plan.do === "again") {
      powerUp();
      return rest();
    }
    if (plan.do === "shape") {
      const shape = become(plan.shape);
      return answer(
        inArabic
          ? { human: "هذا وجهي", body: "هذا أنا كاملاً", cloud: "سحابة", agent: "هذا أنا، وهذا فريقي" }[shape]
          : { human: "Here I am", body: "This is my whole body", cloud: "A cloud", agent: "Here is the team" }[shape],
      );
    }
    if (plan.do === "language") {
      setLanguage(plan.to);
      return plan.to === "ar" ? "تمام، كل إشي صار بالعربي" : "Done, everything is in English now";
    }
    if (plan.do === "touch") {
      touch.set(plan.on);
      return inArabic
        ? plan.on
          ? "تمام، حرّك إصبعك واقرص عشان تكبس"
          : "وقفت اللمس"
        : plan.on
          ? "Touch is on"
          : "Touch is off";
    }
    if (plan.do === "build") {
      const built = buildSite(plan.wish);
      return spoken ? "Building it now. It opens in Chrome when it is ready." : built;
    }
    if (plan.do === "look") return ask(request, { picture: eyes.cameraPicture(), aloud, live: spoken });
    if (plan.do === "screen") return ask(request, { picture: await eyes.screenPicture(), aloud, live: spoken });
    if (plan.do === "search") {
      await work("search", { where: plan.where, words: plan.words });
      return answer(inArabic ? "هاي النتائج" : "Here are the results");
    }
  } catch (error) {
    return answer(error.message);
  }
  // A name that is not on this laptop can still mean something to Claude.
  try {
    await work("open-any", { name: plan.name });
  } catch {
    return aside ? rest() : ask(request, { aloud, live: spoken });
  }
  return answer(inArabic ? "فتحته" : "It is open");
}

// A message that is written and waits. The chat opens with the words in it, and he presses send himself.
function sendCard({ app, text, chats }) {
  openChat();
  const turn = addTurn(`${app}: ${chats.length === 1 ? chats[0].name : ""}`);
  const open = async (chat) => {
    if (chat.paste) {
      await navigator.clipboard.writeText(text).catch(() => {});
      toast("The message is copied. Paste it in the chat");
    }
    await work("open-address", { url: chat.desk }).catch((error) => toast(error.message));
  };
  turn.write(text, true);
  turn.offer(...chats.map((chat) => [`${app}: ${chat.name}`, () => open(chat)]));
  if (chats.length === 1 && chats[0].desk.startsWith("https")) open(chats[0]);
}

// Work that needs approval
async function prepare(task, question) {
  setMode("thinking");
  toast(
    { push: "Preparing the push", review: "Reading the pull request", documents: "Reading your documents" }[task.kind],
  );
  try {
    const ready = await post("/prepare", task);
    if (ready.answer) {
      show(question, ready.answer);
      return rest();
    }
    openTask(ready);
  } catch (error) {
    show(question, error.message);
  }
  rest();
}

function openTask(task) {
  currentTask = task;
  const list = document.createElement("ul"),
    buttons = element("div", "", "row"),
    confirm = element("button", task.button, "main"),
    cancel = element("button", "Cancel", "plain");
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
const voice = Speech
  ? Object.assign(new Speech(), { lang: "ar-JO", continuous: true, interimResults: true, maxAlternatives: 3 })
  : null;
let used = 0,
  pause = 0,
  cleanSound = true;
const bare = (text) =>
  text
    .replace(/[\u064b-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .toLowerCase()
    .split(/[\s.,،؟?!:]+/)
    .filter(Boolean);
// While Eyado talks, the microphone also hears Eyado. What he is saying himself is not a request.
const isEcho = (text) => {
  const own = new Set(bare(speaker.now())),
    heard = bare(text);
  return heard.filter((word) => own.has(word)).length > heard.length * 0.4;
};
const clear = (plan) =>
  plan && ["stop", "open", "search", "shape", "time", "date", "again", "check", "persona"].includes(plan.do);
if (voice) {
  voice.onstart = () => {
    used = 0;
  };
  voice.onresult = (event) => {
    const parts = [...event.results].slice(used),
      text = parts
        .map((part) => part[0].transcript.trim())
        .join(" ")
        .trim();
    if (!text || currentTask) return;
    const request = text.replace(NAME, "").trim(),
      called = NAME.test(text),
      final = parts.every((part) => part.isFinal),
      last = parts.at(-1)[0].transcript.trim();
    const soon = (words, wait) => {
      clearTimeout(pause);
      pause = setTimeout(() => {
        $("live").textContent = "";
        voice.abort();
        hear(words);
      }, wait);
    };
    // "وقف" works at any moment, before the sentence is even finished.
    if ((speaking || asking || driving) && (isStop(request) || isStop(last)) && !(speaking && isEcho(last)))
      return soon("وقف", 0);
    if (speaking && (isEcho(text) || (!greeting && !called && !clear(understand(request))))) return;
    const plan = understand(request),
      awake = called || Date.now() < awakeUntil;
    if (!awake && !(final && clear(plan) && plan.do !== "stop")) {
      if (final) used = event.results.length;
      return;
    }
    if (awake) awakeUntil = Date.now() + AWAKE;
    if (!asking && !speaking) setMode("listening");
    $("live").textContent = request;
    // The other ways Chrome heard the same words go along, so a misheard word is still understood.
    otherWays = [1, 2]
      .map((way) =>
        parts
          .map((part) => (part[way] || part[0]).transcript.trim())
          .join(" ")
          .trim(),
      )
      .filter((other, at, all) => other !== text && all.indexOf(other) === at);
    // He is done when he has been quiet for a moment, a little longer in a long sentence.
    soon(
      awake ? text : `${ASIDE}${request}`,
      final ? 250 : clear(plan) ? 600 : text.split(/\s+/).length > 8 ? 1400 : 850,
    );
  };
  voice.onerror = (event) => {
    if (speaking && cleanSound && !["no-speech", "aborted"].includes(event.error)) {
      cleanSound = false;
      return;
    }
    if (event.error !== "not-allowed" && event.error !== "service-not-allowed") return;
    if (listening) toggleVoice();
    toast("Chrome is not allowed to use the microphone");
  };
  voice.onend = () =>
    setTimeout(() => {
      if (listening) startVoice();
    }, 120);
}
function startVoice() {
  if (live.on()) return; // Muse listens now
  // This track has Eyado's own sound removed, so "وقف" is heard while he talks.
  const track = speaking && cleanSound && meter?.getAudioTracks()[0];
  try {
    if (track) voice.start(track);
    else voice.start();
  } catch (error) {
    if (track && error.name !== "InvalidStateError") {
      cleanSound = false;
      startVoice();
    }
  }
}

function hear(text) {
  if (!text || currentTask) return;
  // A clear command without his name. When it names nothing he has, it was not meant for Eyado.
  const aside = text.startsWith(ASIDE),
    request = text.replace(ASIDE, "").replace(NAME, "").trim();
  if (aside) {
    staysAwake = false;
    return act(request, { aloud: true, aside });
  }
  awakeUntil = Date.now() + AWAKE;
  if (isStop(request)) return act(request, { aloud: true });
  if (speaking) hush();
  if (!request) return speak(HERE[voice.lang.startsWith("ar") ? "ar" : "en"][0]);
  if (mirror.active() && mirror.hear(request)) return rest();
  if (dive.active() && dive.say(request, SPOKEN)) return rest();
  const planet =
    request.split(/\s+/).length <= 4 &&
    !/عصبية|neural/i.test(request) &&
    PLANETS.find(([pattern]) => pattern.test(request));
  if (planet) {
    setView("dive");
    dive.show(planet[1]);
    toast(planet[1] || "Space");
    return rest();
  }
  const closer = /^(قر[ّ]?ب|كب[ّ]?ر|zoom in)/i.test(request),
    farther = /^(بع[ّ]?د|صغ[ّ]?ر|zoom out)/i.test(request);
  if (large() && (closer || farther)) {
    setZoom(zoom + (closer ? 0.3 : -0.3));
    return rest();
  }
  act(request, { aloud: true });
}

// A snap of the fingers, or the space bar: Eyado stops talking and listens.
const snap = setupSnap({
  onSnap: wake,
  onLevel(loud) {
    const mode = document.body.dataset.mode;
    window.orb.level = mode === "listening" ? Math.min(1, loud * 5) : 0;
    if (mode === "listening" && Date.now() > awakeUntil) rest();
  },
});
async function wake() {
  const talked = speaking;
  hush();
  hand.quiet(performance.now(), 900);
  document.body.classList.remove("called");
  requestAnimationFrame(() => document.body.classList.add("called"));
  window.orb.kick(1);
  if (!listening) await toggleVoice();
  if (!listening) return;
  if (speaksAs === "muse" && !live.on()) {
    window.speechSynthesis?.cancel();
    voice.abort();
    const first = !booted,
      track = meter?.getAudioTracks()[0];
    booted = true;
    if (track) {
      try {
        await freshTokens();
        await live.start(
          track,
          first
            ? `Eyad just called you for the first time today. Welcome him in one short sentence, in ${language() === "ar" ? "Jordanian Arabic" : "English"}, and say that you are bringing the system up.`
            : language() === "ar"
              ? "Eyad called you. Answer with two or three words in Jordanian Arabic, such as: تفضل إياد"
              : "Eyad called you. Answer with two or three words in English, such as: Yes, Eyad",
        );
        if (first)
          selfCheck(false).then(
            (words) =>
              words && live.tell(`The self-check has finished. Tell him in his language, shortly: ${words}`, true),
          );
        return;
      } catch (error) {
        toast(`Muse: ${error.message}`);
        startVoice();
      }
    }
  }
  if (live.on()) return setMode("listening");
  awakeUntil = Date.now() + CALLED;
  if (!["home", "dive"].includes(document.body.dataset.view)) setView("home");
  if (talked || asking) {
    startVoice();
    return setMode("listening");
  }
  // He answers like someone who was called, and hears the request even when it comes at once.
  const lines = HERE[voice.lang.startsWith("ar") ? "ar" : "en"];
  greeting = true;
  // The first call of the day wakes the whole system.
  if (!booted) {
    booted = true;
    selfCheck(true);
    setTimeout(
      () =>
        greeting &&
        speak(
          voice.lang.startsWith("ar")
            ? "أهلاً إياد. لحظة، أُشَغِّل النظام"
            : "Welcome back, Eyad. Bringing everything up",
        ),
      OPENINGS[startSound][1] * 1000 + 600,
    );
    return;
  }
  speak(lines[Math.floor(Math.random() * lines.length)]);
}

async function teachSnap() {
  if (!listening) await toggleVoice();
  if (!listening) return;
  if (!("MediaStreamTrackProcessor" in window)) return toast("Hearing a snap needs Google Chrome");
  const ask = (count) => showState(count < 3 ? `Snap your fingers: ${count} of 3` : "");
  setTimeout(() => ask(0), 50);
  toast(
    (await snap.teach(ask))
      ? "Done. Snap or clap once and I answer"
      : snap.loudest() < 0.02
        ? "The microphone hears almost nothing. Raise its input level in Settings, Sound"
        : "I did not hear three clear snaps. Snap closer to the laptop and try again",
  );
  $("snap").textContent = snap.taught() ? "Snap ✓" : "Snap";
  showState();
}

async function toggleVoice() {
  if (!voice) return toast("Voice needs Google Chrome");
  listening = !listening;
  try {
    localStorage.setItem("eyado-voice", listening ? "on" : "off");
  } catch {
    /* storage can be blocked */
  }
  $("dock-voice").setAttribute("aria-pressed", listening);
  light("voice", listening);
  if (!listening) {
    live.stop();
    clearTimeout(pause);
    $("live").textContent = "";
    voice.abort();
    snap.rest();
    meter?.getTracks().forEach((track) => track.stop());
    meter = null;
    window.orb.level = 0;
    return setMode("idle");
  }
  awakeUntil = Date.now() + AWAKE;
  startVoice();
  setMode("listening");
  try {
    // Noise suppression would take the snap for noise and remove it.
    meter = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false },
    });
    if ("MediaStreamTrackProcessor" in window) snap.listen(meter).catch(() => {});
  } catch {
    /* speech still works without it */
  }
}

// Screen
const light = (id, up) => {
  $(id).className = `service ${up ? "up" : "down"}`;
};

function setView(view) {
  mirror.show(false);
  dive.close();
  document.body.classList.remove("focus");
  document.body.dataset.view = view;
  office.run(view === "office");
  if (view !== "office" && !team.picked()) $("ask").placeholder = "Ask Eyado";
  if (view === "dive") {
    network.refresh();
    dive.enter();
  }
  panels.close();
  if (view === "network") network.refresh();
  for (const name of ["home", "network", "office", "map"])
    $(`dock-${name}`)?.setAttribute("aria-pressed", name === view || (name === "network" && view === "dive"));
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
  $("gestures").replaceChildren(
    ...gestures.list().map(({ id, label, does }) => {
      const row = Object.assign(element("div", ""), { id });
      row.append(element("dt", label), element("dd", does));
      return row;
    }),
  );
  const moves = [
    ...gestures.list().map(({ id, label, does }) => [SIGNS[id], label, does, id]),
    ["🫰", "Snap or clap once", "Eyado answers", "snap"],
    ["👋", "Swipe an open hand", "Close or change screen", "swipe"],
    ["🤏", "Pinch, then move up or down", "Zoom the camera", "pinch"],
    ["🤏", "Pinch and move, camera small", "Turn the space", "turn"],
  ];
  $("moves").replaceChildren(
    element("li", "Hold a sign still for half a second"),
    ...moves.map(([sign, label, does, id]) => {
      const row = element("li", "");
      row.dataset.move = id;
      row.append(element("i", sign), element("b", does), element("small", label));
      return row;
    }),
  );
}

function setupDock(actions) {
  dockButton("home", "Eyado", () => setView("home"));
  dockButton("network", "Network", () => setView("dive"));
  dockButton("office", "Team", () => setView("office"));
  dockButton("map", "Projects", () => setView("map"));
  for (const action of DOCK.filter((name) => INSIDE[name] || name === "mirror" || actions.includes(name)))
    dockButton(action, LABELS[action], () => run(action === "lab" ? "rag" : action));
  dockButton("voice", "Voice", toggleVoice).setAttribute("aria-pressed", false);
  // One list changes everything: the page, what the microphone expects, and the language Eyado answers in.
  languageList($("language"));
  $("openSettings").addEventListener("click", () => panels.open("settings"));
  $("openServices").addEventListener("click", () => panels.open("services"));
  addEventListener("language", tick);
  const hear = () => {
    if (!voice) return;
    const wanted = language() === "ar" ? "ar-JO" : "en-US";
    if (voice.lang !== wanted) {
      voice.lang = wanted;
      if (listening) voice.abort();
    }
  };
  addEventListener("language", hear);
  hear();
  [...document.querySelectorAll("nav button")].forEach((button, i, all) => {
    const off = (i - (all.length - 1) / 2) / ((all.length - 1) / 2);
    button.style.transform = `translateY(${off * off * 22}px)`;
  });
  setView("home");
  showGestures();
  const fit = () => {
    $("ask").style.height = "auto";
    $("ask").style.height = `${Math.min(220, $("ask").scrollHeight + 2)}px`;
  };
  $("ask").addEventListener("input", fit);
  $("ask").addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    const text = $("ask").value.trim(),
      picture = attached;
    if (!text && !picture) return;
    act(text || "شو شايف؟", { picture });
    attach("");
    $("ask").value = "";
    fit();
  });
  $("ask").addEventListener("paste", (event) => {
    const file = [...event.clipboardData.files].find((one) => one.type.startsWith("image/"));
    if (!file) return;
    event.preventDefault();
    eyes.filePicture(file).then(attach, () => toast("That picture could not be read"));
  });
  for (const [shape, label] of Object.entries(SHAPES)) {
    const made = element("button", label, "plain");
    made.id = `shape-${shape}`;
    made.setAttribute("aria-pressed", shape === window.orb.shape);
    made.addEventListener("click", () => become(shape));
    $("shapes").append(made);
  }
  $("look").addEventListener("click", () => {
    try {
      const text = $("ask").value.trim();
      ask(text || "شو شايف؟", { picture: eyes.cameraPicture() });
      $("ask").value = "";
      fit();
    } catch (error) {
      toast(error.message);
    }
  });
  $("screen").addEventListener("click", () => {
    if (eyes.sharing()) return eyes.unshare();
    eyes.share().then(
      () => toast("Now ask: شوف الشاشة"),
      () => toast("Nothing was shared"),
    );
  });
  $("snap").textContent = snap.taught() ? "Snap ✓" : "Snap";
  $("snap").addEventListener("click", teachSnap);
  try {
    pace = PACES[localStorage.getItem("eyado-pace")] ? localStorage.getItem("eyado-pace") : "auto";
  } catch {
    /* storage can be blocked */
  }
  $("pace").append(...Object.entries(PACES).map(([value, label]) => new Option(label, value, false, value === pace)));
  $("speaksAs").append(
    ...Object.entries(VOICES).map(([value, label]) => new Option(label, value, false, value === speaksAs)),
  );
  $("speaksAs").addEventListener("change", () => {
    const wanted = $("speaksAs").value;
    if (!usable.includes(wanted)) {
      $("speaksAs").value = speaksAs;
      return toast(
        `It needs your own key. Run in a terminal: eyado-voice --${/samir|bilal/.test(wanted) ? "eleven" : wanted}`,
      );
    }
    if (wanted !== "muse") live.stop();
    speaksAs = $("speaksAs").value;
    post("/voice", { voice: speaksAs }).catch((error) => toast(error.message));
    speaker.renew();
    speaker.prepare([...HERE.ar, ...HERE.en]);
    hush();
    speak(
      voice?.lang.startsWith("en")
        ? "Hello Eyad, this is my voice. What are we doing now?"
        : "أهلاً إياد، هذا صوتي. ماذا نعمل الآن؟",
    );
  });
  $("pace").addEventListener("change", () => {
    pace = $("pace").value;
    try {
      localStorage.setItem("eyado-pace", pace);
    } catch {
      /* it lasts until the page closes */
    }
  });
  $("wide").addEventListener("click", () => {
    const wide = $("wide").getAttribute("aria-pressed") !== "true";
    $("wide").setAttribute("aria-pressed", wide);
    document.body.dataset.chat = wide ? "wide" : "open";
    placeFigure();
  });
  $("start").append(
    ...Object.entries(OPENINGS).map(
      ([value, [label]]) => new Option(label, value, false, Number(value) === startSound),
    ),
  );
  $("start").addEventListener("change", () => {
    startSound = Number($("start").value);
    post("/voice", { start: startSound }).catch((error) => toast(error.message));
    hush();
    powerUp();
  });
  $("room").append(...Object.entries(ROOMS).map(([value, label]) => new Option(label, value, false, value === room)));
  $("room").addEventListener("change", () => {
    room = $("room").value;
    speaker.room(room);
    post("/voice", { room }).catch((error) => toast(error.message));
    hush();
    speak(voice?.lang.startsWith("en") ? "This is how I sound in this room" : "هكذا يبدو صوتي الآن");
  });
  $("persona").append(...Object.entries(CHARACTERS).map(([value, { label }]) => new Option(label, value)));
  $("persona").addEventListener("change", () => {
    setPersona($("persona").value);
    speak(CHARACTERS[persona][voice?.lang.startsWith("en") ? "en" : "ar"]);
  });
  try {
    setPersona(localStorage.getItem("eyado-persona") || "orion");
  } catch {
    /* storage can be blocked */
  }
  $("attached").addEventListener("click", () => attach(""));
  addEventListener("resize", placeFigure);
  document.body.dataset.shape = window.orb.shape;
  placeFigure();
  $("stop").addEventListener("click", () => {
    hush();
    post("/stop", {}).catch(() => {});
  });
  $("newChat").addEventListener("click", newChat);
  $("history").addEventListener("click", () => panels.open("chats"));
  $("learning").addEventListener("click", () => panels.open("learning"));
  $("permissions").addEventListener("click", () => panels.open("permissions"));
  $("signIn").addEventListener("click", () => work("sign-in").then(toast, (error) => toast(error.message)));
  $("closeChat").addEventListener("click", closeChat);
  document.addEventListener("keydown", (event) => {
    if (event.key === "/" && document.activeElement !== $("ask")) {
      event.preventDefault();
      $("ask").focus();
    }
    if (
      event.key === " " &&
      !event.repeat &&
      !event.target.closest("input, textarea, select, button, a, summary, video") &&
      $("panel").hidden
    ) {
      event.preventDefault();
      wake();
    }
    if (event.key !== "Escape") return;
    if ($("panel").hidden && $("task").hidden) closeChat();
    hush();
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
  $(id).replaceChildren(
    ...rows.flatMap(([name, value, tone = ""]) => [element("dt", name), element("dd", value, tone)]),
  );
}

function weatherName(code) {
  return code === 0
    ? "Clear"
    : code < 3
      ? "Partly cloudy"
      : code === 3
        ? "Cloudy"
        : code < 50
          ? "Fog"
          : code < 70 || (code >= 80 && code < 83)
            ? "Rain"
            : code < 90
              ? "Snow"
              : "Storm";
}

async function refreshMachine() {
  try {
    const now = await (await fetch("/status")).json();
    if (
      started &&
      now.started !== started &&
      $("stop").hidden &&
      $("task").hidden &&
      $("chat").hidden &&
      !$("ask").value
    )
      location.reload();
    started ||= now.started;
    const level = (value) => (value > 90 ? "bad" : value > 75 ? "warn" : "");
    if (now.phone !== onPhone) {
      onPhone = now.phone;
      window.orb.kick(1);
      showState();
    }
    light("docker", now.running > 0);
    light("n8n", now.n8n);
    $("weather").replaceChildren(
      ...(now.weather
        ? [
            element("b", `${now.weather.degrees}°C`),
            element("span", `Amman, ${weatherName(now.weather.code).toLowerCase()}`),
          ]
        : []),
    );
    showRows("machine", [
      ["CPU load", `${now.load}%`, level(now.load)],
      ["Memory", `${now.memory}%`, level(now.memory)],
      ["Containers", `${now.running} of ${now.containers}`],
      ...now.unhealthy.map((name) => [name, "unhealthy", "bad"]),
    ]);
  } catch {
    light("docker", false);
  }
  setTimeout(refreshMachine, 6000);
}

const KINDS = {
  review: "Review",
  draft: "Reply draft ready",
  email: "Email",
  mine: "Yours",
  task: "Task",
  git: "Not pushed",
  server: "Server",
};
async function refreshToday() {
  let today;
  try {
    today = await work("today");
  } catch {
    return;
  }
  waitingNow = today.items.map((item) =>
    `${KINDS[item.kind] || item.kind}: ${item.title}. ${item.detail} ${item.url || ""}`.trim(),
  );
  const top = element("div", ""),
    heading = element("h2", "For you "),
    check = element("button", "Check now", "plain"),
    list = document.createElement("ul");
  heading.append(element("small", today.checked ? `checked ${today.checked}` : ""));
  check.addEventListener("click", checkNow);
  top.append(heading, check);
  list.append(
    ...today.items.slice(0, 20).map((item) => {
      const row = element("li", "", item.urgent ? "urgent" : ""),
        button = element("button", "");
      button.dir = "auto";
      button.append(element("b", item.title), element("small", item.detail), element("small", KINDS[item.kind] || ""));
      button.addEventListener("click", () => {
        if (item.kind === "draft" || item.kind === "email") run("drafts");
        else if (item.kind === "task") panels.open("tasks");
        else if (item.kind === "git") {
          setView("map");
          window.galaxy.focus(item.repo);
        } else if (item.kind === "server") panels.open(item.id.startsWith("pod ") ? "cluster" : "stack");
        else panels.open("github", item.url);
      });
      row.append(button);
      return row;
    }),
  );
  if (today.daily) {
    const row = element("li", ""),
      button = element("button", "");
    button.append(element("b", "Your daily"), element("small", `${today.daily.day}, ${today.daily.count} commits`));
    button.addEventListener("click", () => {
      openChat();
      addTurn("Your daily").write(`## ${today.daily.day}\n\n${today.daily.text}`, true);
    });
    row.append(button);
    list.append(row);
  }
  const notes = today.problems.map((problem) => element("p", problem));
  if (!today.items.length)
    notes.push(
      element(
        "p",
        today.checked
          ? "Nothing is waiting for you"
          : "Press Check now to look at GitHub, Gmail, your code and the servers",
      ),
    );
  $("today").replaceChildren(top, list, ...notes);
}

function showRepo(repo) {
  const box = $("repo");
  box.hidden = !repo;
  for (const button of $("repos").children) button.setAttribute("aria-pressed", button.dataset.name === repo?.name);
  if (!repo) return;
  const commits = document.createElement("ul"),
    buttons = element("div", "", "row");
  for (const { when, subject } of repo.commits) {
    const line = element("li", subject);
    line.append(element("small", when));
    commits.append(line);
  }
  const push = element("button", "Prepare push", "main"),
    review = element("button", "Review a PR", "plain"),
    code = element("button", "VS Code", "plain");
  code.addEventListener("click", () =>
    work("open-repo", { name: repo.name }).then(toast, (error) => toast(error.message)),
  );
  push.addEventListener("click", () => {
    setView("home");
    prepare({ kind: "push", repo: repo.name }, `Push ${repo.name}`);
  });
  review.addEventListener("click", () => {
    setView("home");
    prepare({ kind: "review", repo: repo.name }, `Review ${repo.name}`);
  });
  buttons.append(push, review, code);
  box.replaceChildren(
    element("h3", repo.name),
    element("p", `${repo.branch}, ${repo.total} files, ${repo.changed} changed`),
    commits,
    buttons,
  );
}

async function refreshMap() {
  try {
    const map = await (await fetch("/map")).json();
    window.galaxy.load(map);
    network.setProjects(map.repos.map((repo) => repo.name));
    $("project").textContent = `${map.repos.length} repositories`;
    const open = $("repos").querySelector('[aria-pressed="true"]')?.dataset.name;
    $("repos").replaceChildren(
      ...map.repos.map((repo) => {
        const button = document.createElement("button");
        button.dataset.name = repo.name;
        button.setAttribute("aria-pressed", repo.name === open);
        button.append(
          element("span", repo.name),
          element("span", repo.changed ? `${repo.branch} ~${repo.changed}` : repo.branch, repo.changed ? "warn" : ""),
        );
        button.addEventListener("click", () =>
          window.galaxy.focus(button.getAttribute("aria-pressed") === "true" ? null : repo.name),
        );
        return button;
      }),
    );
    if (!map.repos.length) $("repos").textContent = "No git repositories in ~/projects";
  } catch {
    /* the next refresh tries again */
  }
  setTimeout(refreshMap, 60000);
}

function tick() {
  const now = new Date(),
    hour = now.getHours();
  $("greeting").textContent =
    `Good ${hour >= 5 && hour < 12 ? "morning" : hour >= 12 && hour < 17 ? "afternoon" : "evening"}, Eyad`;
  $("clock").firstChild.textContent = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  $("clock").lastChild.textContent = now.toLocaleDateString(language() === "ar" ? "ar-JO-u-nu-latn" : "en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function drawSky() {
  const sky = $("sky"),
    ctx = sky.getContext("2d"),
    ratio = devicePixelRatio || 1;
  sky.width = innerWidth * ratio;
  sky.height = innerHeight * ratio;
  ctx.scale(ratio, ratio);
  for (let i = 0; i < 190; i++) {
    const near = i % 14 === 0,
      size = near ? 1.5 + Math.random() : 0.4 + Math.random() * 0.7;
    ctx.fillStyle = near ? "rgba(130, 205, 255, 0.85)" : "rgba(200, 222, 255, 0.5)";
    ctx.shadowColor = "#6fc0ff";
    ctx.shadowBlur = near ? 8 : 0;
    ctx.beginPath();
    ctx.arc(Math.random() * innerWidth, Math.random() * innerHeight, size, 0, 6.2832);
    ctx.fill();
  }
}

// Signs that stay signs while the hand works as a finger on a touch screen.
const CLEAR_SIGNS = ["Thumb_Up", "Thumb_Down", "Victory", "ILoveYou"];
const touch = setupTouch({
  element,
  onChange: (on) => {
    $("touch").setAttribute("aria-pressed", on);
    toast(on ? "Touch is on: point, then pinch" : "Touch is off");
  },
});
$("touch").setAttribute("aria-pressed", touch.active());
$("letGo").addEventListener("click", () => driving && post("/jobs", { do: "stop", id: driving }).catch(() => {}));
$("touch").addEventListener("click", () => touch.set(!touch.active()));

// The mirror: the camera picture with effects that his hands work.
const mirror = setupMirror({
  element,
  toast,
  words: inWords,
  loudness: () => values.volume / 100,
  async findPerson() {
    const model = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite";
    const reply = await fetch(model);
    if (!reply.ok) throw new Error("This effect needs the body model. Run the installer again while you are online");
    return personFinder(
      vision,
      await vision.FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"),
      new Uint8Array(await reply.arrayBuffer()),
    );
  },
  onShow(open) {
    if (!open) cameraOff();
    if (open && !vision) toast("The camera is still starting");
  },
});

// Camera
const video = $("camera"),
  canvas = $("overlay"),
  ctx = canvas.getContext("2d");
let lastFaces = null,
  faceAt = 0,
  lastLook = 0,
  darkSince = 0,
  vision,
  draw,
  face,
  hands,
  faceSeen = 0,
  failures = 0;

function headPose(matrix) {
  const m = matrix.data,
    degrees = 180 / Math.PI;
  return {
    yaw: Math.atan2(-m[8], Math.hypot(m[9], m[10])) * degrees,
    pitch: Math.atan2(m[9], m[10]) * degrees,
    roll: Math.atan2(m[4], m[0]) * degrees,
  };
}

function followFace(pose, now) {
  if (!pose) {
    window.orb.look = { x: 0, y: 0 };
    return;
  }
  window.orb.look = { x: pose.yaw / 45, y: pose.pitch / 60 };
  const away = now - faceSeen;
  faceSeen = now;
  if (away > 600000 && document.body.dataset.mode === "idle" && !$("answer").textContent) {
    show("", "أهلا إياد");
    speak("أهلاً إياد");
  }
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
  const does = LABELS[GESTURES[name]] || "Nothing",
    chip = $("hand");
  for (const row of $("gestures").children) row.className = row.id === name ? "active" : "";
  for (const row of $("moves").children)
    row.className = row.dataset.move === (state === "pinch" ? "pinch" : name) ? "active" : "";
  const said = {
    none: "No hand in the picture",
    hand: "Hand seen, make a sign",
    pinch: large() ? `Zoom ${Math.round(zoom * 100)}%` : "Pinch: move your hand",
    hold: `${does}: hold still`,
    done: does,
  }[state];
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
  try {
    localStorage.setItem("eyado-zoom", zoom);
  } catch {
    /* it lasts until the page closes */
  }
}

function setupZoom() {
  let saved = 1;
  try {
    saved = Number(localStorage.getItem("eyado-zoom")) || 1;
  } catch {
    /* storage can be blocked */
  }
  setZoom(saved);
  $("zoomOut").addEventListener("click", () => setZoom(zoom - 0.1));
  $("zoomIn").addEventListener("click", () => setZoom(zoom + 0.1));
  $("zoomNow").addEventListener("click", () => setZoom(1));
  $("view").addEventListener(
    "wheel",
    (event) => {
      if (!large() || event.ctrlKey) return;
      event.preventDefault();
      setZoom(zoom * Math.exp(-event.deltaY * 0.001));
    },
    { passive: false },
  );
  document.addEventListener("keydown", (event) => {
    const step = { "+": 0.1, "=": 0.1, "-": -0.1 }[event.key];
    if (!step || !large() || event.ctrlKey || event.target.matches("input, textarea, select")) return;
    setZoom(zoom + step);
  });
}

const probe = Object.assign(document.createElement("canvas"), { width: 16, height: 9 }).getContext("2d", {
  willReadFrequently: true,
});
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
  $("status").replaceChildren(
    element("p", message),
    ...cameras.map((camera) => {
      const button = element("button", camera.label || "Camera", "plain");
      button.setAttribute("aria-pressed", camera.deviceId === inUse);
      button.addEventListener("click", () => openCamera(camera.deviceId).catch((error) => toast(error.message)));
      return button;
    }),
  );
}

function savedCamera() {
  try {
    return localStorage.getItem("eyado-camera") || "";
  } catch {
    return "";
  }
}

async function openCamera(deviceId) {
  video.srcObject?.getTracks().forEach((track) => track.stop());
  video.srcObject = await navigator.mediaDevices.getUserMedia({
    video: { width: { ideal: 1280 }, height: { ideal: 720 }, ...(deviceId && { deviceId }) },
  });
  $("status").textContent = "";
  darkSince = 0;
  try {
    if (deviceId) localStorage.setItem("eyado-camera", deviceId);
  } catch {
    /* storage can be blocked */
  }
}

let seenAt = -1,
  handAt = -1e9;
function lookAtPicture(now) {
  // The small picture needs no more points than it shows; the mirror gets all of them.
  const share = mirror.active() ? 1 : Math.min(1, 480 / video.videoWidth),
    wide = Math.round(video.videoWidth * share),
    high = Math.round(video.videoHeight * share);
  if (canvas.width !== wide || canvas.height !== high) {
    canvas.width = wide;
    canvas.height = high;
  }
  warnIfDark(now);
  // The hand comes first. The face only turns the figure on the main screen, so it is looked for now and then.
  if (mirror.active()) {
    const seen = face.detectForVideo(video, now),
      signs = hands.recognizeForVideo(video, now),
      matrix = seen.facialTransformationMatrixes?.[0];
    return mirror.draw(
      video,
      seen.faceLandmarks[0],
      signs.landmarks.map((points, i) => ({
        points,
        side: (signs.handedness ?? signs.handednesses)?.[i]?.[0]?.categoryName || "Right",
      })),
      matrix ? headPose(matrix) : null,
      now,
    );
  }
  const touching = touch.active() && !dive.steered();
  if (!lastFaces || now - faceAt > (office.active() || dive.active() || !document.hasFocus() ? 2000 : 400)) {
    lastFaces = face.detectForVideo(video, now);
    faceAt = now;
  }
  const faces = lastFaces,
    found = hands.recognizeForVideo(video, now),
    size = canvas.width / 640;
  // The picture is drawn together with its own lines, so the lines never trail behind the face.
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "rgba(6, 10, 26, 0.32)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const points of faces.faceLandmarks) {
    draw.drawConnectors(points, vision.FaceLandmarker.FACE_LANDMARKS_FACE_OVAL, {
      color: "#e6ecfb",
      lineWidth: 1.2 * size,
    });
  }
  for (const points of found.landmarks) {
    draw.drawConnectors(points, vision.GestureRecognizer.HAND_CONNECTIONS, { color: "#e6ecfb", lineWidth: 2 * size });
    draw.drawLandmarks(points, { color: "#ffb784", radius: 2.6 * size });
  }
  if (found.landmarks.length) {
    snap.hand(now);
    handAt = now;
  }
  const best = found.gestures[0]?.[0],
    name = best && best.score > 0.5 && best.categoryName !== "None" ? best.categoryName : "";
  followFace(faces.facialTransformationMatrixes?.length ? headPose(faces.facialTransformationMatrixes[0]) : null, now);
  if (dive.steered() || (dive.active() && !touching)) showSteering(dive.hand(found.landmarks[0], name, now));
  else if (touching) {
    const said = touch.look(found.landmarks, now),
      sign = found.landmarks.length === 1 && CLEAR_SIGNS.includes(name) ? name : "",
      made = hand(found.landmarks[0], sign, now, true);
    showHand(sign ? made : { state: "none", name: "", progress: 0 });
    if (!sign && $("hud").textContent !== said) $("hud").textContent = said;
  } else showHand(hand(found.landmarks[0], name, now));
}

async function frame() {
  const now = performance.now();
  // The same picture is never looked at twice. A quiet camera looks six times a second, and at full speed as soon as a hand is there.
  const quiet = now - handAt > 2500;
  if (
    video.readyState >= 2 &&
    video.currentTime !== seenAt &&
    now - lastLook > (mirror.active() ? 15 : quiet ? 160 : touch.active() ? 24 : 40)
  ) {
    seenAt = video.currentTime;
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
  const files = await vision.FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm");
  const options = (name) => ({
    baseOptions: { modelAssetPath: `https://storage.googleapis.com/mediapipe-models/${name}/${name}/float16/1/${name}.task`, delegate },
    runningMode: "VIDEO",
  });
  face = await vision.FaceLandmarker.createFromOptions(files, {
    ...options("face_landmarker"),
    numFaces: 1,
    outputFacialTransformationMatrixes: true,
  });
  hands = await vision.GestureRecognizer.createFromOptions(files, {
    ...options("gesture_recognizer"),
    numHands: 2,
    minHandDetectionConfidence: 0.4,
  });
}

// In the demo the camera starts only when somebody opens the mirror, and its pictures stay in the browser.
let cameraReady = null;
async function withCamera(then) {
  if (!cameraReady) toast("Loading the hand and face models. The pictures stay in your browser");
  try {
    if (!cameraReady) await (cameraReady = startCamera());
    else if (!video.srcObject?.active) await openCamera(savedCamera());
    document.body.dataset.camera = "on";
    then();
  } catch (error) {
    cameraReady = null;
    toast(`Camera is off: ${error.message}`);
  }
}
function cameraOff() {
  video.srcObject?.getTracks().forEach((track) => track.stop());
  delete document.body.dataset.camera;
}

async function startCamera() {
  vision = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs");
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
  usable = data.voices;
  speaksAs = data.voice;
  room = data.room;
  startSound = data.start;
  speaker.room(room);
  liveToken = data.liveToken;
  $("version").textContent = `Eyado ${data.version}`;
  speaker.use(data.speaks);
  // The short answers are made once his own voice has loaded, so they are never in another one.
  const readyLines = async () => {
    if ((await (await fetch("/token")).json()).warming) return setTimeout(readyLines, 3000);
    speaker.prepare([...HERE.ar, ...HERE.en, "أهلاً إياد. لحظة، أُشَغِّل النظام"]);
  };
  setTimeout(readyLines, 1500);
  powerUp();
  $("signIn").hidden = !data.browser;
  setupDock(data.actions);
  network.refresh();
  refreshMachine();
  refreshMap();
  refreshToday();
  setInterval(refreshToday, 60000);
  fetch("/gmail")
    .then((reply) => reply.json())
    .then(({ gmail }) => light("gmail", gmail))
    .catch(() => light("gmail", false));
}
start().catch(() => toast("Eyado is not running. Start it with: systemctl --user restart eyado"));
