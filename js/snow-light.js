import { clamp01, mix } from "./flora.js?v=1256";

// Match depth to the existing sixteen-inch Wooper scale. Limit extreme drifts
// to the usable bank so the contact area and the controls stay visible.
export function snowRowsOf(depth, woopRows = 0, waterRow = Infinity) {
  if (depth < .75 || !woopRows) return 0;
  const safety = Math.min(woopRows * 1.15, waterRow * .28);
  return Math.max(1, Math.min(Math.floor(safety), Math.round(depth * woopRows / 16)));
}

// Build the palette once per route, using the same daylight and cloud inputs
// as the rest of the scenery. Snow remains readable in shadow without glowing.
export function snowLight(S) {
  const shade = S.night ? [62, 82, 117] : S.dusk ? [133, 148, 184] : [147, 174, 203];
  const crust = S.night ? [137, 169, 204] : S.dusk ? [222, 214, 222] : [242, 248, 253];
  return {
    shade,
    crust: mix(crust, shade, S.cloud * .11),
    at(t) { return mix(this.crust, shade, clamp01(t)); },
  };
}
