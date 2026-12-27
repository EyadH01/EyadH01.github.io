// Panels that open inside Eyado: containers, pods, incident reports, the AI lab and the list of sites and apps.
const TROUBLE = /\b(error|exception|traceback|critical|fatal|panic)\b|" 5\d\d\b/i;

import { openServices } from "./chats.js";
import { openMyNumber } from "./mynumber.js";
import { openSettings } from "./settings.js";
import { said } from "./words.js";

export function setupPanels({
  chats,
  settings,
  work,
  post,
  toast,
  element,
  startOutside,
  changed,
  reviewPull,
  gestures,
  showNetwork,
  camera,
  tasks,
}) {
  const panel = document.getElementById("panel");
  let stop = () => {};

  const button = (text, className, onClick) => {
    const made = element("button", text, className);
    made.addEventListener("click", onClick);
    return made;
  };
  const tell = (promise) => promise.then(toast, (error) => toast(error.message));

  function frame(title, tabs, chosen, extra = []) {
    stop();
    const top = document.createElement("header"),
      body = element("div", "");
    body.id = "panelBody";
    top.append(
      Object.assign(element("h2", title), { id: "panelTitle" }),
      ...tabs.map(([key, label, open]) => {
        const tab = button(label, "tab", open);
        tab.setAttribute("aria-pressed", key === chosen);
        return tab;
      }),
      element("span", "", "space"),
      ...extra,
      button("Close", "plain", close),
    );
    panel.replaceChildren(top, body);
    panel.hidden = false;
    return body;
  }

  function close() {
    stop();
    stop = () => {};
    panel.hidden = true;
    panel.replaceChildren();
  }

  // A list on the left and the text of the chosen item on the right, both refreshed while the panel is open.
  function browse(body, { list, read, tools = () => [], first, every, empty, lines = true }) {
    const names = element("div", "", "list"),
      detail = element("div", "", "detail"),
      bar = element("div", "", "tools"),
      output = element("pre", "", "output");
    const filter = Object.assign(document.createElement("input"), { placeholder: "Filter lines" }),
      onlyTrouble = button("Errors only", "plain", () => {
        onlyTrouble.setAttribute("aria-pressed", onlyTrouble.getAttribute("aria-pressed") !== "true");
        paint();
      });
    const bars = () => bar.replaceChildren(...(lines ? [filter, onlyTrouble] : []), ...tools(chosen, refresh));
    let chosen = first || "",
      text = "",
      alive = true,
      timer = 0;
    onlyTrouble.setAttribute("aria-pressed", false);
    filter.setAttribute("aria-label", "Filter lines");
    filter.addEventListener("input", () => paint());
    detail.append(bar, output);
    body.append(names, detail);

    function paint() {
      const atEnd = output.scrollHeight - output.scrollTop - output.clientHeight < 40,
        wanted = filter.value.toLowerCase(),
        trouble = onlyTrouble.getAttribute("aria-pressed") === "true";
      const lines = text
        .split("\n")
        .filter((line) => line.toLowerCase().includes(wanted) && (!trouble || TROUBLE.test(line)));
      output.replaceChildren(
        ...lines.map((line) => element("span", `${line}\n`, every && TROUBLE.test(line) ? "bad" : "")),
      );
      if (!lines.some(Boolean)) output.textContent = said("Nothing to show");
      if (every && atEnd) output.scrollTop = output.scrollHeight;
    }

    async function choose(name) {
      chosen = name;
      text = "";
      output.textContent = said("Loading");
      bars();
      await refresh();
      if (every) output.scrollTop = output.scrollHeight;
    }

    async function refresh() {
      clearTimeout(timer);
      try {
        const items = await list();
        if (!alive) return;
        if (!items.length) {
          names.replaceChildren();
          output.textContent = said(empty);
          return;
        }
        if (!items.some((item) => item.name === chosen)) {
          chosen = items[0].name;
          bars();
        } else if (!bar.childElementCount) bars();
        names.replaceChildren(
          ...items.map((item) => {
            const row = button(item.label || item.name, item.state, () => choose(item.name));
            row.append(element("small", item.status));
            row.setAttribute("aria-pressed", item.name === chosen);
            return row;
          }),
        );
        const asked = chosen,
          answer = await read(asked);
        if (!alive || asked !== chosen) return;
        if (answer !== text) {
          text = answer;
          paint();
        }
      } catch (error) {
        if (alive) output.textContent = said(error.message);
      }
      if (alive && every) timer = setTimeout(refresh, every);
    }
    stop = () => {
      alive = false;
      clearTimeout(timer);
    };
    refresh();
  }

  // The first press asks, the second press does it.
  function sureButton(label, question, act) {
    let sure = 0;
    const made = button(label, "plain", () => {
      if (sure) {
        clearTimeout(sure);
        sure = 0;
        made.textContent = label;
        act();
        return;
      }
      made.textContent = question;
      sure = setTimeout(() => {
        sure = 0;
        made.textContent = label;
      }, 4000);
    });
    return made;
  }

  function stack(first) {
    browse(frame("Stack", [], "", [button("Open in terminals", "plain", () => startOutside("stack"))]), {
      first,
      every: 3000,
      empty: "No containers on this laptop",
      list: () => work("containers"),
      read: (name) => work("container-logs", { name }),
      tools: (name, refresh) =>
        [
          ["restart", "Restart"],
          ["stop", "Stop"],
          ["start", "Start"],
        ].map(([change, label]) =>
          sureButton(label, `${label} it?`, () =>
            tell(
              work("change-container", { name, change }).then((done) => {
                refresh();
                changed();
                return done;
              }),
            ),
          ),
        ),
    });
  }

  function cluster(environment = "production") {
    const tabs = [
      ["production", "Production", () => cluster("production")],
      ["staging", "Staging", () => cluster("staging")],
    ];
    browse(
      frame("Cluster, read only", tabs, environment, [
        button("Open in terminals", "plain", () => startOutside("cluster")),
      ]),
      {
        every: 6000,
        empty: "No pods here",
        list: () => work("pods", { environment }),
        read: (name) => work("pod-logs", { environment, name }),
      },
    );
  }

  function github(first) {
    let pulls = [];
    const one = (url) => pulls.find((pull) => pull.url === url);
    browse(
      frame("GitHub", [], "", [
        button("Open GitHub", "plain", () => tell(work("open-link", { url: "https://github.com/pulls" }))),
      ]),
      {
        first,
        lines: false,
        empty: "No open pull requests for you",
        read: (url) => work("pull", { url }),
        list: async () => {
          pulls = await work("pulls");
          return pulls.map((pull) => ({
            name: pull.url,
            label: `${pull.repo} #${pull.number}`,
            state: pull.reason === "review" ? "failing" : "running",
            status: `${pull.reason === "review" ? `Waiting for your review, ${pull.author}` : "Yours"}: ${pull.title}`,
          }));
        },
        tools: (url) =>
          one(url)
            ? [
                ...(one(url).reason === "review"
                  ? [button("Prepare a review", "main", () => reviewPull(one(url).repo, one(url).number))]
                  : []),
                button("Open on GitHub", "plain", () => tell(work("open-link", { url }))),
                button("VS Code", "plain", () => tell(work("open-repo", { name: one(url).repo }))),
              ]
            : [],
      },
    );
  }

  function gesturePanel() {
    const body = frame("Hand gestures", [], ""),
      choices = element("div", "", "choices");
    choices.append(
      ...gestures.list().map(({ id, label, action }) => {
        const row = element("label", label),
          select = document.createElement("select");
        select.append(
          ...gestures
            .choices()
            .map(([value, text]) =>
              Object.assign(document.createElement("option"), { value, textContent: text, selected: value === action }),
            ),
        );
        select.addEventListener("change", () => {
          gestures.change(id, select.value);
          toast(`${label}: ${select.selectedOptions[0].textContent}`);
        });
        row.append(select);
        return row;
      }),
    );
    body.append(choices);
  }

  async function cameraPanel() {
    const output = element("pre", said("Reading the camera"), "output"),
      picture = Object.assign(document.createElement("video"), { autoplay: true, muted: true, playsInline: true }),
      choices = document.createElement("select");
    const refresh = async () => {
      picture.srcObject = camera.stream;
      const found = (await navigator.mediaDevices.enumerateDevices()).filter((device) => device.kind === "videoinput"),
        now = camera.stream?.getVideoTracks()[0];
      choices.replaceChildren(
        ...found.map((device) =>
          Object.assign(document.createElement("option"), {
            value: device.deviceId,
            textContent: device.label || "Camera",
            selected: device.deviceId === now?.getSettings().deviceId,
          }),
        ),
      );
    };
    // The check needs the camera for itself, so Eyado lets go of it first.
    const check = async (what, note) => {
      const pressed = [...buttons.querySelectorAll("button")];
      pressed.forEach((one) => {
        one.disabled = true;
      });
      output.textContent = said(note);
      picture.srcObject = null;
      camera.stop();
      await new Promise((done) => {
        setTimeout(done, 900);
      });
      try {
        const told = await work(what),
          results = told
            .split("\n")
            .filter((line) => line.includes("RESULT"))
            .map((line) => line.replace(/^\s*RESULT\s*/, "").replace(/^./, (c) => c.toUpperCase()));
        output.textContent = [...results, results.length ? "" : null, told].filter((part) => part !== null).join("\n");
      } catch (error) {
        output.textContent = said(error.message);
      }
      if (!panel.hidden && what !== "camera-app")
        await camera.start().catch((error) => {
          output.append(`\n${said(error.message)}`);
        });
      pressed.forEach((one) => {
        one.disabled = false;
      });
      if (!panel.hidden) refresh();
    };
    const body = frame("Camera", [], ""),
      left = element("div", "", "picture"),
      detail = element("div", "", "detail"),
      buttons = element("div", "", "tools");
    buttons.append(
      button("Find the problem", "main", () => check("camera-check", "Checking. This takes a few seconds.")),
      button("Reset camera settings", "plain", () =>
        check("camera-reset", "Putting the camera settings back to normal."),
      ),
      button("Open the camera app", "plain", () => check("camera-app", "Opening")),
      button("Use it here again", "plain", () =>
        camera.start().then(refresh, (error) => {
          output.textContent = said(error.message);
        }),
      ),
    );
    choices.setAttribute("aria-label", "Camera");
    choices.addEventListener("change", () =>
      camera.open(choices.value).then(refresh, (error) => {
        output.textContent = said(error.message);
      }),
    );
    left.append(picture, choices);
    detail.append(buttons, output);
    body.append(left, detail);
    output.textContent = said(
      "Press Find the problem. It tells you if the cover is closed, another program is using the camera, or its settings are wrong.",
    );
    try {
      if (!camera.stream) await camera.start();
      await refresh();
    } catch (error) {
      output.textContent = said(error.message);
    }
  }

  function incident() {
    browse(
      frame("Incident reports", [], "", [button("Investigate production now", "main", () => startOutside("incident"))]),
      {
        empty: "No reports yet. Investigate production to write the first one.",
        list: () => work("reports"),
        read: (name) => work("report", { name }),
      },
    );
  }

  function lab(tab = "network") {
    const tabs = [
      ["network", "Training"],
      ["dimensions", "Dimensions"],
      ["f1", "TF-IDF and F1"],
    ].map(([key, label]) => [key, label, () => lab(key)]);
    const body = frame("AI lab", tabs, tab, [
      button("My network as a list", "main", showNetwork),
      button("Notebook", "plain", () => startOutside("notebook")),
    ]);
    if (tab === "network" || tab === "dimensions") {
      body.append(
        Object.assign(document.createElement("iframe"), {
          src: tab === "network" ? "lab/index.html" : "lab/dimensions.html",
          title: tabs.find(([key]) => key === tab)[1],
        }),
      );
      return;
    }
    const detail = element("div", "", "detail"),
      bar = element("div", "", "tools"),
      output = element("pre", "", "output");
    const start = button("Train and measure", "main", async () => {
      start.disabled = true;
      output.textContent = said("Training");
      try {
        output.textContent = await work("train");
      } catch (error) {
        output.textContent = said(error.message);
      }
      start.disabled = false;
    });
    output.textContent = said(
      "Trains a text classifier with TF-IDF and shows precision, recall and F1 for each class.",
    );
    bar.append(start);
    detail.append(bar, output);
    body.append(detail);
  }

  async function links() {
    const body = frame("Sites and apps", [], ""),
      names = element("div", "", "list"),
      detail = element("div", "", "detail"),
      bar = element("div", "", "tools");
    const name = Object.assign(document.createElement("input"), { placeholder: "Name" }),
      url = Object.assign(document.createElement("input"), { placeholder: "https://" });
    const search = Object.assign(document.createElement("input"), { placeholder: "Find an installed app" }),
      apps = element("div", "", "list"),
      findBar = element("div", "", "tools");
    apps.style.cssText = "width: auto; flex: 1; border: 0";
    const save = (promise) =>
      tell(
        promise.then((done) => {
          changed();
          refresh();
          return done;
        }),
      );
    const refresh = async () => {
      const now = await work("network");
      names.replaceChildren(
        ...[
          ...now.sites.map((site) => ["site", site.name, site.name]),
          ...now.apps.map((app) => ["app", app.id, app.name]),
        ].map(([kind, key, label]) => {
          const row = sureButton(label, `Remove ${label}?`, () => save(work("remove", { kind, name: key })));
          row.className = "running";
          return row;
        }),
      );
    };
    bar.append(
      name,
      url,
      button("Add site", "main", () =>
        save(
          work("add-site", { name: name.value, url: url.value }).then((done) => {
            name.value = url.value = "";
            return done;
          }),
        ),
      ),
    );
    findBar.append(search);
    detail.append(bar, findBar, apps);
    body.append(names, detail);
    try {
      await refresh();
      const installed = await work("apps");
      const paint = () =>
        apps.replaceChildren(
          ...installed
            .filter((app) => app.name.toLowerCase().includes(search.value.toLowerCase()))
            .slice(0, 80)
            .map((app) => {
              const row = button(app.name, "stopped", () => save(work("add-app", { name: app.id })));
              row.append(element("small", "Press to add"));
              return row;
            }),
        );
      search.addEventListener("input", paint);
      paint();
    } catch (error) {
      toast(error.message);
    }
  }

  async function permissions() {
    const body = frame("Permissions", [], ""),
      list = element("div", "", "rules");
    const lines = (entries) => {
      const made = element("ul", "");
      made.append(
        ...entries.map(([text, extra]) => {
          const line = element("li", text);
          line.append(extra);
          return line;
        }),
      );
      return made;
    };
    body.append(list);
    const show = async () => {
      const now = (await post("/permit", { list: true })).done;
      list.replaceChildren(
        element("h3", "Without asking"),
        element("p", "Reading files, code, logs, git, GitHub and your connected apps, and searching the web."),
        element("h3", "You allowed in Eyado"),
        now.chosen.length
          ? lines(
              now.chosen.map(({ rule, words }) => [
                words,
                button("Remove", "plain", () =>
                  post("/permit", { forget: rule }).then(show, (error) => toast(error.message)),
                ),
              ]),
            )
          : element("p", "Nothing yet. Press Always allow on a card and it appears here."),
        element("h3", `From your Claude Code settings: ${now.claude.length}`),
        now.claude.length
          ? lines(now.claude.map(({ words, project }) => [words, element("small", project || "everywhere")]))
          : element("p", "Claude Code has no saved permissions on this laptop."),
        ...(now.mode === "default" ? [] : [element("p", `Claude Code mode: ${now.mode}`)]),
        element("h3", "Never"),
        element(
          "p",
          "Changing the cluster, administrator commands, sending email, opening Jira tickets, pushing without your approval, throwing git work away, editing inside platform-compose, and opening files with passwords or keys. This holds even when Claude Code allows it.",
        ),
      );
    };
    try {
      await show();
    } catch (error) {
      list.replaceChildren(element("p", error.message));
    }
  }

  async function learningPanel() {
    const body = frame("Learning", [], ""),
      list = element("div", "", "rules"),
      input = Object.assign(document.createElement("input"), {
        placeholder: "Teach Eyado something, for example: answer with the SQL first",
        dir: "auto",
      });
    body.append(list);
    const send = (facts) =>
      post("/learning", facts).then(
        ({ result }) => show(result),
        (error) => toast(error.message),
      );
    const save = async () => {
      const note = input.value.trim();
      if (note) {
        input.value = "";
        await send({ do: "add", note });
        input.focus();
      }
    };
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.isComposing) save();
    });
    let again = 0;
    function show(now) {
      if (!list.isConnected) return;
      const add = element("div", "", "add"),
        notes = element("ul", "", "notes"),
        work = element("div", "", "add"),
        guide = document.createElement("details");
      add.append(input, button("Teach", "main", save));
      notes.append(
        ...now.notes.map((note) => {
          const line = Object.assign(element("li", note), { dir: "auto" });
          line.append(button("Forget", "plain", () => send({ do: "remove", note })));
          return line;
        }),
      );
      const start = button(now.running ? "Learning" : "Learn now", "main", () => send({ do: "now" }));
      start.disabled = now.running;
      work.append(
        start,
        button(now.daily ? "Stop learning every day" : "Learn every day", "plain", () =>
          send({ do: "daily", on: !now.daily }),
        ),
      );
      guide.append(
        element("summary", "Read what it learned"),
        Object.assign(element("pre", now.guide, "output"), { dir: "auto" }),
      );
      list.replaceChildren(
        element("h3", "From your chats"),
        element(
          "p",
          "Correct Eyado or say \u201cremember\u201d in a chat, and the note appears here. You can also teach it directly.",
        ),
        add,
        now.notes.length ? notes : element("p", "No notes yet."),
        element("h3", "From your work"),
        element(
          "p",
          `Once a day it reads your CLAUDE.md files and your prompts in Claude Code. ${now.learned ? `Last learned ${now.learned}.` : "It has not learned from them yet."} ${now.running ? "It is reading now, this takes a minute or two." : now.said}`,
        ),
        work,
        ...(now.guide ? [guide] : []),
      );
      clearTimeout(again);
      if (now.running) again = setTimeout(() => list.isConnected && send({ do: "list" }), 3000);
    }
    await send({ do: "list" });
  }

  function tasksPanel(text) {
    if (tasks.inStudio()) tasks.pick("");
    stop = tasks.open(frame("Tasks", [], ""), text);
  }

  function studioPanel() {
    tasks.pick("studio");
    stop = tasks.open(frame("Studio", [], ""));
  }
  function chatsPanel(at) {
    stop = chats.open(frame("Chats and projects", [], ""), at);
  }
  function servicesPanel() {
    stop = openServices(frame("Connections", [], ""), { element, post, toast });
  }
  function settingsPanel() {
    stop = openSettings(frame("Settings", [], ""), {
      element,
      toast,
      post,
      ...settings,
      openGestures: () => gesturePanel(),
    });
  }
  function numberPanel() {
    stop = openMyNumber(frame("My number", [], ""), { element });
  }
  const all = {
    number: numberPanel,
    chats: chatsPanel,
    services: servicesPanel,
    settings: settingsPanel,
    studio: studioPanel,
    tasks: tasksPanel,
    learning: learningPanel,
    permissions,
    github,
    camera: cameraPanel,
    gestures: gesturePanel,
    stack,
    cluster,
    incident,
    lab,
    links,
  };
  return { close, open: (name, option) => all[name](option) };
}
