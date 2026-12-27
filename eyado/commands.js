// Requests that need no thinking, understood on the spot: open, search, change shape, the time, look, and build a page.
const VERBS =
  "(?:[اي]?فتح(?:ي|و)?(?:لي|لنا)?|تفتح(?:لي|لنا)?|شغ[ّ]?ل(?:لي|يلي)?|ادخل(?:لي)?|تدخل|فوت|روح|وديني|open|launch|start|go to|visit)";
const PLACES = [
  ["youtube", "(?:ال)?يوتيوب|youtube"],
  ["google", "جوجل|غوغل|google"],
  ["github", "(?:ال)?جيت ?هب|github"],
  ["maps", "(?:ال)?خرا[ئي]ط|(?:ال)?خريطة|maps"],
  ["stackoverflow", "ستاك ?اوفرفلو|stack ?overflow"],
  ["wikipedia", "ويكيبيديا|wikipedia"],
  ["linkedin", "لينك[دت] ?[اإ]ن|linkedin"],
  ["images", "(?:ال)?صور|images"],
  ["amazon", "[اأ]مازون|amazon"],
  ["huggingface", "hugging ?face"],
  ["pypi", "pypi"],
  ["npm", "npm"],
];
const SEARCH = "(?:ابحث(?:لي)?|بحث|دو[ّ]?ر(?:لي)?|فت[ّ]?ش(?:لي)?|شغ[ّ]?ل(?:لي)?|حط(?:لي)?|search|look|find|play)",
  IN = "(?:في|ب|بال|على|ع|عال|ع ال|on|in)",
  FOR = "(?:عن|ع|على|for|about)";
const STUDIO =
  /^(?:(?:بدي|ممكن|please|can you|i want)\s+(?:اياك\s+|ياك\s+|you to\s+)?)?(?:ا?عمل(?:ي|لي|يلي)?|تعمل(?:ي|لي)?|ا?بن(?:ي|يلي|لي)?|تبني(?:لي)?|سو[ّ]?ي(?:لي)?|صم[ّ]?م(?:لي)?|برمج(?:لي)?|طور(?:لي)?|جهز(?:لي)?|ا?كتب(?:ي|لي)?|build|create|make|design|develop|write)\s.*(?:تطبيق|نظام|سيستم|برنامج|بوت|ايجنت|وكيل|متجر|لوح[ةه] تحكم|داشبورد|باك ?اند|فرونت ?اند|مودي?ول|عرض تقديمي|برزنتيشن|باوربوينت|بوربوينت|وورد|اكسل|اكسيل|بي ?دي ?اف|برومبت|تحليل|مشروع|\bapps?\b|system|dashboard|\bapi\b|\berp\b|odoo|اودو|agent|chat ?bot|\bpdf\b|word|excel|power ?point|presentation|prompt|platform|project|فيديو|ريلز?|اعلان|\bvideo\b|\breel\b)/i;
const TEAMWORK =
  /^(?:(?:شغل|خلي|كلف|دخل|حط|run|let|start)\s+(?:كل\s+|the\s+)?(?:ال)?(?:فريق|تيم|[اإأ]يجنت\S*|وكلاء|team|agents)\s+\S+\s+\S|(?:افحص|جرب|اختبر|test|check)\s+(?:the\s+)?(?:ال)?(?:فريق|تيم|[اإأ]يجنت\S*|team|agents)$|(?:ارفع|ارفعلي|انشر|جهز)\s+(?:مشروع|بروجكت)\s|(?:دور|دورلي|ابحث|ابحثلي)\s.*(?:شغل|وظيف|وظا))/i;
const HUMAN = /هيومان|هيومن|[اإ]نسان|بني ?[اآ]دم|شخص|وجهك|human|person|face/i,
  BODY = /جسم|جسد|body/i,
  AGENT = /فريق|team|agent|[اإأ]يجنت|[اإأ]يجينت|حلقات|دوائر|core|rings/i;
const CLOUD = /سحاب[ةه]|غيم[ةه]|سديم|مجر[ةه]|cloud|nebula|galaxy/i;
// The characters, by the names he may say.
const NAMES = {
  titan: /تايت[ا]?ن|\btitan\b/i,
  orion: /[اأ]وريون|\borion\b/i,
  atlas: /(?:^|\s)ل?[اأ]طلس(?:\s|$)|\batlas\b/i,
  apex: /(?:^|\s)ل?[اأإ]ي?بي?كس(?:\s|$)|\bapex\b/i,
  mira: /(?:^|\s)ل?مير[اه](?:\s|$)|\bmira\b/i,
  kora: /كالمي?كس|كلمي?كس|\bkora\b/i,
};
const TURN =
  /تحو[ّ]?ل|صير|فرجيني|ورجيني|[اإأ]رجع|رجع|غي[ّ]?ر شكل|بد[ّ]?ل شكل|وريني|become|turn (?:in)?to|transform|show (?:me )?(?:your|the)|switch to/i;
const THING =
  /(?:شو|ايش|إيش|وش|ما) ?(?:هاد|هاي|هذا|هذه|هاظ|هاض|هدول|هادا)(?:[؟?\s]|$)|شو (?:اللي )?(?:بايدي|ب[اإ]يدي|في [اإ]يدي|ماسك|لابس|شايف)|(?:شوف|اطلع|تطلع)(?:ني)? ?(?:ع|على)? ?(?:هاد|هاي|هذا|[اإ]يدي|الكاميرا|علي|هون|شو معي)|شايفني|كم (?:سعر[ةه]|كالوري|كالوريز|سعرات)|what(?:'s| is) (?:this|that|in my hand)|what am i (?:holding|wearing)|look at (?:this|me)|can you see|how many calories/i;
const TAKE =
  /^(?:(?:استلم|امسك|مسك|تحكم ب?|اشتغل على|اشتغل ع)\s*(?:لي\s+)?(?:ال|بال)?(?:شاشة|شاشه|شاشتي|ماوس|كمبيوتر|لابتوب)|(?:take(?: over)?|use|control)\s+(?:the|my)\s+(?:screen|mouse|computer|laptop))\s*[،,:]?\s*(?:and\s+|و\s*)?(.{3,})$/i;
const SCREEN =
  /(?:شوف|اقر[اأ]|اطلع|تطلع|شو (?:في|مكتوب)|اشرح).{0,14}(?:ال)?(?:شاشة|شاشه|شاشتي|سكرين)|(?:on|at|read|see) my screen|my screen/i;
const BUILD =
  /^(?:(?:بدي|ممكن|لو سمحت|please|can you|i want) ?(?:اياك|ياك|you to)? ?)?(?:[اإ]?عمل(?:ي|لي|يلي)?|تعمل(?:ي|لي)?|[اإ]?بن[ِ]?(?:ي|يلي|لي)?|تبني(?:لي)?|سو[ّ]?ي(?:لي)?|صم[ّ]?م(?:لي)?|build|create|make|design).{0,24}(?:موقع|ويب ?سايت|صفح[ةه] (?:ويب|هبوط)|لاندنج|لعب[ةه]|website|web ?site|landing page|web ?page|web app|game)/i;
const wordsOf = (text) => text.split(/\s+/).length;
const POLITE = "لو سمحت|بليز|please|ممكن|طيب|هلا|هلأ|هسا|هسه|يلا|اوك|ok|معلش|بدي اياك|بدي ياك|بدي|خلص";
const trimmed = (text) =>
  text
    .replace(/[\u064b-\u0650\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(new RegExp(`^(?:(?:${POLITE})\\s+)+`, "i"), "")
    .replace(/\s+(?:لو سمحت|بليز|please|هسا|هسه|هلا|يلا|مثلا|يا ايادو|ايادو)$/i, "")
    .replace(/[.؟?!،]+$/, "")
    .trim();

const STOP =
    /^(?:[ايت]?وق[ّ]?ف?(?:ي|و|ه|لي)?|[ات]?سكت(?:ي)?|[ات]?سكّ?ر تم?ك|خلص|بس|كفاية|يكفي|ستوب|سطوب|اصمت|هس+|stop|quiet|enough|cancel|shut up|الغي|بطل)$/i,
  BESIDE = /^(?:حكي|الحكي|كلام|تحكي|عن|هون|هسا|هسه|خلاص|يا|لو|سمحت|please|talking|it|اياد[وه]?|ايادو|eyado)$/i;
// "وقف", "بس وقف", "ايادو اسكت": at most four words, and all of them mean the same.
export function isStop(text) {
  const words = text
    .replace(/[\u064b-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/[.،؟?!,]/g, " ")
    .trim()
    .split(/\s+/);
  return (
    words.length <= 4 &&
    words.some((word) => STOP.test(word)) &&
    words.every((word) => STOP.test(word) || BESIDE.test(word))
  );
}

export function understand(text) {
  const said = trimmed(text),
    count = wordsOf(said);
  if (text.includes("\n") || count > 40) return null;
  if (isStop(text)) return { do: "stop" };
  const taken = text.trim().match(TAKE);
  if (taken) return { do: "control", wish: taken[1].trim() };
  if (count <= 5 && /(?:كم|قديش|اديش) ?(?:ال)?ساع[ةه]|what(?:'s| is)? (?:the )?time|what time/i.test(said))
    return { do: "time" };
  if (count <= 5 && /(?:شو|كم) ?(?:ال)?(?:تاريخ|يوم اليوم)|اليوم شو|what(?:'s| is)? (?:the |today's )?date/i.test(said))
    return { do: "date" };
  const touch =
    count <= 5 &&
    said.match(
      /^(?:(شغل|فعل|افتح|start|turn on|enable)|(وقف|طفي|سكر|اطفي|stop|turn off|disable))\s+(?:ال)?(?:لمس|تاتش|ماوس الايد|(?:the )?touch(?: mode)?|air mouse)$/i,
    );
  const tongue =
    count <= 5 &&
    said.match(
      /^(?:(?:غير|بدل|حول|خلي|صير|احكي|change|switch|set)\s+)?(?:ال)?(?:لغة|language)?\s*(?:ل|الى|ب|بال|على|to|the language to)?\s*(?:ال)?(?:(عربي|عربية|arabic)|(انجليزي|انجليزية|انكليزي|english))$/i,
    );
  if (tongue && count > 1) return { do: "language", to: tongue[1] ? "ar" : "en" };
  if (touch) return { do: "touch", on: Boolean(touch[1]) };
  if (TEAMWORK.test(said) || STUDIO.test(said)) return null; // work for the 40 agents starts on the server
  const who = count <= 5 && Object.keys(NAMES).find((name) => NAMES[name].test(said));
  if (who) return { do: "persona", persona: who };
  if (count <= 8 && (TURN.test(said) || (BODY.test(said) && /ك$|your/i.test(said)))) {
    const shape = CLOUD.test(said)
      ? "cloud"
      : BODY.test(said)
        ? "body"
        : AGENT.test(said)
          ? "agent"
          : HUMAN.test(said)
            ? "human"
            : "";
    if (shape) return { do: "shape", shape };
    if (count <= 3 && /^(?:تحو[ّ]?ل|غي[ّ]?ر شكلك|بد[ّ]?ل شكلك|transform)/i.test(said))
      return { do: "shape", shape: "" };
  }
  if (
    count <= 6 &&
    /افحص (?:حالك|نفسك|النظام|كل)|فحص (?:شامل|النظام|ذاتي)|شو وضع (?:النظام|السيستم)|شغل النظام|self.?(?:check|review|test)|system (?:check|status)|run diagnostics/i.test(
      said,
    )
  )
    return { do: "check" };
  if (count <= 4 && /^(?:تجم[ّ]?ع|رك[ّ]?ب حالك|assemble)/i.test(said)) return { do: "again" };
  if (
    BUILD.test(said) &&
    count >= 3 &&
    !/ريفيو|راجع|review|مشروع|repo|branch|\b(?:on|for) (?:the|my) (?:project|site)/i.test(said)
  )
    return { do: "build", wish: said };
  if (count > 14) return null;
  if (SCREEN.test(said)) return { do: "screen" };
  if (THING.test(said) && !/\b(?:log|error|pr|code)\b|لوج|كود|خط[أا]|ايرور/i.test(said)) return { do: "look" };
  for (const [where, names] of PLACES) {
    const first = said.match(new RegExp(`^${SEARCH}\\s+${IN}?\\s*(?:ال)?(?:${names})\\s+${FOR}?\\s*(.+)$`, "i")),
      last = said.match(new RegExp(`^${SEARCH}\\s+(?:${FOR}\\s+)?(.+?)\\s+${IN}\\s*(?:${names})$`, "i"));
    const words = (first || last)?.[1];
    if (words) return { do: "search", where, words };
  }
  const open = said.match(new RegExp(`^(?:بدي )?${VERBS}\\s+(?:(?:على|ع|لي|الى|إلى)\\s+)?(.+)$`, "i"));
  if (open && wordsOf(open[1]) <= 5 && !/\s(?:و|and|ثم|then)\s?(?=\S)/i.test(` ${open[1]}`))
    return { do: "open", name: open[1].trim() };
  return null;
}
