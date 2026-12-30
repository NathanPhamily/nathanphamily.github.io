import { createTag } from "./tag.js";
// Buttons follow the painted hitboxes. Only a visitor captures a touch, so swiping
// anywhere else in the landscape still scrolls the page.
export function meadowControls(canvas, meadow, grid, redraw) {
  const layer = document.createElement("div");
  layer.className = "vale__visitors";
  layer.style.cssText = "position:absolute;inset:0;pointer-events:none";
  canvas.parentElement.append(layer);
  // A gesture on a character belongs to that visitor. The scene switcher
  // still receives swipes and arrow keys elsewhere in the valley.
  for (const type of ["touchstart","touchend","keydown"]) {
    layer.addEventListener(type, e => e.stopPropagation());
  }
  // The battle box over whoever you point at, tab to or tap
  const tagEl = Object.assign(document.createElement("div"), { className: "tag", hidden: true, ariaHidden: "true" }), tag = createTag(tagEl);
  canvas.parentElement.append(tagEl);
  let about = null, until = 0;
  // (WOOPER's the same one as on the pond, as far along as it is there)
  const grown = () => { try { return Math.floor((JSON.parse(localStorage.getItem("pond"))?.xp?.wooper || 0) / 3); } catch { return 0; } };
  const label = () => {
    if (about && until && performance.now() > until) about = null;
    if (!about?.box || about.held || about.toss || about.leaving) return tag.hide();
    tag.show({ key: "vale" + about.id, name: meadow.name(about).toUpperCase(), lv: meadow.lv(about) + (about.id ? 0 : grown()), shiny: meadow.shiny(about) }, about.box, grid.W);
  };
  const buttons = new Map();
  let gesture;
  const point = e => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX-r.left)*grid.W/r.width,(e.clientY-r.top)*grid.H/r.height];
  };
  function finish(cancelled) {
    if (!gesture) return;
    const {m,moved,vx=0,vy=0,at=0} = gesture;
    gesture = null;
    // (thrown as fast as it was going; held still a moment, it just drops)
    const still = performance.now()-at > 90;
    if (moved) meadow.release(m,cancelled,still?0:vx,still?0:vy);
    if (moved) redraw();
  }
  function create(m) {
    const b = document.createElement("button");
    b.type = "button";
    b.style.cssText = "position:absolute;left:0;top:0;padding:0;border:0;border-radius:16%;background:transparent;color:inherit;pointer-events:auto;touch-action:none;cursor:grab";
    let suppress = false;
    b.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") { about = m; until = 0; label(); } });
    b.addEventListener("pointerleave", e => { if (e.pointerType === "mouse" && about === m) { about = null; label(); } });
    b.addEventListener("focus", () => { if (b.matches(":focus-visible")) { about = m; until = 0; label(); } });
    b.addEventListener("pointerdown", e => {
      if (gesture || !e.isPrimary || e.button !== 0 || !m.box || m.leaving) return;
      const [x,y] = point(e);
      suppress = false;
      gesture = {m,id:e.pointerId,x,y,dx:m.box[0]+m.box[2]/2-x,dy:m.box[1]+m.box[3]-y};
      b.setPointerCapture(e.pointerId);
    });
    b.addEventListener("pointermove", e => {
      const g = gesture;
      if (!g || g.id !== e.pointerId || g.m !== m) return;
      const [x,y] = point(e);
      if (!g.moved && Math.hypot(x-g.x,y-g.y)<5) return;
      if (!g.moved && !meadow.pickup(m)) return finish(true);
      g.moved = suppress = true;
      const now = performance.now(), dt = Math.max(1,now-(g.at||now-16)), tick = 1000/12;
      g.vx = (g.vx||0)+((x-(g.px??x))/dt*tick-(g.vx||0))*.5;
      g.vy = (g.vy||0)+((y-(g.py??y))/dt*tick-(g.vy||0))*.5;
      Object.assign(g,{px:x,py:y,at:now});
      meadow.moveHeld(m,x+g.dx,y+g.dy,g.vx,g.vy);
      redraw();
    });
    for (const kind of ["pointerup","pointercancel","lostpointercapture"]) {
      b.addEventListener(kind,e => {
        if (gesture?.id===e.pointerId) finish(kind!=="pointerup");
      });
    }
    b.addEventListener("click",e => {
      if (e.pointerType === "touch") { about = m; until = performance.now() + 3000; }
      if (!suppress && !gesture && m.box && !m.leaving) { meadow.greet(m,...(e.detail?point(e):[])); redraw(); }
      suppress = false;
    });
    b.addEventListener("keydown",e => {
      if (e.key === " " && !e.repeat && !gesture && meadow.pickup(m)) {
        gesture={m,moved:true}; e.preventDefault(); redraw(); return;
      }
      if (!gesture || gesture.m!==m || gesture.id!==undefined) return;
      const delta={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]}[e.key];
      if (delta) { meadow.moveHeld(m,m.held.x+delta[0],m.held.y+delta[1]); redraw(); }
      else if ([" ","Enter","Escape"].includes(e.key)) finish(e.key==="Escape");
      else return;
      e.preventDefault();
    });
    b.addEventListener("blur",()=>{if(about===m){about=null;label();}if(gesture?.m===m && gesture.id===undefined)finish(true);});
    layer.append(b);
    return b;
  }
  function sync() {
    const visitors = meadow.visitors();
    for (const [m,b] of buttons) if (!visitors.includes(m)) {
      if(gesture?.m===m)finish(true);
      if(about===m)about=null;
      b.remove(); buttons.delete(m);
    }
    for (const m of visitors) {
      if (!buttons.has(m)) buttons.set(m,create(m));
      const b=buttons.get(m);
      b.hidden=!m.box || !!m.leaving;
      if (b.hidden) continue;
      const name=meadow.name(m);
      if(b.dataset.name!==name) {
        b.dataset.name=name;
        b.setAttribute("aria-label",name+". Enter to greet. Space to pick up or drop. Arrow keys to move.");
      }
      const [x,y,w,h]=m.box;
      b.style.transform="translate("+Math.round(x)+"px,"+Math.round(y)+"px)";
      b.style.width=w+"px";b.style.height=h+"px";
      b.style.cursor=m.held?"grabbing":"grab";
    }
    label();
  }
  return {sync,cancel:()=>finish(true)};
}
