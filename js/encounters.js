// Each pair shares one timeline, including contacts, flight paths and recovery.
const names='Wooper Quagsire Lapras Swablu Wingull Altaria Mantine Horsea Wailmer Chinchou Wailord Lanturn'.split(' ');
const scores=`
02 ferry 1 Wooper rides Lapras
40 parcel 1 Wingull brings a Pecha Berry
35 brush 1 Swablu tidies Altaria’s plumage
10 mud 1 Quagsire starts a mud bath
67 draft 1 Horsea rides Mantine’s wake
98 find 1 Chinchou finds a sunken pearl
ba clean 1 Lanturn picks kelp off Wailord
50 canopy 1 Altaria shelters Wooper from rain
03 sneeze 1 A feather tickles Wooper
78 nursery 1 Horsea hides in Wailmer’s bubbles
21 ice 1 Lapras freezes a stepping stone
ab breathe 1 Lanturn checks on a sleeping giant
32 ferry 2 A nap on Lapras’s shell
41 parcel 2 A shell for Quagsire
31 brush 2 Swablu wipes away the mud
01 mud 2 Wooper’s muddy footprints
45 draft 2 Altaria catches Wingull’s slipstream
ba find 2 Lanturn lights up a buried anchor
76 clean 2 Horsea untangles Mantine’s tail
53 canopy 2 Swablu curls under a cloud wing
13 sneeze 2 Quagsire blows the fluff back
87 nursery 2 Wailmer makes a bubble nest
20 ice 2 Wooper slides across Lapras’s ice
89 breathe 2 Chinchou wakes Wailmer with a light
04 tug 1 Wingull tugs a reed from Wooper
34 tug 2 Two birds and one nest twig
12 ripple 1 Quagsire taps Lapras’s shell
ab ripple 2 Wailord’s heartbeat reaches Lanturn
79 peek 1 Horsea hides behind sea grass
03 peek 2 Wooper surprises Swablu in the reeds
51 blanket 1 Altaria tucks Quagsire in
30 blanket 2 Swablu makes a pillow for Wooper
ba guide 1 Lanturn marks a safe passage
98 guide 2 Chinchou leads Wailmer to a shoal
87 gulp 1 Wailmer swallows a school of bubbles
67 gulp 2 Mantine scoops up drifting plankton
30 perch 1 A hat for Wooper
76 ink 1 Ink escape
98 signal 1 Two flashes, two bubbles
87 spout 1 Sneezing fountain
67 shelter 1 Under Mantine’s wing
31 perch 2 Quagsire’s feathered cap
04 skip 3 Skipping stones
42 swoop 3 Dive bomb
34 chase 1 Cloud race
76 hose 3 Jet escape
67 hoop 1 Through the hoop
67 launch 2 Manta catapult
87 bounce 3 Belly trampoline
89 hoop 2 Halo chase
ab orbit 1 Bow wave escort
ab launch 3 Blowhole express
ba orbit 2 A spiral beacon
ab hoop 3 Lantern trail
`.trim().split('\n');
export const encounters=scores.map((line,i)=>{
  const [pair,kind,n,...title]=line.split(' '),[a,b]=[...pair].map(c=>parseInt(c,16));
  // At 12 ticks per second, allow long glides to settle and keep quick gestures snappy.
  const ticks=({ferry:65,parcel:53,brush:60,mud:49,draft:61,find:57,clean:68,
    canopy:66,sneeze:45,nursery:64,ice:52,breathe:69,tug:51,ripple:59,peek:47,
    blanket:66,guide:62,gulp:46,perch:57,ink:48,signal:60,spout:55,shelter:67,
    skip:48,swoop:50,chase:54,hose:51,hoop:55,launch:50,bounce:49,orbit:63})[kind]??56;
  return {ticks,id:i+1,a,b,kind,n:+n,title:title.join(' '),left:names[a],right:names[b],zone:a<6?'Pond':a<10?'Reef':'Abyss'};
});
const {sin,cos,PI,abs,min,max,round}=Math, tau=PI*2;
const clamp=x=>max(0,min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
function ease(a,b,t){const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
const arc=u=>4*clamp(u)*(1-clamp(u));
const bump=(t,c,d)=>.5+.5*cos(PI*min(1,abs(t-c)/d));
const windowed=(t,a,b,c,d)=>ease(a,b,t)*(1-ease(c,d,t));

// Actual actor centres and sizes, in CSS pixels. `kit` (the dive's, in moves.js) paints the marks in
// with the Pokémon; without one they come back as characters. Motion and effects use the same coordinates.
export function stagePair(e,t,boxes,{W,H,cw,ch,light=false,kit=null}){
  if(!e)return;
  const {a,b,n,kind}=e, A=boxes[a],B=boxes[b];
  if(!A||!B)return;
  // Keep the original choreography, easing into and out of each encounter.
  t=clamp(t);
  const settle=ease(0,.09,t)*(1-ease(.89,1,t));
  const dx=B.x-A.x,dy=B.y-A.y,side=dx<0?-1:1;
  const unit=min(W*.24,H*.36,max(54,(A.h+B.h)*.48)),fx=[];
  const blue=light?0x016494:0x49dcff, white=light?0x17366c:0xf2ffff;
  const gold=light?0xc45404:0xffde61,pink=light?0xb7205c:0xff7097;
  const set=[blue,gold,pink,white],size=max(cw*2.7,unit*.09);
  const poses={};
  for(const id of [a,b])poses[id]={x:0,y:0,r:0,s:0,power:0};
  const p=poses[a],q=poses[b];
  function dot(x,y,c='*',col=white){if(kit){if(x>-20&&y>-20&&x<W+20&&y<H+20)kit.dot(x,y,c,col,size);return}if(x>=0&&y>=0&&x<W&&y<H)fx.push([round(x/cw),round(y/ch),c,col])}
  function oval(x,y,r,ry,col,c='o',s=0,z=tau){
    if(kit){kit.oval(x,y,r,ry,col,s,z,size);return}
    const count=min(190,max(8,Math.ceil((z-s)*r/cw)));
    for(let i=0;i<count;i++){const v=mix(s,z,i/count);dot(x+r*cos(v),y+ry*sin(v),c,col)}
  }
  function ball(x,y,r,spin){
    for(let j=-Math.ceil(r/ch);j<=r/ch;j++)for(let i=-Math.ceil(r/cw);i<=r/cw;i++){
      const xx=i*cw/r,yy=j*ch/r,d=xx*xx+yy*yy;
      if(d<=1)dot(x+i*cw,y+j*ch,d>.74?'@':'#',d>.74||xx<-.25&&yy<-.28?white:set[Math.floor((Math.atan2(yy,xx)+spin+20)*3/PI)%3]);
    }
  }
  function burst(x,y,u,col=blue,k=1,gravity=1){
    if(u<0||u>=1)return;
    if(kit){kit.burst(x,y,u,col,k*unit,gravity,size);return}
    for(let i=0;i<38;i++){
      const v=i*2.4,f=(.25+(i*17%29)/42)*k*unit;
      if(u>.65+.35*(i%6)/5)continue;
      dot(x+cos(v)*u*f,y+(sin(v)-gravity*.68)*u*f+gravity*unit*k*u*u,u<.32?'#':u<.67?'o':'.',i%3?col:white);
    }
  }
  function trail(at,u,color,count=22,span=.12){
    if(kit){kit.trail(at,max(0,u-span),min(1,u),color,size);return}
    for(let j=count;j>=0;j--){
      const v=u-j*span/count;if(v<0||v>1)continue;
      const [x,y]=at(v);
      dot(x,y,j>count*.7?'.':j>count*.35?'+':'#',j<4?white:color);
      if(j%2===0)dot(x+sin(j*5)*size,y+cos(j*3)*size,'·',color);
    }
  }
  function recoil(o,time,dir,strength=1){
    const hit=bump(t,time,.052),recover=bump(t,time+.057,.065);
    o.power=max(o.power,bump(t,time,.115));
    o.s+=(-.18*hit+.08*recover)*strength;
    o.x+=dir*unit*.13*hit*strength;
    o.r+=dir*(.22*hit-.13*recover)*strength;
  }
  const gate=windowed(t,0,.14,.82,1);
  const midX=(A.x+B.x)/2,midY=(A.y+B.y)/2;
  const topA=A.y-A.h*.38,topB=B.y-B.h*.38;
  const reach=min(abs(dx)*.13,unit*.45);
  const air=max(0,min(unit*.93,min(topA,topB)-size*2));
  switch(kind){
    case 'ferry':{
      const ride=windowed(t,.06,.32,.72,.96),sail=windowed(t,.29,.65,.75,1);
      q.x=-side*unit*.69*sail;q.y=unit*.09*sin(16*t)*ride;
      q.s=-.11*bump(t,.32,.06);
      p.x=(dx+q.x+side*.11*B.w)*ride;
      p.y=(dy+q.y-B.h*.18-A.h*.41)*ride-unit*.74*arc(ride);
      p.fold=ride;p.r=n===2?-.28*ride:sin(29*t)*.14*ride;
      p.power=arc(ride);
      for(let i=0;i<4;i++){
        const v=(t-.26-i*.115)/.33;
        if(v>0&&v<1)oval(B.x+q.x+side*v*unit,B.y+B.h*.32,unit*v,unit*.1*v,blue,'~');
      }
      burst(A.x,A.y+A.h*.32,(t-.87)/.13,blue,.62);
      break;
    }
    case 'parcel':{
      const fly=windowed(t,.02,.43,.6,.96),fall=ease(.42,.64,t);
      p.x=dx*.87*fly;p.y=(dy-B.h*.57-A.h*.31)*fly-.5*unit*arc(fly);
      p.r=.24*side*sin(tau*fly);p.power=arc(fly);
      q.power=windowed(t,.32,.6,.7,.89);
      q.r=-side*.18*q.power;
      const x=mix(A.x+p.x,B.x-side*.2*B.w,fall),y=mix(A.y+p.y+A.h*.27,B.y-.19*B.h,fall*fall);
      if(t>.04&&t<.76){
        const r=size*1.33*windowed(t,.04,.12,.64,.76);
        for(let j=1;j<=5;j++)oval(x,y,r*j/5,r*j/5,n===1?pink:gold,n===1?'#':'@');
        dot(x,y-r,'Y',0x78cd79);dot(x-r*.3,y-r*.34,'+',white);
      }
      recoil(q,.68,side);burst(x,y,(t-.65)/.21,n===1?pink:gold,.55);
      break;
    }
    case 'brush':case 'clean':{
      const groom=windowed(t,.04,.29,.7,.97),stroke=sin(39*t)*windowed(t,.29,.35,.63,.7);
      const tail=kind==='clean'&&n===2;
      const x=B.x-side*B.w*(tail?.41:.22),y=B.y-B.h*(tail?-.17:.31);
      p.x=(x-A.x-side*A.w*.28)*groom;
      p.y=(y-A.y)*groom-unit*.46*arc(groom)+stroke*unit*.13;
      p.r=side*(stroke*.21+.15*groom);p.fold=groom*.64;
      q.r=-side*.12*groom;q.s=-.08*groom+.036*stroke;
      for(let i=0;i<19;i++){
        const u=clamp((t-.28-i*.017)/.29);
        if(u<1&&t>.04)dot(x+sin(i*4)*size*1.6-side*unit*u*.6,y+cos(i)*size+unit*(u*u-.5*u),kind==='clean'?'~':'*',kind==='clean'?0x80b766:n===1?white:0xaf8054);
      }
      burst(x,y,(t-.66)/.23,gold,.52,0);break;
    }
    case 'mud':{
      const step=clamp((t-.08)/.59);
      p.x=dx*.58*windowed(t,.08,.66,.72,.98);
      p.y=dy*.58*windowed(t,.08,.66,.72,.98)-abs(sin(step*PI*3))*unit*.42;
      p.power=gate;
      for(let j=1;j<=3;j++){
        const u=(t-.08-j*.196)/.29,x=A.x+dx*.19*j,y=A.y+dy*.19*j+A.h*.36;
        burst(x,y,u,0xb47b4e,n===1?1:.53);
        if(u>0&&t<.93)oval(x,y,unit*.19,unit*.065,0xc68b56,'#');
      }
      q.y=-unit*.42*arc((t-.58)/.31);q.r=side*.2*sin(t*38)*bump(t,.79,.2);break;
    }
    case 'draft':{
      const path=u=>[side*unit*.58*sin(tau*u),-unit*.57*arc(u)+unit*.22*sin(tau*u*2)];
      const u=clamp(t/.81),v=clamp((t-.16)/.81);
      [p.x,p.y]=path(u);[q.x,q.y]=path(v);
      const follow=windowed(t,.08,.34,.64,.96);
      q.x-=dx*.5*follow;q.y-=dy*.5*follow;
      p.r=.24*sin(tau*u*2);q.r=.24*sin(tau*v*2);q.power=arc(v);
      if(t<.85)for(const sign of [-1,1])trail(k=>[A.x+path(k)[0]+side*unit*(u-k)*3,A.y+path(k)[1]+sign*unit*(u-k)],u,n===1?blue:white,32,.33);
      break;
    }
    case 'find':case 'guide':{
      const search=kind==='find',floor=min(H*.84,midY+unit*.71);
      const v=windowed(t,.04,.41,.62,.96),lit=windowed(t,.22,.44,.69,.87);
      p.x=dx*.46*v;p.y=((search?floor-unit*.51:midY-unit*.36)-A.y)*v;
      p.r=side*.32*sin(t*14)*v;p.power=lit;
      q.x=-dx*.23*windowed(t,.37,.68,.79,.99);q.r=side*.14*lit;
      q.y=(search?.17:-.28)*unit*lit;
      if(lit>0){
        const x=A.x+p.x,y=A.y+p.y;
        if(kit)kit.beam(x,y,midX,floor,unit*.34,lit);else
        for(let i=0;i<9;i++)for(let j=0;j<14;j++){
          const f=j/14*lit;
          dot(mix(x,midX+(i-4)*unit*.08,f),mix(y,floor,f),i===0||i===8?'+':'.',gold);
        }
        if(search){
          if(n===1)for(let i=1;i<7;i++)oval(midX,floor,size*i*.23*lit,size*i*.23*lit,i<5?white:blue,'@');
          else{oval(midX,floor-unit*.2,size*.62,size*.62,gold);for(let i=0;i<7;i++)dot(midX,floor-unit*.2+i*ch*.65,'|',gold);oval(midX,floor,unit*.16,unit*.14,gold,'#',0,PI)}
        }else for(let i=0;i<29;i++){
          const a=(i*.37+t*1.4)%1;
          dot(W*a,floor+unit*.19*sin(i*16+t*9),n===2?'>':'*',i%3?blue:white);
        }
      }
      break;
    }
    case 'canopy':case 'blanket':{
      const cover=windowed(t,.06,.34,.72,.97),rain=kind==='canopy';
      const lower=!rain&&n===2;
      p.x=(dx-side*B.w*(rain?.19:.29))*cover;
      p.y=(dy+(lower?.23:-.43)*B.h-(lower?0:A.h*.28))*cover-unit*.38*arc(cover);
      p.fold=rain?0:cover;p.r=side*.14*cover;
      q.s=-.19*cover;q.r=-side*(rain?.1:.32)*cover;q.y=unit*.035*sin(22*t)*cover;
      if(rain)for(let i=0;i<100;i++){
        const x=B.x+unit*sin(72*i),y=H*((i*.618+t*1.7)%1);
        if(gate>.3&&(abs(x-A.x-p.x)>A.w*.46||y<A.y+p.y))dot(x,y,'/',blue);
      }
      else for(let i=0;i<3;i++){
        const u=(t-.34-i*.09)/.34;
        if(u>0&&u<1)dot(B.x+side*unit*(.22+u*.22),topB-u*unit*.51,'z',white);
      }
      break;
    }
    case 'sneeze':{
      const fly=ease(.04,.42,t);
      q.r=side*.28*bump(t,.11,.1);q.power=bump(t,.11,.12);
      const v=ease(.54,.83,t),x=mix(B.x,A.x+side*A.w*.17,fly)+side*unit*v,y=mix(topB,topA,fly)+sin(t*27)*unit*.12-v*unit*.45;
      if(t>.04&&t<.83)for(let j=-4;j<=4;j++)dot(x+j*cw,y+sin(j*.4+t*19)*ch,'/',white);
      p.r=-side*.26*bump(t,.47,.09);p.s=.17*bump(t,.48,.08);recoil(p,.56,side,1.4);
      burst(A.x,topA,(t-.54)/.29,white,1.1,0);q.y=-unit*.5*arc((t-.57)/.34);break;
    }
    case 'nursery':case 'gulp':{
      const feeding=kind==='gulp',v=windowed(t,.09,.41,.66,.94);
      p.x=dx*.29*v;q.x=-dx*.28*v;p.y=dy*.29*v;q.y=-dy*.28*v;
      const x=A.x+p.x+side*A.w*.24,y=A.y+p.y-A.h*.16;
      p.s=feeding?.21*v:-.14*v;q.r=.19*sin(t*19)*v;q.power=v;
      for(let i=0;i<22;i++){
        const u=(t-.07-i*.019)/.47;if(u<0||u>1)continue;
        const f=feeding?1-u*u:ease(0,.67,u);
        const bx=mix(x,B.x+q.x+cos(i*5+u*3)*B.w*.52,f),by=mix(y,B.y+q.y+sin(i*5+u*3)*B.h*.55,f)-unit*.24*arc(u);
        if(feeding&&n===2)dot(bx,by,'*',gold);
        else oval(bx,by,size*arc(u),size*arc(u),i%3?blue:white,'o');
      }
      if(feeding)recoil(p,.84,-side);else burst(B.x+q.x,B.y+q.y,(t-.72)/.26,blue,.95,0);
      break;
    }
    case 'ice':{
      const v=windowed(t,.21,.46,.77,.97),floor=B.y+B.h*.38;
      p.r=side*.23*bump(t,.21,.18);p.power=arc(t/.44);
      for(let i=0;i<52;i++){
        const u=(t-.04-i*.004)/.29;
        if(u>0&&u<1)dot(mix(A.x,B.x,u),mix(topA,floor,u)+sin(i*4)*unit*.12,'*',blue);
      }
      const slide=windowed(t,.36,.72,.77,.99);
      q.x=-dx*.51*slide;q.y=n===1?-unit*.43*abs(sin(slide*PI*2)):0;
      q.r=side*.31*sin(slide*tau);q.power=slide;
      if(v>0)for(let j=0;j<4;j++)oval(B.x-dx*.25,floor+j*ch*.51,(abs(dx)*.32+size)*v,unit*.07,j?blue:white,'#');
      burst(B.x+q.x,floor,(t-.72)/.24,white,.72);break;
    }
    case 'breathe':{
      const near=windowed(t,.09,.38,.62,.94);
      p.s=.08*sin(t*17)*gate;p.y=unit*.08*sin(t*17)*gate;
      q.x=(-dx+side*A.w*.32)*near;q.y=(-dy-A.h*.37)*near;q.power=near;
      for(let i=0;i<10;i++){
        const u=(t-.07-i*.042)/.45;
        if(u>0&&u<1)oval(A.x+side*A.w*.22+sin(i+u*6)*size,topA-u*unit*.7,size*arc(u),size*arc(u),blue);
      }
      if(near>.5)oval(B.x+q.x,B.y+q.y,B.w*.57,B.h*.64,gold,'+');
      recoil(p,.65,-side);q.r=.33*sin(18*t)*near;break;
    }
    case 'tug':{
      const near=windowed(t,.04,.27,.72,.95),pull=sin(t*36)*bump(t,.5,.23);
      p.x=dx*.31*near+unit*.12*pull;q.x=-dx*.31*near+unit*.12*pull;
      p.y=dy*.31*near;q.y=-dy*.31*near;
      p.r=-side*.21*near;q.r=-p.r;
      const x=A.x+p.x+side*A.w*.18,y=A.y+p.y-A.h*.17;
      if(t>.18&&t<.72)for(let i=0;i<40;i++){
        const v=i/39;
        dot(mix(x,B.x+q.x-side*B.w*.19,v),mix(y,B.y+q.y-B.h*.17,v)+unit*.04*arc(v),i===6?'Y':'=',n===1?0x91ce66:gold);
      }
      recoil(p,.73,-side);recoil(q,.73,side);burst(midX,midY,(t-.71)/.25,gold,.85);break;
    }
    case 'ripple':{
      const near=windowed(t,.04,.26,.65,.95);
      p.x=dx*.34*near;q.x=-dx*.28*near;
      if(n===1){p.y=dy*.55*near;q.y=-dy*.32*near;}
      for(let i=0;i<3;i++){
        const time=.19+i*.21,u=(t-time)/.29;
        p.power=max(p.power,bump(t,time,.09));p.r+=side*.16*bump(t,time,.08);
        if(u>0&&u<1){
          const r=Math.hypot(dx*.38,dy)*u;
          oval(A.x+p.x,A.y,r,n===1?r*.44:r,blue,u>.7?'.':'~');
        }
        q.y-=unit*.19*bump(t,time+.22,.09);q.power=max(q.power,bump(t,time+.22,.07));
      }
      break;
    }
    case 'peek':{
      const hide=windowed(t,.03,.27,.58,.94),jump=arc((t-.55)/.34);
      p.x=dx*.32*hide+side*unit*.38*jump;p.y=A.h*.27*hide-unit*.9*jump;
      q.x=-dx*.24*hide;q.r=side*.2*sin(22*t)*hide;
      q.y=-unit*.35*arc((t-.63)/.29);
      if(gate>.05&&kit)for(let i=-6;i<=6;i++)kit.blade(A.x+dx*.32+i*A.w*.085,A.y+A.h*.56,A.h*gate*(.86+.18*cos(i*4)),sin(t*8+i)*size,i&1?0x3fae8e:0x5fc37f);
      else if(gate>.05)for(let i=-10;i<=10;i++)for(let j=0;j<14;j++){
        const v=j/14;
        dot(A.x+dx*.32+i*A.w*.05+sin(t*8+i)*size*v,A.y+A.h*(.54-v*gate*(.77+.16*cos(i*4))),j===13?'*':i%2?'(':')',j===13?gold:n===1?0x47cdad:0x80bb60);
      }
      burst(A.x+dx*.32,A.y,(t-.56)/.28,blue,.7);break;
    }
    case 'perch':{
      const land=windowed(t,.06,.39,.68,.97);
      const hop=bump(t,.52,.11);
      q.s=-.14*bump(t,.39,.047)+.06*hop;
      q.y=-B.h*.18*hop;
      q.r=.095*sin(32*t)*bump(t,.58,.18);
      const head=B.x+q.x+(b===0?.09:-.10)*side*B.w-q.r*B.h*.7;
      p.x=(head-A.x)*land;
      p.y=(B.y+q.y-B.h*(.46+q.s)-A.h*.46-A.y)*land-unit*.68*arc(land);
      p.r=side*.26*sin(land*tau)+q.r*land;
      p.fold=windowed(t,.35,.44,.65,.72);
      p.power=arc(land);
      for(let j=0;j<12;j++){
        const v=(t-.36-j*.017)/.36;
        if(v>0&&v<1)dot(head+unit*(sin(j*9)*v*.72+.08*sin(v*12)),B.y-B.h*.45+unit*(v*.7-.32*arc(v)),j%2?'/':'~',white);
      }
      break;
    }
    case 'ink':{
      const close=windowed(t,.03,.23,.55,.96);
      q.x=-dx*.37*close;q.y=-dy*.37*close;
      q.r=side*.29*sin(t*31)*bump(t,.56,.21);
      const dart=windowed(t,.29,.54,.72,.98);
      p.x=-side*unit*.38*dart;p.y=-unit*.92*dart;
      p.r=side*.39*sin(t*16)*gate;p.power=dart;
      if(kit){const u=(t-.19)/.7;if(u>0&&u<1)kit.cloud(A.x+dx*.42*ease(0,.5,u),A.y+dy*.42*ease(0,.5,u)-unit*(.21+u*.32),unit*Math.sqrt(u)*.8,1-ease(.66,1,u),t*9)}
      else for(let i=0;i<430;i++){
        const u=(t-.19-(i%31)*.005)/.59;
        if(u<=0||u>=1||u>.71+.29*(i%9)/8)continue;
        const spread=unit*Math.sqrt(u)*(.18+.68*((i*43)%101)/101);
        const x=A.x+dx*.42*ease(0,.5,u)+spread*cos(i*2.4+u*3);
        const y=A.y+dy*.42*ease(0,.5,u)-unit*(.21+u*.32)+spread*sin(i*2.4+u*3);
        dot(x,y,u<.6?'@':u<.78?'*':'.',[0x6841ab,0x321d64,0xac8dff,0x482285][i%4]);
      }
      break;
    }
    case 'signal':{
      p.x=dx*.2*gate;q.x=-dx*.16*gate;
      for(const [j,start] of [0.05,.20,.40,.55,.71].entries()){
        const reply=j===2||j===3,d=reply?B:A,o=reply?q:p;
        const u=(t-start)/.27;
        if(u<0||u>=1)continue;
        const power=arc(u),r=unit*(.12+u*.95);
        o.power=Math.max(o.power,power);o.y-=d.h*.1*power;
        const x=d.x+o.x+(reply?-side:side)*d.w*.28,y=d.y+o.y-d.h*.13;
        if(reply){
          for(let i=0;i<18;i++)dot(x+cos(i*7)*u*unit*.49,y-u*unit*(i%7)*.21,'o',blue);
        }else{
          oval(x,y,r,r*.74,u<.55?gold:blue,u<.72?'+':'.');
          for(let i=1;i<7;i++)oval(x,y,size*i*power*.26,size*i*power*.26,gold,'#');
        }
      }
      break;
    }
    case 'spout':{
      const inhale=bump(t,.19,.17),spray=windowed(t,.23,.34,.55,.74);
      p.s=inhale*.23-.13*spray;p.y=A.h*.16*spray;
      const jump=arc((t-.45)/.38);
      q.y=-unit*.88*jump;q.r=side*.53*sin(t*23)*jump;q.power=jump;
      for(let i=0;i<190;i++){
        const u=(t-.22-i%41*.009)/.36;
        if(u<0||u>1)continue;
        const x=mix(A.x+side*A.w*.18,B.x,u)+unit*(sin(i*33)*.18*u+cos(i)*.045);
        const y=mix(topA+p.y,B.y+q.y,u)-arc(u)*min(topA*.83,unit*(.55+.3*sin(i)));
        dot(x,y,i%4?'o':'#',i%3?blue:white);
      }
      for(let i=0;i<3;i++)burst(B.x,B.y+q.y,(t-.58-i*.09)/.23,blue,.88);
      break;
    }
    case 'shelter':{
      const hide=windowed(t,.05,.34,.69,.96);
      p.y=-unit*.34*hide;p.x=dx*.23*hide;
      q.x=-dx*.77*hide;q.y=(A.y+p.y+A.h*.29+B.h*.31-B.y)*hide;
      q.s=-.15*hide;
      for(let i=0;i<110;i++){
        const u=(i*.618+t*2)%1,x=W*u,y=H*((i*53%109)/109);
        if(t<.23||t>.81||y<A.y+p.y||y>A.y+p.y+unit)continue;
        if(Math.abs(x-A.x-p.x)<A.w*.45)continue;
        dot(x,y,i%2?'=':'~',blue);
      }
      break;
    }
    case 'rally':case 'skip':case 'comet':{
      const skip=kind==='skip',comet=kind==='comet';
      const flights=skip?1:n;
      const step=.68/flights;
      p.x+=side*reach*gate;q.x-=side*reach*gate;
      for(let i=0;i<=flights;i++){
        const time=.14+step*i,o=i%2?q:p,dir=i%2?side:-side;
        recoil(o,time,dir);
        o.y-=unit*.27*arc((t-time+.046)/.15);
        const base=i%2?B:A;
        burst(base.x-dir*reach,base.y-base.h*.43,(t-time)/.16,i%2?blue:gold,.55);
      }
      const ax=A.x+p.x+side*A.w*.18,bx=B.x+q.x-side*B.w*.18;
      const ay=topA+p.y,by=topB+q.y;
      const path=u=>{
        const v=skip?u:1-abs((u*flights)%2-1);
        const height=skip?abs(sin(u*PI*n))*(1-.67*u)*unit*.55:arc(v)*air;
        return [mix(ax,bx,v),mix(ay,by,v)-height];
      };
      const u=(t-.14)/.68;
      if(skip)for(let j=1;j<n;j++){
        const v=j/n,[x,y]=path(v),age=(u-v)*5;
        burst(x,y,age,blue,.43);
        if(age>0&&age<1)oval(x,y,age*unit*.6,age*unit*.105,blue,'~');
      }
      if(u>=0&&u<=1){
        trail(path,u,comet?gold:blue,32,.18/flights);
        const [x,y]=path(u);
        if(comet){oval(x,y,size*1.6,size*1.6,gold,'+');burst(x,y,.26,gold,.78,0)}
        ball(x,y,size*(skip?.91:1.6),t*19);
      }
      break;
    }
    case 'launch':case 'bounce':case 'kite':{
      const jump=kind==='bounce', rider=jump?p:q, base=jump?B:A,driver=jump?q:p,guest=jump?A:B;
      const destX=base.x+(guest.x-base.x)*.13,destY=base.y-base.h*.32-guest.h*.38;
      const rise=windowed(t,.02,.25,.72,.97),h=min(max(0,destY-guest.h*.68),unit*1.32);
      rider.x+=(destX-guest.x)*rise;
      rider.y+=(destY-guest.y)*rise-unit*.45*sin(PI*rise);
      const cycles=jump?n:1,u=clamp((t-.25)/.47);
      const lift=jump?abs(sin(u*PI*cycles)):arc(u);
      rider.y-=lift*h;
      rider.r+=sin(tau*u*cycles)*.46;
      rider.x+=sin(u*cycles*tau)*unit*.27;
      rider.power=rise;
      for(let j=0;j<=cycles;j++){
        const time=.25+.47*j/cycles;
        recoil(driver,time,side,.96);
        burst(destX,base.y-base.h*.33,(t-time)/.19,kind==='kite'?gold:blue,.92);
      }
      if(!jump&&rise>.1){
        for(let i=0;i<118;i++){
          const v=(i*.618+t*4)%1;
          const y=mix(base.y-base.h*.28,guest.y+rider.y+guest.h*.3,v);
          const x=mix(base.x,guest.x+rider.x,v)+cos(i*14+t*26)*unit*(.06+.15*v*v);
          dot(x,y,kind==='kite'?'/':i%3?'|':'o',i%4?blue:white);
        }
      }
      break;
    }
    case 'hose':case 'bolt':{
      const electric=kind==='bolt';
      for(let j=0;j<n;j++){
        const back=j%2,from=back?B:A,to=back?A:B,r=back?q:p,s=back?p:q,d=back?-side:side;
        const dt=.76/n,u=(t-.08)/dt-j;
        if(u<0||u>1.1)continue;
        const force=windowed(u,0,.2,.58,.91);
        r.x-=d*unit*.23*force;r.r-=d*.25*force;r.power=force;r.s-=.1*force;
        const hit=windowed(u,.31,.46,.78,1.08);
        s.x+=d*unit*.42*hit;s.r+=d*(.34+.17*sin(u*47))*hit;s.y-=unit*.25*hit;s.power=hit;
        const ax=from.x+r.x+d*from.w*.26,ay=from.y+r.y-from.h*.18;
        const bx=to.x+s.x-d*to.w*.24,by=to.y+s.y;
        const len=Math.ceil(Math.hypot(bx-ax,by-ay)/cw)*2;
        if(kit){
          const at=v=>[mix(ax,bx,v),mix(ay,by,v)-arc(v)*.27*unit];
          kit.stream(at,clamp((u-.59)/.35),clamp(u/.35),size*1.5,t*50);
        }else
        for(let k=0;k<len;k++){
          const v=k/len,age=u-.35*v;
          if(age<0||age>.59)continue;
          for(let l=-2;l<=2;l++){
            const z=electric?sin(v*29+Math.floor(t*34))*.09+sin(v*55)*.045:-arc(v)*.27+sin(age*42+l)*.03;
            dot(mix(ax,bx,v),mix(ay,by,v)+unit*z+l*ch*.57,l===0?'@':electric?'+':l%2?'=':'~',l===0?white:electric?gold:blue);
          }
        }
        for(let i=0;i<4;i++)burst(bx,by,(u-.31-i*.11)*3,electric?gold:blue,.73,electric?0:1);
      }
      break;
    }
    case 'orbit':case 'chase':case 'swoop':{
      const orbit=kind==='orbit',dive=kind==='swoop';
      const u=ease(.04,.94,t);
      const fly=v=>{
        const theta=tau*v,turn=theta*n;
        if(orbit)return [A.x+cos(turn)*min(W*.32,A.w*.61,max(0,A.x-B.w*.55),max(0,W-A.x-B.w*.55)),A.y+sin(turn)*min(H*.33,A.h*.74)];
        if(dive)return [mix(A.x,B.x,arc(v)*.91),mix(A.y,B.y,arc(v))-.32*unit*sin(PI*arc(v))-.26*B.h*arc(v)];
        return [midX-dx*.5*cos(theta),midY-dy*.5*cos(theta)-sin(theta)*(n===2?cos(theta*2):n===3?1.15*cos(theta*2):1)*unit*.81];
      };
      const [x,y]=fly(u),lead=orbit?q:p,from=orbit?B:A;
      lead.x=(x-from.x)*gate;lead.y=(y-from.y)*gate;lead.r=.38*sin(tau*u*n);lead.power=gate;
      if(orbit){p.y-=unit*.32*gate;p.r=.09*sin(u*tau);p.power=gate}
      else if(dive){
        recoil(q,.5,side);q.y+=unit*.19*bump(t,.5,.09);
        burst(B.x,B.y,(t-.48)/.28,n===3?blue:pink,1.35);
        if(t>.47&&t<.91)ball(A.x+p.x+side*A.w*.24,A.y+p.y,size,t*4);
      }else{
        q.x=midX-x+midX-B.x;q.y=midY-y+midY-B.y;q.r=-lead.r;q.power=gate;
        trail(v=>{const [x,y]=fly(v);return [2*midX-x,2*midY-y]},u,pink,54,.19);
      }
      if(gate>.5)trail(fly,u,orbit?gold:blue,60,.19);
      break;
    }
    case 'balloon':case 'hoop':{
      const hoop=kind==='hoop',u=ease(.12,.8,t);
      recoil(p,.14,-side);
      if(hoop){
        q.x-=dx*.64*arc(u);q.y-=dy*.64*arc(u)+unit*.55*sin(tau*u);
        q.r=.39*sin(u*tau*2);q.power=arc(u);
        for(let i=0;i<n;i++){
          const v=.21+.48*(i+1)/(n+1),x=A.x+dx*v,y=A.y+dy*v;
          const r=max(B.w,B.h)*.61*windowed(t,.05+i*.08,.24+i*.08,.66+i*.04,.84+i*.04);
          if(r>1){
            oval(x,y,r*.44,r,i%2?gold:blue,'o');
            oval(x,y,r*.48,r*1.04,white,'.',t*12,t*12+2.4);
          }
          burst(x,y,(t-.66-i*.04)/.22,blue,.7,0);
        }
      }else{
        const v=ease(.12,.42,t),lift=windowed(t,.38,.7,.72,.83);
        q.y-=unit*.94*lift;q.x+=unit*.23*sin(t*27)*lift;q.r=.38*sin(t*25)*lift;
        q.s+=.19*lift;
        const x=mix(A.x,B.x+q.x,v),y=mix(A.y,B.y+q.y,v)-arc(v)*unit*.46;
        const r=(.16+.54*v)*max(B.w,B.h)*ease(.09,.19,t);
        if(t>.09&&t<.72){
          oval(x,y,r,r,blue,'o');oval(x,y,r*.92,r*.92,white,'@',3.57,4.68);
          for(let j=0;j<n*4;j++)dot(x+r*cos(j*4+t*6),y+r*sin(j*4+t*6),'*',pink);
        }
        burst(B.x,B.y-unit*.94,(t-.72)/.22,blue,1.46,0);
        recoil(q,.84,side);burst(B.x,B.y+B.h*.32,(t-.84)/.16,white,.77);
      }
      break;
    }
  }
  for(const id of [a,b]){
    const pose=poses[id],d=boxes[id];
    for(const key of ['x','y','r','s','power'])pose[key]*=settle;
    if(id===10){pose.x*=.14;pose.y*=.35;pose.r*=.27;pose.s*=.28}
    // Soft limits keep the puppets inside the stage without snapping at entry.
    const bound=(delta,center,span,dim)=>max(min(0,span*.53-center),min(max(0,dim-center-span*.53),delta));
    pose.x=bound(pose.x,d.x,d.w,W);pose.y=bound(pose.y,d.y,d.h,H);
  }
  return {poses,paint(put){for(const [x,y,c,col] of fx)put(x,y,c,col)}};
}
// One clock for all autonomous pairs on the page. Ignore hidden tabs and long pauses.
let previous,elapsed=0,deadline;
function interval(){return 52000+Math.random()*16000}
export function due(){
  const now=performance.now();
  if(deadline==null)deadline=interval();
  if(previous!=null&&!document.hidden)elapsed+=Math.min(250,Math.max(0,now-previous));
  previous=now;
  return elapsed>=deadline;
}
export function reserve(){
  elapsed=0;deadline=interval();previous=performance.now();
}
export function director(zone) {
  let active=null, start=0, recent=[];
  const pool=encounters.filter(e=>e.zone===zone);
  return (time,points,blocked=false)=>{
    const visible=i=>points[i]!=null;
    if(blocked || (active && (!visible(active.a)||!visible(active.b)||time-start>active.ticks))){

      active=null;
    }
    if(due() && !blocked && !active){
      const eligible=pool.filter(e=>visible(e.a)&&visible(e.b));
      if(eligible.length){
        const unused=eligible.filter(e=>!recent.includes(e.id));
        const special=unused;
        const varied=special.filter(e=>!recent.slice(0,3).some(id=>encounters[id-1].kind===e.kind));
        const fresh=varied.length?varied:unused;
        const pick=fresh.length?fresh:eligible.slice().sort((a,b)=>recent.indexOf(b.id)-recent.indexOf(a.id)).slice(0,1);
        active=pick[Math.floor(Math.random()*pick.length)];
        recent=[active.id,...recent.filter(i=>i!==active.id)].slice(0,30);
        reserve();start=time;
      }
    }
    return {e:active,t:active?(time-start)/active.ticks:0};
  };
}
