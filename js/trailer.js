// MICHILLION's trailer, in a box of its own over the page. Nothing of it is fetched until somebody asks for it
import { onStage } from "./bits.js?v=1258";

const box = document.querySelector("#trailer"), opener = document.querySelector("[data-trailer]");
if (box?.showModal && opener) {
  const film = box.querySelector("video");
  const stage = onStage(box, "tour", () => {
    if (!film.src) film.src = film.dataset.src;
    box.showModal();
    film.currentTime = 0;
    film.focus({ focusVisible: false });
    film.play().catch(() => {}); // (its own controls are there)
  }, { sounds: ["glide", "sink"] }).listen();
  opener.addEventListener("click", () => stage.open());
  box.addEventListener("click", (e) => { if (e.target === box) stage.shut(); });
  box.addEventListener("close", () => { film.pause(); opener.focus({ focusVisible: false }); });
  opener.hidden = false;
}
