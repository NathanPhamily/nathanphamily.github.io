import * as cast from './cast.js';
import {createGrid} from './ascii.js';
import {encounters,stagePair} from './encounters.js';

const $=q=>document.querySelector(q);
const actors='WOOPER QUAGSIRE LAPRAS SWABLU WINGULL ALTARIA MANTINE HORSEA WAILMER CHINCHOU WAILORD LANTURN'.split(' ').map(k=>cast[k]);
const menu=$('select'), scrub=$('input'), toggle=$('#toggle');
const G=createGrid($('canvas'),['text','water','foam'],{fontSize:w=>w<550?4.5:5.5});
await Promise.all([cast.loadCast(actors),document.fonts.load('7px "JetBrains Mono"')]);
let index=0, t=0, last=0, playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
for(const e of encounters)menu.add(new Option(e.id+' · '+e.zone+' / '+e.title));
function draw(){
  const e=encounters[index], {W,H,cw,ch,cols,rows}=G;
  G.clear();
  const water=e.zone==='Pond';
  const line=Math.floor(rows*.79);
  for(let i=0;i<200;i++){
    const x=Math.floor((i*73+8*t)%cols),y=Math.floor((i*31+rows-t*7)%rows);
    G.putRgb(x,y,i%5?'·':'o',i%3?0x275366:0x427386);
  }
  if(water)for(let x=0;x<cols;x++){
    const y=line+Math.round(.65*Math.sin(x*.13+t*11));
    G.putRgb(x,y,'~',0x4697a8);
    for(let j=1;y+j<rows;j++)if(Math.sin(.16*x+2*j+t*8)+Math.cos(x*.09-j*68-t*4)>1.06)
      G.putRgb(x,y+j,'-',j<3?0x488fa6:0x225671);
  }
  if(water){
    for(let x=0;x<cols;x++){
      const ridge=line-Math.floor((.55+.32*Math.sin(x*.069)+.12*Math.sin(x*.21))*rows*.14);
      for(let y=ridge;y<line;y++)G.putRgb(x,y,y===ridge?'^':':',0x194252);
      if(x<cols*.12||x>cols*.88){
        const height=Math.floor(rows*(.06+.14*Math.cos(x*.58)**2)*Math.abs(1-2*x/cols));
        for(let y=0;y<height;y++)G.putRgb(x+Math.round(y*.23*Math.sin(x+t*5)),line-y,y===height-1?'*':y%2?'/':'|',y===height-1?0x86cc95:0x347566);
      }
    }
  }else{
    for(let i=0;i<68;i++){
      const x=(i*103+Math.sin(i+t*6)*3+cols)%cols,y=(rows*2+i*37-t*rows)%rows;
      G.putRgb(x,y,i%3?'o':'.',0x447b91);
    }
  }
  const boxes=[];
  for(const [j,id] of [e.a,e.b].entries()){
    const d=actors[id],scale=[.73,1,1,.65,.8,.95,1,.63,1,.69,1.27,.6][id];
    const s=Math.min(W*.326/d.w,H*.44/d.h)*scale;
    const w=s*d.w,h=s*d.h;
    const y=water&&id<3?line*ch-h*(id===0?.46:.32):H*(water?.49:.58);
    boxes[id]={x:W*(j?.74:.26),y:y+Math.sin(t*6.283+j)*h*.028,w,h,s};
  }
  const action=stagePair(e,t,boxes,G);
  for(const [j,id] of [e.a,e.b].entries()){
    const d=actors[id],p=action.poses[id],{x,y,w,h,s}=boxes[id];
    const st={t:t*e.ticks,fold:p.fold,amp:(.73+p.power*.39)*(1-(p.fold||0)),up:p.power,reach:p.r*2,lift:p.power*.49,tilt:p.r*.67,surge:p.power};
    G.actor(d,x+p.x-w/2,y+p.y-h/2,s,st,
      {flip:id===0?!!j:!j,rot:p.r,sy:1+p.s,sx:1-p.s*.46});
  }
  G.sample();
  if(water){
    for(let row=line+1;row<rows;row++)for(let x=0;x<cols;x++){
      const dy=row-line;
      const mark=G.peek(x,Math.round(line-1-dy*1.8));
      if(mark?.direct&&mark.c!==32&&Math.sin(x*.13+dy+t*12)>.02){
        const col=((mark.n>>2)&0x3f3f3f)+0x041724;
        G.putRgb(x+Math.sin(dy*3+t*12)*2,row,'~',col);
      }
    }
  }
  action.paint(G.putRgb);
  G.render();
  scrub.value=Math.round(t*1000);
}
function choose(i){
  index=(i+encounters.length)%encounters.length;
  menu.selectedIndex=index;
  document.body.dataset.zone=encounters[index].zone;
  const e=encounters[index];
  $('#pair').textContent=e.left+' × '+e.right;
  $('h1').textContent=e.title;
  t=playing?0:.39;
  draw();
}
function play(on){
  playing=on;
  toggle.textContent=on?'Pause':'Play';
  last=0;
}
function frame(now){
  if(playing&&!document.hidden){
    if(last)t+=Math.min(90,now-last)*12/(1000*encounters[index].ticks);
    last=now;
    if(t>=1)choose(index+1);else draw();
  }
  requestAnimationFrame(frame);
}
menu.onchange=()=>choose(menu.selectedIndex);
$('#prev').onclick=()=>choose(index-1);
$('#next').onclick=()=>choose(index+1);
$('#replay').onclick=()=>{play(true);choose(index)};
toggle.onclick=()=>play(!playing);
scrub.oninput=()=>{play(false);t=scrub.value/1000;draw()};
G.readPalette();G.resize();play(playing);choose(Math.max(0,Math.min(encounters.length-1,(({63:37,64:38,65:39,66:40,67:41,68:42}[location.hash.slice(1)]||Number(location.hash.slice(1)))||1)-1)));
new ResizeObserver(()=>{G.resize();draw()}).observe($('canvas'));
requestAnimationFrame(frame);
