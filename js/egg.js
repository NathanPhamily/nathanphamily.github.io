// The egg beside "Still in the egg.": a cream Pokémon egg with green spots. It wobbles
// now and then, and sometimes cracks just enough for someone inside to peek out and blink
const egg = document.querySelector("[data-egg]");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// The shell, and its spots on the same grid ("@" marks a spot)
const SHELL = [
  "      .---.      ",
  "    .'     '.    ",
  "   /         \\   ",
  "  /           \\  ",
  " |             | ",
  " |             | ",
  "|               |",
  "|               |",
  " \\             / ",
  "  \\           /  ",
  "   '.       .'   ",
  "     '-----'     ",
];
const SPOTS = [
  "                 ",
  "       @@@       ",
  "      @@@@@      ",
  "       @@@       ",
  "  @@         @@  ",
  "  @@@       @@@  ",
  "   @         @@  ",
  "                 ",
  "      @@@        ",
  "     @@@@@       ",
  "      @@@        ",
  "                 ",
];
const CRACK_TOP = ["|/\\/\\/\\/\\/\\/\\/\\/|", "                 "];
const CRACK_BOTTOM = ["|\\/\\/\\/\\/\\/\\/\\/\\|", "                 "];
const BLANK = ["", ""];
const row = (i) => [SHELL[i], SPOTS[i]];
const rows = (a, b) => Array.from({ length: b - a }, (_, k) => row(a + k));

// Every frame is 13 rows tall, so the egg doesn't jump around while it cracks
const FRAMES = {
  whole: [BLANK, ...rows(0, 12)],
  crack: [BLANK, ...rows(0, 6), CRACK_TOP, ...rows(7, 12)],
  // The top lifts a row, and there are eyes in the gap
  peek: [...rows(0, 6), CRACK_TOP, ["      •   •      ", ""], CRACK_BOTTOM, ...rows(8, 12)],
  blink: [...rows(0, 6), CRACK_TOP, ["      -   -      ", ""], CRACK_BOTTOM, ...rows(8, 12)],
};

function line([shell, spots]) {
  // Inside the outline: the shell's fill, and its spots
  const left = shell.search(/\S/), right = shell.length - 1 - [...shell].reverse().join("").search(/\S/);
  let out = "";
  for (let i = 0; i < shell.length; i++) {
    const c = shell[i];
    if (c === "•") out += "<b>•</b>";
    else if (c === " " && spots && i > left && i < right) out += spots[i] === "@" ? "<i>@</i>" : "<span>:</span>";
    else out += c;
  }
  return out;
}
function show(name) {
  egg.innerHTML = FRAMES[name].map(line).join("\n");
}

let timers = [];
const later = (ms, fn) => timers.push(setTimeout(fn, ms));
function wobble() {
  if (reduceMotion.matches) return;
  egg.classList.remove("is-wobbling");
  void egg.offsetWidth; // restarting the animation
  egg.classList.add("is-wobbling");
}
function hatchPeek() {
  timers.forEach(clearTimeout);
  timers = [];
  wobble();
  later(700, () => show("crack"));
  later(1300, () => show("peek"));
  later(2100, () => show("blink"));
  later(2250, () => show("peek"));
  later(3000, () => show("crack"));
  later(3500, () => { show("whole"); schedule(); });
}

// Wobbling every so often; every few wobbles, a peek
let count = 0;
function schedule() {
  later(5000 + Math.random() * 5000, () => {
    if (document.hidden || reduceMotion.matches) return schedule();
    if (++count % 3 === 0) hatchPeek();
    else { wobble(); schedule(); }
  });
}

if (egg) {
  show("whole");
  egg.addEventListener("click", hatchPeek);
  schedule();
}
