// A small tick as the menu cursor lands on something (only with the sound on; js/previews.js already
// plays the press). The looks: css/buttons.css
import { sfx } from "./sound.js";

const MENU = ".hero .paths a:not(:first-child), .hero .intro .trainerLink, #links a, #links button, .dexlist__tab, .nav__pages a, .dive-nav a";
const mouse = matchMedia("(hover: hover)");
let over = null;
document.addEventListener("pointerover", (e) => {
  if (e.pointerType !== "mouse" || !mouse.matches) return;
  const item = e.target.closest?.(MENU) || null;
  if (item !== over && item) sfx("cursor");
  over = item;
}, { passive: true });
