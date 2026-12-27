// His own number: who else could be using it. Every check happens on the platform's own page, and its code comes to his phone.
const KEPT = "eyado-my-number",
  MONTH = 30 * 86400000;
const CHECKS = [
  [
    "whatsapp",
    "WhatsApp",
    "https://faq.whatsapp.com/",
    "Open WhatsApp on your phone, then Settings, Linked devices. Log out of every device you do not know. One number has one WhatsApp, so if yours works, nobody else has it.",
    "Settings, Account, Two-step verification: turn it on.",
  ],
  [
    "facebook",
    "Facebook and Messenger",
    "https://www.facebook.com/login/identify",
    "Write your number. Facebook shows the account that uses it. Stop there when it is not yours.",
    "In your own account: Accounts Center, Password and security, Two-factor authentication.",
  ],
  [
    "instagram",
    "Instagram",
    "https://www.instagram.com/accounts/password/reset/",
    "Write your number. If a link or a code arrives, there is an account with it.",
    "Accounts Center, Password and security, Where you're logged in.",
  ],
  [
    "x",
    "X (Twitter)",
    "https://x.com/account/begin_password_reset",
    "Write your number. X says whether it finds an account.",
    "Settings, Security and account access, Two-factor authentication.",
  ],
  [
    "telegram",
    "Telegram",
    "https://my.telegram.org/auth",
    "Enter your number. The code arrives inside Telegram if an account exists. In the app: Settings, Devices shows who is signed in.",
    "Settings, Privacy and Security, Two-Step Verification.",
  ],
  [
    "snapchat",
    "Snapchat",
    "https://accounts.snapchat.com/",
    "Press Forgot password, choose the phone, and write your number.",
    "Settings, Two-Factor Authentication.",
  ],
  [
    "tiktok",
    "TikTok",
    "https://www.tiktok.com/login",
    "Press Log in with phone, then Forgot password, and write your number. A code arrives if an account exists.",
    "Settings and privacy, Security, 2-step verification.",
  ],
  [
    "google",
    "Google",
    "https://accounts.google.com/signin/usernamerecovery",
    "Write your number and your name. Google shows the addresses that use it, after a code.",
    "myaccount.google.com, Security.",
  ],
];
const LINES = [
  [
    "Saudi numbers on your ID",
    "https://www.cst.gov.sa/en/services/nquire-about-my-numbers",
    "The official Saudi page that lists every line on your ID, free.",
  ],
  [
    "Jordanian lines on your name",
    "",
    "Ask Zain, Orange and Umniah in a shop, with your ID: which lines are on my name? Ask them to close what is not yours.",
  ],
];

export function openMyNumber(body, { element }) {
  let kept = {};
  try {
    kept = JSON.parse(localStorage.getItem(KEPT) || "{}");
  } catch {
    /* nothing is marked yet */
  }
  const keep = () => {
      try {
        localStorage.setItem(KEPT, JSON.stringify(kept));
      } catch {
        /* it lasts until the page closes */
      }
    },
    link = (text, url) => Object.assign(element("a", text, "main"), { href: url, target: "_blank", rel: "noreferrer" });
  const made = element("div", "", "mynumber"),
    when = element("p", "", "hint"),
    rows = element("div", "", "checks");
  function draw() {
    const done = CHECKS.filter(([key]) => kept[key]).length,
      last = Math.max(0, ...Object.values(kept).map((one) => one.at)),
      foreign = CHECKS.filter(([key]) => kept[key]?.said === "other").length;
    when.textContent = !done
      ? "Eight checks, about ten minutes"
      : Date.now() - last > MONTH
        ? "The last check is more than a month old. Do it again"
        : foreign
          ? "There is an account that is not yours. Its steps are below"
          : `${done} of ${CHECKS.length}`;
    rows.replaceChildren(
      ...CHECKS.map(([key, name, url, how, protect]) => {
        const row = element("article", ""),
          said = kept[key]?.said,
          answers = element("div", "", "starts"),
          marks = [
            ["mine", "It is mine"],
            ["other", "It is not mine"],
            ["none", "There is none"],
          ].map(([value, label]) => {
            const one = element("button", label, "plain");
            one.setAttribute("aria-pressed", said === value);
            one.addEventListener("click", () => {
              kept[key] = { said: value, at: Date.now() };
              keep();
              draw();
            });
            return one;
          });
        answers.append(link("Open the official page", url), ...marks);
        row.append(
          element("h3", name),
          element("p", how),
          answers,
          ...(said === "mine"
            ? [element("p", protect, "good")]
            : said === "other"
              ? [
                  element(
                    "p",
                    "Do not enter it, it belongs to somebody else. Add your number to your own account and confirm it: the platform often takes it off the other one. If not, report on the platform's help page that your number is on an account that is not yours. When somebody uses your name or cheats people, keep screenshots and tell the police unit for cybercrime.",
                    "bad",
                  ),
                ]
              : []),
        );
        return row;
      }),
    );
  }
  made.append(
    element(
      "p",
      "Checks your own number only. Eyado never sees the number or the codes: you write them on the platform's page.",
    ),
    when,
    rows,
    element("h2", "Lines on your name"),
    ...LINES.map(([name, url, how]) => {
      const row = element("article", "");
      row.append(element("h3", name), element("p", how), ...(url ? [link("Open the official page", url)] : []));
      return row;
    }),
  );
  draw();
  body.append(made);
  return () => {};
}
