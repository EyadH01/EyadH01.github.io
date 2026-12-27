// The LLM and RAG workbench: choose the model, the documents and the search, ask, and watch every step.
const STEPS = [
  ["chunks", "Cut"],
  ["embed", "Embed"],
  ["search", "Search"],
  ["prompt", "Prompt"],
  ["answer", "Answer"],
];
const METHODS = [
  ["bm25", "Words (BM25)"],
  ["tfidf", "Words (TF-IDF)"],
  ["meaning", "Meaning (embeddings)"],
  ["both", "Words and meaning"],
];
const SUGGESTED = [
  ["qwen3:4b", "2.5 GB, speaks Arabic well"],
  ["llama3.2:3b", "2 GB, fast"],
  ["gemma3:4b", "3.3 GB"],
  ["qwen2.5-coder:7b", "4.7 GB, for code"],
  ["bge-m3", "1.2 GB, embeddings, Arabic and English"],
  ["nomic-embed-text", "0.3 GB, embeddings, English"],
];
const SLIDERS = {
  answer: [
    ["temperature", "Temperature", 0, 2, 0.05, "Higher is freer, lower is more exact"],
    ["top_p", "Top p", 0.05, 1, 0.05, "Keeps the likeliest words up to this share"],
    ["top_k_words", "Top k", 1, 200, 1, "How many words it chooses from"],
    ["repeat_penalty", "Repeat penalty", 0.5, 2, 0.05, "Higher repeats less"],
    ["max_tokens", "Longest answer", 64, 8192, 64, "In tokens"],
    ["context", "Context window", 2048, 65536, 1024, "In tokens. A bigger window needs more memory"],
  ],
  search: [
    ["passages", "Passages to use", 1, 30, 1, "How many passages go into the prompt"],
    ["least", "Lowest score", 0, 1, 0.05, "Passages below this are left out"],
    ["size", "Passage size", 200, 6000, 100, "In characters"],
    ["overlap", "Overlap", 0, 2000, 50, "What two neighbours share, in characters"],
  ],
};

export function setupBench({ element, toast, post, stream, markdown, box, onWork, onOpen }) {
  const place = element("div", "", "bench"),
    form = element("form", "", "side-panel"),
    result = element("div", "", "side-panel result");
  let options = null,
    state = null,
    stop = null,
    inputs = {},
    saving = 0;
  place.hidden = true;

  const labelled = (text, input, hint = "") => {
    const label = element("label", "");
    label.append(element("span", text), input);
    if (hint) label.title = hint;
    return label;
  };
  const keep = () => {
    clearTimeout(saving);
    saving = setTimeout(() => post("/lab", { do: "save", options }).catch(() => {}), 500);
  };
  const change = (key, value) => {
    options[key] = value;
    keep();
  };
  const button = (text, act, className = "plain") => {
    const made = element("button", text, className);
    made.type = "button";
    made.addEventListener("click", act);
    return made;
  };

  function choice(key, entries) {
    const select = document.createElement("select");
    select.append(
      ...entries.map(([value, text]) =>
        Object.assign(document.createElement("option"), { value, textContent: text, selected: value === options[key] }),
      ),
    );
    select.addEventListener("change", () => {
      change(key, select.value);
      show();
    });
    inputs[key] = select;
    return select;
  }

  function slider([key, text, min, max, step, hint]) {
    const row = element("div", "", "slider"),
      range = Object.assign(document.createElement("input"), { type: "range", min, max, step }),
      number = Object.assign(document.createElement("input"), { type: "number", min, max, step }),
      id = `bench-${key}`;
    range.value = number.value = options[key];
    range.id = id;
    number.setAttribute("aria-label", text);
    range.addEventListener("input", () => {
      number.value = range.value;
      change(key, Number(range.value));
    });
    number.addEventListener("change", () => {
      const value = Math.min(max, Math.max(min, Number(number.value) || min));
      number.value = range.value = value;
      change(key, value);
    });
    row.title = hint;
    row.append(Object.assign(element("label", text), { htmlFor: id }), number, range);
    inputs[key] = row;
    return row;
  }

  function tick(key, text, hint) {
    const label = element("label", "", "tick"),
      input = Object.assign(document.createElement("input"), { type: "checkbox", checked: options[key] });
    input.addEventListener("change", () => {
      change(key, input.checked);
      show();
    });
    label.title = hint;
    label.append(input, element("span", text));
    inputs[key] = label;
    return label;
  }

  function section(title, open, ...children) {
    const made = document.createElement("details");
    made.open = open;
    made.append(element("summary", title), ...children);
    return made;
  }

  // Only the options that change something for the chosen model and search stay on.
  function show() {
    const claude = state.claude.includes(options.model),
      byMeaning = ["meaning", "both"].includes(options.method);
    for (const [key] of SLIDERS.answer) inputs[key].hidden = claude;
    inputs.think.hidden = claude;
    inputs.note.hidden = !claude;
    inputs.ragParts.hidden = !options.rag;
    inputs.embedder.parentElement.hidden = !byMeaning;
    inputs.missing.hidden = !byMeaning || state.models.some((model) => model.embeds);
  }

  function downloads() {
    const list = element("div", "", "downloads");
    if (!state.running) {
      list.append(
        element(
          "p",
          state.installed
            ? "Ollama is installed but not running. Start it in a terminal, then press Look again."
            : "Local models need Ollama. Install it once in a terminal, then press Look again.",
        ),
        element(
          "code",
          state.installed ? "sudo systemctl start ollama" : "curl -fsSL https://ollama.com/install.sh | sh",
        ),
        button("Look again", refresh),
      );
      return list;
    }
    const fetchModel = async (name, made) => {
      made.disabled = true;
      try {
        await stream("/lab-download", { model: name }, (event) => {
          if (event.error) throw new Error(event.error);
          made.textContent = event.done
            ? "Ready"
            : event.download === null || event.download === undefined
              ? "Preparing"
              : `${event.download}%`;
        });
        await refresh();
      } catch (error) {
        toast(error.message);
        made.textContent = "Download";
        made.disabled = false;
      }
    };
    const has = (name) => state.models.some((model) => model.name === name || model.name === `${name}:latest`),
      other = Object.assign(document.createElement("input"), { placeholder: "Another model from ollama.com/library" }),
      row = element("div", "", "download"),
      get = button("Download", () => other.value.trim() && fetchModel(other.value.trim(), get));
    row.append(other, get);
    list.append(
      ...SUGGESTED.filter(([name]) => !has(name)).map(([name, about]) => {
        const one = element("div", "", "download"),
          text = element("span", name),
          load = button("Download", () => fetchModel(name, load));
        text.append(element("small", about));
        one.append(text, load);
        return one;
      }),
      row,
    );
    return list;
  }

  function build() {
    inputs = {};
    const talkers = state.models.filter((model) => !model.embeds),
      claudeNames = {
        "claude-haiku": "Claude Haiku, fastest",
        "claude-sonnet": "Claude Sonnet",
        "claude-opus": "Claude Opus, strongest",
      };
    const question = Object.assign(document.createElement("textarea"), {
        rows: 3,
        dir: "auto",
        placeholder: "Ask your documents, or the model alone",
        value: inputs.question?.value || "",
      }),
      ask = Object.assign(element("button", "Ask", "main"), { type: "submit" }),
      cancel = button("Stop", () => stop?.abort());
    const system = Object.assign(document.createElement("textarea"), { rows: 3, dir: "auto", value: options.system });
    question.setAttribute("aria-label", "Question");
    question.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        form.requestSubmit();
      }
    });
    system.addEventListener("input", () => change("system", system.value));
    cancel.hidden = true;
    inputs.note = element("p", "Claude chooses these settings itself. They work with a model on this laptop.", "quiet");
    inputs.missing = element("p", "Searching by meaning needs an embedding model. Download bge-m3 below.", "warn");
    inputs.ragParts = element("div", "", "parts");
    inputs.ragParts.append(
      labelled(
        "Documents",
        choice(
          "folder",
          state.folders.map((folder) => [folder.path, folder.name]),
        ),
      ),
      labelled("Search by", choice("method", METHODS)),
      labelled(
        "Embedding model",
        choice("embedder", [
          ["", "None yet"],
          ...state.models.filter((model) => model.embeds).map((model) => [model.name, model.name]),
        ]),
      ),
      inputs.missing,
      ...SLIDERS.search.map(slider),
      tick("only", "Answer only from the documents", "Off lets the model add what it knows"),
    );
    const row = element("div", "", "row");
    row.append(ask, cancel);
    const head = element("header", "");
    head.append(element("h2", "LLM and RAG"), button("Close", close));
    form.replaceChildren(
      head,
      question,
      row,
      section(
        "Model",
        true,
        labelled(
          "Answer with",
          choice("model", [
            ...talkers.map((model) => [model.name, `${model.name}, on this laptop`]),
            ...state.claude.map((name) => [name, claudeNames[name]]),
          ]),
        ),
        labelled("Instructions", system),
      ),
      section(
        "RAG: your documents",
        true,
        tick("rag", "Use my documents", "Off asks the model alone"),
        inputs.ragParts,
      ),
      section(
        "Answer settings",
        false,
        inputs.note,
        ...SLIDERS.answer.map(slider),
        tick("think", "Think before answering", "Only for models that can think, such as qwen3"),
      ),
      section("Download models", !state.running || !talkers.length, downloads()),
    );
    Object.assign(inputs, { question, ask, cancel });
    show();
  }

  async function refresh() {
    const words = inputs.question?.value || "";
    try {
      state = (await post("/lab", { do: "status" })).result;
    } catch (error) {
      return toast(error.message);
    }
    options = state.options;
    if (!state.folders.some((folder) => folder.path === options.folder) && state.folders[0])
      options.folder = state.folders[0].path;
    build();
    inputs.question.value = words;
  }

  function resultView() {
    const steps = element("ol", "", "steps"),
      answer = element("div", "", "answer"),
      facts = element("p", "", "quiet"),
      sources = element("div", "", "sources"),
      prompt = document.createElement("details");
    steps.append(
      ...STEPS.filter(([key]) => options.rag || !["chunks", "embed", "search"].includes(key))
        .filter(([key]) => key !== "embed" || ["meaning", "both"].includes(options.method))
        .map(([key, text]) => {
          const item = element("li", "");
          item.dataset.step = key;
          item.append(element("b", text), element("small", ""));
          return item;
        }),
    );
    result.replaceChildren(steps, answer, facts, sources, prompt);
    prompt.hidden = true;
    return { steps, answer, facts, sources, prompt };
  }

  async function ask(event) {
    event.preventDefault();
    if (!inputs.question.value.trim() || stop) return inputs.question.focus();
    const view = resultView();
    let text = "",
      due = 0;
    stop = new AbortController();
    inputs.ask.disabled = true;
    inputs.cancel.hidden = false;
    onWork(true);
    try {
      await stream(
        "/lab-ask",
        { question: inputs.question.value, options },
        (now) => {
          if (now.error) throw new Error(now.error);
          if (now.step) {
            const item = view.steps.querySelector(`[data-step="${now.step}"]`);
            item.className = "took" in now ? "ready" : "busy";
            if (now.said)
              item.lastChild.textContent = now.took >= 0.05 ? `${now.said}, ${now.took.toFixed(1)} s` : now.said;
            if (now.prompt) {
              view.prompt.replaceChildren(
                element("summary", "The prompt that was sent"),
                Object.assign(element("pre", now.prompt), { dir: "auto" }),
              );
              view.prompt.hidden = false;
            }
          }
          if (now.passages) {
            view.sources.replaceChildren(
              element("h3", now.passages.length ? "Passages it used" : "No passage matched"),
              ...now.passages.map((passage, i) => {
                const source = document.createElement("details"),
                  summary = document.createElement("summary"),
                  score = element("i", "");
                score.style.setProperty("--score", passage.score);
                summary.append(
                  element("b", `[${i + 1}]`),
                  element("span", `${passage.file}, line ${passage.line}`),
                  score,
                  element("small", passage.score.toFixed(2)),
                );
                source.id = `passage-${i + 1}`;
                source.append(
                  summary,
                  Object.assign(element("pre", passage.text), { dir: "auto" }),
                  button("Open in VS Code", () =>
                    post("/lab", { do: "open", path: passage.path, line: passage.line }).then(
                      (done) => toast(done.result),
                      (error) => toast(error.message),
                    ),
                  ),
                );
                return source;
              }),
            );
          }
          if (now.text) {
            text += now.text;
            due ||= requestAnimationFrame(() => {
              due = 0;
              view.answer.replaceChildren(markdown(text));
            });
          }
          if (now.facts)
            view.facts.textContent = `${now.facts.read} tokens read, ${now.facts.wrote} written, ${now.facts.speed} tokens a second`;
        },
        stop.signal,
      );
      view.answer.replaceChildren(markdown(text || "The model gave no answer"));
    } catch (error) {
      view.steps.querySelectorAll(".busy").forEach((item) => {
        item.className = "failed";
      });
      view.facts.textContent = error.name === "AbortError" ? "Stopped" : error.message;
      view.facts.className = error.name === "AbortError" ? "quiet" : "warn";
    } finally {
      stop = null;
      inputs.ask.disabled = false;
      inputs.cancel.hidden = true;
      onWork(false);
    }
  }

  async function open() {
    if (place.hidden) {
      place.hidden = false;
      onOpen(true);
    }
    if (!state)
      result.replaceChildren(
        element("p", "Ask something, and the steps, the answer and the passages it used appear here.", "quiet"),
      );
    await refresh();
    inputs.question?.focus();
  }

  function close() {
    stop?.abort();
    place.hidden = true;
    onOpen(false);
  }

  form.addEventListener("submit", ask);
  place.append(form, result);
  return { element: place, open, close, toggle: () => (place.hidden ? open() : close()), isOpen: () => !place.hidden };
}
