// Tasks: paste a prompt, choose the project, and an agent carries it through. Everything it does is listed here, and he answers it here.
const STATES = { working: "Working", waiting: "Waiting for your approval", answered: "Your turn", stopped: "Stopped", failed: "Stopped early" };
const DRAFT = "eyado-task", CHOICES = "eyado-task-choices";
const kept = (key) => { try { return localStorage.getItem(key) || ""; } catch { return ""; } };
const keep = (key, value) => { try { localStorage.setItem(key, value); } catch { /* it lasts until the page closes */ } };

export function setupTasks({ element, post, toast, markdown, copyButton }) {
  const send = async (facts) => (await post("/jobs", facts)).result;
  const button = (text, className, act) => { const made = element("button", text, className); made.type = "button"; made.addEventListener("click", act); return made; };
  const auto = (node) => Object.assign(node, { dir: "auto" });
  let chosen = "";

  function open(body, text = "") {
    const names = element("div", "", "list"), detail = element("div", "", "detail task");
    let projects = [], jobs = [], next = 0, shown = "", timer = 0, alive = true, view = null;
    body.append(names, detail);
    if (text) { keep(DRAFT, text); chosen = ""; }

    function showNames() {
      const add = button("New task", "new", () => choose(""));
      add.setAttribute("aria-pressed", !chosen);
      names.replaceChildren(add, ...jobs.map((job) => {
        const look = { waiting: "asking", answered: "asking", failed: "failing", stopped: "stopped" }[job.state] || "";
        const line = button("", look, () => choose(job.id));
        line.append(auto(element("span", job.title)), element("small", `${STATES[job.state]}, ${job.folder.replace("~/projects/", "")}`));
        line.setAttribute("aria-pressed", job.id === chosen);
        return line;
      }));
    }

    function choose(id) {
      chosen = id;
      [next, shown, view] = [0, "", null];
      showNames();
      if (id) { showJob(); refresh(); } else showForm();
    }

    function showForm() {
      const before = JSON.parse(kept(CHOICES) || "{}"), form = element("div", "", "task-form"), prompt = auto(document.createElement("textarea"));
      const folder = document.createElement("select"), model = document.createElement("select"), free = Object.assign(document.createElement("input"), { type: "checkbox", checked: before.free === true });
      const labelled = (words, input) => { const label = element("label", ""); label.append(element("span", words), input); return label; };
      Object.assign(prompt, { value: kept(DRAFT), placeholder: "Paste a full prompt and start it, or write your idea in a line and let Eyado write the prompt" });
      prompt.setAttribute("aria-label", "Prompt");
      prompt.addEventListener("input", () => keep(DRAFT, prompt.value));
      folder.append(...projects.map(({ name, path }) => new Option(name, path, false, path === before.folder)));
      model.append(...[["opus", "Opus, for real work"], ["sonnet", "Sonnet, faster and lighter"]].map(([value, words]) => new Option(words, value, false, value === before.model)));
      const launch = async (writes) => {
        const choices = { folder: folder.value, model: model.value, free: free.checked };
        keep(CHOICES, JSON.stringify(choices));
        start.disabled = write.disabled = true;
        try {
          const { id } = await send({ do: "start", prompt: prompt.value, writes, ...choices });
          keep(DRAFT, "");
          jobs = (await send({ do: "list" })).jobs;
          choose(id);
        } catch (error) { toast(error.message); start.disabled = write.disabled = false; }
      };
      const start = button("Start task", "main", () => launch(false)), write = button("Write the prompt for me", "plain", () => launch(true)), starts = element("div", "", "starts");
      starts.append(start, write);
      const tick = element("label", "", "tick"), row = element("div", "", "task-choices");
      tick.append(free, element("span", "Edit files and run commands in this project without asking"));
      row.append(labelled("Project", folder), labelled("Model", model));
      form.append(prompt, row, tick, element("p", "It still asks before a push, a pull request, deleting, Docker, and anything outside the project. It never touches platform-compose, never merges, and only reads the cluster.", "hint"), starts);
      detail.replaceChildren(form);
      prompt.focus();
    }

    function showJob() {
      const job = jobs.find(({ id }) => id === chosen), bar = element("div", "", "tools"), log = element("div", "", "log"), reply = element("form", "", "reply"), input = auto(document.createElement("textarea"));
      const state = element("span", "", "state"), stop = button("Stop", "plain", () => send({ do: "stop", id: chosen }).then(refresh, (error) => toast(error.message)));
      const remove = button("Remove", "plain", () => {
        if (remove.textContent === "Remove") { remove.textContent = "Remove from this list?"; return; }
        send({ do: "remove", id: chosen }).then(() => { jobs = jobs.filter(({ id }) => id !== chosen); choose(""); }, (error) => toast(error.message));
      });
      Object.assign(input, { rows: 2, placeholder: "Write to the agent" });
      input.setAttribute("aria-label", "Write to the agent");
      const go = Object.assign(element("button", "Send", "main"), { type: "submit" });
      reply.append(input, go);
      reply.addEventListener("submit", async (event) => {
        event.preventDefault();
        const words = input.value.trim();
        if (!words) return;
        input.value = "";
        try { await send({ do: "tell", id: chosen, text: words }); await refresh(); log.scrollTop = log.scrollHeight; } catch (error) { input.value = words; toast(error.message); }
      });
      input.addEventListener("keydown", (event) => { if (event.key === "Enter" && !event.shiftKey && !event.isComposing) { event.preventDefault(); reply.requestSubmit(); } });
      bar.append(auto(element("b", job?.title || "")), state, stop, remove);
      const ready = element("div", "", "ready");
      ready.hidden = true;
      ready.append(element("span", "The prompt is ready. Read it, then run it."), button("Run it", "main", () => runPrompt(job)), button("Edit first", "plain", () => { keep(DRAFT, view.said); choose(""); }));
      detail.replaceChildren(bar, log, ready, reply);
      view = { log, ready, said: "", writes: job?.writes, state, stop, input, go, cards: new Map() };
    }

    async function runPrompt(job) {
      const { model = job.model, free = false } = JSON.parse(kept(CHOICES) || "{}"), project = projects.find(({ name }) => `~/projects/${name}` === job.folder);
      try {
        const { id } = await send({ do: "start", prompt: view.said, folder: project?.path, model, free });
        jobs = (await send({ do: "list" })).jobs;
        choose(id);
      } catch (error) { toast(error.message); }
    }

    function card({ id, title, detail: text, lasting }, open) {
      const made = element("section", "", "permit"), row = element("div", "", "row"), pre = element("pre", "");
      pre.append(...text.split("\n").map((line) => element("span", `${line}\n`, /^\+ /.test(line) ? "added" : /^- /.test(line) ? "removed" : "")));
      const settle = (said) => { made.classList.add("settled"); row.replaceChildren(element("span", said)); pre.remove(); };
      const answer = (words, value, look) => button(words, look, () => { settle(value === "no" ? "You said no" : "Allowed"); send({ do: "permit", id: chosen, permit: id, answer: value }).catch((error) => toast(error.message)); });
      row.append(answer("Allow", "yes", "main"), ...(lasting ? [answer(`Always allow ${lasting}`, "always", "plain")] : []), answer("No", "no", "plain"));
      made.append(auto(element("h3", title)), ...(text ? [pre] : []), row);
      view.cards.set(id, settle);
      if (!open) settle("Not answered");
      return made;
    }

    function line(entry, open) {
      if (entry.kind === "you") return auto(element("p", entry.text, "question"));
      if (entry.kind === "says") { const box = element("div", "", "answer"); box.append(markdown(entry.text)); if (entry.text.length > 400) box.append(copyButton(entry.text, "Copy answer")); return box; }
      if (entry.kind === "asks") return card(entry, open);
      if (entry.kind === "trouble") return element("p", entry.text, "trouble");
      const step = document.createElement(entry.detail ? "details" : "p");
      step.className = entry.kind === "refused" ? "step refused" : "step";
      if (!entry.detail) { step.textContent = entry.text; return step; }
      step.append(element("summary", entry.kind === "refused" ? `Not allowed: ${entry.text}` : entry.text), element("pre", entry.detail));
      step.open = entry.text === "Plan";
      return step;
    }

    async function refresh() {
      clearTimeout(timer);
      const id = chosen;
      try {
        const listed = await send({ do: "list", projects: !projects.length });
        if (!alive) return;
        const seen = JSON.stringify([listed.jobs, chosen]);
        jobs = listed.jobs;
        if (listed.projects) { projects = listed.projects; if (!chosen) showForm(); }
        if (seen !== shown) { shown = seen; showNames(); }
        if (id && view && id === chosen) {
          const now = await send({ do: "read", id, since: next });
          if (!alive || id !== chosen || !view) return;
          const { log } = view, atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
          if (now.next < next) { next = 0; log.replaceChildren(); } else {
            for (const entry of now.log) {
              if (entry.kind === "says") view.said = entry.text;
              if (entry.kind === "asked") view.cards.get(entry.id)?.(entry.answer === "allow" ? "Allowed" : "You said no"); else log.append(line(entry, now.open.includes(entry.id)));
            }
            next = now.next;
          }
          if (atEnd && now.log.length) log.scrollTop = log.scrollHeight;
          const busy = now.state === "working" || now.state === "waiting";
          view.state.textContent = STATES[now.state];
          view.state.dataset.state = now.state;
          view.stop.hidden = !busy;
          view.ready.hidden = !(view.writes && now.state === "answered" && view.said.length > 600);
          view.go.disabled = now.state === "waiting";
        }
      } catch (error) { if (alive && view) view.state.textContent = error.message; }
      clearTimeout(timer);
      if (alive) timer = setTimeout(refresh, 1500);
    }

    showNames();
    if (chosen) send({ do: "list" }).then((listed) => { jobs = listed.jobs; choose(jobs.some(({ id }) => id === chosen) ? chosen : ""); refresh(); }, (error) => toast(error.message)); else refresh();
    return () => { alive = false; clearTimeout(timer); };
  }
  return { open };
}
