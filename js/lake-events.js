// All distances are in text cells. State belongs to the layout so resize clears it.
// One slot per encounter, even during long drags and heavy rain.
export function lakeStep({ L, x, y, tap, ice, t, cols, rows, wet, draw, sound, wind,
  rain = 0, night, meteor, thunder, echo, rock, sunny }) {
  const a = L.lake ||= { last: -90 };
  const top = L.waterRow;
  const ring = (x, y, size) => {
    if (wet(x,y)) L.ripples.push({ x, y, size, age: 0, life: 10 });
  };
  const water = (x,y,c,k) => { if (wet(x,y)) draw(x,y,c,k); };
  const near = (u,v,r) => (u-x)**2 + 3*(v-y)**2 < r*r;
  const ping = (key,u) => {
    if (t-a.last < 5) return;
    a.last=t;
    sound(key,undefined,Math.max(-1,Math.min(1,2*u/cols-1)));
  };
  const speed = Math.hypot(x-a.x,2*(y-a.y));
  const sweep = speed > 2 && speed < 28;
  const reed = L.reeds.find(r => near(r.x,top-r.h,4));
  const pad = L.pads.find(p => near((p.left ?? p.x)+p.w/2+1,p.y-1,p.w/2+2));
  if (reed && (tap || sweep) && !reed.bend) {
    reed.bend=17;
    reed.dir=x<reed.x?1:-1;
    ping('pop',reed.x);
    if (reed.cat && !a.seed) {
      const goal=L.pads.find(p=>!p.flower);
      if (goal) a.seed={x:reed.x,y:top-reed.h,goal,n:0};
    }
  }
  if (a.seed) {
    const s=a.seed, p=s.goal, u=++s.n/46;
    const sx=s.x+(p.x+2-s.x)*u+wind(s.x)*5*Math.sin(Math.PI*u);
    draw(sx,s.y+(p.y-s.y)*u-4*Math.sin(u*Math.PI),'%', 'gold');
    if (u>=1) { p.flower=true; p.lit=15; a.seed=null; ping('bubble',sx); }
  }
  // Rain collects in the notch until the pad tips under its weight.
  for (const p of L.pads) {
    const cx=(p.left ?? p.x)+p.w/2+1;
    p.load=(p.load||0)+rain*(1+p.w/8);
    if ((pad===p && tap) || p.load>60+p.w*8) {
      p.dip=14; p.load=0;
      p.vx=x < cx ? .9 : -.9;
      ring(cx,p.y,.55);
      if (tap) ping('bubble',cx);
    }
    if (p.load>25) draw(cx,p.y-2,p.load>58?'o':'.','foam');
    if (p.dip>0) {
      const u=1-(--p.dip/14);
      draw(cx+u*6,p.y-4*u*(1-u)*3,u<.6?'o':'.','foam');
      if (!p.dip) ring(cx+6,p.y,.38);
    }
  }
  if (tap && ice) {
    a.crack={x,y,n:0}; ping('pop',x);
  } else if (tap && !pad && wet(x,y) && !a.stone) {
    const dir=x>(cols+L.bankEnd)/2?-1:1;
    a.stone={x,y,dir,n:0};
  }
  if (a.crack) {
    const c=a.crack, len=Math.min(++c.n,9,36-c.n);
    for(let i=0;i<len;i++) for (const dir of [-1,1]) {
      const u=c.x+dir*i, v=c.y+Math.floor(i/3)*(dir===1?1:-1);
      if (u>=0 && u<cols && v>top && v<rows && !wet(u,v))
        draw(u,v,i%3===2?'\\':'_','line');
    }
    if (len<=0) a.crack=null;
  }
  if (a.stone) {
    const s=a.stone, hop=Math.floor(s.n/7), u=s.n%7/7;
    s.x+=s.dir*(1.5-hop*.38);
    if (!wet(s.x,s.y)) a.stone=null;
    else {
      draw(s.x,s.y-4*u*(1-u)*(3-hop),'o','white');
      if (++s.n%7===0) {
        ping('bubble',s.x); ring(s.x,s.y,.85-hop*.2);
        if (hop===2) a.stone=null;
      }
    }
  }
  // Surface tension follows a moving fingertip. A still hand draws lights to shore.
  if (wet(x,y) && sweep && wet(a.x,a.y)) {
    for (let i=0;i<speed;i++) water(x+(a.x-x)*i/speed,y+(a.y-y)*i/speed,
      i%3?'-':'~',night?'firefly':'foam');
    if (t%4===0) ring(x,y,.35);
  }
  a.still=near(a.x,a.y,2) && x>=0 && y<top && night && !rain ? (a.still||0)+1 : 0;
  a.x=x; a.y=y;
  if (a.still===18) ping('bubble',x);

  // A pressure front reaches the reeds after thunder, travelling out from the strike.
  if (thunder!=null) a.front={x:thunder,n:0};
  if (a.front) {
    const f=a.front; f.n++;
    for(const dir of [-1,1]) {
      const u=f.x+dir*f.n*3;
      for(let k=1;k<7;k++) water(u-dir*k,top+k,k%2?'~':'-','white');
      for(const r of L.reeds) if(Math.abs(u-r.x)<2) { r.bend=14; r.dir=dir; }
    }
    if(f.n*3>cols) a.front=null;
  }
  // A broken spectrum emerges through receding spray.
  if (rain>.2) a.rained=true;
  if (a.rained && rain<.05 && sunny) { a.arc=95; a.rained=false; }
  if (a.arc>0 && sunny) {
    const span=Math.min(29,cols*.18), center=cols-span-5;
    for(let i=-Math.floor(span);i<=span;i++) {
      const v=top-3-9*Math.sqrt(1-(i/span)**2);
      if (Math.abs(i)>Math.min(95-a.arc,a.arc*2)) continue;
      draw(center+i,v,'-','pink'); draw(center+i,v+1,'.','gold');
      draw(center+i,v+2,"'",'foam');
    }
    a.arc--;
  }
  // A shooting star leaves one short-lived, collectable reflection.
  if (meteor?.t===1) a.star={x:meteor.x,y:top+Math.floor((rows-top)*.62),n:72};
  if (a.star) {
    const s=a.star;
    water(s.x,s.y,s.n%12<7?'*':'+','gold');
    if (near(s.x,s.y,4) && wet(s.x,s.y)) {
      ping('shiny',s.x); a.star=null;
      L.pads.forEach((p,i)=>{p.delay=1+i*5;});
    } else if (!--s.n) a.star=null;
  }
  for (const p of L.pads) if (p.delay>0 && !--p.delay) {p.lit=20;ring(p.x,p.y,.5);}
  // Sonar returning from the rock outlines a buried shell. Hover to open it.
  if (echo && !a.echo) a.shell={x:rock+4,y:top+Math.floor((rows-top)*.7),n:55};
  a.echo=echo;
  if (a.shell) {
    const s=a.shell;
    if (!s.open && near(s.x,s.y,4) && wet(s.x,s.y)) { s.open=true; ping('pop',s.x); }
    water(s.x-1,s.y,'(','pink');water(s.x+1,s.y,')','pink');
    water(s.x,s.y,s.open?'_':'^','white');
    if(s.open) water(s.x,s.y-Math.min(4,(s.rise=(s.rise||0)+.25)),'o','gold');
    if(!--s.n) a.shell=null;
  }
  // The first incoming wave splits around the rock's two shoulders.
  for (const r of L.ripples) {
    if (r.split || r.size<.65 || r.age<3 || t-(a.split??-30)<22) continue;
    if (Math.abs(Math.hypot((r.x-rock)/2,(r.y-top)*2)-(1+r.age*.7)*(r.size||1))<1) {
      r.split=true; a.split=t;
      ring(rock-5,top+1,.5); ring(rock+5,top+1,.5);
      break;
    }
  }
}
