// Whose body is under a point: a small map of each one's shape, so the gaps in its box don't count
import { whiteOf } from "./cast.js";
const N = 40, maps = new WeakMap();
function shapeOf(def) {
  if (maps.has(def)) return maps.get(def);
  if (!def.img?.naturalWidth) return null;
  const c = document.createElement("canvas"); c.width = c.height = N;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(whiteOf(def), 0, 0, N, N);
  const d = g.getImageData(0, 0, N, N).data, map = Uint8Array.from({ length: N * N }, (_, i) => d[i * 4 + 3] > 50);
  maps.set(def, map);
  return map;
}
export const within = (b, p) => !!b && p.x >= b[0] && p.x <= b[0] + b[2] && p.y >= b[1] && p.y <= b[1] + b[3];
export function onBody(def, b, flip, p) {
  if (!within(b, p)) return false;
  const map = shapeOf(def);
  if (!map) return true;
  const u = (p.x - b[0]) / b[2], x = Math.floor((flip ? 1 - u : u) * N), y = Math.floor(((p.y - b[1]) / b[3]) * N);
  for (let j = Math.max(0, y - 2); j <= Math.min(N - 1, y + 2); j++) for (let i = Math.max(0, x - 2); i <= Math.min(N - 1, x + 2); i++) if (map[j * N + i]) return true;
  return false;
}
// The one in front: the list goes from front to back, [def, box, flip, who]. (With a little to spare round
// the edge, for the small quick ones)
export function frontmost(list, p) {
  return (list.find(([def, b, flip]) => onBody(def, b, flip, p)) || list.find(([, b]) => within([b[0] - 10, b[1] - 10, b[2] + 20, b[3] + 20], p)))?.[3] || null;
}
