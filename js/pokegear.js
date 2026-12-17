const mail = document.querySelector("[data-email]");
const said = document.querySelector("[data-said]");
const copy = document.querySelector("[data-copy]");
copy.hidden = false;
let reset;
copy.addEventListener("click", async () => {
  clearTimeout(reset);
  said.textContent = "";
  try {
    await navigator.clipboard.writeText(mail.textContent.trim());
    said.textContent = "Email copied.";
    reset = setTimeout(() => { said.textContent = ""; }, 3500);
  } catch {
    window.getSelection()?.selectAllChildren(mail);
    said.textContent = "Select the email address and choose Copy.";
  }
});

// The clock up top keeps Ann Arbor's time, like the pond
const clock = document.querySelector("[data-clock]");
const fmt = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Detroit" });
const tick = () => { clock.textContent = fmt.format(new Date()); };
tick();
setInterval(tick, 15000);
