import { WOOPER, BRAVIARY, loadCast } from "./cast.js";
import { sfx } from "./sound.js";

// Tile number on Nathan's sheet, name, greeting, sound, ASCII particles, tint.
const cast = [
  [0,"Wooper","splashed the bank!","bubble","o.*",[123,224,255]],
  [3,"Leafeon","sent leaves spinning!","rustle","/,'",[183,235,108]],
  [4,"Shaymin","scattered petals!","hatch","*+.",[255,167,191]],
  [5,"Celebi","left a trail of starlight!","shiny","*+:",[157,255,215]],
  [6,"Bulbasaur","shook pollen from its bulb!","pop",":.*",[252,222,114]],
  [7,"Chikorita","fanned the meadow!","rustle","~-'",[196,245,144]],
  [8,"Turtwig","stomped the turf!","knock",",':",[238,194,115]],
  [9,"Rowlet","took a little flight!","pop","'<.",[255,237,191]],
  [12,"Whimsicott","released a cloud of cotton!","bubble","oO.",[255,250,226]],
  [24,"Dragonair","lit up the current!","shiny","*o+",[134,208,255]],
  [25,"Swanna","ruffled its feathers!","splash","~o'",[218,247,255]],
  [26,"Braviary","caught an updraft!","cry","/~-",[255,185,136]],
  [27,"Noctowl","called across the valley!","hoot","))'",[255,220,153]]
].map(([tile,name,line,sound,marks,color])=>({tile,name,line,sound,marks,color}));

// Sample the supplied six-column contact sheet only once. The stepped green
// backdrop repeats along the outer edge of every tile, including in gaps.
function cut(sheet, tile) {
  const surface=document.createElement("canvas"), g=surface.getContext("2d");
  const W=surface.width=246, H=surface.height=232;
  g.drawImage(sheet, (tile-1)%6*250+2, Math.floor((tile-1)/6)*266+3, W,H,0,0,W,H);
  const image=g.getImageData(0,0,W,H), a=image.data, background=new Set();
  const key=i=>(a[i]<<16)|(a[i+1]<<8)|a[i+2];
  for(let y=0;y<H;y++) for(const x of [1,5,W-5,W-2])background.add(key(4*(y*W+x)));
  let l=W,r=0,u=H,b=0;
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    const i=4*(y*W+x);
    if(background.has(key(i))) { a[i+3]=0; continue; }
    l=Math.min(l,x);r=Math.max(r,x);u=Math.min(u,y);b=Math.max(b,y);
  }
  g.putImageData(image,0,0);
  const w=r-l+1,h=b-u+1;
  return {w,h,pad:28,parts:[],draw(ctx,st){
    ctx.save();
    ctx.beginPath();ctx.rect(-28,0,w+56,h*st.visible);ctx.clip();
    const {phase,wind,effort,stride,look,flight}=st;
    // Anchor each band at its joint. The clipped pixels stay in source space.
    const band=(x,y,width,height,dx=0,dy=0)=>{
      ctx.drawImage(surface,l+x,u+y,width,height,x+Math.round(dx),y+dy,width,height);
    };
    const sin=Math.sin;
    if(tile===24){
      for(let y=0;y<h;y+=4)band(0,y,w,Math.min(4,h-y),w*.054*sin(phase-y/h*5));
    }else{
      const joint=Math.round(h*({3:.53,5:.41,6:.37,7:.34,8:.3,25:.46,27:.43}[tile]||0));
      for(let y=0;y<joint;y+=4){
        const arm=1-y/joint;
        let dx=wind*.065+sin(phase*1.65)*.034+effort*.08;
        if(tile===25)dx=sin(phase)*.05-effort*.16;
        if(tile===27)dx=look*.075;
        band(0,y,w,Math.min(4,joint-y),arm*w*dx);
      }
      const legs=stride?Math.round(h*.84):h;
      if(tile===27 && flight){
        for(let x=0;x<w;x+=3){
          const spread=Math.max(0,Math.abs(x/w-.5)-.24)*flight;
          band(x,joint,Math.min(3,w-x),h-joint,0,-h*spread*(.47+.33*sin(phase*6)));
        }
      }else band(0,joint,w,legs-joint);
      if(stride){
        const split=Math.floor(w/2);
        band(0,legs,split,h-legs,0,-Math.max(0,stride)*h*.052);
        band(split,legs,w-split,h-legs,0,-Math.max(0,-stride)*h*.052);
      }
      if(tile===27 || tile===9){
        const owl=tile===27;
        if(st.blink){
          ctx.fillStyle=owl?"#856651":"#f2e0c7";
          for(const ex of owl?[.255,.46]:[.245,.62]){
            const x=w*ex+(owl?look*w*.024:0), y=h*(owl?.317:.315);
            ctx.fillRect(x-w*.066,y-h*.075,w*.132,h*.15);
            ctx.fillStyle="#412f30";
            ctx.fillRect(x-w*.066,y,w*.132,h*.021);
            ctx.fillStyle=owl?"#856651":"#f2e0c7";
          }
        }
      }
    }
    ctx.restore();
  }};
}

function shuffle(list) {
  const result=list.slice();
  for(let j=result.length-1;j>0;j--){
    const k=Math.floor(Math.random()*(j+1));
    [result[k],result[j]]=[result[j],result[k]];
  }
  return result;
}

export function createMeadow(V,river) {
  const {G,A}=V, sheet=new Image();
  const art=[WOOPER];
  art[11]=BRAVIARY;
  sheet.src="assets/mountain-sheet.png";
  const loaded=Promise.all([loadCast([WOOPER,BRAVIARY]),sheet.decode()]).then(()=>{
    cast.forEach(({tile},id)=>{if(!art[id])art[id]=cut(sheet,tile);});
  });
  const queue=shuffle([1,2,3,4,5,6,7,8]);
  const slot=id=>({id,box:null,react:0,phase:Math.random()*6});
  const residents=[slot(0),slot(queue.shift()),slot(queue.shift()),slot(Math.random()<.5?9:10)];
  const birds=[slot(11),slot(12)];
  let sky=[], guests=[], rotating=0, transition=0, hold=0;
  // One departure at a time, measured in active 12 Hz ticks.
  const delay=()=>240+Math.floor(Math.random()*181);
  let wait=delay();
  function describe(){
    V.canvas.setAttribute("aria-label","ASCII mountain meadow. On land: "+residents.slice(0,3).map(m=>cast[m.id].name).join(", ")+". In the river: "+cast[residents[3].id].name+". Overhead: "+sky.map(m=>cast[m.id].name).join(" and ")+".");
  }
  function size(){
    const time=document.documentElement.dataset.vale;
    sky=time==="day"?[birds[0]]:time==="night"?[birds[1]]:birds;
    guests=[...residents,...sky];
    for(const m of birds)if(!sky.includes(m)){m.box=null;m.action=null;}
    describe();
  }
  function burst(m,n=16){
    if(!m.box || V.quiet)return;
    const [x,y,w,h]=m.box,{marks,color}=cast[m.id];
    for(let j=0;j<n;j++){
      const a=j*6.283/n, speed=.3+Math.random()*.5;
      V.bit({x:(x+w*(.5+.39*Math.cos(a)))/G.cw,y:(y+h*(.5+.34*Math.sin(a)))/G.ch,
        vx:speed*Math.cos(a),vy:speed*Math.sin(a)*.48-.19,g:marks[j%marks.length],c:color,life:17+Math.random()*15});
    }
    if(m===residents[3]) V.ring((x+w/2)/G.cw,(y+h)/G.ch);
  }
  // One ambient lead at a time. A direct gesture can interrupt its own target.
  const habits=["nap","chase","bloom","orbit","sprout","sniff","dig","peck","drift","dive","fish","stoop","patrol"];
  let next=43;
  function start(m,action,target,duration=45){
    if(!m?.box || V.quiet || (transition && residents[rotating]===m))return;
    Object.assign(m,{action,target,duration,start:V.t});
  }
  function touch(x,y,wet,moon){
    if(V.quiet)return;
    const target=[x/G.W,y/G.H];
    if(moon){
      start(birds[1],"moon",target,76);
      V.say("Moonlight catches on NOCTOWL’s feathers.");
      sfx("hoot");
    }else if(wet){
      start(residents[3],"seek",target);
    }else if(y>.55*G.H){
      const m=residents.slice(0,3).find(({box})=>box && Math.hypot(x-box[0]-box[2]/2,y-box[1]-box[3])<G.H*.24);
      if(m)start(m,"inspect",target);
    }else if(y<G.H*.32 && sky.includes(birds[0])){
      start(birds[0],"summit",target,55);
      sfx("cry","braviary",target[0]*2-1);
    }
  }
  function behavior(){
    if(V.quiet)return;
    for(const m of guests){
      if(!m.action)continue;
      const age=Math.floor(V.t-m.start);
      if(age>=m.duration){m.action=null;continue;}
      if(age<19 || m.mark===m.start)continue;
      m.mark=m.start;
      if(!m.box)continue;
      const [x,y,w,h]=m.box, c=(x+w/2)/G.cw, r=(y+h)/G.ch;
      if(m===residents[3]){
        V.ring(c,r);
        sfx("drip",undefined,c*2/G.cols-1);
        if(m.action==="fish")start(residents[0],"cheer");
      }
      if(m.action==="dig" || m.action==="peck" || m.action==="sniff"){
        sfx(m.action==="peck"?"knock":"rustle",undefined,c*2/G.cols-1);
      }
      if(m.action==="stoop")start(residents[2],"duck");
      if(m.action==="patrol")sfx("hoot",undefined,c*2/G.cols-1);
    }
    if(--next>0 || transition || hold || wait<84)return;
    next=75+Math.floor(Math.random()*60);
    const choices=guests.filter(m=>m.box && !m.action && m!==lastLead);
    const m=choices[Math.floor(Math.random()*choices.length)];
    if(!m)return;
    lastLead=m;
    const high=V.wind(m.box[0]/G.cw)>.65;
    const act=m.id===0 && Math.random()<.45?"skip":
      m.id===12 && Math.random()<.42?"listen":
      m.id===10 && Math.random()<.35?"preen":
      high && [1,5,6].includes(m.id)?"brace":habits[m.id];
    start(m,act,null,act==="patrol"?78:act==="nap"?68:48);
  }
  let lastLead;
  // Roam between nearby points, then rest before picking a new destination.
  // Coordinates are fractions of the viewport so resizing preserves each walk.
  function roam(m,water) {
    if (m.held || m.leaving || m.action || m.react || V.quiet) return;
    let path=m.path;
    if (!path || ++path.age >= path.duration + path.rest) {
      const x=m.roamX || 0, y=m.roamY || 0;
      const speed=[1,1.45,.78,1.25,.87,.98,.65,1.16,.96,1.24,1][m.id] || 1;
      path=m.path={x,y,toX:(Math.random()-.5)*(water?.2:.24),toY:(Math.random()-.5)*(water?.135:.085),
        duration:Math.round((46+Math.random()*39)/speed),rest:20+Math.random()*45,age:0};
    }
    const t=Math.min(1,path.age/path.duration), ease=t*t*(3-2*t);
    m.roamX=path.x+(path.toX-path.x)*ease;
    m.roamY=path.y+(path.toY-path.y)*ease;
    m.walk=Math.sin(t*Math.PI)*Math.sin(path.age*.69);
    m.right=path.toX>path.x;
  }
  const passage=34;
  function step(){
    behavior();
    residents.forEach((m,i)=>roam(m,i===3));
    if (guests.some(m=>m.held)) return;
    for(const m of guests)if(m.react>0)m.react--;
    if(hold>0){hold--;if(!transition)return;}
    if(transition===0){
      if(--wait>0)return;
      rotating=rotating%3+1;
      wait=delay();
      transition=1;
      residents[rotating].action=null;
      residents[rotating].leaving=true;
      burst(residents[rotating],9);
      sfx(rotating===3?"drip":"rustle");
      return;
    }
    wait--;
    if(++transition===passage+1){
      const m=residents[rotating];
      if(rotating===3)m.id=m.id===9?10:9;
      else {
        if (!queue.length) queue.push(...shuffle([1,2,3,4,5,6,7,8]));
        const next=queue.findIndex(id=>!residents.some(guest=>guest.id===id));
        m.id=queue.splice(next,1)[0];
      }
      m.drop=null; m.path=null; m.roamX=0; m.roamY=0; m.walk=0;
      m.action=null; m.box=null;
      describe();
    }
    if(transition===passage*2-4){burst(residents[rotating],10);sfx(rotating===3?"bubble":"pop");}
    if(transition>=passage*2){residents[rotating].leaving=false;transition=0;}
  }
  function greet(m){
    if(!m || m.leaving)return;
    const c=cast[m.id];
    V.say(c.name.toUpperCase()+" "+c.line);
    sfx(c.sound,c.sound==="cry"?"braviary":undefined,(2*m.box[0]+m.box[2])/G.W-1);
    if(V.quiet)return;
    if(m.react>0){
      if(m.id===0)start(m,"skip");
      else if(m.id===12)start(m,"patrol",null,78);
      else start(m,habits[m.id]);
    }
    hold=35;
    m.react=24;
    burst(m);
  }
  function draw(){
    const W=G.W,H=G.H,t=V.t,small=W/H<.84;
    const zoom=Math.min(W*.245,H*.164,172);
    const waterY=small ? .717 : .76;
    const [mid]=river(waterY);
    const perch=W*.83, limb=H*.43;
    // A cedar trunk supports the roost down to the forest floor.
    for(let j=0;j<G.rows*.2;j++){
      const x=Math.round(.966*G.cols),y=Math.round(.32*G.rows)+j;
      for(let k=-1;k<=1;k++)V.tint(x+k,y,[43,29,31],.94);
      const r=Math.round(Math.min(.066*G.cols,j*.73+1)*(1-.35*(j%6)/6));
      if(y<G.rows*.458)for(let k=-r;k<=r;k++){
        V.tint(x+k,y,[23,55,45],.93);
        if((j+k)%3===0)G.putRgb(x+k,y,"/",0x354d39);
      }
    }
    for(let i=Math.floor((perch-zoom*.38)/G.cw);i<G.cols*.966;i++){
      const d=(i*G.cw-perch)/(W-perch);
      const y=Math.round((limb+Math.max(0,d)**2*H*.05)/G.ch);
      V.tint(i,y,[43,29,31],.97);
      G.putRgb(i,y,"_",0x241b25);
      if(d>.33 && i%3)G.putRgb(i,y-1,"/",0x365336);
    }
    const waterX=Math.max(W*.17,Math.min(W*.77,V.S.X(mid)*G.cw));
    const spots=small?[[.64,.842],[Math.min(.48,Math.max(.42, 162/W)),.59],[.829,.673]]:[[.63,.815],[Math.max(.234, (132+zoom*.45)/W),.624],[.82,.66]];
    guests.forEach((m,index)=>{
      const id=m.id, def=art[id], air=index>=4, water=index===3;
      const phase=t*.092+m.phase, active=Math.sin(m.react*Math.PI/24);
      const progress=index===rotating && transition ? 1-Math.abs(transition-passage)/passage : 0;
      const travel=progress*progress*(3-2*progress);
      const span=zoom*(air?1.02:water?1.08:index===1 ? .89 : 1);
      const scale=span/Math.max(def.w,def.h), w=def.w*scale,h=def.h*scale;
      const act=m.action, p=act?Math.min(1,(t-m.start)/m.duration):0;
      const sin=Math.sin, arc=sin(p*Math.PI), ease=arc*arc;
      const facing=index===1?1:-1, wind=V.wind((air?perch:water?waterX:W*spots[index][0])/G.cw);
      const target=m.target;
      let cx,foot,lift=0,stride=0,tilt=0,sy=1+.014*sin(phase*1.6),flight=0;
      let visible=water ? id===10?.76:.87 : 1;
      let flip=index===1;
      const mark=(x,y,g,color)=>G.putRgb(x/G.cw,y/G.ch,g,color);
      if(id===12){
        flight=act==="patrol" || act==="moon"?ease:0;
        cx=perch+flight*((act==="moon"?target[0]:sky.length===2?.6:.19)*W-perch);
        foot=limb-H*flight*(act==="moon"?.23:.135+.065*sin(p*6.28))-h*active*.04;
        tilt=flight*.14*sin(p*6.28)+active*.09;
        sy-=active*.06;
        flip=flight>.09 && p>.5;
        if(act==="moon")for(let i=0;i<7;i++)mark(cx+w*.75*sin(i+t*.14),foot-h*(.5+.52*Math.cos(i+t*.14)),"+",0xfff7b9);
      }else if(air){
        const a=t*.012+m.phase;
        cx=W*(.5+(sky.length===2?-.24+.095*sin(a):.29*sin(a)));
        foot=H*(.32+.036*sin(a*1.7))-active*h*.42;
        flip=Math.cos(a)>0;
        if(act==="stoop"){
          cx+=(W*(sky.length===2?.55:.78)-cx)*ease;
          foot+=H*.21*ease;
          tilt=.38*sin(p*6.28);
        }
        if(act==="summit"){
          cx+=(W*Math.min(sky.length===2?.65:.86,Math.max(.14,target[0]))-cx)*ease;
          foot+=(Math.max(h,target[1]*H)-foot)*ease;
        }
      }else if(water){
        foot=H*(waterY+(m.roamY || 0))+sin(phase*1.7)*2;
        foot+=(H+h*1.25-foot)*travel;
        const [bend]=river(foot/H);
        cx=V.S.X(bend)*G.cw+(m.roamX || 0)*W+sin(phase*.47)*zoom*.12;
        if(act==="seek"){
          foot+=(H*Math.max(waterY-.026,Math.min(waterY+.04,target[1]))-foot)*ease;
          cx+=(target[0]*W-cx)*ease;
        }
        const [center,half]=river(foot/H);
        cx=Math.max(w*.51,Math.min(W-w*.51,Math.max(V.S.X(center-half*.58)*G.cw,Math.min(V.S.X(center+half*.58)*G.cw,cx))));
        if(act==="dive")visible*=1-.84*ease;
        if(act==="fish"){visible*=1-.43*ease;tilt=-.58*ease;}
        if(act==="preen")tilt=.22*ease*(1+.28*sin(phase*6));
        visible+=active*.08;
        for(let i=0;i<9;i++){
          const u=(cx+w*(i/10-.4))/G.cw;
          for(let j=1;j<6;j++){
            const v=Math.round(foot/G.ch)+j;
            if(V.S.wet[v*G.cols+Math.round(u)])V.tint(u+sin(j+phase),v,cast[id].color,.32*visible*(1-j/6));
          }
        }
      }else{
        cx=W*(spots[index][0]+(m.roamX || 0));
        foot=H*(spots[index][1]+(m.roamY || 0));
        if (!act && !m.react) {
          flip=m.right ?? flip;
          stride=m.walk || 0;
          lift+=h*Math.abs(stride)*(id===7?.075:.024);
          tilt+=.022*stride;
        }
        const walk=act==="chase" || act==="sniff" || act==="inspect";
        if(walk){
          const reach=act==="inspect"?Math.max(-.34,Math.min(.34,(target[0]*W-cx)/zoom)):facing*.28;
          cx+=zoom*reach*ease;
          stride=sin(p*25)*arc;
          tilt=.04*stride;
        }
        if(act==="sniff" || act==="peck" || act==="dig"){
          const dip=ease*(.75+.25*sin(p*(act==="peck"?38:18)));
          tilt+=facing*dip*.24; sy-=dip*.19;
          if(act==="dig")for(let i=0;i<6;i++)mark(cx-facing*w*(.43+i*p*.18),foot-h*.26*Math.abs(sin(i+p*8))*arc,",",0xe2b386);
          else if(act==="sniff" || p<.5)mark(cx+facing*w*.54,foot-h*(.12-.07*dip),"*",0xfad670);
        }
        if(act==="chase")mark(cx+facing*w*.54,foot-h*(.54+.3*sin(p*8)),"%",0xffbe8b);
        if(act==="nap"){
          sy-=.18*ease;
          if(ease>.4)mark(cx+w*.48,foot-h*(.95+p*.3),"z",0xfff9cd);
        }
        if(act==="sprout"){
          for(let i=0;i<ease*14;i++){
            const x=cx-facing*w*(.27+.046*i),y=foot-h*(.44+.22*sin(i*.33));
            mark(x,y,i%4===3?"v":"~",0xb3e256);
          }
        }
        if(act==="bloom"){
          for(let i=1;i<=6;i++){
            const x=cx+w*(i%2?1:-1)*(.5+.06*i);
            for(let j=0;j<ease*(i%3+2);j++)mark(x,foot-G.ch*j,"|",0x96cc60);
            if(ease>.48)mark(x,foot-G.ch*Math.ceil(ease*(i%3+2)),"*",0xffb6c6);
          }
        }
        if(act==="brace"){tilt-=.17*ease;sy-=.12*ease;}
        if(act==="duck")sy-=.32*arc;
        if(act==="cheer")lift=h*.24*Math.abs(sin(p*6.28));
        if(id===3){
          lift=h*(.16+.07*sin(phase*1.6));
          if(act==="orbit"){cx+=w*.29*sin(p*6.28);lift+=h*.47*ease;tilt=.2*sin(p*6.28);}
        }
        if(id===8){
          lift=h*(.09+.18*wind+.05*sin(phase));
          cx-=w*.14*wind;
          if(act==="drift"){
            cx-=w*.24*ease;lift+=h*.38*ease;
            for(let i=0;i<6;i++)mark(cx+w*.68*sin(i+phase),foot-lift-h*(.5+.58*Math.cos(i+phase)),"o",0xfff6d4);
          }
        }
        lift+=active*h*(id===6?.04:id===7?.42:.15);
        if(act==="skip"){
          const bank=river(.8);
          const tx=Math.max(.07*W,V.S.X(bank[0]-bank[1]*.28)*G.cw),ty=.8*H;
          for(let i=0;i<3;i++){
            const q=Math.min(1,p*3-i);
            if(q<0 || q>=1)continue;
            const f=(i+q)/3;
            mark(cx+(tx-cx)*f,foot+(ty-foot)*f-h*.29*sin(q*Math.PI),"o",0xffefd0);
            if(q>.5 && m.skip!==i){m.skip=i;V.ring((cx+(tx-cx)*f)/G.cw,(foot+(ty-foot)*f)/G.ch);}
          }
        }
        const bank=river(foot/H);
        const boundary=V.S.X(bank[0]+(index===1?-1:1)*(bank[1]+.008))*G.cw;
        cx=Math.min(W-w*.51,Math.max(w*.51,index===1?Math.min(cx,boundary-w*.27):Math.max(cx,boundary+w*.27)));
        if(travel){
          const edge=index===1?-w:W+w;
          cx+=(edge-cx)*travel;
          flip=(edge>W/2)===(transition<passage);
          stride=sin(t*.75); lift+=Math.abs(stride)*h*.038;
        }
        for(let j=-w*.4;j<=w*.4;j+=G.cw)
          V.tint((cx+j)/G.cw,foot/G.ch,[9,14,18],.66*(1-travel)*(1-Math.abs(j)/w)/(1+lift/h*3));
      }
      m.home = [cx, foot];
      if (m.drop) {
        const fade = Math.max(0, 1 - (t - m.drop.start) / 120);
        cx += m.drop.dx * fade;
        foot += m.drop.dy * fade;
        if (!fade) m.drop = null;
      }
      if (m.held) {
        cx = m.held.x;
        foot = m.held.y;
        lift = 0;
        tilt = V.quiet ? 0 : Math.sin(phase) * .065;
        visible = 1;
      }
      const x=cx-w/2,y=foot-h*visible-lift;
      tilt+=active*sin(phase*3)*.09;
      // The waterline breaks into short foam trails behind the moving swimmer.
      if(water){
        const trail=Math.cos(phase*.47)>0?-1:1;
        for(let j=1;j<=9;j++){
          const u=Math.round((cx+trail*(w*.34+j*G.cw))/G.cw);
          const v=Math.round(foot/G.ch+Math.sin(phase+j*.4));
          if(u>=0 && u<G.cols && V.S.wet[v*G.cols+u] && Math.sin(phase*2+j*.65)>-.35)
            G.putRgb(u,v,j<4?"~":".",0xc9effa);
        }
      }
      const look=act==="listen"?sin(p*6.28):sin(phase*.57)*.44;
      const blink=(t+m.phase*13)%59<2;
      A.actor(def,x,y,scale,{t,visible,phase,wind,stride,look,flight,blink,
        effort:(act==="preen" || act==="brace"?ease:active),
        mood:active || act==="cheer"?"happy":act==="nap" && ease>.32?"sleep":"idle",
        flap:sin(t*.44)*(.18+.82*Math.max(active,Math.max(0,sin(phase*.7))))},
        {flip,rot:tilt,sy});
      m.box=[x,y,w,h*visible];
      if(water){
        for(let j=-4;j<=4;j++){
          const u=Math.round((cx+j*w*.115)/G.cw),v=Math.round(foot/G.ch);
          if(u>=0 && u<G.cols && V.S.wet[v*G.cols+u])G.putRgb(u,v,Math.sin(t*.25+j)>.1?"~":"-",0xc9effa);
        }
      }
    });
  }
  const at=(x,y)=>guests.find(m=>{
    if(!m.box || (transition && m===residents[rotating]))return false;
    const [l,u,w,h]=m.box;
    return Math.abs(x-l-w/2)<Math.max(22,w/2) && Math.abs(y-u-h/2)<Math.max(22,h/2);
  });
  function pickup(m) {
    if (!m.box || m.leaving) return false;
    const [x,y,w,h] = m.box;
    m.held = {x:x+w/2, y:y+h};
    m.action = null;
    hold = 35;
    sfx("pop");
    return true;
  }
  function moveHeld(m,x,y) {
    if (!m.held) return;
    const [, ,w,h] = m.box;
    m.held.x = Math.max(w/2, Math.min(G.W-w/2,x));
    m.held.y = Math.max(h, Math.min(G.H,y));
  }
  function release(m,cancel=false) {
    if (!m.held) return;
    let {x,y} = m.held;
    m.held = null;
    if (cancel || !m.home) return;
    const water = m===residents[3], air = birds.includes(m);
    const clamp = (n,a,b)=>Math.max(a,Math.min(b,n));
    if (air) y=clamp(y,G.H*.18,G.H*.45);
    else {
      y=clamp(y,G.H*(water?.70:.60),G.H*.91);
      const [center,half]=river(y/G.H);
      const left=V.S.X(center-half)*G.cw,right=V.S.X(center+half)*G.cw;
      if(water) x=clamp(x,left+.2*(right-left),right-.2*(right-left));
      else if(x>left-8 && x<right+8) x=x<(left+right)/2?left-8:right+8;
    }
    x=clamp(x,m.box[2]/2,G.W-m.box[2]/2);
    m.drop={dx:x-m.home[0],dy:y-m.home[1],start:V.t};
    m.react=18;
    if(water && !V.quiet) V.ring(x/G.cw,y/G.ch);
    sfx(water?"drip":"rustle",undefined,2*x/G.W-1);
  }
  return {pickup,moveHeld,release,visitors:()=>guests,name:m=>cast[m.id].name,touch,loaded,size,step,draw,greet,at,boxes:()=>guests.map(m=>m.box).filter(Boolean)};
}
