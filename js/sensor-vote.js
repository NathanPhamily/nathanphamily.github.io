const demo = document.querySelector("[data-sensor-vote]");
const sensors = [...demo.querySelectorAll("input")];
const terms = demo.querySelectorAll(".sensor-vote__pairs span");
const result = demo.querySelector("output");

const wires = demo.querySelectorAll(".wire");
const signal = demo.querySelector(".signal");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

function setActive(element, name, on, target = element) {
  if (element.classList.contains(name) === on) return;
  element.classList.toggle(name, on);
  target.getAnimations().find(animation => animation.id === "vote-pulse")?.cancel();
  if (on && !demo.hidden && !reducedMotion.matches) {
    target.animate({ scale: [1, 1.06, 1] }, {
      id: "vote-pulse", duration: 240, easing: "ease-out"
    });
  }
}

function showVote() {
  const votes = sensors.map(sensor => sensor.checked);
  const [a, b, c] = votes;
  const matches = [a && b, b && c, a && c];
  const active = [];
  matches.forEach((on, index) => {
    terms[index].classList.toggle("is-active", on);
    if (on) active.push(terms[index].textContent);
  });
  const count = votes.filter(Boolean).length;
  wires.forEach((wire, i) => {
    const label = wire.querySelector("b");
    setActive(wire, "active", votes[i], label);
    label.textContent = "ABC"[i] + (votes[i] ? " 1" : " 0");
  });
  signal.textContent = active.length ? "BRAKE" : "CLEAR";
  setActive(signal, "brake", !!active.length);
  const decision = active.length ? "Brake requested by " + active.join(", ") : "No brake request";
  result.textContent = count + " of 3 votes. " + decision + ".";
}

demo.addEventListener("change", showVote);
demo.querySelector("button").addEventListener("click", () => {
  sensors.forEach((sensor, index) => { sensor.checked = index === 0; });
  showVote();
});
window.addEventListener("pageshow", showVote);
showVote();
demo.hidden = false;
