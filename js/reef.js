// The dive's scenery, on the same world rows and character cells as the swimmers.
import { town } from "./town.js";
import * as spring from "./spring.js?v=1260"; // (what it is in Austin)
export const STREAMS=[[.236,.19],[.34,.83],[.52,.27],[.6,.72],[.7,.7],[.905,.14],[.975,.59]];
export {FANS,BEDS,VENTS,TOWER};
const TOWER=.462; // (the drowned clock tower)
const FANS=[[.166,.19,1,18],[.2,.83,-1,16],[.247,.17,1,13]];
const BEDS=[[.295,1],[.328,0],[.361,1],[.406,0]];
const VENTS=[[.6,.18],[.632,.8],[.672,.17],[.712,.78]];
const GATES=[[.28,.136,.485],[.74,.094,.547]];
const HOUSE=['      /\\      ','    /====\\    ','  /========\\  ',' | [] __ [] | ',' |    ||    | ',' |____||____| '];
// The shelves out of the walls: how deep, how long, and how their lips dip
const shelfDepth=(j,side)=>.075+j*.0803+side*.034;
const shelfLength=(C,j,side,d)=>Math.round(C*(.14+.095*(1+Math.cos(j*7+side*4))*.5)*(d>.745?.49:1));
const shelfLip=(i,j,len)=>Math.round(2*Math.sin(i*.16+j)+3*(i/len)**5);

/* ---------- The backdrop: flat stepped tones, two cells to a character's height as up in the skies. Three
   depths of it (far ridges, reef towers, the walls and floor beside you) are painted once for the
   whole dive, then only slid past at their own speeds ---------- */
const {sin,cos,round,floor,ceil,abs,min,max,sqrt,PI}=Math;
const hs=(x,y)=>{const s=sin(x*127.1+y*311.7)*43758.5453;return s-floor(s)};
const sm=(t)=>t*t*(3-2*t);
const vn=(x,y)=>{const i=floor(x),j=floor(y),u=sm(x-i),v=sm(y-j),a=hs(i,j),b=hs(i+1,j),c=hs(i,j+1),d=hs(i+1,j+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
const cl=(t)=>t<0?0:t>1?1:t;
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const pack=(c)=>(round(c[0])<<16)|(round(c[1])<<8)|round(c[2]);
const hex=(s)=>[1,3,5].map((i)=>parseInt(s.slice(i,i+2),16));
// The water's own colour on the way down, by day and by night: far things fade towards it
export const waterAt=(day)=>(inTexas()?spring:{WATER}).WATER[day?"light":"dark"];
const inTexas=()=>town().id==="tx";
const WATER={light:"#cbfff0,#70c5ce 20%,#367799 44%,#102e50 70%,#081937 86%,#205560",dark:"#12616b,#093747 19%,#142d52 43%,#091938 69%,#040f24 86%,#103442"};
const stops=(s)=>s.split(",").map((p,i,all)=>{const [c,at]=p.split(" ");return [at?parseFloat(at)/100:i?1:0,hex(c)]});
const along=(list,d)=>{for(let i=1;i<list.length;i++)if(d<=list[i][0])return [list[i-1],list[i],cl((d-list[i-1][0])/(list[i][0]-list[i-1][0]))];const l=list.at(-1);return [l,l,0]};
const at=(list,d)=>{const [a,b,t]=along(list,d);return mix(a[1],b[1],t)};
// The rock of each stop, in shadow and in light, by day and by night
const ROCKS=[
  [0,[62,146,156],[206,240,214],[10,66,82],[104,184,166]],
  [.182,[62,112,146],[206,186,190],[28,44,82],[138,116,146]],
  [.348,[36,92,110],[132,184,146],[8,42,58],[62,132,112]],
  [.499,[36,68,108],[158,184,198],[20,34,76],[112,134,178]],
  [.69,[22,36,72],[134,98,112],[16,18,46],[116,74,92]],
  [.825,[8,26,60],[56,98,146],[6,12,38],[48,78,130]],
  [1,[14,50,70],[142,150,128],[10,34,50],[112,126,112]],
];
const CORAL=[[[172,62,84],[238,112,108],[255,172,146]],[[190,92,52],[242,150,84],[255,206,138]],[[120,72,150],[176,116,196],[224,172,226]],[[176,72,120],[228,120,160],[255,186,200]]];
const GREEN=[[[26,92,82],[62,138,96],[140,184,110]],[[8,58,62],[30,104,86],[104,168,114]]];

const REEF={WATER,ROCKS,CORAL,GREEN};

// What moves on it, in solid cells like the backdrop's own (Y counts half rows)
export function seabed(G,top,H,t,day){
  const {cols:C,rows:R,ch,putRgb:put,dot}=G,base=round(top/ch),N=H/ch;
  const row=(f)=>round(f*N)-base;
  const near=(y,above,below=0)=>y>=-below && y<R+above;
  // Roots trailing from the landing's posts, and the lilies' stems
  if(base<46){
    const y=1-base;
    for(const x of [round(C*.09),round(C*.235)])for(let i=0;i<9;i+=2){
      const hanging=(4+(i*13+x)%14)*2;
      for(let j=0;j<hanging;j++)dot(x+i-4+sin(t*.05+j*.16+i)*j*.045,(y+4)*2+j,j>hanging-4?0x7db07c:0x4b7d5e);
    }
    for(let i=0;i<7;i++){
      const x=round(C*(.65+i*.053)),length=(12+(i*19)%25)*2,c=day?0x4e8a5c:0x4e995c;
      for(let j=2;j<length;j++){
        const a=x+round(j*.075*sin(j*.095+t*.036+i));
        dot(a,y*2+j,c);
        if(j%14===5)for(const [q,w] of [[-2,0],[-1,1],[1,1],[2,0]])dot(a+q,y*2+j+w,day?0x6fa868:0x8cc27c);
      }
    }
  }
  for(let y=0;y<R;y++){
    const r=base+y,d=r/N;
    if(d<.5||d>.955||r%14)continue;
    const x=round(C*(.12+.12*sin(r*17)))+3,glow=sin(r+t*.038);
    if(glow>0)dot(r%28?x:C-1-x,y*2,glow>.8?0x68e7cd:0x36849c);
  }
  // Weed swaying on the shelves through the middle of the dive
  for(let side=0;side<2;side++)for(let j=2;j<7;j++){
    const d=shelfDepth(j,side),y=row(d);
    if(y<-12||y>R+26)continue;
    const len=shelfLength(C,j,side,d),x0=side?C-1:0,dir=side?-1:1;
    for(let i=0;i<len;i++){
      if((i*19+j*7+side)%17>1)continue;
      const lip=(y+shelfLip(i,j,len))*2,height=(4+(i*37+j*3)%13)*2;
      for(let k=1;k<=height;k++){
        const a=x0+i*dir+round(sin(k*.16+j+t*.055)*k*.08),tip=k>height-4;
        dot(a,lip-k,day?(tip?0x4f9a80:0x2c7465):tip?0x70c899:0x2f9078);
        if(k%7===3&&!tip){const s=k%14===3?1:-1;dot(a+s,lip-k,day?0x4f9a80:0x58b390);dot(a+s*2,lip-k-1,day?0x4f9a80:0x58b390)}
      }
    }
  }
  // Bubbles off the drowned clock tower
  const towerY=row(TOWER);
  if(near(towerY,44,10))for(let i=0;i<4;i++)put(round(C*.74)+4+sin(i+t*.045),towerY-40-(i*2+t*.04)%7,'o',0x63b6bc);
  // Drifting vapour over the vents
  for(const [f,frac] of VENTS){
    const bottom=row(f);
    if(!near(bottom,52,5))continue;
    if(inTexas()){spring.sandBoil(dot,round(C*frac),bottom,t,day);continue}
    for(let i=-1;i<=1;i++){
      const x=round(C*frac)+i*8,h=19-abs(i)*9;
      for(let j=0;j<9;j++){
        const u=(j*.618+t*.005)%1,X=x+sin(j+u*5)*(1+u*4)+u*4,Y=(bottom-h-u*28)*2,c=u<.2?0xe7be70:u<.5?0x66b6c1:0x3a6f86;
        dot(X,Y,c);if(u<.5)dot(X+1,Y,c);
      }
    }
  }
  // Bubble streams rise from individual vents, never from the viewport edge.
  for(const [f,x] of STREAMS){
    const bottom=row(f);
    if(bottom<0||bottom>R+45)continue;
    for(let i=0;i<9;i++){
      const age=(i*.618+t*.008)%1;
      put(C*x+sin(i*47+age*6)*(1+age*4),bottom-age*43,age>.74?'.':i%3?'o':'O',day&&f<.46?0x2a768e:0x5caabb);
    }
  }
  // The nursery at the end of the dive: its strings of lights, and the little ones along its walkway
  const cx=round(C*.36),ground=row(1)-5,r=min(38,round(C*.215));
  if(!near(ground,r+4,5))return;
  for(let i=3;i<round(C*.34);i+=12){const c=sin(i+t*.054)>.2?0xffe6a8:0xca9259;dot(cx+r+i,ground*2-2,c);dot(cx+r+i,ground*2-1,0x8a5a56)}
  for(let i=-r+3;i<r-2;i++)if(i%5===0){
    const y=(ground-3-(r*.29-3)*(1-(i/r)**2)+1.2*cos(i*.35))*2;
    dot(cx+i,y,sin(t*.09+i)>.25?0xffeea9:0xca885d);
  }
}

// Where the wrecks lie (js/wrecks.js), in cells: the middle of each and the row it stands on. Two of them
// have a rock of their own; the car is on the floor of the first gate
export function seats(C,N,small,cw){
  const rx=round(C*GATES[0][1]);
  return {
    "this-pond":{x:round(C*(small?.47:.42)),y:round(N*.222),rock:round((small?86:128)/cw),tall:small?40:58},
    michillion:{x:round(C*(small?.5:.56)),y:round(N*.375),rock:round((small?122:184)/cw),tall:small?40:56},
    caleb:{x:round(C*GATES[0][0]),y:round(N*GATES[0][2])+round(rx*.57)+15},
    thermistordaq:{x:round(C*(small?.62:.53)),y:round(N*.677),rock:round((small?100:152)/cw),tall:small?40:56},
    // (and the old temple front, js/door.js)
    door:{x:round(C*(small?.42:.19)),y:round(N*(small?.828:.82)),rock:round((small?122:180)/cw),tall:small?40:56},
  };
}

// Reef towers standing in the open middle of the trench: how deep the top is, where across, how
// wide, how tall, what grows on it
const TOWERS=[
  [.046,.52,.055,34,'fan'],[.078,.7,.08,44,'fan'],[.115,.4,.07,40,'fan'],[.151,.62,.095,50,'fan'],[.196,.45,.075,42,'fan'],[.232,.66,.07,44,'fan'],
  [.272,.42,.085,48,'kelp'],[.314,.6,.075,46,'kelp'],[.356,.38,.07,44,'kelp'],[.394,.64,.09,50,'kelp'],[.446,.46,.07,44,'stone'],
  [.511,.5,.07,46,'stone'],[.576,.44,.085,50,'stone'],[.695,.52,.075,46,'glow'],[.758,.42,.08,48,'glow'],[.799,.6,.075,46,'glow'],[.84,.45,.08,46,'glow'],
  [.743,.8,.07,40,'garden'],[.774,.74,.09,46,'garden'],[.788,.26,.085,44,'garden'],[.819,.8,.08,46,'garden'],[.829,.24,.09,44,'garden'],[.864,.7,.09,44,'garden'],[.878,.3,.08,42,'garden'],[.906,.56,.09,40,'garden'],[.931,.2,.07,34,'garden'],[.915,.8,.08,42,'garden'],[.93,.38,.075,38,'garden'],
  [.606,.62,.08,48,'glow'],[.64,.36,.085,50,'glow'],[.545,.26,.08,48,'stone'],[.6,.42,.07,44,'stone'],[.722,.38,.085,48,'glow'],
];

function paintScene(G,H,day,{reef,chest}){
  const tx=inTexas(),{WATER,ROCKS,CORAL,GREEN}=tx?spring:REEF;
  const C=G.cols,R=G.rows,ch=G.ch,asp=G.cw/ch,view=G.H,N=H/ch,small=G.W<760,glows=[];
  const deep=stops(day?WATER.light:WATER.dark),lows=ROCKS.map((r)=>[r[0],r[day?1:3]]),highs=ROCKS.map((r)=>[r[0],r[day?2:4]]);
  const steps=(v,n=6)=>ceil(cl(v)*n)/n;
  const layer=(p,haze)=>{
    const L=ceil(((H-view)*p)/ch)+R+2,px=new Uint8ClampedArray(C*L*8),glyph=new Uint8Array(C*L),ink=new Int32Array(C*L),rows=[];
    const l={p,L,px,glyph,ink,haze,at:(f)=>round(((f*H-view/2)*p+view/2)/ch)};
    l.tones=(y)=>{
      if(!rows[y]){const d=cl(((y*ch-view/2)/p+view/2)/H),w=at(deep,d),a=at(lows,d),b=at(highs,d);rows[y]={d,w,k:[0,1,2,3,4].map((k)=>mix(mix(a,b,k/4),w,haze))}}
      return rows[y];
    };
    // (dot: one cell, Y counted in halves of a row. half: the same, by its row. set: both halves)
    l.dot=(x,Y,c,a=1)=>{
      if(x<0||Y<0||x>=C||Y>=L*2)return;
      const i=(Y*C+x)*4,was=px[i+3]/255,all=a+was*(1-a);
      for(let k=0;k<3;k++)px[i+k]=(c[k]*a+px[i+k]*was*(1-a))/all;
      px[i+3]=all*255;
      if(a>.5)glyph[(Y>>1)*C+x]=0;
    };
    l.half=(x,y,c,a)=>l.dot(x,round(y*2),c,a);
    l.set=(x,y,c,a)=>{l.dot(x,y*2,c,a);l.dot(x,y*2+1,c,a)};
    // (a colour, faded by the water in between)
    l.dye=(y,c,more=0)=>mix(c,l.tones(max(0,min(L-1,y))).w,min(1,haze+more));
    return l;
  };
  // A solid shape in facets: lit along its tops and on the side the light comes from, thinly
  // outlined down the sides of what's near. fade: how much of it the haze has, by row
  const mass=(l,x0,x1,y0,y1,inside,{seed=0,lift=0,fade,marks=1,coarse=1}={})=>{
    x0=max(0,floor(x0));x1=min(C-1,ceil(x1));y1=min(l.L-1,ceil(y1))*2+1;
    const w=x1-x0+3,under=new Int16Array(w);let up=new Uint8Array(w),now=new Uint8Array(w),next=new Uint8Array(w);
    const scan=(y,to)=>{for(let i=0;i<w;i++)to[i]=inside(x0+i-1,y/2)?1:0};
    y0=floor(y0)*2;scan(y0-1,up);scan(y0,now);
    for(let y=y0;y<=y1;y++,[up,now,next]=[now,next,up]){
      scan(y+1,next);
      const T=y>=0&&y<l.L*2?l.tones(y>>1):null,at=y/2;
      for(let i=1;i<w-1;i++){
        if(!now[i]){under[i]=0;continue}
        const c=under[i]++,x=x0+i-1;
        const gone=fade?fade(at+3.2*sin(x*.06+seed)+1.6*sin(x*.15+seed*2)):0;
        if(!T||gone>=.99)continue;
        const X=x/coarse,Y=at/coarse,face=vn(X*.05+Y*.065+seed,X*.012-Y*.024+seed*7);
        const k=max(0,min(4,round((tx?.42+face*.2+(c<2?.4:c<5?.14:0)+lift*.7+spring.bedding(x,at,seed,asp,hs,l.p>.5):.1+face*.56+(c<2?.42:c<7?.2:0)+lift)*4)));
        const tone=T.k[k];
        l.dot(x,y,tone,1-gone);
        const g=marks&&l.p===1&&y&1&&up[i]&&gone<.5?(!now[i-1]?(up[i-1]?"\\":"/"):!now[i+1]?(up[i+1]?"/":"\\"):""):"";
        if(g){const n=(y>>1)*C+x;l.glyph[n]=g.charCodeAt(0);l.ink[n]=pack(mix(tone,[4,14,34],day?.18:.28))}
      }
    }
  };
  // Light with stepped edges
  const halo=(l,x,y,r,c,a,n=3)=>{
    for(let j=ceil(-r*asp*2)/2;j<=r*asp;j+=.5)for(let i=ceil(-r);i<=r;i++){
      const s=1-sqrt(i*i+(j/asp)**2)/r;
      if(s>0)l.half(x+i,y+j,c,a*ceil(s*n)/n);
    }
  };
  /* What grows down here */
  const fan=(l,x,y,r,seed=0,more=0)=>{
    const c=CORAL[floor(hs(seed,3)*4)].map((v)=>l.dye(y,v,more)),h=r*asp*1.45;
    for(let j=0;j<=h;j+=.5)for(let i=-r;i<=r;i++){
      const a=Math.atan2(i,(j/h)*r+.01),q=sqrt((i/r)**2+(j/h)**2),edge=.92+.08*cos(a*7+seed);
      if(q>edge||q<.2&&abs(i)>1||abs(a)>1.32)continue;
      const rib=cos(a*7+seed)>.1,k=q>edge-.17?2:rib?1:0;
      l.half(x+i,y-j,c[k]);
    }
    l.set(x,y+1,c[0]);
  };
  const table=(l,x,y,w,seed=0,more=0)=>{
    const c=CORAL[floor(hs(seed,5)*4)].map((v)=>l.dye(y,v,more)),h=2+floor(hs(seed,6)*3);
    for(let j=0;j<h;j++)for(let i=-1;i<=1;i++)l.set(x+i,y-j,c[i<0?1:0]);
    // (a flat cap, rounded off at its ends)
    for(const [at,cut,k] of [[-1.5,2,2],[-1,0,2],[-.5,0,1],[0,1,1],[.5,3,0]])for(let i=cut-w;i<=w-cut;i++)l.half(x+i,y-h+at,c[k===1&&i>w*.3?0:k]);
  };
  const tubes=(l,x,y,seed=0,more=0,tip)=>{
    const c=CORAL[(floor(hs(seed,9)*4)+2)%4].map((v)=>l.dye(y,v,more));
    for(let n=0;n<3;n++){const X=x+n*3-3,h=3+floor(hs(seed,n)*6);for(let j=0;j<h;j++){l.set(X,y-j,c[1]);l.set(X+1,y-j,c[0])}l.half(X,y-h+.5,tip||c[2]);l.half(X+1,y-h+.5,tip||c[2])}
  };
  const dome=(l,x,y,r,seed=0,more=0)=>{
    const c=CORAL[floor(hs(seed,8)*4)].map((v)=>l.dye(y,v,more)),h=r*asp*1.1;
    for(let j=0;j<=h;j+=.5)for(let i=-r;i<=r;i++){const q=(i/r)**2+(j/h)**2;if(q<=1)l.half(x+i,y-j,c[max(0,min(2,round(1.2+(j/h)*.9-(i/r)*.7)))])}
  };
  const grass=(l,x,y,n,seed=0,more=0)=>{
    const c=GREEN[day?0:1].map((v)=>l.dye(y,v,more));
    for(let i=0;i<n;i++){const h=3+floor(hs(seed+i,2)*7),lean=hs(i,seed)-.5;for(let j=0;j<h;j+=.5)l.half(x+i*2+round(lean*j*.7),y-j,c[j>h-2.5?2:floor(i+seed)%2])}
  };
  const bud=(l,x,y,h,seed=0,more=0)=>{
    const c=hs(seed,1)<.7?[104,240,236]:[255,206,120],stem=l.dye(y,[44,104,140],more);
    for(let j=0;j<h;j++)l.set(x+round(sin(j*.4+seed)*.8),y-j,stem);
    halo(l,x,y-h,8,l.dye(y,c,more*.5),.16,2);l.set(x,y-h,l.dye(y,c,more*.4));l.set(x+1,y-h,l.dye(y,mix(c,[20,60,110],.4),more*.4));
  };
  /* What makes its own light, down where the sun doesn't reach. glows: where each light is, for
     js/deep.js to shine it through the dark */
  const GLOW=tx?spring.GLOW:[[92,240,228],[178,136,255],[255,122,190],[255,206,116],[120,255,176]];
  const shine=(l,x,y,r,c)=>{halo(l,round(x),round(y),round(r),c,day?.16:.18,3);glows.push({p:l.p,x,y,r,ph:hs(x,y)*6.3})};
  // (each stretch of the abyss keeps to two colours)
  const hue=(l,y,seed)=>{const d=y/l.L;return GLOW[(d<.773?[3,2]:d<.833?[0,1]:d<.885?[1,2]:[4,0])[hs(seed,21)<.6?0:1]]};
  // Crystals: a clump of shards, each with a lit face, a dark one and a bright edge between
  const crystal=(l,x,y,size,seed=0)=>{
    const c=hue(l,y,seed),n=small?4:6;
    shine(l,x,y-size*asp*.45,size*1.7,c);
    for(let q=0;q<n;q++){
      const k=(q+.5)/n*2-1,a=k*.72+(hs(seed,q)-.5)*.2,long=size*(1-.45*abs(k))*(.75+.4*hs(q,seed+3)),w=max(1.4,size*.13*(.8+.5*hs(q,seed))),dx=sin(a),dy=-cos(a),bx=x+k*size*.42;
      for(let j=-ceil(long*asp)-1;j<=1;j+=.5)for(let i=-ceil(long);i<=long;i++){
        const Y=j/asp,u=(i*dx+Y*dy)/long,v=(-i*dy+Y*dx)/w,edge=u<.7?1:(1-u)/.3;
        if(u<0||u>1||abs(v)>edge)continue;
        const f=.3+.5*u,t=abs(v)<.3?mix(c,[255,255,255],.35+.4*u):v<0?mix([18,34,74],c,f+.22):mix([14,22,58],c,f-.1);
        l.half(round(bx+i),y+j,l.dye(y,t,-l.haze*.6));
      }
    }
  };
  // An anemone: arms reaching up and over, a bead of light at the end of each
  const anemone=(l,x,y,r,seed=0)=>{
    const c=hue(l,y,seed),n=small?7:11,dark=mix([24,26,70],c,.3);
    shine(l,x,y-r*asp*.8,r*1.9,c);
    for(let i=-round(r*.4);i<=r*.4;i++)for(let j=0;j<2;j++)l.set(x+i,y-j,l.dye(y,mix(dark,c,j*.15),-l.haze*.5));
    for(let q=0;q<n;q++){
      const k=q/(n-1)*2-1,long=r*(1.05-.25*abs(k)+.25*hs(q,seed));let px=x+k*r*.32,py=y-1,a=k*.5;
      for(let s=0;s<long;s++){a+=k*.055+.05*sin(s*.7+q);px+=sin(a);py-=cos(a)*asp;l.half(round(px),py,l.dye(y,mix(dark,c,.2+.65*steps(s/long,4)),-l.haze*.5))}
      for(const [i,j] of [[0,0],[1,0],[0,-.5],[1,-.5]])l.half(round(px)+i,py+j,l.dye(y,mix(c,[255,255,255],.55),-l.haze));
    }
  };
  // Bellflowers: a stem bowed right over, hung with lit bells
  const bells=(l,x,y,h,seed=0)=>{
    const c=hue(l,y,seed),to=hs(seed,24)<.5?-1:1,stem=l.dye(y,[40,98,112],-l.haze*.3),n=26,path=(u)=>[x+to*h*1.15*u*u,y-h*sin(min(1,u*1.12)*PI*.62)];
    for(let q=0;q<=n*2;q++){const [X,Y]=path(q/n/2);l.half(round(X),Y,stem);if(q<n)l.half(round(X)+1,Y,stem)}
    for(let q=0;q<4;q++){
      const [X,Y]=path(.46+q*.18),bx=round(X),by=round(Y)+1+q%2,w=q===3?1:2;
      shine(l,bx,by+3,h*.75,c);
      for(let j=0;j<4;j+=.5){const b=w+(j>2.5?1:0)-(j<1?1:0),k=floor(j);for(let i=-b;i<=b;i++)l.half(bx+i,by+j,l.dye(y,mix(c,j>3?[255,255,255]:[34,30,84],j>3?.5:max(0,.42-k*.16)),-l.haze*.8))}
    }
  };
  // Broad mushrooms, lit from underneath
  const shroom=(l,x,y,w,seed=0)=>{
    const c=hue(l,y,seed),h=round(w*asp*(1.1+.5*hs(seed,26))),top=round(w*asp*.95);
    shine(l,x,y-h+1,w*2.1,c);
    for(let j=0;j<h;j++){const b=max(1,round(w*.17*(1+.5*(1-j/h))));for(let i=-b;i<=b;i++)l.set(x+i,y-j,l.dye(y,mix([44,54,104],c,.18+.42*steps(j/h,4)-(i>0?.12:0)),-l.haze*.4))}
    // (the cap: a bright rim beneath, darker over the top, three spots)
    const spots=[[-.45,.3,.17],[.12,.62,.15],[.52,.24,.13]];
    for(let j=-.5;j<=top;j+=.5)for(let i=-w;i<=w;i++){
      const u=i/w,v=max(0,j)/top,q=u*u+v*v;if(q>1)continue;
      const spot=spots.some(([a,b,r])=>(u-a)**2+((v-b)*.8)**2<r*r);
      l.half(x+i,y-h-j,l.dye(y,j<.5?mix(c,[255,255,255],.5):spot?mix(c,[255,255,255],.25):mix([38,30,92],c,.16+.5*steps(q*(u<0?1:.6),4)),-l.haze*.6));
    }
  };
  const tex=tx&&spring.springArt({hs,mix,halo,small,day,asp,shine,hue});
  const lit=(l,x,y,d,seed,big=1)=>{
    const r=hs(seed+3,x),s=big*(small?.7:1);
    r<.3?anemone(l,x,y,round((8+hs(seed,2)*6)*s),seed):r<.55?crystal(l,x,y,round((9+hs(seed,4)*9)*s),seed):r<.78?shroom(l,x,y,round((6+hs(seed,6)*6)*s),seed):bells(l,x,y,round((8+hs(seed,7)*5)*s),seed);
  };
  const grow=(l,x,y,d,seed,more=0,big=1)=>{
    if(tx){if(tex.plant(l,x,y,d,seed,more,big)==="crystal")crystal(l,round(x),round(y),round((8+hs(seed,4)*9)*big*(small?.7:1)),seed);return}
    const r=hs(seed,x);
    if(d>.652&&d<.97&&r<(d<.758?.4:.62))return lit(l,round(x),round(y),d,seed,big);
    if(d<.101)r<.6?grass(l,x-4,y,round(3+r*7),seed,more):dome(l,x,y,round((3+r*4)*big),seed,more);
    else if(d<.281)r<.4?fan(l,x,y,round((4+r*10)*big),seed,more):r<.66?table(l,x,y,round((3+r*6)*big),seed,more):r<.85?tubes(l,x,y,seed,more):dome(l,x,y,round((3+r*3)*big),seed,more);
    else if(d<.435)grass(l,x-5,y,round(4+r*6),seed,more);
    else if(d<.576)r<.5&&grass(l,x-3,y,3,seed,more+.15);
    else if(d<.758)tubes(l,x,y,seed,more+.1,l.dye(y,[255,164,92],more));
    else if(d<.912)r<.45&&bud(l,x,y,round(3+r*7),seed,more);
    else r<.5?grass(l,x-3,y,4,seed,more+.1):fan(l,x,y,4,seed,more+.15);
  };
  // One stem of kelp: blades to either side, each drooping to a point
  const stem=(l,x,y0,y1,size,seed,more=0,lean=1)=>{
    if(tx)return tex.ribbons(l,x,y0,y1,size,seed,more,lean);
    const g=GREEN[day?0:1],c=[0,1,2].map((k)=>(y)=>l.dye(y,g[k],more)),X=(y)=>x+lean*(3*sin(y*.045+seed)+1.4*sin(y*.13+seed*2));
    for(let y=y0;y<y1;y++){
      const cx=round(X(y));
      l.set(cx,y,c[1](y));if(size>5)l.set(cx+1,y,c[0](y));
    }
    const gap=max(4,round(size*.8));
    for(let y=y0,n=0;y<y1-3;y+=gap,n++){
      const s=n%2?1:-1,len=round(size*min(1,.45+(y-y0)/40)*(.7+hs(n,seed)*.5)),cx=round(X(y));
      for(let i=1,past=0;i<=len;i++){
        const u=i/len,drop=round((u*u*len*.42-len*.16*sin(u*PI))*2),thick=max(1,round(sin(min(1,u*1.15+.12)*PI)*size*.5));
        // (steep towards its tip, so each step reaches back up to the last)
        const up=i>1?max(0,drop-past-1):0;past=drop;
        for(let j=-up;j<thick;j++)l.dot(cx+s*i,y*2+drop+j,c[j===-up&&thick>1?(s<0?2:1):s<0?1:0](y));
      }
    }
  };
  // Old stone: a run of arches on piers, some of it fallen in
  const arcade=(l,x0,x1,y,tall,bay,seed,fade)=>{
    const gap=round(bay*.68),r=gap/2;
    // (in Austin nobody built it: a long ledge with caves worn through)
    if(tx)return mass(l,x0,x1,y-2,y+tall,(x,Y)=>{
      const wide=bay*1.8,n=floor(x/wide),q=.55+hs(n,seed)*.4,i=(x-(n+.3+.4*hs(n,seed+2))*wide)/(wide*.36*q),j=(Y-y-tall*.62)/(tall*.44*q);
      return x>=x0+3*sin(Y*.5)&&x<=x1+3*sin(Y*.4)&&Y>=y+2.2*sin(x*.07+seed)+sin(x*.23)&&i*i+j*j>1;
    },{seed,lift:.12,fade});
    mass(l,x0,x1,y,y+tall,(x,Y)=>{
      if(x<x0||x>x1||Y<y||Y>y+tall)return false;
      const n=floor((x-x0)/bay),i=(x-x0)%bay-(bay-gap)/2-r,j=Y-y-3-r*asp;
      if(hs(n,seed)<.3&&Y-y<tall*(.35+.4*hs(n,seed+1))+2*sin(x*1.3))return false;
      return !(abs(i)<r&&(j>=0||i*i+(j/asp)**2<r*r));
    },{seed,lift:.12,fade,marks:1});
    for(let x=round(x0)-1;x<=x1+1;x++){const n=floor((x-x0)/bay);if(hs(n,seed)>=.3){const T=l.tones(max(0,min(l.L-1,y-1)));l.set(x,y-1,T.k[4],1-(fade?fade(y):0))}}
  };
  /* Far: ridge behind ridge, each sinking into the haze */
  const far=layer(.42,tx?.56:.66);
  const range=(f,kind,tall,seed,more=0)=>{
    if(tx)kind={pins:f<.9?"mesa":"pins",cones:"mesa",cliffs:"pins"}[kind]||kind;
    const y0=far.at(f),peaks=[];
    const n=kind==="pins"?(small?5:11):kind==="cones"?(small?2:4):0;
    for(let i=0;i<n;i++)peaks.push([C*((i+.2+hs(i,seed)*.6)/n),hs(i,seed+1)**1.3*tall,C*(kind==="pins"?.022+hs(i,seed+2)*.03:.09+hs(i,seed+2)*.05)*(small?1.9:1)]);
    const crest=Float32Array.from({length:C+2},(_,q)=>{
      const x=q-1,u=x/C,rough=(vn(x*.22,seed)-.5)*4;
      if(kind==="dunes")return y0+tall*(.5+.3*sin(u*6+seed)+.2*sin(u*13+seed*2))+rough*.4;
      if(kind==="mesa")return y0+tall*(1.1-floor((vn(x*.03,seed)*.8+vn(x*.09,seed+3)*.2)*5.4)/4)+rough*.25;
      if(kind==="cliffs")return y0+tall*max(0,1-abs(u-.5-.12*sin(seed))*2)**.7*1.5+(vn(x*.05,seed)-.5)*16+rough;
      let y=y0+tall+rough*.6+3*sin(u*9+seed);
      for(const [px,py,w] of peaks){const q=abs(x-px)/w;y=min(y,kind==="pins"?y0+py*.6+max(0,q-.35)**1.5*tall*.9+rough*.5:y0+py*.4+max(1.6*(q<.12),q*tall*.8)+rough*.4)}
      return y;
    });
    const fade=(y)=>min(1,more+steps((y-y0-tall*(kind==="cones"?.6:.35))/(tall*1.15))*.999);
    mass(far,0,C-1,y0-6,y0+tall*1.6,(x,y)=>y>=crest[max(0,min(C+1,x+1))],{seed,fade,coarse:1.35,lift:kind==="cones"?.34:.06});
    if(kind==="cones")for(const [px,py,w] of peaks){
      const x=round(px),y=round(y0+py*.4);
      halo(far,x,y-1,w*.6,[232,122,76],day?.16:.2);
      for(let i=round(-w*.1);i<=w*.1;i++)far.half(x+i,y+2,[255,188,112]);
      for(let j=0;j<16;j++)for(let i=-2-j*.35;i<=2+j*.35;i++)far.set(round(x+i+3*sin(j*.3+seed)),y-j,[190,120,120],.16*(1-steps(j/16,4)*.9));
    }
    return crest;
  };
  // (the sun through the surface, in steps)
  for(let y=0;y<R*.75;y+=.5)for(let x=0;x<C;x++){
    const q=sqrt(((x-C*.6)/(C*.62))**2+(y/(R*.7))**2)+(vn(x*.06,y*.1)-.5)*.1;
    if(q<1)far.half(x,y,day?[250,255,236]:[96,206,190],steps(1-q,6)*(day?.6:.4));
  }
  range(.041,"dunes",20,1,.12);range(.092,"dunes",24,4);
  range(.151,"pins",30,3);range(.214,"pins",34,8);
  // the forest going back and back
  {const y0=far.at(.245),y1=far.at(.445),n=small?6:12;for(let i=0;i<n;i++)stem(far,round(C*(i+.2+hs(i,31)*.6)/n),y0+floor(hs(i,32)*26),y1+floor(hs(i,33)*12),small?8:12,i,.06)}
  range(.415,"dunes",22,11,.1);
  for(const [f,a,b,t] of [[.451,.04,.44,26],[.516,.4,.97,30],[.566,.02,.5,24]]){const y=far.at(f);arcade(far,C*a,C*b,y,t,small?15:24,f*100,(Y)=>steps((Y-y-t*.3)/(t*.75),5)*.95)}
  range(.602,"cones",28,12);range(.655,"cones",30,5);range(.715,"cones",28,9,.15);
  range(.785,"cliffs",46,2);range(.848,"cliffs",44,5,.1);
  range(.915,"pins",22,14);range(.985,"dunes",16,6);

  /* Middle: the reef towers, standing in the open water */
  const mid=layer(.72,tx?.25:.36);
  for(const [n,[f,fx,fw,tall,kind]] of TOWERS.entries()){
    const y0=mid.at(f),cx=round(C*fx),w=max(6,C*fw*1.05),step=(j)=>floor((j+hs(floor(j/9),n)*3)/9);
    const half=(j,s)=>w*(.42+.58*min(1,(step(j)*9/tall)*1.6))*(.86+.28*hs(step(j),n*2+s))+1.2*sin(j*.7+s+n*3);
    const fade=(y)=>steps((y-y0-tall*.3)/(tall*.72),6)*.999;
    mass(mid,cx-w*1.3-3,cx+w*1.3+3,y0,y0+tall,(x,y)=>{const j=y-y0;return j>=(kind==="stone"?0:1.5*sin(x*.5+n)+1.5*abs(x-cx)/w)&&x>=cx-half(j,0)&&x<=cx+half(j,1)},{seed:n*3+1,fade,lift:.04});
    if(kind==="stone"&&!tx)for(let i=-2;i<=2;i++){
      const x=round(cx+i*w*.17),h=round(5+hs(i,n)*13);
      for(let j=0;j<h;j++){const T=mid.tones(max(0,y0-j-1));for(let q=0;q<3;q++)mid.set(x+q,y0-j,T.k[q===0?4:q===1?2:0])}
      const T=mid.tones(max(0,y0-h));if(hs(i,n+9)>.35)for(let q=-1;q<4;q++)mid.set(x+q,y0-h,T.k[4]);
    }
    if(kind==="glow"&&f<.745&&!tx){
      halo(mid,cx,y0,16,[240,126,76],day?.2:.24);
      for(let j=0;j<tall*.6;j++){const x=cx+round(4*sin(j*.25+n)+2*sin(j*.6));{mid.set(x,y0+j,mix([255,170,92],mid.tones(y0+j).w,fade(y0+j)*.9+.05));mid.set(x+1,y0+j,mix([196,84,70],mid.tones(y0+j).w,fade(y0+j)*.9+.05))}}
    }else for(let i=round(-half(1,0)*.8),q=0;i<half(1,1)*.8;i+=5+floor(hs(i,n)*5),q++)if(kind!=="stone"||q%3===0)grow(mid,cx+i,y0+1,f,n*31+q,.05,.8);
    // (and on its steps)
    for(let j=9;j<tall*.55;j+=9)for(const s of [0,1]){const X=cx+(s?1:-1)*round(half(j+3,s)-3);if(kind!=="stone"&&half(j+3,s)>half(j-6,s)+2)grow(mid,X,y0+j,f,n*7+j+s,.08+fade(y0+j)*.6,.7)}
  }
  {const y0=mid.at(.272),y1=mid.at(.43),n=small?4:7;for(let i=0;i<n;i++){const u=(i+.25+hs(i,41)*.5)/n;stem(mid,round(C*u),y0+floor(hs(i,42)*34),y1+floor(hs(i,43)*14),small?10:16,i+50,abs(u-.5)<.2?.12:0)}}

  // The way into the cavern: a roof of rock with a hole in it, hung with calcite
  if(tx)for(const [l,thick,gap,more] of [[far,20,.2,.1],[mid,16,.3,0]]){
    const y0=l.at(.722),under=(x)=>y0+thick*(.5+.5*min(1,(abs(x/C-.5)-gap/2)*5))+2*sin(x*.11);
    mass(l,0,C-1,y0-4,y0+thick+4,(x,y)=>abs(x/C-.5)>gap/2+.012*sin(y*.7)&&y>=y0+2*sin(x*.06)+sin(x*.17)&&y<=under(x),{seed:61,lift:.1});
    for(let x=3,n=0;x<C;x+=5+floor(hs(n,62)*8),n++)if(abs(x/C-.5)>gap/2+.02)tex.spike(l,x,round(under(x)),6+hs(n,63)**2*22,1.4+hs(n,64)*2.6,1,n,hs(n,65)<.16);
  }

  /* Near: the walls either side, their shelves, and the floor */
  const near=layer(1,.1),row=(f)=>round(f*N);
  const wall=(side,r)=>{
    const i=reef?r-reef.r0:-1,own=reef&&i>=0&&i<reef.w[side].length?reef.w[side][i]:-1;
    const q=floor(r/11+hs(floor(r/11),side)*.4)*11,u=q+side*93,d=q/N;
    const w=C*(.087+.045*sin(u*.073)+.028*cos(u*.17)+.06*sin(u*.034))*(.7+d)*(d<.72?1:1-.58*min(1,(d-.72)*14))*cl((r-14)/40)+1.2*sin(r*.9+side);
    if(own<0)return w;
    const join=min(1,i/14,(reef.w[side].length-1-i)/14);
    return w*(1-join)+own*join;
  };
  for(const side of [0,1]){
    const ws=Float32Array.from({length:near.L+4},(_,r)=>wall(side,r-2));
    mass(near,side?C*.7:0,side?C-1:C*.3,14,N-4,(x,y)=>{const k=side?C-1-x:x;return y>=-2&&y<near.L+1&&k<ws[floor(y)+2]+(ws[floor(y)+3]-ws[floor(y)+2])*(y%1)},{seed:20+side});
    for(let r=20;r<N-14;r++)if(ws[r+2]-ws[r+1]>4&&!(reef&&r>reef.r0&&r<reef.r0+reef.w[0].length)){const k=round((ws[r+2]+ws[r+1])/2);grow(near,side?C-1-k:k,r-1,r/N,r+side,.05,1)}
  }
  // A shelf out of the wall, thick at its root and breaking off underneath
  const shelf=(left,y,len,lip,thick,seed,lift=0)=>mass(near,left?0:C-1-len,left?len:C-1,y-8,y+thick+8,(x,Y)=>{
    const i=left?x:C-1-x;if(i<0||i>=len)return false;
    const t=lip(i),u=1-i/len;return Y>=t&&Y<=t+1+thick*floor(u*5+.5+.4*sin(i*.6))/5+1.6*sin(i*.35+seed)*u;
  },{seed,lift});
  for(let side=0;side<2;side++)for(let j=0;j<12;j++){
    const d=shelfDepth(j,side),y=row(d),len=shelfLength(C,j,side,d),lip=(i)=>y+shelfLip(i,j,len);
    shelf(!side,y,len,lip,12,j*2+side+40,.05);
    if(tx&&d>.7&&d<.91)for(let i=3,n=0;i<len-6;i+=4+floor(hs(n,j+66)*6),n++)tex.spike(near,side?C-1-i:i,lip(i)+round(2+11*(1-i/len)),4+hs(n,j+67)*11,1.3+hs(n,j+68)*2,1,n+j,hs(n,j+69)<.2);
    for(let i=4+(j%3)*3,q=0;i<len-3;i+=9+floor(hs(i,j)*9),q++)if(d<.281||d>.554)grow(near,side?C-1-i:i,lip(i),d,i*3+j+side*50,0,1.15);
  }
  const outcrop=(left,y,len,lift=0)=>shelf(left,y,len,()=>y,12,y,lift);
  for(const [f,x,sign,n] of FANS){
    const y=row(f),X=round(C*x);
    outcrop(sign===1,y+1,round(min(x,1-x)*C)+15,.1);
    if(tx){tex.fanwort(near,X-sign*13,y,n+2,f*100);tex.ludwigia(near,X+sign*2,y,n+6,f*90+1);tex.boulder(near,X+sign*15,y,8);tex.rice(near,X-sign*30,y,6,3);continue}
    fan(near,X-sign*9,y,round(n*.62),f*100);fan(near,X,y,round(n*1.2),f*90+1);
    dome(near,X+sign*11,y,4,f*50);table(near,X-sign*17,y,5,f*70);
  }
  const beds=BEDS.map(([f,side])=>{
    const y=row(f);outcrop(!side,y+1,round(C*.215)+4,.08);
    grass(near,side?C-round(C*.2):4,y,round(C*.075),f*100,.1);
    return {y,side};
  });
  // the landing's timbers overhead, and the lily pads
  {
    const wood=day?[[112,82,66],[158,120,88],[206,166,116]]:[[58,44,52],[96,72,68],[150,112,84]];
    if(tx)tex.roots(near,C);
    else for(const x of [round(C*.09),round(C*.235)])for(let j=0;j<23+(x%9);j++)for(let i=-3;i<=3;i++)near.set(x+i,1+j,wood[j%7===2?2:i<-1?1:i<2?1:0]);
    if(!tx)for(let i=0;i<round(C*.3);i++)for(let j=0;j<3;j++)near.set(i,1+j,wood[2-j]);
    for(let i=0;i<7;i++){const x=round(C*(.65+i*.053));for(let q=-4;q<=4;q++)near.set(x+q,1+i%2,near.dye(1,q<0?GREEN[day?0:1][2]:GREEN[day?0:1][1]))}
  }
  // the drowned clock tower
  if(tx){const y=row(TOWER),x=round(C*.74);outcrop(false,y+7,C-x+30,.1);tex.tower(near,x,y);tex.boulder(near,x-31,y+7,6)}
  else{
    const y=row(TOWER),x=round(C*.74),brass=[[128,92,72],[206,156,92],[255,218,140]].map((c)=>near.dye(y,c,.04));
    outcrop(false,y+7,C-x+19,.1);
    const stone=(X,Y,k)=>near.set(X,Y,near.tones(max(0,Y)).k[k]);
    for(let j=-34;j<0;j++)for(let i=-7;i<=7;i++){const band=(j+34)%9===0;stone(x+i,y+j,band?4:i<-4?3:i<2?2:i<5?1:0)}
    for(let j=0;j<5;j++)for(let i=-3-j;i<=3+j;i++)near.set(x+i,y-39+j,brass[i<-j*.2?2:i<2?1:0]);
    halo(near,x,y-24,13,[255,214,130],.1,2);
    for(let j=-3.5;j<=3.5;j+=.5)for(let i=-6;i<=6;i++)if((i/6.4)**2+(j/3.6)**2<1)near.half(x+i,y-24+j,(i/4.7)**2+(j/2.6)**2<1?near.dye(y,[250,226,164],.12):brass[0]);
    for(const [i,j] of [[0,0],[0,-.5],[0,-1],[0,-1.5],[1,0],[2,.5]])near.half(x+i,y-24+j,[70,48,52]);
    for(const j of [-16,-7])for(const i of [-3,0,3])for(let q=0;q<4;q++)stone(x+i,y+j+q,0);
    for(let j=0;j<8;j++)for(let i=-9-j;i<=9+j;i++)stone(x+i,y+j,j%3===0?4:i<0?2:1);
  }
  // the broken gates
  for(const [f,w,level] of GATES){
    const cx=round(C*f),rx=round(C*w),ry=round(rx*.57),cy=row(level);
    // (in Austin, one the water made)
    if(tx)mass(near,cx-rx*1.4,cx+rx*1.4,cy-ry*1.3-2,cy+ry+12,(x,y)=>{
      const i=(x-cx)/rx,j=(y-cy)/ry,wob=.05*sin(x*.21+f*9)+.04*sin(y*.5);
      if(j>0)return j<1+12/ry&&abs(i)>.8+wob-.03*j&&abs(i)<1.06+wob+.16*j;
      const q=sqrt(i*i+j*j);return q>.8+wob&&q<1.12+wob*1.6+.1*max(0,1-abs(i)*1.6);
    },{seed:f*20,lift:.12});
    else mass(near,cx-rx-5,cx+rx+5,cy-ry-1,cy+ry+12,(x,y)=>{
      const i=x-cx,j=y-cy;
      if(j>=0&&j<ry+12&&(abs(i+rx)<4||abs(i-rx)<4))return true;
      if(abs(i)>rx||i>rx*.32&&i<rx*.49)return false;
      const t=-ry*sqrt(1-(i/rx)**2);return j>=round(t)&&j<=t+4;
    },{seed:f*20,lift:.2});
    mass(near,cx-rx-9,cx+rx+9,cy+ry+10,cy+ry+32,(x,y)=>{const i=abs(x-cx),k=y-cy-ry-12;return k>=1.2*sin(x*.4)&&k<18-i*.31+2*sin(x*.9)&&i<rx+8},{seed:f*30,lift:.06});
    for(let q=0;q<4;q++)grow(near,cx+round(rx*(q*.45-.7)),cy+ry+12,.55,q+f*10);
  }
  // the rocks the wrecks came down on, sinking away underneath
  for(const s of Object.values(seats(C,N,small,G.cw)))if(s.rock){
    const flat=(j)=>s.rock*(1-.5*cl(j/s.tall)**.7)+1.7*sin(j*.55+s.x)-(floor(j/8)%2?1.5:0);
    mass(near,s.x-s.rock-5,s.x+s.rock+5,s.y-2,s.y+s.tall,(x,y)=>{const j=y-s.y,i=abs(x-s.x);return j>=-1+(i/s.rock)**4*3+.6*sin(x*.4)&&i<=flat(max(0,j))},{seed:s.y,lift:.08,fade:(y)=>steps((y-s.y-s.tall*.3)/(s.tall*.7),7)*.999});
    for(const q of [-.94,-.8,.84,.97])grow(near,s.x+round(s.rock*q),s.y,s.y/N,s.y+q*50,.03,.8);
  }
  // the vents: seams of heat up the chimneys, and what they light
  for(const [f,u] of VENTS){
    const y=row(f);outcrop(u<.5,y+1,round(C*min(u,1-u))+15,.06);
    if(tx){tex.boil(near,round(C*u),y);continue}
    for(const i of [-1,1,0]){
      const x=round(C*u)+i*8,h=19-abs(i)*9;
      mass(near,x-7,x+7,y-h,y,(X,Y)=>{const j=y-Y;return j>=0&&j<h&&abs(X-x)<=5-3*j/h+.7*sin(j*1.3+i)},{seed:f*60+i,lift:.02});
      for(let j=1;j<h;j++){const X=x+round(1.5*sin(j*.7+i));near.set(X,y-j,near.dye(y,j>h*.6?[255,196,112]:[232,112,72]))}
      for(let q=-2;q<=2;q++)near.set(x+q,y-h,near.dye(y,abs(q)<2?[255,214,128]:[190,96,80]));
      halo(near,x,y-h,i?11:17,[255,138,80],day?.17:.2);
    }
  }
  // what grows on the reef's own ledges
  if(reef)for(const l of reef.ledges)if(l.coral&&!l.bed)grow(near,l.side?C-1-l.cx-2:l.cx+2,l.wy-1,l.wy/N,l.wy,.05,.8);
  // the pillar the chest stands on
  if(chest){
    const y=row(chest),x=round(C*.68),foot=N-y-3;
    mass(near,x-13,x+13,y,N-2,(X,Y)=>{const i=X-x;if(i<-12||i>13)return false;const j=Y-y-floor(abs(i)*.14);return j>=0&&j<round((1-abs(i)/14)*foot)+1.5*sin(X+Y*.4)},{seed:77,lift:.1});
  }
  // the seabed: dunes, the dome of the nursery and its light on the sand
  {
    const g=row(1)-5,cx=round(C*.36),r=min(38,round(C*.215)),warm=[255,190,112];
    halo(near,cx,g,round(r*1.75),warm,day?.13:.15,4);
    const back=(y0,amp,s,lift)=>mass(near,0,C-1,y0-amp*2,near.L,(x,y)=>y>=y0+amp*sin(x*.034+s)+amp*.5*sin(x*.083+s*2),{seed:90+s,lift,coarse:1.6,marks:0});
    back(g-7,3,1,-.12);
    for(let i=0;i<C;i+=11)if(abs(i-cx)>r+4)grow(near,i+floor(hs(i,3)*7),g-5,.97,i,.12);
    back(g-1,1.2,3,.04);
    for(let i=-r;i<=r;i++){
      const top=sqrt(1-(i/r)**2)*r*.55;
      for(let j=0;j<=top;j+=.5){
        const q=cl(1-sqrt((i/r)**2+(j/(r*.55))**2)),edge=j>top-1||abs(i)>=r-1;
        near.half(cx+i,g-j,edge?near.dye(g,i<0?[150,232,226]:[86,164,176]):mix([16,58,78],warm,steps(q,5)*.42+(i<-j*.6-r*.2&&i>-j*.6-r*.36?.1:0)));
      }
    }
    // (lit sand: ripples by the dome, paler under its light)
    for(let y=g+1;y<near.L;y+=.5)for(let x=0;x<C;x++){
      const lit=steps(1-abs(x-cx)/(r*2)-(y-g)*.03,4),k=vn(x*.07,y*.7)>.62?1:0,T=near.tones(floor(y));
      near.half(x,y,mix(mix(T.k[1+k],[176,150,112],.3+.08*k),warm,lit*.26));
    }
    HOUSE.forEach((s,j)=>{for(let i=s.search(/\S/);i<s.trimEnd().length;i++)near.set(cx-7+i,g-5+j,near.dye(g,j<3?(i<7?[244,140,112]:[204,96,86]):s[i]==="["||s[i]==="]"?[255,236,160]:i<9?[250,222,172]:[220,180,136]))});
    for(let i=0;i<round(C*.34);i++){const x=cx+r+i;near.set(x,g,near.dye(g,i%5?[150,142,118]:[88,96,96]));near.set(x,g+1,near.dye(g,[70,84,88]))}
  }

  // Each layer as a picture, and its marks row by row
  const done=(l)=>{
    const pic=document.createElement("canvas");pic.width=C;pic.height=l.L*2;
    pic.getContext("2d").putImageData(new ImageData(l.px,C,l.L*2),0,0);
    const from=new Int32Array(l.L+1),xs=[],cs=[],ns=[];
    for(let y=0;y<l.L;y++){for(let x=0;x<C;x++){const g=l.glyph[y*C+x];if(g){xs.push(x);cs.push(String.fromCharCode(g));ns.push(l.ink[y*C+x])}}from[y+1]=xs.length}
    const solid=Uint8Array.from({length:C*l.L},(_,i)=>l.px[((floor(i/C)*2+1)*C+i%C)*4+3]>250?1:0);
    return {p:l.p,L:l.L,pic,solid,from,xs:Int16Array.from(xs),cs,ns:Int32Array.from(ns)};
  };
  // (a bed of kelp, cut into strips when it's drawn so that it sways)
  const tall=52,wide=min(round(C*.3),64),kelp=layer(1,.06);
  const swaying=beds.map(({y,side})=>{
    kelp.px.fill(0);
    const n=small?4:6,x0=side?C-1:0,dir=side?-1:1;
    for(let i=0;i<n;i++)stem(kelp,x0+dir*round(C*(small?.03:.05)+i*C*(small?.05:.026)),y-20-floor(hs(i,side+y)*(tall-24)),y+1,small?7:9,i+y,0,.5);
    const pic=document.createElement("canvas");pic.width=wide;pic.height=tall*2;
    pic.getContext("2d").putImageData(new ImageData(kelp.px,C,kelp.L*2),side?wide-C:0,(tall-1-y)*2);
    return {pic,y:y-tall+1,x:side?C-wide:0,side};
  });
  return {glows,view,layers:[far,mid,near].map(done),swaying,tall,wide};
}

export function createScene(G,view){
  const canvas=document.createElement("canvas"),g=canvas.getContext("2d");
  canvas.setAttribute("aria-hidden","true");
  canvas.style.cssText="position:absolute;left:0;top:0;z-index:-1;image-rendering:pixelated;pointer-events:none";
  view.prepend(canvas);
  let S=null,was=[],shown="";
  let time=0;
  // (what lights itself, and where it is on the screen just now)
  const lights=(top)=>{const out=[];if(S)for(const o of S.glows){const y=(o.y+.5)*G.ch-top*o.p;if(y>-o.r*G.cw&&y<G.H+o.r*G.cw)out.push({x:(o.x+.5)*G.cw,y,r:o.r*G.cw,ph:o.ph})}return out};
  const sway=(b,y)=>round(sin(time*.044+y*.09+b.side*2)*(1-y/S.tall)*3);
  return Object.assign(function draw(top,H,t,day,parts){
    const now=[G.cols,G.rows,G.ch,G.H,H,day,parts.reef,town().id];
    if(now.some((v,i)=>v!==was[i])){
      was=now;shown="";S=paintScene(G,H,day,parts);
      canvas.width=G.cols;canvas.height=(G.rows+1)*2;
      canvas.style.width=G.cols*G.cw+"px";canvas.style.height=(G.rows+1)*G.ch+"px";
    }
    const bases=S.layers.map((l)=>max(0,min(l.L-1,round((top*l.p)/G.ch)))),base=bases[2];
    const beds=S.swaying.filter((b)=>b.y<base+G.rows&&b.y+S.tall>base);
    // (it's only laid down again when it has moved: the kelp a few times a second)
    const key=bases.join()+(beds.length?"/"+floor(t/2):"");
    if(key!==shown){
      shown=key;time=t;g.clearRect(0,0,canvas.width,canvas.height);
      S.layers.forEach((l,i)=>g.drawImage(l.pic,0,-bases[i]*2));
      for(const b of beds)for(let y=0;y<S.tall;y+=2)g.drawImage(b.pic,0,y*2,S.wide,4,b.x+sway(b,y),(b.y+y-base)*2,S.wide,4);
    }
    // (a mark behind something nearer isn't seen)
    const C=G.cols,put=G.putRgb;
    S.layers.forEach((l,i)=>{
      const b=bases[i],over=S.layers.slice(i+1).map((o,j)=>[o.solid,bases[i+1+j]*C]);
      for(let y=0;y<G.rows&&b+y<l.L;y++)for(let n=l.from[b+y];n<l.from[b+y+1];n++){
        const at=y*C+l.xs[n];
        if(over[0]&&over[0][0][over[0][1]+at]||over[1]&&over[1][0][over[1][1]+at])continue;
        put(l.xs[n],y,l.cs[n],l.ns[n]);
      }
    });
  },{lights});
}
