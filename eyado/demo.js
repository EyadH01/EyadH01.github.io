// The demo runs the real page in the browser. This file stands in for the local server and answers with sample data.
(() => {
  const minute = 60000, clock = (ago = 0) => new Date(Date.now() - ago * minute).toTimeString().slice(0, 5);
  const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
  const pulls = [
    { id: "p1", url: "https://github.com/pulls", reason: "review", repo: "payments-api", number: 128, title: "Release the hold when a payment fails", author: "sara", updated: "" },
    { id: "p2", url: "https://github.com/pulls?q=mine", reason: "mine", repo: "orders-api", number: 214, title: "Return the reason with a failed order", author: "eyad", updated: "" }];
  const containers = [["orders-api-web-1", "Up 3 hours", "running"], ["payments-api-web-1", "Up 3 hours", "running"], ["platform-postgres-1", "Up 3 hours (healthy)", "running"], ["platform-redis-1", "Up 3 hours", "running"], ["ocr-worker-1", "Restarting (1) 20 seconds ago", "failing"]].map(([name, status, state]) => ({ name, status, state }));
  const pods = [["ocr-worker-6b8f9-x2x7p", "CrashLoopBackOff, 7 restarts", "failing"], ["orders-api-7d9c5-kq2lm", "Running, 0 restarts", "running"], ["payments-api-5f6d8-v9wnt", "Running, 0 restarts", "running"], ["web-app-66c4b-8hhzd", "Running, 1 restarts", "running"]].map(([name, status, state]) => ({ name, status, state }));
  const logs = (name) => Array.from({ length: 26 }, (_, i) => `${clock(26 - i)}:12 level=${name.includes("ocr") && i % 6 === 5 ? "error msg=\"Traceback: cannot open the queue connection\"" : "info msg=\"request finished\" status=200"} service=${name.split("-").slice(0, 2).join("-")} request_id=${(4096 + i * 77).toString(16)}`).join("\n");
  const today = { checked: clock(6), problems: [], daily: { day: new Date().toDateString(), count: 3, text: "### orders-api\n- 10:12 Return the reason with a failed order `4ad05e2`\n- 11:40 Test the expired order path `9c1be07`\n\n### eyado-agent\n- 13:05 Score a review comment before posting it `e81f3aa`" }, items: [
    { id: "a", kind: "review", title: "Review payments-api #128", detail: "sara: Release the hold when a payment fails", url: pulls[0].url }, { id: "b", kind: "task", title: "Add a filter to the orders list", detail: "Waiting for your approval" },
    { id: "c", kind: "draft", title: "QA: Release notes for today", detail: "Asks which fixes are on staging" }, { id: "pod ocr", kind: "server", title: "staging: ocr-worker", detail: "CrashLoopBackOff, 7 restarts" }, { id: "g", kind: "git", repo: "orders-api", title: "Push orders-api", detail: "fix/order-reason: 2 not pushed, 0 files changed" }] };
  const report = "# Checkout is slow, 14:20\n\nCause: the balance query reads the whole ledger for every request.\n\nProof\n  14:18:02 orders-api   slow_query ms=4120 table=ledger_entries\n  14:18:04 payments-api request_id=9f21 waited=4.1s\n\nWhere: payments-api/app/domain/part4.py, line 88\n\nNow: add the index on (account_id, created_at). Nothing was changed on the server.";

  // Real BM25 search over a few sample pages, in the browser. No model is called.
  const PAGES = { "orders.md": ["An order becomes paid only after the payment service confirms the callback. Until then its status is pending.", "A failed order keeps the reason in failure_reason, and the API returns it with the status."],
    "payments.md": ["A hold reserves credits before the payment. A capture turns the hold into a charge, and a failed payment releases the hold.", "Every payment request carries an idempotency key, so a retry never charges twice."],
    "deploy.md": ["Staging deploys from the staging branch with Kustomize. Production needs an approved pull request.", "Database migrations run in a job before the new pods start."], "agents.md": ["A coding agent works in its own git worktree and asks before it pushes.", "Reading is free. Every change shows a card with exactly what will happen."] };
  const words = (text) => text.toLowerCase().match(/[\p{L}\p{N}_]+/gu) || [];
  function search(question, most) {
    const all = Object.entries(PAGES).flatMap(([file, parts]) => parts.map((text, i) => ({ file, line: i * 3 + 1, last: i * 3 + 2, text, bag: words(text) }))), mean = all.reduce((sum, p) => sum + p.bag.length, 0) / all.length;
    const scored = all.map((p) => ({ ...p, raw: [...new Set(words(question))].reduce((sum, word) => { const tf = p.bag.filter((w) => w === word).length, df = all.filter((q) => q.bag.includes(word)).length; return tf ? sum + Math.log(1 + (all.length - df + 0.5) / (df + 0.5)) * tf * 2.2 / (tf + 1.2 * (0.25 + 0.75 * p.bag.length / mean)) : sum; }, 0) })).filter((p) => p.raw > 0).sort((a, b) => b.raw - a.raw).slice(0, most);
    return scored.map(({ bag, raw, ...p }) => ({ ...p, path: `~/docs/${p.file}`, score: raw / scored[0].raw }));
  }

  const jobs = new Map();
  const STEPS = [[700, { kind: "does", text: "Read CLAUDE.md", detail: "" }], [900, { kind: "does", text: "Search status filter", detail: "" }], [900, { kind: "does", text: "Read app/orders.py", detail: "" }],
    [1100, { kind: "does", text: "Make a worktree", detail: "git worktree add ../orders-api-filter -b feature/order-status-filter origin/main" }], [1300, { kind: "does", text: "Change app/orders.py", detail: "" }], [1000, { kind: "does", text: "Write tests/test_status_filter.py", detail: "" }],
    [1500, { kind: "does", text: "Run the tests", detail: "pytest tests/test_status_filter.py -q" }], [800, { kind: "refused", text: "Push only the task's own branch, never a protected one.", detail: "git push origin main" }], [900, { kind: "asks", title: "Push the branch", detail: "git push -u origin feature/order-status-filter", lasting: "" }]];
  const END = "## The filter is ready\n\n- `GET /orders?status=failed` now filters by status, and an unknown status returns `422`.\n- The branch is `feature/order-status-filter`.\n\nThis is a scripted run. On a laptop, a real Claude Code session does the work.";
  function newJob(title, folder, writes, prompt) {
    const job = { id: String(jobs.size + 1), title: title.replace(/^[#\s]+/, "").slice(0, 90), folder, writes, model: "opus", free: false, state: "working", log: [], open: [], waiting: null };
    const add = (entry) => job.log.push({ at: clock(), ...entry });
    jobs.set(job.id, job);
    add({ kind: "you", text: prompt });
    (async () => {
      for (const [pause, entry] of writes ? STEPS.slice(0, 3) : STEPS) {
        await wait(pause);
        if (job.state === "stopped") return;
        if (entry.kind !== "asks") { add(entry); continue; }
        job.open = ["push"]; job.state = "waiting"; add({ ...entry, id: "push" });
        const answer = await new Promise((done) => { job.waiting = done; });
        job.open = []; job.state = "working"; add({ kind: "asked", id: "push", answer: answer === "no" ? "deny" : "allow" });
      }
      await wait(900);
      if (job.state === "stopped") return;
      add({ kind: "says", text: writes ? `# ${job.title}\n\n## Goal\nLet the orders list be filtered by status.\n\n## What exists now\n- \`app/orders.py\` returns every order of the tenant.\n- \`app/services/part3.py\` already filters by date. Follow the same pattern.\n\n## Scope\n- Add one optional query parameter, \`status\`.\n- Keep the response shape and the default order as they are.\n\n## Tests\n- Every status, an unknown status, no status, and two tenants.\n- The number of queries stays the same.\n\n## Before handing over\n- Run the tests, merge the base branch, and read the full diff.\n- Report the endpoint, the files changed and why, and what is still open.` : END });
      job.state = "answered";
    })();
    return job;
  }
  newJob("Add a filter to the orders list", "~/projects/platform", false, "Add a status filter to the orders list, with tests.");

  const learned = ["Show the SQL first, then explain it", "Keep code changes small and additive"];
  const labState = { running: true, installed: true, claude: [], models: [{ name: "demo-search", embeds: false }], folders: [{ name: "Sample documents", path: "~/docs" }],
    options: { model: "demo-search", system: "Answer only from the documents.", temperature: 0.3, top_p: 0.9, top_k_words: 40, repeat_penalty: 1.1, max_tokens: 1024, context: 8192, seed: 0, think: false, rag: true, folder: "~/docs", method: "bm25", embedder: "", size: 1200, overlap: 200, passages: 3, least: 0, only: true } };
  const LOCAL = "This runs on the installed version. The demo has no access to a computer.";
  const refuse = (message = LOCAL) => { throw new Error(message); };
  const SITES = { GitHub: "https://github.com/EyadH01", Portfolio: "https://eyadh01.github.io/", LinkedIn: "https://www.linkedin.com/in/eyad-harb-a22153298" };
  const AI = { "Hugging Face": "https://huggingface.co/", LangChain: "https://python.langchain.com/", Ollama: "https://ollama.com/library", Papers: "https://arxiv.org/list/cs.CL/recent" };
  const list = (sites) => Object.entries(sites).map(([name, url]) => ({ name, url }));
  const work = {
    today: () => today, network: () => ({ sites: list(SITES), services: containers, ai: list(AI), apps: [{ id: "code", name: "VS Code" }, { id: "chrome", name: "Chrome" }, { id: "postman", name: "Postman" }] }),
    containers: () => containers, "container-logs": ({ name }) => logs(name), pods: () => pods, "pod-logs": ({ name }) => logs(name), pulls: () => pulls,
    pull: ({ url }) => { const pull = pulls.find((p) => p.url === url); return `${pull.title}\n\n${pull.author}: fix/release-hold into main\nReview: none yet\nMerge: mergeable\nChecks: 6 success\nChanges: +84 -12 in 4 files\n\n  app/domain/part2.py  +31 -9\n  app/ledger.py  +6 -3\n  tests/part4.py  +47 -0`; },
    reports: () => [{ name: "2026-12-21 checkout", state: "running", status: "Report" }], report: () => report, "check-now": () => "Checking your work", apps: () => [],
    "open-site": ({ name }) => { window.open(SITES[name] || AI[name], "_blank", "noopener"); return `Opening ${name}`; }, "open-link": ({ url }) => { window.open(url, "_blank", "noopener"); return "Opening"; },
  };
  const job = (body) => {
    if (body.do === "start") { if (!body.prompt?.trim()) refuse("Paste the prompt first"); return { id: newJob(body.prompt.trim().split("\n")[0], "~/projects/platform", body.writes, body.prompt).id }; }
    if (body.do === "list") return { jobs: [...jobs.values()].reverse().map(({ log, open, waiting, ...facts }) => facts), projects: ["platform", "eyado-agent", "abilityhire"].map((name) => ({ name, path: `~/projects/${name}` })) };
    const one = jobs.get(body.id) || refuse("That task is gone");
    if (body.do === "read") return { state: one.state, log: one.log.slice(body.since || 0), next: one.log.length, open: one.open };
    if (body.do === "permit") one.waiting?.(body.answer);
    if (body.do === "stop") { one.state = "stopped"; one.log.push({ kind: "trouble", at: clock(), text: "You stopped it. Write something to go on from here." }); }
    if (body.do === "remove") { one.state = "stopped"; jobs.delete(body.id); }
    if (body.do === "tell") { one.log.push({ kind: "you", at: clock(), text: body.text }, { kind: "says", at: clock(), text: "This is a scripted run, so I can only follow one path here. The installed version answers with a real Claude Code session." }); one.state = "answered"; }
    return { done: true };
  };
  const post = {
    "/work": (body) => ({ result: (work[body.do] || refuse)(body) }), "/jobs": (body) => ({ result: job(body) }), "/action": () => refuse(), "/stop": () => ({ done: "Stopped" }), "/finish": () => refuse(),
    "/prepare": () => refuse(), "/permit": () => ({ done: { chosen: [{ rule: "Bash(npm run test:*)", words: "npm run test" }], mode: "default", claude: [{ words: "pytest", project: "~/projects/platform" }] } }),
    "/learning": (body) => { if (body.do === "add") learned.unshift(body.note); if (body.do === "remove") learned.splice(learned.indexOf(body.note), 1); return { result: { notes: learned, guide: "", learned: "", daily: true, running: false, said: "" } }; },
    "/lab": (body) => (body.do === "open" ? refuse() : { result: labState }),
  };
  const ABOUT = { ar: "أنا **Eyado**، وهاي نسخة تجريبية ببيانات مثال.\n\n- افتح **Network** وشوف الشبكة وهي تتدرّب قدامك\n- افتح **Tasks** وشوف agent يشتغل ويستنى موافقتك قبل الـ push\n- افتح **AI lab** وبعدها **LLM and RAG** واسأل المستندات\n\nعلى اللابتوب بيجاوب Claude وبيوصل للكود والسيرفرات.",
    en: "I am **Eyado**, and this is a demo with sample data.\n\n- Open **Network** and watch a small network train\n- Open **Tasks** and see an agent work, then wait for approval before it pushes\n- Open **AI lab**, then **LLM and RAG**, and ask the documents\n\nOn a laptop, Claude answers here, with access to the code and the servers." };
  async function* say(text) { for (const part of text.match(/\S+\s*/g)) { await wait(28); yield part; } }
  const streams = {
    async *"/ask"({ text }) { let sent = ""; for await (const part of say(ABOUT[/[\u0600-\u06FF]/.test(text) ? "ar" : "en"])) yield { text: sent += part }; yield { done: sent }; },
    async *"/lab-ask"({ question, options }) {
      yield { step: "chunks" }; await wait(250); yield { step: "chunks", said: "4 files, 8 passages", took: 0.2 };
      const found = options.rag ? search(question, options.passages) : [];
      yield { step: "search" }; await wait(300); yield { step: "search", said: `${found.length} chosen`, took: 0.1 }; yield { passages: found };
      const prompt = `Answer only from these passages.\n\n${found.map((p, i) => `[${i + 1}] ${p.file}\n${p.text}`).join("\n\n")}\n\nQuestion: ${question}`;
      yield { step: "prompt", said: `about ${Math.ceil(prompt.length / 4)} tokens`, took: 0, prompt }; yield { step: "answer" };
      for await (const part of say(found.length ? `${found[0].text} [1]\n\nThe search is real and runs in your browser. The demo calls no model, so it shows the best passage instead of a written answer.` : "No passage matches. Try: when does an order become paid?")) yield { text: part };
      yield { step: "answer", said: "best passage", took: 0.6 };
    },
    async *"/lab-download"() { yield { error: LOCAL }; },
  };
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  const real = window.fetch.bind(window);
  window.fetch = async (path, options = {}) => {
    if (typeof path !== "string" || !path.startsWith("/")) return real(path, options);
    if (path === "/token") return json({ token: "demo", started: "demo", actions: ["terminal", "stack", "cluster", "n8n", "grafana", "incident", "lab", "f1", "notebook", "drafts"] });
    if (path === "/status") return json({ load: 18, memory: 46, running: 4, containers: 5, unhealthy: ["ocr-worker-1"], n8n: true, weather: null, started: "demo" });
    if (path === "/gmail") return json({ gmail: true });
    if (path === "/map") return real("./demo-map.json");
    const body = JSON.parse(options.body || "{}");
    if (streams[path]) {
      const run = streams[path](body), encoder = new TextEncoder();
      return new Response(new ReadableStream({ async pull(out) { const { value, done } = await run.next(); if (done || options.signal?.aborted) out.close(); else out.enqueue(encoder.encode(`${JSON.stringify(value)}\n`)); } }));
    }
    try { return json(post[path](body)); } catch (error) { return json({ error: error.message }, 409); }
  };
})();
