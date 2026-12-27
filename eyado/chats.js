// Earlier conversations and projects. A project gives its instructions and files to every chat inside it.
import { language } from "./words.js";

const asIs = (node) => {
  node.dataset.asIs = "";
  node.dir = "auto";
  return node;
};
const day = (seconds) =>
  new Date(seconds * 1000).toLocaleDateString(language() === "ar" ? "ar-JO-u-nu-latn" : "en-GB", {
    day: "numeric",
    month: "short",
  });

export function setupChats({ element, post, toast, markdown, show }) {
  const send = async (facts) => (await post("/chats", facts)).result;
  const button = (text, className, act) => {
    const made = element("button", text, className);
    made.type = "button";
    made.addEventListener("click", () => Promise.resolve(act(made)).catch((error) => toast(error.message)));
    return made;
  };
  const sure = (text, act) =>
    button(text, "plain", (made) => {
      if (!made.dataset.sure) {
        made.dataset.sure = "yes";
        made.textContent = "Press again to delete";
        return null;
      }
      return act();
    });

  function open(body, startAt = "") {
    const names = element("div", "", "list"),
      detail = element("div", "", "detail task chats"),
      find = Object.assign(document.createElement("input"), { placeholder: "Search your chats", type: "search" });
    let held = { chats: [], projects: [] },
      chosen = startAt,
      timer = 0;
    body.append(names, detail);
    find.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(() => refresh().catch((error) => toast(error.message)), 250);
    });

    const row = (id, title, small, act) => {
      const made = button("", "", act);
      made.append(asIs(element("span", title)), typeof small === "string" ? element("small", small) : small);
      made.setAttribute("aria-pressed", chosen === id);
      return made;
    };
    function list() {
      const start = button("New chat", "new", () => begin("")),
        make = button("New project", "new", () => editProject());
      names.replaceChildren(
        find,
        start,
        make,
        ...(held.projects.length ? [element("h3", "Projects")] : []),
        ...held.projects.map((one) =>
          row(
            one.id,
            one.name,
            `${held.chats.filter((chat) => chat.project === one.id).length} chats, ${one.files.length} files`,
            () => editProject(one),
          ),
        ),
        element("h3", "Earlier chats"),
        ...held.chats.map((chat) =>
          row(
            chat.id,
            chat.title,
            asIs(
              element(
                "small",
                `${day(chat.changed)}${chat.project ? `${language() === "ar" ? "،" : ","} ${held.projects.find((one) => one.id === chat.project)?.name || ""}` : ""}`,
              ),
            ),
            () => read(chat.id),
          ),
        ),
      );
      if (!held.chats.length)
        names.append(
          element("p", find.value ? "Nothing found" : "Your chats appear here after the first answer", "hint"),
        );
    }
    async function refresh() {
      held = await send({ do: "list", words: find.value });
      list();
    }

    async function begin(project) {
      await send({ do: "new", project });
      show([], held.projects.find((one) => one.id === project)?.name || "");
    }

    async function read(id) {
      const chat = await send({ do: "read", id });
      chosen = id;
      list();
      const bar = element("div", "", "tools"),
        log = element("div", "", "log"),
        title = asIs(Object.assign(document.createElement("input"), { value: chat.title, maxLength: 70 }));
      title.setAttribute("aria-label", "Name of the chat");
      title.addEventListener("change", () =>
        send({ do: "rename", id, title: title.value }).then(refresh, (error) => toast(error.message)),
      );
      bar.append(
        title,
        button("Go on with it", "main", async () => {
          const opened = await send({ do: "open", id });
          show(opened.turns, held.projects.find((one) => one.id === opened.project)?.name || "");
        }),
        sure("Delete", async () => {
          await send({ do: "delete", id });
          chosen = "";
          detail.replaceChildren();
          await refresh();
        }),
      );
      for (const turn of chat.turns) {
        const box = element("div", "", "answer");
        box.append(markdown(turn.eyado));
        log.append(asIs(element("p", turn.you, "question")), box);
      }
      detail.replaceChildren(bar, log);
      log.scrollTop = log.scrollHeight;
    }

    function editProject(one = { id: "", name: "", instructions: "", folder: "", files: [] }) {
      chosen = one.id;
      list();
      const form = element("div", "", "project-form"),
        field = (label, input) => {
          const made = element("label", "");
          made.append(element("span", label), input);
          return made;
        };
      const name = asIs(Object.assign(document.createElement("input"), { value: one.name, maxLength: 60 })),
        rules = asIs(Object.assign(document.createElement("textarea"), { value: one.instructions, rows: 7 })),
        folder = Object.assign(document.createElement("select"), {});
      rules.placeholder = "What Eyado must know and follow in every chat of this project";
      folder.append(new Option("No code folder", ""));
      post("/jobs", { do: "list", projects: true })
        .then(({ result }) =>
          folder.append(
            ...result.projects.map((place) => new Option(place.name, place.path, false, place.path === one.folder)),
          ),
        )
        .catch(() => {});
      const save = button(one.id ? "Save" : "Make the project", "main", async () => {
        const made = await send({
          do: "save-project",
          id: one.id,
          name: name.value,
          instructions: rules.value,
          folder: folder.value,
        });
        await refresh();
        editProject(made);
        toast("Saved");
      });
      const starts = element("div", "", "starts");
      starts.append(save);
      form.append(field("Name", name), field("Instructions", rules), field("Code folder", folder), starts);
      if (one.id) {
        const files = element("ul", "", "files"),
          pick = Object.assign(document.createElement("input"), { type: "file", multiple: true, hidden: true });
        files.append(
          ...one.files.map((file) => {
            const line = element("li", "");
            line.append(
              asIs(element("span", file)),
              button("Remove", "plain", async () => {
                const made = await send({ do: "remove-file", id: one.id, name: file });
                await refresh();
                editProject(made);
              }),
            );
            return line;
          }),
        );
        pick.addEventListener("change", async () => {
          let made = one;
          for (const file of pick.files) {
            if (file.size > 5_500_000) {
              toast("A file can have up to 5 MB");
              continue;
            }
            const data = await new Promise((done) => {
              const reader = new FileReader();
              reader.onload = () => done(reader.result.split(",")[1] || "");
              reader.readAsDataURL(file);
            });
            try {
              made = await send({ do: "add-file", id: one.id, name: file.name, data });
            } catch (error) {
              toast(error.message);
            }
          }
          await refresh();
          editProject(made);
        });
        starts.append(
          button("New chat in this project", "plain", () => begin(one.id)),
          button("Add files", "plain", () => pick.click()),
          sure("Delete project", async () => {
            await send({ do: "delete-project", id: one.id });
            chosen = "";
            detail.replaceChildren();
            await refresh();
          }),
        );
        form.append(pick, element("h3", "Files"), one.files.length ? files : element("p", "No files yet", "hint"));
      }
      detail.replaceChildren(form);
      if (!one.id) name.focus();
    }

    refresh().then(
      () => (chosen === "new-project" ? editProject() : held.chats[0] && read(held.chats[0].id)),
      (error) => toast(error.message),
    );
    return () => clearTimeout(timer);
  }
  return { open };
}

// The services: what is connected, and one press for what is not.
const STATES = { on: "Connected", "sign-in": "Waits for your sign-in", none: "Not connected", bad: "Does not answer" };
export function openServices(body, { element, post, toast }) {
  const grid = element("div", "", "services-grid"),
    note = element("p", "Looking at your connections. This takes a few seconds.", "hint");
  body.append(note, grid);
  const send = async (facts) => (await post("/connect", facts)).result;
  async function look(fresh = false) {
    const { services } = await send({ do: "list", fresh });
    note.textContent = "Reading is free. Every change in a connected app asks you first.";
    grid.replaceChildren(
      ...services.map(({ id, name, about, state, built, web }) => {
        const card = element("section", "", "service-card"),
          press = (text, facts) => {
            const made = element("button", text, "plain");
            made.addEventListener("click", async () => {
              made.disabled = true;
              try {
                toast((await send(facts)).said);
                if (!web) setTimeout(() => look(true).catch(() => {}), 4000);
              } catch (error) {
                toast(error.message);
              }
              made.disabled = false;
            });
            return made;
          };
        card.dataset.state = state;
        card.append(element("b", name), element("span", about), element("small", STATES[state]));
        if (!built && state !== "on") card.append(press("Connect", { do: "start", id }));
        if (!built && !web && state === "on") card.append(press("Disconnect", { do: "stop", id }));
        return card;
      }),
    );
  }
  look().catch((error) => {
    note.textContent = error.message;
  });
  return () => {};
}
