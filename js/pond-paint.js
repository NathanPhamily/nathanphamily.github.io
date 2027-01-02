// Screen-space brush data. The pond's existing glyph pass reads this mask for each cell.
const SWATCHES = [
  ["Lake blue", "wooper"], ["Reed green", "leaf"], ["Firefly gold", "gold"],
  ["Petal pink", "pink"], ["Clay orange", "orange"], ["Evening violet", "wooperGill"],
];

export function pondPaint(canvas, pond) {
  const root = document.documentElement;
  const open = document.querySelector("[data-color-open]");
  const tools = document.querySelector("[data-pond-paint]");
  const done = tools.querySelector("[data-paint-done]");
  const swatches = tools.querySelector(".pond-paint__swatches");
  const progress = tools.querySelector(".pond-paint__progress");
  const meter = tools.querySelector("progress");
  const colorLabel = tools.querySelector("[data-paint-color]");
  const brush = tools.querySelector(".pond-paint__brush");
  document.body.append(brush);
  const message = tools.querySelector("[data-painted]");
  const nav = document.querySelector(".hero > .nav");
  const sceneKeys = ["data-side", "data-high", "data-bowl", "data-touring", "data-greet"];
  let active = false, colors = [], selected = 0, mask, cols = 0, rows = 0;
  let first = 0, last = 0, painted = 0, percentage = 0, complete = false;
  let pointer = null, point = null, keyPoint = null;

  for (const [i, [name, token]] of SWATCHES.entries()) {
    const button = document.createElement("button");
    button.className = "key";
    button.type = "button";
    button.setAttribute("aria-label", name);
    button.setAttribute("aria-pressed", String(i === selected));
    button.style.setProperty("--paint-ink", `var(--ink-${token})`);
    button.innerHTML = '<span aria-hidden="true">###</span>';
    button.addEventListener("click", () => {
      swatches.children[selected].setAttribute("aria-pressed", "false");
      selected = i;
      colorLabel.textContent = name;
      const ink = `var(--ink-${token})`;
      tools.style.setProperty("--selected-ink", ink);
      brush.style.setProperty("--selected-ink", ink);
      button.setAttribute("aria-pressed", "true");
    });
    swatches.append(button);
  }

  function readColors() {
    const theme = getComputedStyle(root);
    colors = SWATCHES.map(([, token]) => parseInt(theme.getPropertyValue("--ink-" + token).trim().slice(1), 16));
  }

  function measure() {
    const size = pond.size();
    const rect = canvas.getBoundingClientRect();
    const start = Math.max(0, Math.ceil((Math.max(0, nav.getBoundingClientRect().bottom) - rect.top) / size.ch));
    const end = Math.min(size.rows, Math.floor((Math.min(innerHeight, tools.getBoundingClientRect().top) - rect.top) / size.ch));
    if (mask && size.cols === cols && size.rows === rows && start === first && end === last) return size;
    if (!mask || size.cols !== cols || size.rows !== rows) {
      const next = new Uint8Array(size.cols * size.rows);
      if (mask) for (let y = 0; y < size.rows; y++) for (let x = 0; x < size.cols; x++) {
        next[y * size.cols + x] = mask[Math.floor(y * rows / size.rows) * cols + Math.floor(x * cols / size.cols)];
      }
      mask = next;
    }
    ({ cols, rows } = size);
    first = start; last = end;
    painted = 0;
    for (let i = first * cols; i < last * cols; i++) if ((mask[i] & 15) >= 7) painted++;
    report();
    return size;
  }

  function report() {
    const total = (last - first) * cols;
    const ratio = total > 0 ? painted / total : 0;
    const next = Math.floor(ratio * 100);
    if (next !== percentage) {
      percentage = next;
      meter.value = next;
      progress.textContent = `Painted: ${next}%`;
    }
    if (!complete && ratio >= .98) {
      complete = true;
      message.hidden = false;
      pond.complete();
    }
  }

  function stamp(x, y) {
    const radius = 7;
    for (let dy = -radius; dy <= radius; dy++) {
      const row = y + dy;
      if (row < first || row >= last) continue;
      for (let dx = -radius; dx <= radius; dx++) {
        const col = x + dx;
        if (col < 0 || col >= cols) continue;
        const strength = Math.min(15, Math.round((1 - (dx * dx + dy * dy) / (radius * radius)) * 19));
        if (strength < 1) continue;
        const index = row * cols + col;
        const previous = mask[index] & 15;
        if (previous < 7 && strength >= 7) painted++;
        mask[index] = ((selected + 1) << 4) | Math.max(strength, previous);
      }
    }
  }

  function stroke(end) {
    const from = point || end;
    const steps = Math.max(1, Math.ceil(Math.hypot(end.x - from.x, end.y - from.y) / 2));
    for (let i = 0; i <= steps; i++) {
      stamp(Math.round(from.x + (end.x - from.x) * i / steps), Math.round(from.y + (end.y - from.y) * i / steps));
    }
    point = end;
    report();
    pond.refresh();
  }

  function cell(event) {
    const { cw, ch } = measure(), rect = canvas.getBoundingClientRect();
    return { x: Math.floor((event.clientX - rect.left) / cw), y: Math.floor((event.clientY - rect.top) / ch) };
  }

  function ink(index, rgb) {
    const grey = ((rgb >> 16 & 255) * 54 + (rgb >> 8 & 255) * 183 + (rgb & 255) * 19) >> 8;
    const value = mask[index];
    if (!value) return grey * 0x010101;
    const color = colors[(value >> 4) - 1], strength = value & 15;
    const blend = channel => (grey * (15 - strength) + channel * strength) / 15;
    return (blend(color >> 16 & 255) << 16) | (blend(color >> 8 & 255) << 8) | blend(color & 255);
  }

  function close() {
    if (!active) return;
    active = false; tools.hidden = true; brush.hidden = true;
    delete root.dataset.painting;
    canvas.removeAttribute("tabindex");
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", label);
    if (pointer !== null && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
    pointer = point = keyPoint = mask = null;
    pond.refresh();
    if (open.offsetWidth) open.focus({ preventScroll: true });
  }

  let label;
  open.parentElement.hidden = false;
  open.disabled = true;
  open.addEventListener("click", () => {
    if (!pond.ready()) return;
    pond.start();
    label = canvas.getAttribute("aria-label");
    active = true; tools.hidden = false; root.dataset.painting = "";
    complete = false; message.hidden = true; percentage = 0;
    progress.textContent = "Painted: 0%";
    meter.value = 0;
    readColors();
    measure();
    canvas.tabIndex = 0;
    canvas.setAttribute("role", "application");
    canvas.setAttribute("aria-label", "Paint the pond. Arrow keys paint in that direction. Enter or Space paints this spot. Escape exits.");
    canvas.focus({ preventScroll: true });
    pond.refresh();
  });
  done.addEventListener("click", close);
  for (const event of ["resize", "scroll"]) addEventListener(event, () => { if (active) measure(); }, { passive: true });
  canvas.addEventListener("webglcontextlost", () => { open.parentElement.hidden = true; });
  canvas.addEventListener("webglcontextrestored", () => { open.parentElement.hidden = false; });

  function pointerEvent(event) {
    if (!active) return;
    event.stopImmediatePropagation();
    if (event.type === "pointermove" && event.pointerType === "mouse") {
      brush.hidden = false;
      brush.style.left = event.clientX + "px";
      brush.style.top = event.clientY + "px";
    }
    if (event.type === "pointerdown" && pointer === null && event.button === 0) {
      pointer = event.pointerId; point = keyPoint = null;
      canvas.setPointerCapture(pointer);
      stroke(cell(event));
    } else if (event.pointerId === pointer) {
      if (event.type === "pointermove") stroke(cell(event));
      else if (event.type !== "pointerdown") pointer = point = null;
    }
  }
  for (const event of ["pointerdown", "pointermove", "pointerup", "pointercancel", "lostpointercapture"]) {
    canvas.addEventListener(event, pointerEvent, true);
  }
  canvas.addEventListener("pointerleave", () => { brush.hidden = true; });
  canvas.addEventListener("touchstart", event => {
    if (active) event.stopImmediatePropagation();
  }, { capture: true, passive: true });
  canvas.addEventListener("keydown", event => {
    if (!active) return;
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!move && !["Enter", " "].includes(event.key)) return;
    event.preventDefault();
    measure();
    if (!keyPoint) keyPoint = { x: cols >> 1, y: (first + last) >> 1 };
    const [dx, dy] = move || [0, 0];
    const end = { x: Math.max(0, Math.min(cols - 1, keyPoint.x + dx * 4)),
      y: Math.max(first, Math.min(last - 1, keyPoint.y + dy * 4)) };
    point = keyPoint; keyPoint = end;
    stroke(end); point = null;
  });
  document.addEventListener("keydown", event => {
    if (!active || event.defaultPrevented || event.key !== "Escape" || document.querySelector("dialog[open]")) return;
    event.preventDefault();
    close();
  });
  new MutationObserver(records => {
    if (!active) return;
    if (root.matches(':is([data-side="moving"], [data-side="vale"], [data-high]:not([data-high=""]), [data-bowl], [data-touring], [data-greet])')) close();
    else if (records.some(record => record.attributeName === "data-theme")) { readColors(); pond.refresh(); }
  }).observe(root, { attributes: true, attributeFilter: [...sceneKeys, "data-theme"] });

  return {
    prepare() { if (!active) return null; if (cols !== pond.size().cols || rows !== pond.size().rows) measure(); return ink; },
    enable() { open.disabled = false; },
    stipple: i => mask && (mask[i] & 15) > 4 && (i + Math.floor(i / cols)) % 2 === 0,
    cursor: () => active && keyPoint,
    close,
  };
}
