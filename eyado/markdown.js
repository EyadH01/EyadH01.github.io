// Turns the Markdown that Claude writes into real page elements. Nothing in the text is ever treated as HTML.
const INLINE = /(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)|\*\*([\s\S]+?)\*\*|\*([^\s*][^*]*?)\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>)\]]*[^\s<>)\].,:;!?،؟])/g;

const make = (tag, className = "") => Object.assign(document.createElement(tag), { className });

function inline(parent, text) {
  let end = 0;
  for (const match of text.matchAll(INLINE)) {
    parent.append(text.slice(end, match.index));
    end = match.index + match[0].length;
    if (match[2] !== undefined) parent.append(Object.assign(make("code"), { textContent: match[2], dir: "ltr" }));
    else if (match[3] !== undefined) inline(parent.appendChild(make("strong")), match[3]);
    else if (match[4] !== undefined) inline(parent.appendChild(make("em")), match[4]);
    else parent.append(Object.assign(make("a"), { textContent: match[5] || match[7], href: match[6] || match[7], target: "_blank", rel: "noreferrer" }));
  }
  parent.append(text.slice(end));
  return parent;
}

export function copyButton(text, label = "Copy") {
  const button = Object.assign(make("button", "copy"), { textContent: label, type: "button" });
  button.addEventListener("click", async () => {
    await navigator.clipboard.writeText(text);
    button.textContent = "Copied";
    setTimeout(() => { button.textContent = label; }, 1500);
  });
  return button;
}

function codeBlock(language, code) {
  const box = make("figure", "code"), top = make("figcaption"), body = make("pre");
  top.append(Object.assign(make("span"), { textContent: language || "text" }), copyButton(code));
  body.append(Object.assign(make("code"), { textContent: code }));
  body.dir = "ltr";
  if (["", "text", "markdown", "md", "prompt"].includes(language)) { body.dir = "auto"; body.className = "wrap"; }
  box.append(top, body);
  return box;
}

const direction = (text) => (/^[^A-Za-z\u0600-\u06FF]*[\u0600-\u06FF]/.test(text) ? "rtl" : "ltr");

const cells = (line) => line.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((cell) => cell.trim().replace(/\\\|/g, "|"));

function table(lines) {
  const box = make("div", "table"), made = make("table"), head = make("thead"), body = make("tbody");
  const row = (line, tag) => { const tr = make("tr"); tr.append(...cells(line).map((cell) => Object.assign(inline(make(tag), cell), { dir: "auto" }))); return tr; };
  head.append(row(lines[0], "th"));
  body.append(...lines.slice(2).map((line) => row(line, "td")));
  made.append(head, body);
  box.append(made);
  return box;
}

const BULLET = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;

function list(lines) {
  const root = make(/^\s*\d/.test(lines[0]) ? "ol" : "ul"), levels = [{ indent: lines[0].match(/^\s*/)[0].length, box: root }];
  root.dir = direction(lines.join(" ").replace(/`[^`]*`/g, "").replace(/\d+[.)]/g, ""));
  root.start = parseInt(lines[0], 10) || 1;
  for (const line of lines) {
    const match = line.match(BULLET);
    if (!match) { const item = levels.at(-1).box.lastElementChild; item?.append(" "); if (item) inline(item, line.trim()); continue; }
    const indent = match[1].length;
    while (levels.length > 1 && indent < levels.at(-1).indent) levels.pop();
    if (indent > levels.at(-1).indent + 1 && levels.at(-1).box.lastElementChild) {
      const inner = make(/\d/.test(match[2]) ? "ol" : "ul");
      levels.at(-1).box.lastElementChild.append(inner);
      levels.push({ indent, box: inner });
    }
    levels.at(-1).box.append(Object.assign(inline(make("li"), match[3]), { dir: root.dir }));
  }
  return root;
}

export function markdown(text) {
  const page = document.createDocumentFragment(), lines = text.replace(/\r/g, "").split("\n");
  let i = 0;
  const auto = (node) => Object.assign(node, { dir: "auto" });
  while (i < lines.length) {
    const line = lines[i], fence = line.match(/^\s*(`{3,}|~{3,})\s*([\w+-]*)/), heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (!line.trim()) { i++; continue; }
    if (fence) {
      const code = [];
      for (i++; i < lines.length && !lines[i].trim().startsWith(fence[1]); i++) code.push(lines[i]);
      i++;
      page.append(codeBlock(fence[2], code.join("\n")));
    } else if (heading) {
      page.append(auto(inline(make(heading[1].length < 3 ? "h3" : "h4"), heading[2])));
      i++;
    } else if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      page.append(make("hr"));
      i++;
    } else if (line.includes("|") && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)+\|?\s*$/.test(lines[i + 1] || "")) {
      const start = i;
      for (i += 2; i < lines.length && lines[i].includes("|"); i++);
      page.append(table(lines.slice(start, i)));
    } else if (BULLET.test(line)) {
      const start = i;
      for (i++; i < lines.length && (BULLET.test(lines[i]) || /^\s{2,}\S/.test(lines[i]) && !/^\s*```/.test(lines[i]) || !lines[i].trim() && BULLET.test(lines[i + 1] || "")); i++);
      page.append(list(lines.slice(start, i).filter((item) => item.trim())));
    } else if (/^>\s?/.test(line)) {
      const quote = [];
      for (; i < lines.length && /^>\s?/.test(lines[i]); i++) quote.push(lines[i].replace(/^>\s?/, ""));
      const box = make("blockquote");
      box.append(markdown(quote.join("\n")));
      page.append(box);
    } else {
      const start = i;
      for (i++; i < lines.length && lines[i].trim() && !/^(#{1,6}\s|>|\s*(```|~~~))/.test(lines[i]) && !BULLET.test(lines[i]); i++);
      page.append(auto(inline(make("p"), lines.slice(start, i).join("\n"))));
    }
  }
  return page;
}

// The first sentences without marks, for reading aloud.
export function spoken(text) {
  const plain = text.replace(/```[\s\S]*?(```|$)/g, " ").split("\n").filter((line) => !/^\s*(\||#|>)/.test(line)).join(" ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/https?:\/\/\S+/g, "").replace(/[*`_]/g, "").replace(/\s+/g, " ").trim();
  if (plain.length <= 260) return plain;
  const cut = plain.slice(0, 260), stop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("؟ "), cut.lastIndexOf("! "), cut.lastIndexOf("، "));
  return cut.slice(0, stop > 80 ? stop + 1 : cut.lastIndexOf(" "));
}
