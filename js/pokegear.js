// The Pokégear on the Contact page: copying the email, saving a contact card, and the clock
const mail = document.querySelector("[data-email]"), said = document.querySelector("[data-said]");
const ask = document.querySelector("[data-ask]"), copy = document.querySelector("[data-copy]");

copy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(mail.textContent.trim());
    copy.textContent = "Copied!";
  } catch {
    getSelection().selectAllChildren(mail);
    copy.textContent = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? "Press ⌘C" : "Press Ctrl+C";
  }
  clearTimeout(copy.t);
  copy.t = setTimeout(() => { copy.textContent = "Copy"; }, 1500);
});

// "Register NATHAN's number?" YES saves a contact card (no phone number, just email and links)
const CARD = [
  "BEGIN:VCARD", "VERSION:3.0", "FN:Nathan Pham", "N:Pham;Nathan;;;",
  "EMAIL:napham@umich.edu",
  "URL:https://www.linkedin.com/in/nathan-pham-517514344/",
  "URL:https://github.com/NathanPhamily",
  "END:VCARD", "",
].join("\r\n");
document.querySelector("[data-yes]").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([CARD], { type: "text/vcard" }));
  a.download = "nathan-pham.vcf";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  answer("Registered NATHAN in your POKéGEAR!");
});
document.querySelector("[data-no]").addEventListener("click", () => { ask.hidden = true; copy.focus(); });
function answer(line) {
  ask.hidden = true;
  said.textContent = line;
  said.tabIndex = -1;
  said.focus();
}

// The clock up top keeps Ann Arbor's time, like the pond
const clock = document.querySelector("[data-clock]");
const fmt = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Detroit" });
const tick = () => { clock.textContent = fmt.format(new Date()); };
tick();
setInterval(tick, 15000);
