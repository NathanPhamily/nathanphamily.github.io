const demo = document.querySelector("[data-sensor-vote]");
const sensors = [...demo.querySelectorAll("input")];
const terms = demo.querySelectorAll(".sensor-vote__pairs span");
const result = demo.querySelector("output");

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
