import { pictureOf } from "./eyes.js";
import { language } from "./words.js";
// Tasks: paste a prompt, choose the project, and an agent carries it through. Everything it does is listed here, and he answers it here.
const STATES = {
  working: "Working",
  waiting: "Waiting for your approval",
  answered: "Your turn",
  stopped: "Stopped",
  failed: "Stopped early",
};
const IDEA = "eyado-idea",
  DRAFT = "eyado-task",
  CHOICES = "eyado-task-choices-2";
const STUDIO = "studio";
const kept = (key) => {
  try {
    return localStorage.getItem(key) || "";
  } catch {
    return "";
  }
};
const keep = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* it lasts until the page closes */
  }
};

// The studio: a department for every kind of project, in Arabic and English.
function studioForm({ element, button, send, toast, sections, started }) {
  const made = element("div", "", "studio"),
    cards = element("div", "", "sections"),
    wish = Object.assign(document.createElement("textarea"), {
      dir: "auto",
      rows: 4,
      value: kept(IDEA),
      placeholder: "Say what you want to build, and for whom",
    }),
    name = Object.assign(document.createElement("input"), { placeholder: "project-name", dir: "ltr", maxLength: 40 });
  let picked = "";
  wish.setAttribute("aria-label", "What to build");
  wish.addEventListener("input", () => keep(IDEA, wish.value));
  const all = sections.map(({ id, en, about, learned }) => {
    const card = button("", "", () => {
      picked = picked === id ? "" : id;
      all.forEach((other) => other.setAttribute("aria-pressed", other.dataset.id === picked));
      wish.focus();
    });
    card.dataset.id = id;
    card.setAttribute("aria-pressed", false);
    card.append(element("b", en), element("small", learned ? `${about}. Learned: ${learned}` : about));
    return card;
  });
  const go = button("Build it", "main", async () => {
    go.disabled = true;
    try {
      const { id } = await send({
        do: "studio",
        language: language(),
        section: picked,
        prompt: wish.value,
        name: name.value,
      });
      keep(IDEA, "");
      await started(id);
    } catch (error) {
      toast(error.message);
      go.disabled = false;
    }
  });
  const label = element("label", ""),
    row = element("div", "", "starts");
  label.append(element("span", "Project name in English"), name);
  row.append(label, go);
  cards.append(...all);
  made.append(
    wish,
    row,
    cards,
    element(
      "p",
      "Without a department, Eyado chooses one. The code opens in VS Code, and GitHub comes after you have seen the result.",
      "hint",
    ),
  );
  return made;
}

export function setupTasks({ element, post, toast, markdown, copyButton }) {
  const send = async (facts) => (await post("/jobs", facts)).result;
  const button = (text, className, act) => {
    const made = element("button", text, className);
    made.type = "button";
    made.addEventListener("click", act);
    return made;
  };
  const auto = (node) => Object.assign(node, { dir: "auto" });
  let chosen = "";

  // Pictures he pastes under a text box, up to four, sent with the text.
  function pasteInto(input) {
    const shown = element("div", "", "pasted"),
      pictures = [];
    const draw = () =>
      shown.replaceChildren(
        ...pictures.map((picture, i) => {
          const made = button("", "", () => {
            pictures.splice(i, 1);
            draw();
          });
          made.title = "Remove the picture";
          made.append(Object.assign(document.createElement("img"), { src: picture, alt: "Pasted picture" }));
          return made;
        }),
      );
    input.addEventListener("paste", async (event) => {
      const files = [...event.clipboardData.files]
        .filter((file) => file.type.startsWith("image/"))
        .slice(0, 4 - pictures.length);
      if (!files.length) return;
      event.preventDefault();
      for (const file of files) {
        const image = await createImageBitmap(file);
        pictures.push(pictureOf(image, image.width, image.height));
      }
      draw();
    });
    return {
      shown,
      take: () => {
        const taken = pictures.splice(0);
        draw();
        return taken;
      },
      back: (taken) => {
        pictures.push(...taken);
        draw();
      },
    };
  }

  function open(body, text = "") {
    const names = element("div", "", "list"),
      detail = element("div", "", "detail task");
    let projects = [],
      jobs = [],
      sections = null,
      listedAt = 0,
      busyNow = false,
      next = 0,
      shown = "",
      timer = 0,
      alive = true,
      view = null;
    body.append(names, detail);
    if (text) {
      keep(DRAFT, text);
      chosen = "";
    }

    function showNames() {
      const add = button("New task", "new", () => choose(""));
      add.setAttribute("aria-pressed", !chosen);
      const build = button("", "new", () => choose(STUDIO));
      build.append(element("span", "Studio"), element("small", "Build any idea"));
      build.setAttribute("aria-pressed", chosen === STUDIO);
      names.replaceChildren(
        build,
        add,
        ...jobs.map((job) => {
          const look =
            { waiting: "asking", answered: "asking", failed: "failing", stopped: "stopped" }[job.state] || "";
          const line = button("", look, () => choose(job.id));
          line.append(
            auto(element("span", job.title)),
            element("small", `${STATES[job.state]}, ${job.folder.replace("~/projects/", "")}`),
          );
          line.setAttribute("aria-pressed", job.id === chosen);
          return line;
        }),
      );
    }

    function choose(id) {
      chosen = id;
      [next, shown, view] = [0, "", null];
      showNames();
      if (id === STUDIO) showStudio();
      else if (id) {
        showJob();
        refresh();
      } else showForm();
    }

    async function showStudio() {
      try {
        sections ||= (await send({ do: "sections" })).sections;
        if (chosen !== STUDIO) return;
        detail.replaceChildren(
          studioForm({
            element,
            button,
            send,
            toast,
            sections,
            started: async (id) => {
              sections = null;
              jobs = (await send({ do: "list" })).jobs;
              choose(id);
            },
          }),
        );
      } catch (error) {
        toast(error.message);
      }
    }

    function showForm() {
      const before = JSON.parse(kept(CHOICES) || "{}"),
        form = element("div", "", "task-form"),
        prompt = auto(document.createElement("textarea"));
      const folder = document.createElement("select"),
        model = document.createElement("select"),
        free = Object.assign(document.createElement("input"), { type: "checkbox", checked: before.free !== false }),
        effort = document.createElement("select"),
        pasted = pasteInto(prompt);
      const labelled = (words, input) => {
        const label = element("label", "");
        label.append(element("span", words), input);
        return label;
      };
      Object.assign(prompt, {
        value: kept(DRAFT),
        placeholder:
          "Paste a full prompt and start it, or write your idea in a line and let Eyado write the prompt. Pictures can be pasted too",
      });
      prompt.setAttribute("aria-label", "Prompt");
      prompt.addEventListener("input", () => keep(DRAFT, prompt.value));
      folder.append(...projects.map(({ name, path }) => new Option(name, path, false, path === before.folder)));
      model.append(
        ...[
          ["usual", "The same as in my terminal"],
          ["opus", "Opus, the strongest"],
          ["sonnet", "Sonnet, faster"],
        ].map(([value, words]) => new Option(words, value, false, value === before.model)),
      );
      effort.append(
        ...[
          ["usual", "Usual"],
          ["low", "Quick, for small changes"],
          ["high", "Careful"],
          ["max", "Deepest, slow"],
        ].map(([value, words]) => new Option(words, value, false, value === before.effort)),
      );
      const launch = async (writes) => {
        const choices = { folder: folder.value, model: model.value, effort: effort.value, free: free.checked },
          pictures = pasted.take();
        keep(CHOICES, JSON.stringify(choices));
        start.disabled = write.disabled = true;
        try {
          const { id } = await send({
            do: "start",
            language: language(),
            prompt: prompt.value,
            writes,
            pictures,
            ...choices,
          });
          keep(DRAFT, "");
          jobs = (await send({ do: "list" })).jobs;
          choose(id);
        } catch (error) {
          pasted.back(pictures);
          toast(error.message);
          start.disabled = write.disabled = false;
        }
      };
      const start = button("Start task", "main", () => launch(false)),
        write = button("Write the prompt for me", "plain", () => launch(true)),
        starts = element("div", "", "starts");
      starts.append(start, write);
      const tick = element("label", "", "tick"),
        row = element("div", "", "task-choices");
      tick.append(
        free,
        element("span", "Work without stopping: change files, run commands and run tests in this project"),
      );
      row.append(labelled("Project", folder), labelled("Model", model), labelled("Thinking", effort));
      form.append(
        prompt,
        pasted.shown,
        row,
        tick,
        element(
          "p",
          "It still asks before a push, a pull request, deleting, other Docker commands, and anything outside the project. It never touches platform-compose, never merges, and only reads the cluster.",
          "hint",
        ),
        starts,
      );
      detail.replaceChildren(form);
      prompt.focus();
    }

    function showJob() {
      const job = jobs.find(({ id }) => id === chosen),
        bar = element("div", "", "tools"),
        log = element("div", "", "log"),
        reply = element("form", "", "reply"),
        input = auto(document.createElement("textarea")),
        pasted = pasteInto(input),
        live = auto(element("div", "", "answer live")),
        now = element("p", "", "now");
      const state = element("span", "", "state"),
        stop = button("Stop", "plain", () =>
          send({ do: "stop", id: chosen }).then(refresh, (error) => toast(error.message)),
        );
      const remove = button("Remove", "plain", () => {
        if (!remove.dataset.sure) {
          remove.dataset.sure = "yes";
          remove.textContent = "Remove from this list?";
          return;
        }
        send({ do: "remove", id: chosen }).then(
          () => {
            jobs = jobs.filter(({ id }) => id !== chosen);
            choose("");
          },
          (error) => toast(error.message),
        );
      });
      Object.assign(input, { rows: 2, placeholder: "Write to the agent" });
      input.setAttribute("aria-label", "Write to the agent");
      const go = Object.assign(element("button", "Send", "main"), { type: "submit" });
      reply.append(input, go);
      reply.addEventListener("submit", async (event) => {
        event.preventDefault();
        const words = input.value.trim();
        if (!words) return;
        const pictures = pasted.take();
        input.value = "";
        try {
          await send({ do: "tell", id: chosen, text: words, pictures });
          await refresh();
          log.scrollTop = log.scrollHeight;
        } catch (error) {
          input.value = words;
          pasted.back(pictures);
          toast(error.message);
        }
      });
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
          event.preventDefault();
          reply.requestSubmit();
        }
      });
      bar.append(auto(element("b", job?.title || "")), state, stop, remove);
      const ready = element("div", "", "ready");
      ready.hidden = true;
      ready.append(
        element("span", "The prompt is ready. Read it, then run it."),
        button("Run it", "main", () => runPrompt(job)),
        button("Edit first", "plain", () => {
          keep(DRAFT, view.said);
          choose("");
        }),
      );
      const after = element("div", "", "ready after"),
        ask = (what) => send({ do: what, id: chosen });
      after.hidden = true;
      after.append(
        element("span", "See the result, then publish it"),
        button("Run", "main", () => ask("run").catch((error) => toast(error.message))),
        button("VS Code", "plain", () => ask("code").catch((error) => toast(error.message))),
        button("Antigravity", "plain", () => ask("antigravity").catch((error) => toast(error.message))),
        button("GitHub (private)", "plain", async () => {
          try {
            const { id } = await ask("publish");
            jobs = (await send({ do: "list" })).jobs;
            choose(id);
          } catch (error) {
            toast(error.message);
          }
        }),
      );
      detail.replaceChildren(bar, log, ready, after, pasted.shown, reply);
      log.append(live, now);
      view = {
        log,
        live,
        now,
        wrote: "",
        steps: new Map(),
        ready,
        said: "",
        writes: job?.writes,
        after,
        studio: job?.studio,
        state,
        stop,
        input,
        go,
        cards: new Map(),
      };
    }

    async function runPrompt(job) {
      const { model = job.model, effort, free = true } = JSON.parse(kept(CHOICES) || "{}"),
        project = projects.find(({ name }) => `~/projects/${name}` === job.folder);
      try {
        const { id } = await send({
          do: "start",
          language: language(),
          prompt: view.said,
          folder: project?.path,
          model,
          effort,
          free,
        });
        jobs = (await send({ do: "list" })).jobs;
        choose(id);
      } catch (error) {
        toast(error.message);
      }
    }

    function card({ id, title, detail: text, lasting }, open) {
      const made = element("section", "", "permit"),
        row = element("div", "", "row"),
        pre = element("pre", "");
      pre.append(
        ...text
          .split("\n")
          .map((line) => element("span", `${line}\n`, /^\+ /.test(line) ? "added" : /^- /.test(line) ? "removed" : "")),
      );
      const settle = (said) => {
        made.classList.add("settled");
        row.replaceChildren(element("span", said));
        pre.remove();
      };
      const answer = (words, value, look) =>
        button(words, look, () => {
          settle(value === "no" ? "You said no" : "Allowed");
          send({ do: "permit", id: chosen, permit: id, answer: value }).catch((error) => toast(error.message));
        });
      row.append(
        answer("Allow", "yes", "main"),
        ...(lasting ? [answer(`Always allow ${lasting}`, "always", "plain")] : []),
        answer("No", "no", "plain"),
      );
      made.append(auto(element("h3", title)), ...(text ? [pre] : []), row);
      view.cards.set(id, settle);
      if (!open) settle("Not answered");
      return made;
    }

    // Claude asks him something, with choices or in his own words.
    function questionCard({ id, questions }, open) {
      const made = element("section", "", "permit"),
        picked = new Map(),
        row = element("div", "", "row");
      const settle = (said) => {
        made.classList.add("settled");
        made.replaceChildren(auto(element("h3", questions.map((one) => one.question).join(" "))));
        if (said) made.append(auto(element("span", said)));
      };
      const answer = () => {
        if (questions.some((one) => !picked.get(one.question)?.length)) return toast("Choose an answer, or write one");
        const answers = Object.fromEntries(questions.map((one) => [one.question, picked.get(one.question).join(", ")]));
        settle(Object.values(answers).join(", "));
        send({ do: "answer", id: chosen, permit: id, answers }).catch((error) => toast(error.message));
      };
      for (const one of questions) {
        const choices = element("div", "", "options"),
          own = auto(Object.assign(document.createElement("input"), { placeholder: "Or write your own answer" }));
        const buttons = one.options.map(({ label, about }) => {
          const choice = button("", "", () => {
            const now = picked.get(one.question) || [];
            picked.set(
              one.question,
              one.several ? (now.includes(label) ? now.filter((other) => other !== label) : [...now, label]) : [label],
            );
            own.value = "";
            buttons.forEach((other) =>
              other.setAttribute("aria-pressed", picked.get(one.question).includes(other.dataset.label)),
            );
            if (questions.length === 1 && !one.several) answer();
          });
          choice.dataset.label = label;
          choice.append(auto(element("b", label)), auto(element("small", about)));
          return choice;
        });
        own.addEventListener("input", () => {
          picked.set(one.question, own.value.trim() ? [own.value.trim()] : []);
          buttons.forEach((other) => other.setAttribute("aria-pressed", false));
        });
        own.addEventListener("keydown", (event) => {
          if (event.key === "Enter" && !event.isComposing) {
            event.preventDefault();
            answer();
          }
        });
        choices.append(...buttons, own);
        made.append(auto(element("h3", one.question)), choices);
      }
      row.append(button("Send answer", "main", answer));
      made.append(row);
      view.cards.set(id, settle);
      if (!open) settle("Not answered");
      return made;
    }

    const coloured = (text) =>
      text
        .split("\n")
        .map((line) => element("span", `${line}\n`, /^\+ /.test(line) ? "added" : /^- /.test(line) ? "removed" : ""));

    function line(entry, open) {
      if (entry.kind === "you") return auto(element("p", entry.text, "question"));
      if (entry.kind === "says") {
        const box = element("div", "", "answer");
        box.append(markdown(entry.text));
        if (entry.text.length > 400) box.append(copyButton(entry.text, "Copy answer"));
        return box;
      }
      if (entry.kind === "asks") return card(entry, open);
      if (entry.kind === "question") return questionCard(entry, open);
      if (entry.kind === "trouble") return element("p", entry.text, "trouble");
      const step = document.createElement(entry.detail ? "details" : "p");
      step.className = entry.kind === "refused" ? "step refused" : "step";
      if (!entry.detail) {
        step.textContent = entry.text;
        return step;
      }
      step.append(
        element("summary", entry.kind === "refused" ? `Not allowed: ${entry.text}` : entry.text),
        element("pre", ""),
      );
      step.lastChild.append(...(entry.change ? coloured(entry.detail) : [entry.detail]));
      step.open = entry.text === "Plan" || Boolean(entry.change && entry.detail.split("\n").length <= 30);
      if (entry.tool) view.steps.set(entry.tool, step);
      return step;
    }

    async function refresh() {
      clearTimeout(timer);
      const id = chosen === STUDIO ? "" : chosen;
      try {
        const listed =
          Date.now() - listedAt > 1400 || !id ? await send({ do: "list", projects: !projects.length }) : { jobs };
        if (listed.jobs !== jobs) listedAt = Date.now();
        if (!alive) return;
        const seen = JSON.stringify([listed.jobs, chosen]);
        jobs = listed.jobs;
        if (listed.projects) {
          projects = listed.projects;
          if (!chosen) showForm();
        }
        if (seen !== shown) {
          shown = seen;
          showNames();
        }
        if (id && view && id === chosen) {
          const now = await send({ do: "read", id, since: next });
          if (!alive || id !== chosen || !view) return;
          const { log } = view,
            atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
          if (now.next < next) {
            next = 0;
            log.replaceChildren(view.live, view.now);
            view.steps.clear();
          } else {
            for (const entry of now.log) {
              if (entry.kind === "says") view.said = entry.text;
              if (entry.kind === "asked")
                view.cards.get(entry.id)?.(entry.text || (entry.answer === "allow" ? "Allowed" : "Not answered"));
              else if (entry.kind === "got")
                view.steps
                  .get(entry.tool)
                  ?.append(element("pre", entry.text, entry.failed ? "output failed" : "output"));
              else view.live.before(line(entry, now.open.includes(entry.id)));
            }
            next = now.next;
          }
          if (view.wrote !== now.live) {
            view.wrote = now.live;
            view.live.replaceChildren(...(now.live ? [markdown(now.live)] : []));
          }
          view.now.textContent = now.state === "working" && !now.live ? `${now.now || "Working"}…` : "";
          if (atEnd && (now.log.length || now.live)) log.scrollTop = log.scrollHeight;
          const busy = (busyNow = now.state === "working" || now.state === "waiting");
          view.state.textContent = STATES[now.state];
          view.state.dataset.state = now.state;
          view.stop.hidden = !busy;
          view.after.hidden = !(view.studio && now.state === "answered");
          view.ready.hidden = !(view.writes && now.state === "answered" && view.said.length > 600);
          view.go.disabled = now.state === "waiting";
        }
      } catch (error) {
        if (alive && view) view.state.textContent = error.message;
      }
      clearTimeout(timer);
      if (alive) timer = setTimeout(refresh, chosen && busyNow ? 350 : 1500);
    }

    showNames();
    if (chosen)
      send({ do: "list" }).then(
        (listed) => {
          jobs = listed.jobs;
          choose(chosen === STUDIO || jobs.some(({ id }) => id === chosen) ? chosen : "");
          refresh();
        },
        (error) => toast(error.message),
      );
    else refresh();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }
  return {
    open,
    pick(id) {
      chosen = id;
    },
    inStudio: () => chosen === STUDIO,
  };
}
