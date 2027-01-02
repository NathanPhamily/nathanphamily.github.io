# Wooper Pond

Nathan Pham’s engineering portfolio: an ASCII Pokémon pond with project writeups, a 30-second tour, and a résumé a recruiter can open from the first screen.

Live site: [nathanphamily.github.io](https://nathanphamily.github.io/) · [Projects](https://nathanphamily.github.io/projects.html)

## Featured work

| Project | What you can explore |
| --- | --- |
| [MICHILLION](https://nathanphamily.github.io/projects.html#michillion) | Daily U-M trivia. Live at [michillion.com](https://michillion.com). |
| [CALEB](https://nathanphamily.github.io/projects.html#caleb) | Two-of-three sensor vote on a tabletop braking prototype. |
| [ThermistorDAQ](https://nathanphamily.github.io/projects.html#thermistordaq) | 1.5 × 1.5 inch STM32 board that sends thermistor readings over CAN. |
| [This Pond](https://nathanphamily.github.io/projects.html#this-pond) | The site itself: ASCII renderer, river, dive, and Fusion Cave. |

## Run locally

Serve the repository from its root:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open [http://127.0.0.1:8765/](http://127.0.0.1:8765/) for the pond, [Projects](http://127.0.0.1:8765/projects.html), or the [river](http://127.0.0.1:8765/#mountains).

The site is plain HTML, CSS, and JavaScript. The ASCII renderer is in [js/ascii.js](js/ascii.js).
