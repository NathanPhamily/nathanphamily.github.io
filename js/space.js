// Room to swim: no two Pokémon pass through each other. Each body is an oval with a middle (x, y),
// half its width and height (rx, ry), how fast it's going sideways (vx) and a mass. The smaller one
// goes round and the bigger one holds its course; a mass of Infinity never gives way. They see each
// other coming and rise or sink early. Partners in a scene (the same `close`) come right up to
// each other instead of giving a wide berth.
const PAD = 5;
// How much of the full reach is left this far along (0 to 1) a body: an oval a little squarer than a true one,
// for the fins and tails, or one that fills its corners (`full`)
const reach = (u, full) => (full ? (1 - u ** 6) ** (1 / 6) : Math.cbrt(1 - u * u * u));

export function keepApart(bodies, k, lo, hi, ahead = true) {
  const n = bodies.length;
  for (const b of bodies) b.want = 0;
  const share = (a, b) => (a.mass === Infinity ? 0 : b.mass === Infinity ? 1 : b.mass / (a.mass + b.mass));
  // Which way round: 1 has a above b. (The smaller one takes the other way if there isn't room for it)
  const which = (a, b, i) => {
    const side = b.y > a.y || (b.y === a.y && i % 2) ? 1 : -1, [s, l, way] = share(a, b) >= 0.5 ? [a, b, -side] : [b, a, side];
    const room = (w) => (w < 0 ? l.y - l.ry - lo : hi - l.y - l.ry) >= s.ry * 1.8;
    return room(way) || !room(-way) ? side : -side;
  };
  const free = (b, side) => (side < 0 ? b.y - b.ry > lo : b.y + b.ry < hi);
  // Seeing it coming
  if (ahead) for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) {
    const a = bodies[i], b = bodies[j];
    if ((a.mass === Infinity && b.mass === Infinity) || (a.close && a.close === b.close)) continue;
    const Ry = (a.ry + b.ry) * 1.08 + PAD * k, dy = b.y - a.y, dx = b.x - a.x;
    if (Math.abs(dy) >= Ry) continue;
    const Rx = a.rx + b.rx, closing = (dx > 0 ? 1 : -1) * (a.vx - b.vx), lead = (closing > 0.05 ? 70 + closing * 30 : 18) * k, gap = Math.abs(dx) - Rx;
    if (gap >= lead) continue;
    const near = 1 - Math.max(0, gap) / lead, side = which(a, b, i), go = Math.min(4 * k, (Ry - side * dy) * near * 0.16);
    a.want -= side * go * share(a, b); b.want += side * go * share(b, a);
  }
  if (ahead) for (const b of bodies) if (b.mass !== Infinity) {
    const m = b.mind;
    m.drift = (m.drift || 0) * 0.7 + b.want * 0.3;
    if (Math.abs(m.drift) > 0.01) { b.y += m.drift; b.dy = m.drift; }
  }
  // And whatever's left over: up or down until they're clear, or sideways where there's no room for that
  for (let pass = 0; pass < 20; pass++) {
    let moved = false;
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) {
      const a = bodies[i], b = bodies[j];
      if (a.mass === Infinity && b.mass === Infinity) continue;
      const Rx = a.rx + b.rx + PAD * k, Ry = a.ry + b.ry + PAD * k;
      const dx = b.x - a.x, dy = b.y - a.y, u = dx / Rx, v = dy / Ry;
      const full = a.full || b.full, au = Math.abs(u), av = Math.abs(v);
      if (au >= 1 || av >= reach(au, full) - 0.001) continue;
      const side = which(a, b, i), over = Ry * reach(au, full) - side * dy;
      let sa = share(a, b), sb = 1 - sa;
      if (!free(a, -side)) { sa = 0; sb = b.mass === Infinity ? 0 : 1; }
      if (!free(b, side)) { sb = 0; sa = a.mass === Infinity || !free(a, -side) ? 0 : 1; }
      const way = dx > 0 || (dx === 0 && i % 2) ? 1 : -1, out = Rx * reach(av, full) - Math.abs(dx), wa = share(a, b);
      // (in a crowd going the same way, whichever is the shorter move: they'd jam if they could only go up and down)
      const shuffle = out < over && wa > 0.2 && wa < 0.8 && Math.abs(a.vx - b.vx) < 1.5 * k;
      moved = true;
      if ((sa || sb) && !shuffle) { a.y -= side * over * sa; a.dy = (a.dy || 0) - side * over * sa; b.y += side * over * sb; b.dy = (b.dy || 0) + side * over * sb; continue; }
      a.x -= way * out * wa; a.dx = (a.dx || 0) - way * out * wa; b.x += way * out * (1 - wa); b.dx = (b.dx || 0) + way * out * (1 - wa);
    }
    if (!moved) break;
  }
  // (never all at once: a big shove is spread over a few ticks)
  const most = 26 * k;
  for (const b of bodies) if (b.mass !== Infinity && (b.dx || b.dy)) b.move(Math.max(-most, Math.min(most, b.dx || 0)), Math.max(-most, Math.min(most, b.dy || 0)));
}

// Moved over by (dx, dy): whatever speed it had against that is gone, or it would build up and win
export function nudge(o, x, y, dx, dy) {
  o[x] += dx; o[y] += dy;
  if (o.vx * dx < 0) o.vx = 0;
  if (o.vy * dy < 0) o.vy = 0;
}

// How far up or down (the way `side` says) a scene partner has to be moved to stay clear of the other
export function clear(a, b, side) {
  const u = (a.x - b.x) / ((a.w + b.w) * 0.5), Ry = (a.h + b.h) * 0.5;
  if (Math.abs(u) >= 1) return 0;
  return side * Math.max(0, Ry * reach(Math.abs(u), a.full || b.full) - side * (a.y - b.y));
}
