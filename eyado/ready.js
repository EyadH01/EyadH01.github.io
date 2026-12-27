// Work that each agent can start with one press. [English, Arabic, what it is told, whether it needs one of his projects]
const READ_ONLY = " Change nothing and post nothing. Give me the findings here.";
export const READY = {
  planner: [
    [
      "Plan my day",
      "رتّبلي يومي",
      "Here is what waits for me now:\n{waiting}\nPut it in order for today: what first and why, how long each takes, and what can wait. At most eight lines.",
    ],
    [
      "Split a big task",
      "قسّم المشروع لمهام",
      "Read this project and write TASKS.md: what is unfinished, as small tasks in order, each with its finished result.",
      true,
    ],
  ],
  research: [
    [
      "What is new in AI today",
      "شو الجديد بالذكاء الاصطناعي اليوم",
      "Search what is new in AI in the last two days that matters to a backend and AI engineer. Five items, each with a link and why it matters to me.",
    ],
    [
      "Compare two options",
      "قارن مكتبات المشروع",
      "Read what this project depends on. Find outdated or risky packages, look up the current versions, and say which to update first and why." +
        READ_ONLY,
      true,
    ],
  ],
  architect: [
    [
      "Explain this project",
      "اشرحلي المشروع",
      "Read this project and explain in simple words how it is built: the parts, what calls what, the data, and the three weakest points." +
        READ_ONLY,
      true,
    ],
    [
      "Find the slow parts",
      "وين البطء",
      "Find what makes this project slow: queries in loops, missing indexes, repeated work. Give file, line and the fix for each." +
        READ_ONLY,
      true,
    ],
  ],
  code: [
    [
      "Fix failing tests",
      "صلّح الاختبارات الخربانة",
      "Run the tests of this project. Fix what fails at its cause with the smallest change, and run them again. Do not commit.",
      true,
    ],
    [
      "Finish what is open",
      "كمّل اللي ناقص",
      "Find the TODO notes and unfinished functions in this project. Finish the most important one with tests. Do not commit.",
      true,
    ],
  ],
  frontend: [
    [
      "Check it on a phone",
      "افحص الشكل عالتلفون",
      "Start this project, open its pages at 390 pixels and at 1440 pixels, and list what looks wrong with pictures and the fix." +
        READ_ONLY,
      true,
    ],
    [
      "Improve one screen",
      "حسّن شاشة",
      "Take the main screen of this project and improve it: spacing, empty and error states, Arabic from right to left. Do not commit.",
      true,
    ],
  ],
  ml: [
    [
      "Test my RAG",
      "افحص الـ RAG",
      "Look at ~/ai-lab if it is there: how are the answers of my RAG measured, what is the result now, and what would raise it most?" +
        READ_ONLY,
    ],
    [
      "Explain a model",
      "اشرحلي موديل",
      "Explain the best open model that runs on my graphics card today for coding: size, memory, speed, and the command to start it. Check it on the web.",
    ],
  ],
  data: [
    [
      "Where my tokens went",
      "وين راحت التوكنز",
      "Read the usage files in ~/.config/eyado and ~/.local/share/eyado and tell me which kind of work used the most tokens this week, and how to use fewer." +
        READ_ONLY,
    ],
    [
      "Read a data file",
      "حلّل ملف بيانات",
      "Find the newest CSV or Excel file in ~/Downloads, say what is in it, check it for mistakes, and give the three most important numbers with how you got them." +
        READ_ONLY,
    ],
  ],
  review: [
    [
      "Review what waits for me",
      "راجع الـ PRs اللي بتستناني",
      "These wait for my review:\n{waiting}\nTake the pull requests in it and read each with gh. Give only proven bugs, regressions and missing tests that matter, with file and line, and say approve or not." +
        READ_ONLY,
    ],
    [
      "Review my changes",
      "راجع تعديلاتي",
      "Review the uncommitted changes and the last commit of this project." + READ_ONLY,
      true,
    ],
  ],
  qa: [
    [
      "Run the tests",
      "شغّل الاختبارات",
      "Run the tests of this project and report: passed, failed, and the cause of each failure." + READ_ONLY,
      true,
    ],
    [
      "Try to break it",
      "جرّب تخربه",
      "Find the inputs that break this project and prove two of them with tests that fail. Leave the code as it is.",
      true,
    ],
  ],
  security: [
    [
      "Look for leaked keys",
      "دوّر على مفاتيح مكشوفة",
      "Scan this project and its git history for secrets. Name file and commit, never print the secret." + READ_ONLY,
      true,
    ],
    [
      "Check who can reach what",
      "افحص الصلاحيات",
      "Check the access control of the endpoints in this project: which can be reached without the right permission?" +
        READ_ONLY,
      true,
    ],
  ],
  ops: [
    [
      "Is my laptop healthy",
      "كيف وضع اللابتوب",
      "Check this laptop: memory, disk, containers that restart, and what uses the most. Say what I can stop safely." +
        READ_ONLY,
    ],
    [
      "Put it in Docker",
      "اعملله Docker",
      "Give this project a small Dockerfile with a health check and prove that it starts from nothing. Do not commit.",
      true,
    ],
  ],
  github: [
    [
      "Write the README",
      "اكتب README",
      "Write a clear README.md for this project from what the code really does, with commands that you ran. Do not commit.",
      true,
    ],
    [
      "What did I do this week",
      "شو أنجزت هالأسبوع",
      "List what I committed this week in this project, in words a manager understands." + READ_ONLY,
      true,
    ],
  ],
  auto: [
    [
      "Which workflows failed",
      "أي workflow خرب",
      "Look at my local n8n: which workflows exist, which runs failed lately, and why." + READ_ONLY,
    ],
    [
      "Suggest an automation",
      "اقترح أتمتة",
      "Look at which n8n workflows I have and propose one more that saves me time every day, with its nodes and settings. Write it as a file that I can import.",
    ],
  ],
  voice: [
    [
      "Write a voice-over",
      "اكتب نص تعليق صوتي",
      "Write a 25 second voice-over about Eyado, my assistant, once in Jordanian Arabic and once in English. Short sentences that are easy to say.",
    ],
    [
      "Fix this text for speech",
      "حضّر نص للصوت",
      "Read README.md of this project and write what I would say about it in 40 seconds, in Jordanian Arabic." +
        READ_ONLY,
      true,
    ],
  ],
  cv: [
    [
      "Check my CV",
      "افحص سيرتي",
      "Read master-cv.txt in ~/projects/eyado-team/jobs or the newest CV in ~/Downloads. What would a recruiter ask or doubt? Give the five most useful changes, only with true facts." +
        READ_ONLY,
    ],
    [
      "CV for my best match",
      "سيرة لأنسب وظيفة",
      "Take the best open job in applications.csv under ~/projects/eyado-team and tailor my CV to it, only with true facts.",
    ],
  ],
  linkedin: [
    [
      "A post about this week",
      "بوست عن هالأسبوع",
      "Write a short LinkedIn post about something real that I built in this project, in English and in Arabic. No company names. I paste it myself.",
      true,
    ],
    [
      "Improve my headline",
      "حسّن عنواني",
      "Write three headlines for my LinkedIn profile from the true facts in my CV, and say which one you would take.",
    ],
  ],
  jobs: [
    [
      "Five jobs for me today",
      "خمس وظائف إلي اليوم",
      "Find five jobs that are open today for a backend or AI engineer in Jordan or the Gulf. Open each page to check. Company, title, city, link, fit from 0 to 100 and why.",
    ],
    [
      "Remote jobs",
      "وظائف عن بعد",
      "Find five remote backend or AI jobs that accept people in Jordan. Open each page to check, and give the link and the fit.",
    ],
  ],
  mail: [
    [
      "What needs an answer",
      "شو الإيميلات اللي بدها رد",
      "Look at the emails of the last two days. Which ones need an answer from me, from whom, and what do they want? Write no draft yet.",
    ],
    [
      "Prepare the replies",
      "حضّرلي الردود",
      "Look at the emails of the last two days that need an answer from me and save a short, natural reply to each as a Gmail draft. Send nothing.",
    ],
  ],
  coach: [
    [
      "Interview me",
      "اعمللي مقابلة",
      "Interview me for a backend engineer job with Python. Ask one question, wait for my answer, then score it and ask the next.",
    ],
    [
      "Hard questions",
      "أسئلة صعبة",
      "Give me the seven hardest questions that a backend interviewer would ask about my CV, with what a strong answer has.",
    ],
  ],
  scheduler: [
    [
      "Who needs a follow-up",
      "مين بده متابعة",
      "Read applications.csv under ~/projects/eyado-team and say which applications need a follow-up this week and which are dead." +
        READ_ONLY,
    ],
    [
      "What is due",
      "شو المواعيد",
      "Here is what waits for me now:\n{waiting}\nWhich of these has a date or is late? Short list.",
    ],
  ],
  judge: [
    [
      "Check the last result",
      "افحص آخر نتيجة",
      "The last results of the team are in the newest folders under ~/projects/eyado-team. Take the newest one and check whether its claims are true. Passed or failed, with the proof." +
        READ_ONLY,
    ],
    [
      "Is it ready to hand over",
      "جاهز للتسليم؟",
      "Check whether this project is ready to hand over: does it start, do the tests pass, is the README true? Yes or no, with the proof." +
        READ_ONLY,
      true,
    ],
  ],
  design: [
    [
      "A poster for a post",
      "بوستر لمنشور",
      "Design one square poster about Eyado, my assistant, as an SVG and a PNG, in Arabic with one strong line. Look at it before you hand it over.",
    ],
    [
      "Fix this look",
      "حسّن الهوية",
      "Look at the main page of this project and propose colors, type and spacing that fit its subject, with one picture of the result." +
        READ_ONLY,
      true,
    ],
  ],
  docs: [
    [
      "Write the guide",
      "اكتب الدليل",
      "Write a short guide for this project for somebody who sees it for the first time. Run every command you write down. Do not commit.",
      true,
    ],
    [
      "Shorten a document",
      "اختصر ملف",
      "Find the newest PDF or Word file in ~/Downloads and give it to me in ten lines: the point, the decisions, the dates." +
        READ_ONLY,
    ],
  ],
  content: [
    [
      "Three posts for this week",
      "ثلاث منشورات للأسبوع",
      "Write three short posts about Eyado for Instagram and LinkedIn, in Arabic and English, each with a first line that stops people. Only true things.",
    ],
    [
      "Caption for the reel",
      "كابشن للريل",
      "Write the caption for my reel about Eyado, in Arabic and in English, with a call to try https://eyadh01.github.io/eyado and at most five hashtags.",
    ],
  ],
  translate: [
    [
      "Check the Arabic",
      "دقّق العربي",
      "Read the Arabic texts of this project and list what sounds translated or wrong, with a better version." +
        READ_ONLY,
      true,
    ],
    [
      "Check the English",
      "دقّق الإنجليزي",
      "Read the English texts of this project and list what sounds wrong, with a better version." + READ_ONLY,
      true,
    ],
  ],
  video: [
    [
      "Shot list for a reel",
      "خطة ريل",
      "Plan a 25 second reel about Eyado that I can film alone with my phone: shot, seconds, text on the screen, what I say.",
    ],
    [
      "Shorten my last video",
      "قصّر آخر فيديو",
      "Take the newest video in ~/Downloads, make a copy of at most 30 seconds with the best part, and keep the original as it is.",
    ],
  ],
  database: [
    [
      "Explain the tables",
      "اشرحلي الجداول",
      "Explain the tables of this project in simple words, how they are connected, and which names nobody would understand." +
        READ_ONLY,
      true,
    ],
    [
      "Check the migrations",
      "افحص الـ migrations",
      "Check the migrations of this project: one leaf, no locks on large tables, and whether they run on an empty local database." +
        READ_ONLY,
      true,
    ],
  ],
  mobile: [
    [
      "Can it be an app",
      "بيصير تطبيق؟",
      "Check what this project needs to work as an installable app on a phone, and list the steps." + READ_ONLY,
      true,
    ],
    [
      "Check small screens",
      "افحص الشاشات الصغيرة",
      "Open this project at 360 and 390 pixels and list what cannot be pressed or read." + READ_ONLY,
      true,
    ],
  ],
  integration: [
    [
      "Which services does it use",
      "شو الخدمات المربوطة",
      "List the outside services this project calls, and what happens when each one is slow, down or answers twice." +
        READ_ONLY,
      true,
    ],
    [
      "Plan a new connection",
      "خطة ربط جديد",
      "Compare the ways to take payments from Jordan for a small service today: fees, conditions, documentation. Official pages only.",
    ],
  ],
  odoo: [
    [
      "What does my Odoo need",
      "شو ناقص Odoo",
      "Look at my local Odoo and the travel modules: what is installed, what is missing for a travel office, and what to do next." +
        READ_ONLY,
    ],
    [
      "Find a ready module",
      "دوّر على موديول جاهز",
      "Search for ready Odoo 20 modules for travel and hotels, with license, price and link, and say which is worth trying.",
    ],
  ],
  speed: [
    [
      "Find the slowest part",
      "وين أبطأ إشي",
      "Measure this project and show the slowest three things with numbers, the cause and the fix." + READ_ONLY,
      true,
    ],
    [
      "Why is the laptop slow",
      "ليش اللابتوب بطيء",
      "Measure what makes this laptop slow at the moment: processor, memory, disk, graphics card. Give the three causes in order." +
        READ_ONLY,
    ],
  ],
  accessibility: [
    [
      "Check one page",
      "افحص صفحة",
      "Check the main page of this project with the keyboard only, for contrast and for screen readers. Give the fix for each." +
        READ_ONLY,
      true,
    ],
    [
      "Check AbilityHire",
      "افحص AbilityHire",
      "Find my AbilityHire project under ~/projects or on my GitHub EyadH01 and check it against WCAG 2.2 AA. The five worst points first." +
        READ_ONLY,
    ],
  ],
  logs: [
    [
      "Why does this fail",
      "ليش هاد بيخرب",
      "Look at the newest log files of this project and find the first error and its cause." + READ_ONLY,
      true,
    ],
    [
      "Containers that restart",
      "containers اللي بتعيد",
      "Find the local containers that restart or report errors and give the cause for each." + READ_ONLY,
    ],
  ],
  teacher: [
    [
      "Teach me one thing",
      "علّمني إشي",
      "Teach me one thing about databases or system design that backend interviews ask often, step by step, with a small example that I can run.",
    ],
    [
      "Explain this project's hardest file",
      "اشرحلي أصعب ملف",
      "Find the hardest file of this project and explain it to me step by step." + READ_ONLY,
      true,
    ],
  ],
  sales: [
    [
      "Prepare an offer",
      "جهّز عرض",
      "Write a one page offer for a QR menu with orders for a small café in Amman: three options in JOD, what each contains, what is an estimate.",
    ],
    [
      "Answers to objections",
      "ردود على الاعتراضات",
      "Give me honest short answers in Jordanian Arabic to: too expensive, we have Instagram, we have no time.",
    ],
  ],
  clients: [
    [
      "Three places to visit",
      "ثلاث محلات أزورهم",
      "Find three cafés or restaurants near the 7th Circle in Amman that seem to have no website or online menu. Link for every fact, and say what you could not confirm.",
    ],
    [
      "Study one place",
      "ادرسلي محل",
      "Look at ~/projects/clients. Take the place that was added last and complete its study.md.",
    ],
  ],
  accounting: [
    [
      "Check a sheet",
      "دقّق ملف حسابات",
      "Find the newest Excel or CSV file with amounts in ~/Downloads, compute the totals again, and list what does not match." +
        READ_ONLY,
    ],
    [
      "Costs of a project",
      "تكاليف مشروع",
      "Compute what a small website for a customer costs me each month: hosting, domain, messages. Prices of today with links, in JOD.",
    ],
  ],
  analyst: [
    [
      "Write the open questions",
      "اكتب الأسئلة المفتوحة",
      "Read this project and write the ten questions that I must ask its owner before going on." + READ_ONLY,
      true,
    ],
    [
      "Write a short PRD",
      "اكتب PRD قصير",
      "Write PRD.md for this project: users, goals, scope, rules, and how each requirement is checked. Mark assumptions.",
      true,
    ],
  ],
  messages: [
    [
      "Message about my progress",
      "رسالة عن شغلي",
      "Look at what I committed today in this project and write a short natural message about it for a colleague, in English with an Arabic translation.",
      true,
    ],
    [
      "A kind no",
      "رفض لطيف",
      "Write three short kind ways to say that I cannot take one more task today, in English with an Arabic translation.",
    ],
  ],
  scholar: [
    [
      "Funded master's degrees",
      "منح ماجستير ممولة",
      "Find five fully funded master's degrees in AI, data or software that a Jordanian can still apply for. Official links, deadline, what is paid, conditions.",
    ],
    [
      "What do my papers need",
      "شو ناقص أوراقي",
      "List the papers that funded master's programs ask for, which I probably have from my CV, and which take longest to get.",
    ],
  ],
};
