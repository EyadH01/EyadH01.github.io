import { values } from "./settings.js";
// The air as a touch screen: the finger moves a point, a pinch is a tap, a pinch that moves drags or scrolls, and two pinching hands zoom.
const AREA = { left: 0.2, right: 0.8, top: 0.18, bottom: 0.72 }; // the part of the camera picture that covers the whole screen
const CLOSE = 0.3,
  OPEN = 0.46,
  MOVED = 26,
  REACH = 44,
  LOST = 350,
  GUARD = 900;
const PRESSABLE = "button, a[href], input, textarea, select, summary, label, [role=button]",
  GUARDED = ".permit button, .permit a, #task button, .after button";
const ROWS = {
  en: ["1234567890", "qwertyuiop", "asdfghjkl", "zxcvbnm,.?"],
  ar: ["1234567890", "ضصثقفغعهخحجد", "شسيبلاتنمكط", "ئءؤرىةوزظذأ؟"],
};
const gap = (a, b) => Math.hypot((a.x - b.x) * (16 / 9), a.y - b.y);

// Quiet while the hand is still, quick while it moves (the One Euro filter).
function steady(least = 1.1, speed = 0.012) {
  let value = null,
    change = 0,
    before = 0;
  const calm = () => 2 ** ((50 - values.hold) / 25);
  const share = (cut, time) => 1 / (1 + 1 / (2 * Math.PI * cut * time));
  return (next, now) => {
    if (value === null || now - before > LOST) {
      value = next;
      change = 0;
      before = now;
      return value;
    }
    const time = Math.max(0.005, (now - before) / 1000);
    before = now;
    change += share(1, time) * ((next - value) / time - change);
    value += share((least + speed * Math.abs(change)) * calm(), time) * (next - value);
    return value;
  };
}

export function setupTouch({ element, onChange }) {
  const point = element("div", "", "touch-point"),
    keys = element("div", "", "touch-keys"),
    menu = element("div", "", "touch-menu");
  point.append(element("i", ""));
  point.hidden = keys.hidden = menu.hidden = true;
  document.body.append(keys, menu, point);
  let on = true,
    x = 0,
    y = 0,
    seen = 0,
    near = null,
    held = null,
    spread = 0,
    waits = false,
    field = null,
    language = "ar",
    fling = 0,
    smooth = [steady(), steady()];
  try {
    on = localStorage.getItem("eyado-touch") !== "off";
  } catch {
    /* storage can be blocked */
  }

  const fire = (target, type, at = { x, y }, more = {}) =>
    target.dispatchEvent(
      new (type === "click" ? MouseEvent : PointerEvent)(type, {
        bubbles: true,
        cancelable: true,
        clientX: at.x,
        clientY: at.y,
        pointerId: 77,
        pointerType: "touch",
        isPrimary: true,
        buttons: type === "pointerup" ? 0 : 1,
        ...more,
      }),
    );
  const wheel = (at, deltaY) =>
    document
      .elementFromPoint(at.x, at.y)
      ?.dispatchEvent(
        new WheelEvent("wheel", { bubbles: true, cancelable: true, clientX: at.x, clientY: at.y, deltaY }),
      );

  // The button under the point, or the nearest one within reach, as a fingertip is wider than a mouse.
  function pressable(at) {
    const under = document.elementFromPoint(at.x, at.y),
      direct = under?.closest(PRESSABLE);
    if (direct) return direct;
    let best = null,
      least = REACH;
    for (const [dx, dy] of [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
      [0.7, 0.7],
      [-0.7, 0.7],
      [0.7, -0.7],
      [-0.7, -0.7],
    ])
      for (const far of [14, 28, 42]) {
        if (far >= least) continue;
        const found = document.elementFromPoint(at.x + dx * far, at.y + dy * far)?.closest(PRESSABLE);
        if (found && found.id !== "view") {
          best = found;
          least = far;
        }
      }
    return best;
  }

  function scroller(from) {
    for (let node = from; node && node !== document.body; node = node.parentElement)
      if (node.scrollHeight > node.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(node).overflowY))
        return node;
    return null;
  }

  function openMenu(select) {
    menu.replaceChildren(
      ...[...select.options].map((option) => {
        const choice = element("button", option.textContent);
        choice.setAttribute("aria-pressed", option.selected);
        choice.addEventListener("click", () => {
          select.value = option.value;
          select.dispatchEvent(new Event("change", { bubbles: true }));
          menu.hidden = true;
        });
        return choice;
      }),
    );
    menu.hidden = false;
    const box = select.getBoundingClientRect();
    menu.style.left = `${Math.max(8, Math.min(innerWidth - menu.offsetWidth - 8, box.left))}px`;
    menu.style.top = `${Math.max(8, Math.min(innerHeight - menu.offsetHeight - 8, box.top - menu.offsetHeight - 6))}px`;
  }

  function write(text) {
    if (!field?.isConnected) {
      closeKeys();
      return;
    }
    const at = field.selectionStart ?? field.value.length,
      to = field.selectionEnd ?? at,
      from = text === null && at === to ? Math.max(0, at - 1) : at;
    field.setRangeText(text ?? "", from, to, "end");
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }
  function closeKeys() {
    keys.hidden = true;
    field = null;
  }
  function openKeys() {
    const key = (label, act, look = "") => {
      const made = element("button", label, look);
      made.addEventListener("mousedown", (event) => event.preventDefault());
      made.addEventListener("click", act);
      return made;
    };
    const last = element("div", "");
    last.append(
      key(language === "ar" ? "EN" : "ع", () => {
        language = language === "ar" ? "en" : "ar";
        openKeys();
      }),
      key("⌫", () => write(null)),
      key(language === "ar" ? "مسافة" : "space", () => write(" "), "wide"),
      key(
        "↵",
        () => {
          const target = field;
          closeKeys();
          target?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })) &&
            target.form?.requestSubmit();
        },
        "main",
      ),
      key("✕", closeKeys),
    );
    keys.dir = language === "ar" ? "rtl" : "ltr";
    keys.replaceChildren(
      ...ROWS[language].map((row) => {
        const line = element("div", "");
        line.append(...[...row].map((letter) => key(letter, () => write(letter))));
        return line;
      }),
      last,
    );
    keys.hidden = false;
  }

  function tap(target, at) {
    if (!menu.hidden && !menu.contains(target)) {
      menu.hidden = true;
      return;
    }
    if (target?.disabled) return;
    if (target?.matches("select")) return openMenu(target);
    if (
      target?.matches(
        "textarea, input:not([type=checkbox], [type=radio], [type=range], [type=file], [type=button], [type=submit])",
      )
    ) {
      target.focus();
      field = target;
      return openKeys();
    }
    if (target) {
      if (!keys.contains(target)) target.focus({ preventScroll: true });
      target.click();
      return;
    }
    const under = document.elementFromPoint(at.x, at.y);
    if (!under) return;
    for (const type of ["pointermove", "pointerdown", "pointerup", "click"]) fire(under, type, at);
  }

  function press() {
    const target = near,
      under = document.elementFromPoint(x, y);
    fling = 0;
    held = {
      x,
      y,
      lastY: y,
      lastAt: performance.now(),
      since: performance.now(),
      target,
      under,
      moving: "",
      guarded: Boolean(target?.matches(GUARDED)),
      done: false,
    };
  }

  function move(now) {
    if (held.done) return;
    if (!held.moving && Math.hypot(x - held.x, y - held.y) > MOVED) {
      held.scroll = scroller(held.under);
      held.moving = held.scroll ? "scroll" : held.under?.matches("canvas") ? "drag" : "nothing";
      if (held.moving === "drag") fire(held.under, "pointerdown", held);
    }
    if (held.moving === "scroll") {
      const step = held.lastY - y;
      held.scroll.scrollTop += step;
      fling = fling * 0.5 + (step / Math.max(8, now - held.lastAt)) * 8;
    }
    if (held.moving === "drag") fire(held.under, "pointermove");
    Object.assign(held, { lastY: y, lastAt: now });
    // A yes to a change, a push or a send needs a pinch that stays, so a passing hand never presses it.
    if (held.guarded && !held.moving && now - held.since >= GUARD) {
      held.done = true;
      tap(held.target, held);
    }
  }

  function release(cancelled = false) {
    const { moving, target, under, guarded, done, scroll } = held,
      at = { x: held.x, y: held.y };
    held = null;
    if (moving === "drag") fire(under, cancelled ? "pointercancel" : "pointerup");
    if (moving === "scroll" && Math.abs(fling) > 1.5) {
      const glide = () => {
        if (held || Math.abs(fling) < 0.6) return;
        scroll.scrollTop += fling * 2;
        fling *= 0.93;
        requestAnimationFrame(glide);
      };
      glide();
    }
    if (!moving && !guarded && !done && !cancelled) tap(target, at);
  }

  function rest() {
    if (held) release(true);
    near?.classList.remove("touch-near");
    near = null;
    point.hidden = true;
    spread = 0;
  }

  // Every camera picture comes through here. It says what the hand does, for the line under the camera.
  function look(hands, now) {
    if (!hands.length) {
      if (now - seen > LOST) rest();
      return held ? "Pinch" : "No hand in the picture";
    }
    const shapes = hands.map((points) => ({
      pinch: gap(points[4], points[8]) / (gap(points[0], points[9]) || 0.001),
      x: (points[4].x + points[8].x) / 2,
      y: (points[4].y + points[8].y) / 2,
      points,
    }));
    if (now - seen > LOST) {
      rest();
      smooth = [steady(), steady()];
      waits = shapes[0].pinch < OPEN;
    }
    seen = now;
    if (shapes.length > 1 && shapes.every(({ pinch }) => pinch < OPEN)) {
      if (held) release(true);
      const wide = gap(shapes[0], shapes[1]),
        middle = { x: innerWidth / 2, y: innerHeight * 0.45 };
      if (spread) wheel(middle, -Math.log(wide / spread) * 900);
      spread = wide;
      waits = true;
      point.hidden = true;
      return "Two hands: zoom";
    }
    spread = 0;
    const wider = (values.reach - 50) * 0.003,
      hand = shapes[0],
      place = (value, from, to, size) => Math.max(2, Math.min(size - 2, ((value - from) / (to - from)) * size));
    x = smooth[0](place(1 - hand.x, AREA.left + wider, AREA.right - wider, innerWidth), now); // the camera sees the hand the other way round
    y = smooth[1](place(hand.y, AREA.top + wider, AREA.bottom - wider, innerHeight), now);
    const pinched = hand.pinch < (held ? OPEN : CLOSE);
    if (waits)
      waits = hand.pinch < OPEN; // a pinch that was there before the hand came in is not a tap
    else if (pinched && !held) press();
    else if (held && !pinched) release();
    if (held) move(now);
    else {
      const next = pressable({ x, y });
      if (next !== near) {
        near?.classList.remove("touch-near");
        next?.classList.add("touch-near");
        near = next;
      }
      const under = document.elementFromPoint(x, y);
      if (under?.matches("canvas")) fire(under, "pointermove", { x, y }, { buttons: 0 });
    }
    point.hidden = false;
    point.style.transform = `translate(${x}px, ${y}px)`;
    point.dataset.state = held ? held.moving || "press" : near ? "near" : "";
    point.style.setProperty("--held", held?.guarded && !held.moving ? Math.min(1, (now - held.since) / GUARD) : 0);
    return held
      ? { scroll: "Scrolling", drag: "Dragging" }[held.moving] || (held.guarded ? "Keep the pinch to confirm" : "Tap")
      : "Point, then pinch to tap";
  }

  return {
    look,
    active: () => on,
    set(wanted) {
      on = wanted;
      if (!on) {
        rest();
        closeKeys();
        menu.hidden = true;
      }
      try {
        localStorage.setItem("eyado-touch", on ? "on" : "off");
      } catch {
        /* it lasts until the page closes */
      }
      onChange(on);
    },
  };
}
