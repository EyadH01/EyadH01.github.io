// Turns the hand points of each camera picture into things to do: a held gesture, a swipe or a pinch.
const HOLD = 550,
  GAP = 300,
  REPEAT = 450,
  STILL = 0.09,
  SWIPE = 0.26,
  SWIPE_TIME = 450;
const distance = (a, b) => Math.hypot((a.x - b.x) * (16 / 9), a.y - b.y);

export function handShape(points) {
  const [wrist, palm] = [points[0], points[9]],
    size = distance(wrist, palm) || 0.001;
  const straight = [
    [8, 6],
    [12, 10],
    [16, 14],
    [20, 18],
  ].filter(([tip, middle]) => distance(points[tip], wrist) > distance(points[middle], wrist) * 1.08).length;
  return {
    palm,
    open: straight >= 4,
    pinch: distance(points[4], points[8]) / size,
    indexOut: distance(points[8], wrist) / size > 1.05,
  };
}

export function followHand({ repeats, onHold, onSwipe, onDrag }) {
  let held = null,
    trail = [],
    pinching = null,
    quietUntil = 0;

  function hold(name, palm, now) {
    if (held && name === held.name && palm) {
      if (distance(palm, held.palm) > STILL) held = { name, palm, since: now, seen: now, fired: 0 };
      held.seen = now;
    } else if (name && (!held || now - held.seen > GAP || held.other === name))
      held = { name, palm, since: now, seen: now, fired: 0 };
    else if (held && now - held.seen > GAP) held = null;
    if (held) held.other = name && name !== held.name ? name : "";
    if (!held || held.seen !== now || now < quietUntil) return;
    const ready = held.fired ? repeats(name) && now - held.fired > REPEAT : now - held.since >= HOLD;
    if (ready) {
      held.fired = now;
      onHold(name);
    }
  }

  function swipe(shape, now) {
    trail = shape?.open
      ? [...trail.filter((step) => now - step.now < SWIPE_TIME), { ...shape.palm, now }]
      : trail.filter((step) => now - step.now < GAP);
    if (!shape?.open || trail.length < 3 || now < quietUntil) return;
    const across = shape.palm.x - trail[0].x,
      down = shape.palm.y - trail[0].y;
    if (Math.abs(across) < SWIPE || Math.abs(down) > Math.abs(across) * 0.6) return;
    trail = [];
    held = null;
    quietUntil = now + 900;
    onSwipe(across < 0 ? "right" : "left"); // The camera sees the hand the other way round.
  }

  function look(points, gesture, now, signsOnly = false) {
    const shape = points ? handShape(points) : null;
    if (signsOnly) {
      pinching = null;
      trail = [];
      hold(gesture, shape?.palm, now);
      return {
        state: held && gesture ? (held.fired ? "done" : "hold") : "hand",
        name: held?.name || "",
        progress: held?.fired ? 1 : held ? Math.min(1, (now - held.since) / HOLD) : 0,
      };
    }
    const pinched = shape?.indexOut && shape.pinch < (pinching ? 0.5 : 0.32) && !gesture.startsWith("Thumb");
    if (pinched) {
      if (pinching) onDrag(pinching.x - shape.palm.x, shape.palm.y - pinching.y);
      pinching = shape.palm;
      held = null;
      trail = [];
      return { state: "pinch", name: "", progress: 1 };
    }
    pinching = null;
    swipe(shape, now);
    hold(gesture, shape?.palm, now);
    if (held)
      return {
        state: held.fired ? "done" : "hold",
        name: held.name,
        progress: held.fired ? 1 : Math.min(1, (now - held.since) / HOLD),
      };
    return { state: shape ? "hand" : "none", name: "", progress: 0 };
  }
  // A snap ends in a closed hand, which must not count as a sign of its own.
  look.quiet = (now, time) => {
    quietUntil = now + time;
    held = null;
    trail = [];
  };
  return look;
}
