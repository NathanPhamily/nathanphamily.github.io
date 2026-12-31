# Nathan Pham · Engineering portfolio

I'm a University of Michigan engineering student interested in embedded systems, digital logic, and interactive software. This portfolio brings together my project writeups and the demos I built to explain them.

[Live portfolio](https://nathanphamily.github.io/) · [Projects](https://nathanphamily.github.io/projects.html) · [Interactive mountain scene](https://nathanphamily.github.io/#mountains)

## Featured work

| Project | What you can explore |
| --- | --- |
| [CALEB](https://nathanphamily.github.io/projects.html#caleb) | Try the two-of-three sensor vote on our team's collision-detection prototype and see the tabletop test setup. |
| [ThermistorDAQ](https://nathanphamily.github.io/projects.html#thermistordaq) | Trace a temperature reading from a thermistor through an STM32 to the CAN bus on a board for Michigan Supermileage. |
| [MICHILLION](https://nathanphamily.github.io/projects.html#michillion) | A daily trivia game about U-M and Ann Arbor. [Play today's game](https://michillion.com). |
| [Wooper Pond](https://nathanphamily.github.io/#mountains) | Explore an ASCII landscape with animated water, rotating visitors, and mouse, touch, and keyboard interactions. |

## Run locally

Serve the repository from its root with Python 3.

```sh
python -m http.server 8000
```

Open [localhost:8000](http://localhost:8000/) for the pond, or [open the valley directly](http://localhost:8000/#mountains).

The site uses HTML, CSS, and JavaScript modules. The shared character renderer lives in [js/ascii.js](js/ascii.js), with a WebGL glyph atlas and Canvas fallback. Valley behavior and input live in [js/meadow.js](js/meadow.js) and [js/meadow-controls.js](js/meadow-controls.js). GitHub Pages hosts the site from this repository.
