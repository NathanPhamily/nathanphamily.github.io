// One translucent pixel per occupied ASCII cell.
export const vivid = new URLSearchParams(location.search).get("ink") !== "old";
export function tintLayer() {
  const tile = document.createElement("canvas"), g = tile.getContext("2d");
  let frame;
  return {
    begin(w,h) {
      if (!vivid) return;
      if (!frame || tile.width !== w || tile.height !== h) {
        tile.width=w; tile.height=h; frame=g.createImageData(w,h);
      }
      frame.data.fill(0);
      return frame.data;
    },
    draw(ctx,w,h) {
      if (!frame) return;
      g.putImageData(frame,0,0);
      ctx.save(); ctx.imageSmoothingEnabled=false;
      ctx.drawImage(tile,0,0,w,h);
      ctx.restore();
    }
  };
}
