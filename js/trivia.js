// MICHILLION's "Try one" page: one question from the real game, with its answers and points. The
// answer runs a squirrel up the street, as far as it's rare. (Nothing is saved or sent anywhere)
import { sfx } from "./sound.js";

const form = document.querySelector("[data-trivia]");
const input = form.querySelector("input"), street = form.querySelector(".trivia__street"), said = form.querySelector(".trivia__said");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const TIERS = [
  ["Buckeye", 10, "Even Ohio got that one."], ["Campus Tour", 15, "They point it out on the tour."],
  ["Freshman", 30, "You’ve been here a semester."], ["Senior", 60, "You actually know this place."],
  ["Leaders and Best", 85, "Almost nobody says that."], ["One in a Michillion", 100, "The one 100-point answer."],
];
// (each line's answers score that tier; "|" is another way of saying the same one)
const ANSWERS = [
  "deer|white tailed deer,squirrel|fox squirrel,raccoon,bear|black bear",
  "wolf|gray wolf|wolves,coyote,moose,rabbit|cottontail,fox|red fox,skunk,chipmunk",
  "beaver,opossum|possum,elk,turkey|wild turkey,goose|canada goose|geese,bald eagle|eagle,groundhog|woodchuck,turtle,frog,duck",
  "porcupine,otter|river otter,muskrat,bat,owl,hawk,bobcat,snake,robin,heron,trout,badger,mouse|mice,mole",
  "mink,weasel,fisher,marten,loon,swan,snapping turtle,salamander,sandhill crane|crane,snowshoe hare|hare,shrew,vole,flying squirrel,osprey,sturgeon,pheasant,lynx,cougar,massasauga|massasauga rattlesnake",
  "wolverine",
].map((line) => line.split(",").map((a) => a.split("|")));

const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim().replace(/^(an?|the) /, "");
function find(text) {
  const t = plain(text), forms = [t, t.replace(/s$/, ""), t.replace(/es$/, "")];
  for (const [tier, row] of ANSWERS.entries()) for (const names of row) if (names.some((n) => forms.includes(n))) return { tier, name: names[0] };
  return null;
}

const runner = document.createElement("li"), art = document.createElement("pre");
runner.className = "trivia__runner";
art.textContent = String.raw`
  ,;;;,       ,_,
 ;;;;;;;    _/ o \
 ;;' ;;;  /'      o
  '  ;;; /   ,__./
    ;;;; |  /==@
   ;;;;; |  _\
   ';;;;;/   \_,
     '"";_____))`.slice(1).replace(/\\\\/g, "\\");
runner.append(art);
street.append(runner, ...TIERS.map(([, points]) => {
  const mark = document.createElement("li");
  mark.className = "trivia__mark"; mark.textContent = points; mark.style.setProperty("--at", points);
  return mark;
}));

const line = (cls, text) => Object.assign(document.createElement("p"), { className: cls, textContent: text });
form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!input.value.trim()) { said.replaceChildren(line("", "Type an animal first.")); input.focus(); return; }
  const hit = find(input.value), name = hit && hit.name[0].toUpperCase() + hit.name.slice(1);
  const [tier, points, tell] = hit ? TIERS[hit.tier] : ["", 0, ""];
  form.dataset.tier = hit ? hit.tier : "none";
  form.style.setProperty("--to", points);
  for (const m of street.querySelectorAll(".trivia__mark")) m.classList.toggle("is-on", +m.textContent <= points);
  const best = +form.dataset.best || 0;
  form.dataset.best = Math.max(best, points);
  said.replaceChildren(...(hit
    ? [line("trivia__points", "+" + points), line("trivia__tier", `${name}: ${tier}`), line("", tell + (points < 100 ? " Can you find a rarer one?" : ""))]
    : [line("trivia__tier", "No points"), line("", "That one isn’t in this sample. Try another animal.")]));
  sfx(points === 100 ? "caught" : points ? "stamp" : "button");
  if (!calm.matches && points) art.animate([{ translate: "0 0" }, { translate: "0 -7px" }, { translate: "0 0" }], { duration: 170, iterations: Math.max(2, Math.round(points / 20)), easing: "ease-in-out" });
  input.select();
});
form.hidden = false;
