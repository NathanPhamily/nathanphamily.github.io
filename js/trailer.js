// MICHILLION's trailer plays on the project front. Nothing of it is fetched until somebody asks for it.
// If the video does not start, the poster, summary, Play today's game and How I made it stay on screen.
const opener = document.querySelector("[data-trailer]");
if (opener) {
  const front = () => document.querySelector("#front-michillion") || document.querySelector("#michillion > .front");
  let film = null;

  const keepPoster = () => {
    const box = front();
    if (!box) return;
    box.classList.remove("is-playing");
    if (film) { film.pause(); film.hidden = true; }
  };

  const playHere = () => {
    const box = front(), pic = box?.querySelector(".front__pic");
    if (!pic) return;
    if (!film) {
      film = document.createElement("video");
      film.className = "front__film";
      film.controls = true;
      film.playsInline = true;
      film.preload = "none";
      film.poster = "assets/michillion-home.webp";
      film.setAttribute("aria-label", "MICHILLION trailer");
      film.addEventListener("error", keepPoster);
      film.addEventListener("ended", () => box.classList.remove("is-playing"));
      pic.append(film);
    }
    film.hidden = false;
    pic.scrollIntoView({ block: "nearest", behavior: "instant" });
    if (!film.src) film.src = "assets/michillion-trailer.mp4";
    const start = film.play();
    if (start) start.then(() => box.classList.add("is-playing")).catch((err) => { if (err?.name !== "AbortError") keepPoster(); });
    else keepPoster();
  };

  opener.addEventListener("click", playHere);
  opener.hidden = false;
}
