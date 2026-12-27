// The live demo runs the real page in the browser. This file stands in for the local server and answers with sample data.
(() => {
  try {
    if (!localStorage.getItem("eyado-language")) localStorage.setItem("eyado-language", "en");
    localStorage.setItem("eyado-voice", "off");
  } catch {
    // storage can be blocked, and the demo works without it
  }
  const minute = 60000;
  const clock = (ago = 0) => new Date(Date.now() - ago * minute).toTimeString().slice(0, 5);
  const seconds = (hours) => Date.now() / 1000 - hours * 3600;
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const arabic = () => document.body?.dataset.language === "ar";
  const LOCAL = "This runs on the installed version. The demo has no access to a computer.";
  const refuse = (message = LOCAL) => {
    throw new Error(message);
  };

  // Servers, pull requests and the ranked list
  const row = ([name, status, state]) => ({ name, status, state });
  const pulls = [
    { id: "p1", url: "https://github.com/pulls", reason: "review", repo: "payments-api", number: 128, title: "Release the hold when a payment fails", author: "sara", updated: "" },
    { id: "p2", url: "https://github.com/pulls?q=mine", reason: "mine", repo: "orders-api", number: 214, title: "Return the reason with a failed order", author: "eyad", updated: "" },
  ];
  const containers = [
    ["orders-api-web-1", "Up 3 hours", "running"],
    ["payments-api-web-1", "Up 3 hours", "running"],
    ["platform-postgres-1", "Up 3 hours (healthy)", "running"],
    ["platform-redis-1", "Up 3 hours", "running"],
    ["ocr-worker-1", "Restarting (1) 20 seconds ago", "failing"],
  ].map(row);
  const pods = [
    ["ocr-worker-6b8f9-x2x7p", "CrashLoopBackOff, 7 restarts", "failing"],
    ["orders-api-7d9c5-kq2lm", "Running, 0 restarts", "running"],
    ["payments-api-5f6d8-v9wnt", "Running, 0 restarts", "running"],
    ["web-app-66c4b-8hhzd", "Running, 1 restarts", "running"],
  ].map(row);
  const logs = (name) =>
    Array.from({ length: 26 }, (_, i) => {
      const said = name.includes("ocr") && i % 6 === 5 ? 'error msg="Traceback: cannot open the queue connection"' : 'info msg="request finished" status=200';
      return `${clock(26 - i)}:12 level=${said} service=${name.split("-").slice(0, 2).join("-")} request_id=${(4096 + i * 77).toString(16)}`;
    }).join("\n");
  const today = {
    checked: clock(6),
    problems: [],
    daily: {
      day: new Date().toDateString(),
      count: 3,
      text: "### orders-api\n- 10:12 Return the reason with a failed order `4ad05e2`\n- 11:40 Test the expired order path `9c1be07`\n\n### eyado-agent\n- 13:05 Score a review comment before posting it `e81f3aa`",
    },
    items: [
      { id: "a", kind: "review", title: "Review payments-api #128", detail: "sara: Release the hold when a payment fails", url: pulls[0].url },
      { id: "b", kind: "task", title: "Add a filter to the orders list", detail: "Waiting for your approval" },
      { id: "c", kind: "draft", title: "QA: Release notes for today", detail: "Asks which fixes are on staging" },
      { id: "pod ocr", kind: "server", title: "staging: ocr-worker", detail: "CrashLoopBackOff, 7 restarts" },
      { id: "g", kind: "git", repo: "orders-api", title: "Push orders-api", detail: "fix/order-reason: 2 not pushed, 0 files changed" },
    ],
  };
  const REPORT =
    "# Checkout is slow, 14:20\n\nCause: the balance query reads the whole ledger for every request.\n\nProof\n  14:18:02 orders-api   slow_query ms=4120 table=ledger_entries\n  14:18:04 payments-api request_id=9f21 waited=4.1s\n\nWhere: payments-api/app/domain/part4.py, line 88\n\nNow: add the index on (account_id, created_at). Nothing was changed on the server.";

  // Real BM25 search over a few sample pages, in the browser. No model is called.
  const PAGES = {
    "orders.md": ["An order becomes paid only after the payment service confirms the callback. Until then its status is pending.", "A failed order keeps the reason in failure_reason, and the API returns it with the status."],
    "payments.md": ["A hold reserves credits before the payment. A capture turns the hold into a charge, and a failed payment releases the hold.", "Every payment request carries an idempotency key, so a retry never charges twice."],
    "deploy.md": ["Staging deploys from the staging branch with Kustomize. Production needs an approved pull request.", "Database migrations run in a job before the new pods start."],
    "agents.md": ["A coding agent works in its own git worktree and asks before it pushes.", "Reading is free. Every change shows a card with exactly what will happen."],
  };
  const words = (text) => text.toLowerCase().match(/[\p{L}\p{N}_]+/gu) || [];
  function search(question, most) {
    const all = Object.entries(PAGES).flatMap(([file, parts]) => parts.map((text, i) => ({ file, line: i * 3 + 1, last: i * 3 + 2, text, bag: words(text) })));
    const mean = all.reduce((sum, page) => sum + page.bag.length, 0) / all.length;
    const score = (page) =>
      [...new Set(words(question))].reduce((sum, word) => {
        const often = page.bag.filter((one) => one === word).length, pages = all.filter((one) => one.bag.includes(word)).length;
        if (!often) return sum;
        const rare = Math.log(1 + (all.length - pages + 0.5) / (pages + 0.5));
        return sum + (rare * often * 2.2) / (often + 1.2 * (0.25 + (0.75 * page.bag.length) / mean));
      }, 0);
    const found = all.map((page) => ({ ...page, raw: score(page) })).filter((page) => page.raw > 0).sort((a, b) => b.raw - a.raw).slice(0, most);
    return found.map(({ bag, raw, ...page }) => ({ ...page, path: `~/docs/${page.file}`, score: raw / found[0].raw }));
  }

  // Tasks: scripted runs with the steps a real session shows
  const does = (pause, text, detail = "", more = {}) => [pause, { kind: "does", text, detail, ...more }];
  const CODING = [
    does(700, "Read CLAUDE.md"), does(900, "Search status filter"), does(900, "Read app/orders.py"),
    does(1100, "Make a worktree", "git worktree add ../orders-api-filter -b feature/order-status-filter origin/main"),
    does(1300, "Change app/orders.py", "- orders = store.orders(tenant)\n+ orders = store.orders(tenant, status=status)", { change: true }),
    does(1000, "Write tests/test_status_filter.py"), does(1500, "Run the tests", "pytest tests/test_status_filter.py -q"),
    [800, { kind: "refused", text: "Push only the task's own branch, never a protected one.", detail: "git push origin main" }],
    [900, { kind: "asks", title: "Push the branch", detail: "git push -u origin feature/order-status-filter", lasting: "" }],
  ];
  const CODING_END = "## The filter is ready\n\n- `GET /orders?status=failed` now filters by status, and an unknown status returns `422`.\n- The branch is `feature/order-status-filter`.\n\nThis is a scripted run. On a laptop, a real Claude Code session does the work.";
  const TEAMWORK = [
    does(700, "Planner: write the plan", "1. Data model and API contract\n2. Screens\n3. Tests\n4. Judge compares the result with the request"), does(1100, "Architect: data model and API contract"),
    does(900, "Backend: Write app/main.py"), does(500, "Frontend: Write web/index.html"), does(1200, "Data: Write app/models.py"), does(1300, "QA: Run the tests", "pytest -q"),
    does(900, "Security: Scan files and git history for secrets"), does(1100, "Judge: compare the result with the request"),
  ];
  const TEAMWORK_END = "## The first version works\n\n- `run.sh` starts it with one command.\n- `PLAN.md` says what was built and what was left out.\n- The judge checked every point of the request.\n\nThis is a scripted run. On a laptop, 40 agents share the work, and nothing is published before you have seen it.";
  const WRITING_END = (title) => `# ${title}\n\n## Goal\nLet the orders list be filtered by status.\n\n## What exists now\n- \`app/orders.py\` returns every order of the tenant.\n- \`app/services/part3.py\` already filters by date. Follow the same pattern.\n\n## Scope\n- Add one optional query parameter, \`status\`.\n- Keep the response shape and the default order as they are.\n\n## Tests\n- Every status, an unknown status, no status, and two tenants.\n- The number of queries stays the same.\n\n## Before handing over\n- Run the tests, merge the base branch, and read the full diff.\n- Report the endpoint, the files changed and why, and what is still open.`;
  const jobs = new Map();
  const ALONE = [[900, { kind: "does", text: "Read the request" }], [1700, { kind: "does", text: "Look at the files and sources" }], [2000, { kind: "does", text: "Check the result" }]];
  const ALONE_END = "**Done.** This page is a demo, so the work is a sample. On the laptop the agent runs its own session, asks before anything that counts, and puts the real result here.";
  function newJob({ title, folder, prompt, writes = false, studio = "", agents = null }) {
    const job = { id: String(jobs.size + 1), title: title.replace(/^[#\s]+/, "").slice(0, 90), folder, writes, studio, model: "opus", agents, free: false, state: "working", log: [], open: [], waiting: null };
    const add = (entry) => job.log.push({ at: clock(), ...entry });
    const steps = agents ? ALONE : studio ? TEAMWORK : writes ? CODING.slice(0, 3) : CODING, end = agents ? ALONE_END : studio ? TEAMWORK_END : writes ? WRITING_END(job.title) : CODING_END;
    jobs.set(job.id, job);
    add({ kind: "you", text: prompt });
    (async () => {
      for (const [pause, entry] of steps) {
        await wait(pause);
        if (job.state === "stopped") return;
        if (entry.kind !== "asks") {
          add(entry);
          continue;
        }
        job.open = ["push"];
        job.state = "waiting";
        add({ ...entry, id: "push" });
        const answer = await new Promise((done) => { job.waiting = done; });
        job.open = [];
        job.state = "working";
        add({ kind: "asked", id: "push", answer: answer === "no" ? "deny" : "allow" });
      }
      await wait(900);
      if (job.state === "stopped") return;
      add({ kind: "says", text: end });
      job.state = "answered";
    })();
    return { id: job.id, title: job.title };
  }
  newJob({ title: "Add a filter to the orders list", folder: "~/projects/platform", prompt: "Add a status filter to the orders list, with tests." });

  const SECTIONS = [{"id": "web", "en": "Web app", "ar": "تطبيق ويب", "about": "Dashboards, portals, shops", "learned": 0}, {"id": "mobile", "en": "Mobile app", "ar": "تطبيق موبايل", "about": "iPhone and Android", "learned": 0}, {"id": "agent", "en": "AI agent", "ar": "وكيل ذكاء اصطناعي", "about": "Chatbots, RAG, tools", "learned": 0}, {"id": "backend", "en": "Backend", "ar": "باك اند", "about": "APIs, services, databases", "learned": 0}, {"id": "frontend", "en": "Frontend", "ar": "فرونت اند", "about": "Interfaces and sites", "learned": 0}, {"id": "uiux", "en": "UI/UX design", "ar": "تصميم واجهات", "about": "Flows, screens, design systems", "learned": 0}, {"id": "video", "en": "Video & content", "ar": "فيديو ومحتوى", "about": "Reels, ads, faceless channels", "learned": 0}, {"id": "docs", "en": "Documents", "ar": "ملفات ومستندات", "about": "PDF, Word, Excel, PowerPoint", "learned": 0}, {"id": "analysis", "en": "Analysis", "ar": "تحليل", "about": "Data, requirements, BRD, SRS", "learned": 0}, {"id": "prompt", "en": "Prompt engineering", "ar": "هندسة برومبت", "about": "Prompts that are tested", "learned": 0}, {"id": "travel", "en": "Travel accounting", "ar": "محاسبة سياحة وفنادق وتأشيرات", "about": "Bookings, hotels, visas, ledger", "learned": 0}, {"id": "erp", "en": "ERP system", "ar": "نظام ERP", "about": "Sales, stock, HR, finance", "learned": 0}, {"id": "odoo", "en": "Odoo", "ar": "أودو", "about": "Modules and customisation", "learned": 0}, {"id": "automation", "en": "Automation", "ar": "أتمتة", "about": "n8n and repeated work", "learned": 0}, {"id": "other", "en": "Any idea", "ar": "أي فكرة", "about": "Say it and it is planned first", "learned": 0}];
  const firstLine = (prompt) => prompt.trim().split("\n")[0];
  function job(body) {
    const said = String(body.prompt || "").trim();
    if (body.do === "start") return said ? newJob({ title: firstLine(said), folder: "~/projects/platform", prompt: said, writes: body.writes }) : refuse("Paste the prompt first");
    if (body.do === "sections") return { sections: SECTIONS };
    if (body.do === "studio") return said.length < 8 ? refuse("Say in a sentence what you want to build") : newJob({ title: body.name || firstLine(said), folder: `~/projects/studio/${body.name || "idea"}`, prompt: said, studio: body.section || "other" });
    if (body.do === "crew") {
      const theirs = [...jobs.values()].filter((one) => one.agents), last = (one, kinds) => one.log.findLast((entry) => kinds.includes(entry.kind));
      return {
        crew: theirs.filter((one) => one.state === "working").flatMap((one) => one.agents.map((agent) => ({ agent, what: last(one, ["does"])?.text || one.title, job: one.id, title: one.title, waits: false }))),
        done: theirs.filter((one) => one.state === "answered").reverse().map((one) => ({ job: one.id, title: one.title, agents: one.agents, state: one.state, text: last(one, ["says"])?.text || "", at: last(one, ["says"])?.at || "" })),
      };
    }
    if (body.do === "screen") refuse("This works on the laptop's own desktop");
    if (body.do === "place") {
      if (said.length < 6) refuse("Say what the team should do");
      return newJob({ title: body.title || firstLine(said), folder: "~/projects/eyado-team/demo", prompt: said, agents: body.agents });
    }
    if (body.do === "team") return newJob({ title: "Test of the 40 agents", folder: "~/projects/eyado-team", prompt: "Give every agent a small task and see who answers.", studio: "other" });
    if (["code", "run", "antigravity", "publish", "site"].includes(body.do)) refuse();
    if (body.do === "list") return { jobs: [...jobs.values()].reverse().map(({ log, open, waiting, ...facts }) => facts), projects: ["platform", "eyado-agent", "abilityhire"].map((name) => ({ name, path: `~/projects/${name}` })) };
    const one = jobs.get(body.id) || refuse("That task is gone");
    if (body.do === "read") return { state: one.state, log: one.log.slice(body.since || 0), next: one.log.length, open: one.open, live: "", now: "" };
    if (body.do === "preview") {
      if (one.state !== "answered") return { state: "none" };
      const page = `<!DOCTYPE html><html dir="rtl" lang="ar"><meta charset="utf-8"><style>body{margin:0;font:18px/1.7 system-ui,sans-serif;color:#17324d;background:#f3f8fc}header{padding:44px 7vw;background:#17324d;color:#fff}h1{margin:0;font-size:38px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;padding:32px 7vw}section{padding:20px;background:#fff;border-radius:14px}b{display:block;font-size:30px}</style><header><h1>نتيجة للمثال</h1>هون بتطلع النتيجة شغالة على اللابتوب</header><main><section>طلبات اليوم<b>24</b></section><section>بانتظار التجهيز<b>5</b></section><section>المبيعات<b>186 د.أ</b></section></main></html>`;
      return { state: "ready", framed: true, kind: "app", shape: "wide", key: one.id, url: `data:text/html;charset=utf-8,${encodeURIComponent(page)}` };
    }
    if (body.do === "permit") one.waiting?.(body.answer);
    if (body.do === "stop") {
      one.state = "stopped";
      one.log.push({ kind: "trouble", at: clock(), text: "You stopped it. Write something to go on from here." });
    }
    if (body.do === "remove") {
      one.state = "stopped";
      jobs.delete(body.id);
    }
    if (body.do === "tell") {
      one.log.push({ kind: "you", at: clock(), text: body.text }, { kind: "says", at: clock(), text: "This is a scripted run, so I can only follow one path here. The installed version answers with a real Claude Code session." });
      one.state = "answered";
    }
    return { done: true };
  }

  // Earlier chats and projects, kept only until the page closes
  const chats = [
    { id: "c1", title: "Why does the OCR worker restart?", project: "p1", changed: seconds(2), turns: [
      { you: "Why does the OCR worker restart?", eyado: "It cannot open its queue connection, so the process stops and Kubernetes starts it again.\n\n```\n14:18:02 ocr-worker  Traceback: cannot open the queue connection\n```\n\n**Where:** `worker/part3.py`, line 41. The address is read once at start, and the queue comes up later.\n\n**What to do:** retry the first connection for 30 seconds. Nothing was changed on the server." },
      { you: "Write that as a task", eyado: "The task is ready under **Tasks**. It names the file and line, the retry with its limit, and two tests: the queue comes up late, and the queue never comes up." }] },
    { id: "c2", title: "قارن بين طريقتين لحفظ الأسعار", project: "p1", changed: seconds(27), turns: [
      { you: "قارن بين طريقتين لحفظ الأسعار", eyado: "| | مع الطلب | بجدول أسعار |\n|---|---|---|\n| قراءة الطلب القديم | سعره محفوظ معه | بدها تاريخ لكل سعر |\n| تغيير السعر | ما بأثر عاللي قبل | بده فترة لكل سعر |\n\nالأفضل هون: احفظ السعر مع الطلب، والجدول للأسعار الحالية بس." }] },
    { id: "c3", title: "Explain hybrid search with one example", project: null, changed: seconds(52), turns: [
      { you: "Explain hybrid search with one example", eyado: "Two searches run side by side: BM25 finds the exact words, and embeddings find the same meaning. Their rankings are merged.\n\nAsk *when is an order paid*: BM25 finds the page with **paid**, and embeddings also find the page that says *the callback is confirmed*." }] },
  ];
  const projects = [
    { id: "p1", name: "Orders platform", instructions: "Answer with the query first, then explain it.\nEvery code change follows the pattern that is already in the service, with tests.", folder: "~/projects/platform", files: ["api-contract.md", "error-codes.xlsx"] },
    { id: "p2", name: "Portfolio", instructions: "Plain words, no buzzwords. Every number has a source.", folder: "", files: ["projects.md"] },
  ];
  function chat(body) {
    const one = chats.find(({ id }) => id === body.id), project = projects.find(({ id }) => id === body.id);
    if (body.do === "list") {
      const wanted = String(body.words || "").toLowerCase();
      return { chats: chats.filter((each) => JSON.stringify(each).toLowerCase().includes(wanted)).map(({ turns, ...facts }) => ({ ...facts, turns: turns.length })), projects, open: null, project: null };
    }
    if (body.do === "read" || body.do === "open") return one || refuse("That chat is gone");
    if (body.do === "rename" && one) one.title = body.title || one.title;
    if (body.do === "delete") chats.splice(chats.indexOf(one), one ? 1 : 0);
    if (body.do === "save-project") {
      if (!body.name?.trim()) refuse("Give the project a name");
      const made = project || { id: `p${projects.length + 1}`, files: [] };
      if (!project) projects.push(made);
      return Object.assign(made, { name: body.name.trim(), instructions: body.instructions || "", folder: body.folder || "" });
    }
    if (body.do === "delete-project") projects.splice(projects.indexOf(project), project ? 1 : 0);
    if (body.do === "add-file" && project) return Object.assign(project, { files: [...new Set([...project.files, body.name])] });
    if (body.do === "remove-file" && project) return Object.assign(project, { files: project.files.filter((name) => name !== body.name) });
    return { done: true };
  }

  const usage = {
    today: [{ kind: "chat", fresh: 21400, again: 402000, written: 8200, answers: 23 }, { kind: "task", fresh: 64800, again: 1310000, written: 22100, answers: 4 }, { kind: "mail", fresh: 1900, again: 0, written: 310, answers: 9 }],
    week: [{ kind: "task", fresh: 402000, again: 9200000, written: 138000, answers: 27 }, { kind: "chat", fresh: 118000, again: 2700000, written: 46300, answers: 131 }, { kind: "review", fresh: 39000, again: 240000, written: 9100, answers: 6 }, { kind: "mail", fresh: 12800, again: 0, written: 2100, answers: 61 }],
  };
  const service = (id, name, about, state, more = {}) => ({ id, name, about, state, signs: true, ...more });
  const services = [
    service("gmail", "Gmail", "Reads and writes drafts, never sends", "on", { web: true }), service("calendar", "Google Calendar", "Your meetings", "none", { web: true }), service("drive", "Google Drive", "Your documents", "none", { web: true }),
    service("context7", "Context7", "Current documentation of every framework", "on"), service("atlassian", "Jira and Confluence", "Tickets and pages. Eyado never opens a ticket", "sign-in"), service("figma", "Figma", "Designs and their measures", "on"),
    service("notion", "Notion", "Notes and pages", "none"), service("supabase", "Supabase", "Database and sign-in for new apps", "none"), service("vercel", "Vercel", "Puts web apps online", "none"), service("higgsfield", "Higgsfield", "Pictures and videos, costs credits", "none"), service("odoo", "Odoo", "Records and totals, reading only", "none"),
    service("gh", "GitHub", "Pull requests and repositories, with gh", "on", { built: true }), service("docker", "Docker", "Containers on this laptop", "on", { built: true }), service("n8n", "n8n", "Work that repeats", "on", { built: true }), service("browser", "Browser", "Opens and fills in websites", "on", { built: true }),
  ];

  const learned = ["Show the SQL first, then explain it", "Keep code changes small and additive"];
  function learning(body) {
    if (body.do === "add") learned.unshift(body.note);
    if (body.do === "remove") learned.splice(learned.indexOf(body.note), 1);
    return { notes: learned, guide: "", learned: "", daily: true, running: false, said: "" };
  }
  const labState = {
    running: true, installed: true, claude: [], models: [{ name: "demo-search", embeds: false }], folders: [{ name: "Sample documents", path: "~/docs" }],
    options: { model: "demo-search", system: "Answer only from the documents.", temperature: 0.3, top_p: 0.9, top_k_words: 40, repeat_penalty: 1.1, max_tokens: 1024, context: 8192, seed: 0, think: false, rag: true, folder: "~/docs", method: "bm25", embedder: "", size: 1200, overlap: 200, passages: 3, least: 0, only: true },
  };

  const SITES = { GitHub: "https://github.com/EyadH01", Portfolio: "https://eyadh01.github.io/", LinkedIn: "https://www.linkedin.com/in/eyad-harb-a22153298" };
  const AI = { "Hugging Face": "https://huggingface.co/", LangChain: "https://python.langchain.com/", Ollama: "https://ollama.com/library", Papers: "https://arxiv.org/list/cs.CL/recent" };
  const FOUND = { google: "https://www.google.com/search?q=", youtube: "https://www.youtube.com/results?search_query=", github: "https://github.com/search?type=repositories&q=", wikipedia: "https://en.wikipedia.org/w/index.php?search=" };
  const list = (sites) => Object.entries(sites).map(([name, url]) => ({ name, url }));
  const visit = (url, said = "Opening") => {
    window.open(url, "_blank", "noopener");
    return said;
  };
  const work = {
    today: () => today,
    network: () => ({ sites: list(SITES), services: containers, ai: list(AI), apps: [{ id: "code", name: "VS Code" }, { id: "chrome", name: "Chrome" }, { id: "postman", name: "Postman" }] }),
    containers: () => containers,
    "container-logs": ({ name }) => logs(name),
    pods: () => pods,
    "pod-logs": ({ name }) => logs(name),
    pulls: () => pulls,
    pull: ({ url }) => {
      const pull = pulls.find((one) => one.url === url);
      return `${pull.title}\n\n${pull.author}: fix/release-hold into main\nReview: none yet\nMerge: mergeable\nChecks: 6 success\nChanges: +84 -12 in 4 files\n\n  app/domain/part2.py  +31 -9\n  app/ledger.py  +6 -3\n  tests/part4.py  +47 -0`;
    },
    reports: () => [{ name: "2026-12-21 checkout", state: "running", status: "Report" }],
    report: () => REPORT,
    "check-now": () => "Checking your work",
    apps: () => [],
    "open-site": ({ name }) => visit(SITES[name] || AI[name], `Opening ${name}`),
    "open-link": ({ url }) => visit(url),
    "open-address": ({ url }) => visit(url),
    "open-any": ({ name }) => {
      const site = Object.entries({ ...SITES, ...AI }).find(([one]) => one.toLowerCase() === String(name).trim().toLowerCase());
      return site ? visit(site[1]) : refuse();
    },
    search: ({ where, words: wanted }) => visit((FOUND[where] || FOUND.google) + encodeURIComponent(wanted)),
  };
  const post = {
    "/work": (body) => ({ result: (work[body.do] || refuse)(body) }),
    "/jobs": (body) => ({ result: job(body) }),
    "/chats": (body) => ({ result: chat(body) }),
    "/usage": () => ({ result: usage }),
    "/connect": (body) => (body.do === "list" ? { result: { services } } : refuse()),
    "/learning": (body) => ({ result: learning(body) }),
    "/lab": (body) => (body.do === "open" ? refuse() : { result: labState }),
    "/permit": () => ({ done: { chosen: [{ rule: "Bash(npm run test:*)", words: "npm run test" }], mode: "default", claude: [{ words: "pytest", project: "~/projects/platform" }] } }),
    "/quick": () => ({ think: true }),
    "/voice": () => ({ done: "Saved" }),
    "/stop": () => ({ done: "Stopped" }),
    "/say": () => refuse(),
    "/action": () => refuse(),
    "/finish": () => refuse(),
    "/prepare": () => refuse(),
  };

  // Answers that arrive piece by piece
  const ABOUT = {
    ar: "أنا **إيادو**، وهاي نسخة تجريبية ببيانات مثال.\n\n- افتح **المرآة**: الكاميرا بتشتغل بمتصفحك بس، وإيديك بتفتح شباك أشعة بينهم\n- افتح **المهام** وشوف agent يشتغل ويستنى موافقتك قبل الـ push\n- افتح **الاستوديو** واختار قسم، وفريق من 40 agent ببدأ عليه\n- افتح **الشبكة** وشوفها وهي تتدرّب قدامك\n\nعلى اللابتوب بيجاوب Claude، وبيوصل للكود والسيرفرات.",
    en: "I am **Eyado**, and this is a demo with sample data.\n\n- Open **Mirror**: the camera runs only in your browser, and your hands open an X-ray window between them\n- Open **Tasks** and see an agent work, then wait for approval before it pushes\n- Open **Studio**, choose a department, and a team of 40 agents starts on it\n- Open **Network** and watch it train\n\nOn a laptop, Claude answers here, with access to the code and the servers.",
  };
  async function* say(text) {
    for (const part of text.match(/\S+\s*/g)) {
      await wait(28);
      yield part;
    }
  }
  const CHECKS = [["Mind", "ok", "Demo, no model is called"], ["Docker", "bad", "ocr-worker-1"], ["GitHub", "ok", "Sample data"], ["Your code", "look", "Not pushed: orders-api (2)"], ["Tasks", "look", "1 waiting for you"], ["n8n", "ok", "Running"], ["Gmail", "ok", "Connected"], ["Cluster", "bad", "ocr-worker (staging)"]];
  const streams = {
    async *"/ask"({ text }) {
      let sent = "";
      for await (const part of say(ABOUT[arabic() || /[\u0600-\u06FF]/.test(text) ? "ar" : "en"])) yield { text: (sent += part) };
      yield { done: sent };
    },
    async *"/check"() {
      yield { names: CHECKS.map(([name]) => name) };
      for (const [name, state, detail] of CHECKS) {
        await wait(220);
        yield { name, state, detail, say: "", ask: "" };
      }
    },
    async *"/lab-ask"({ question, options }) {
      yield { step: "chunks" };
      await wait(250);
      yield { step: "chunks", said: "4 files, 8 passages", took: 0.2 };
      const found = options.rag ? search(question, options.passages) : [];
      yield { step: "search" };
      await wait(300);
      yield { step: "search", said: `${found.length} chosen`, took: 0.1 };
      yield { passages: found };
      const prompt = `Answer only from these passages.\n\n${found.map((page, i) => `[${i + 1}] ${page.file}\n${page.text}`).join("\n\n")}\n\nQuestion: ${question}`;
      yield { step: "prompt", said: `about ${Math.ceil(prompt.length / 4)} tokens`, took: 0, prompt };
      yield { step: "answer" };
      const answer = found.length ? `${found[0].text} [1]\n\nThe search is real and runs in your browser. The demo calls no model, so it shows the best passage instead of a written answer.` : "No passage matches. Try: when does an order become paid?";
      for await (const part of say(answer)) yield { text: part };
      yield { step: "answer", said: "best passage", took: 0.6 };
    },
    async *"/lab-download"() {
      yield { error: LOCAL };
    },
  };

  const TOKEN = {
    token: "demo", liveToken: "", started: "demo", version: "demo", speaks: false, voices: ["auto"], voice: "auto", room: "ai", start: 2, warming: false, live: false, browser: false,
    actions: ["terminal", "stack", "cluster", "n8n", "grafana", "incident", "lab", "f1", "notebook", "drafts"],
  };
  const read = {
    "/token": () => TOKEN,
    "/status": () => ({ load: 18, memory: 46, running: 4, containers: 5, unhealthy: ["ocr-worker-1"], n8n: true, weather: null, started: "demo", phone: false }),
    "/gmail": () => ({ gmail: true }),
  };
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  const real = window.fetch.bind(window);
  window.fetch = async (path, options = {}) => {
    if (typeof path !== "string" || !path.startsWith("/")) return real(path, options);
    if (read[path]) return json(read[path]());
    if (path === "/map") return real("./demo-map.json");
    if (path.startsWith("/sounds/")) return real(`.${path}`);
    const body = JSON.parse(options.body || "{}");
    if (streams[path]) {
      const run = streams[path](body), encoder = new TextEncoder();
      return new Response(
        new ReadableStream({
          async pull(out) {
            const { value, done } = await run.next();
            if (done || options.signal?.aborted) out.close();
            else out.enqueue(encoder.encode(`${JSON.stringify(value)}\n`));
          },
        }),
      );
    }
    try {
      return json(post[path](body));
    } catch (error) {
      return json({ error: error.message }, 409);
    }
  };
})();
