// Terrain uses the same world rows and character cells as the swimmers.
export function seabed(G,top,H,t,day){
  const {cols:C,rows:R,ch,putRgb:put}=G,base=Math.round(top/ch),N=H/ch;
  const {sin,cos,round,abs}=Math;
  const row=(f)=>round(f*N)-base;
  const text=(x,y,s,c)=>{for(let i=0;i<s.length;i++)if(s[i]!==' ')put(x+i,y,s[i],c)};
  const near=(y,above,below=0)=>y>=-below && y<R+above;
  const stamp=(x,y,lines,color)=>{
    for(let j=0;j<lines.length;j++)text(x,y+j,lines[j],color);
  };
  // The shallows retain the underside of the wooden landing and the lilies overhead.
  if(base<46){
    const y=1-base, timber=day?0x775946:0x89655c;
    for(const x of [round(C*.09),round(C*.235)]){
      const bottom=23+(x%9);
      for(let j=0;j<bottom;j++){
        text(x-3,y+j,j===bottom-1?'V\\/V/':j%7===2?'[===]':j%4?'|#:||':'|+:|#',j%7===2?0xb69563:timber);
        if(j%7===2)put(x+1,y+j,'o',0xf2c277);
      }
      for(let i=0;i<9;i++){
        const hanging=4+(i*13+x)%14;
        for(let j=0;j<hanging;j++)
          put(x+i-4+sin(t*.05+j*.32+i)*j*.09,y+j+4,j===hanging-1?'v':j%3?'|':')',0x518061);
      }
    }
    const width=round(C*.3);
    for(let i=0;i<width;i++){
      put(i,y,i%6?'=':'|',0xe4b36a);
      put(i,y+1,'#',timber);
      put(i,y+2,i%7?'_':'+',timber);
    }
    for(let i=0;i<7;i++){
      const x=round(C*(.65+i*.053)),length=12+(i*19)%25;
      text(x-4,y+i%2,'(_=====_)',day?0x457247:0x60ae78);
      for(let j=1;j<length;j++){
        const a=x+round(j*.15*sin(j*.19+t*.036+i));
        put(a,y+j,j%8?'|':'Y',0x4e995c);
        if(j%7===1)text(a-2,y+j,'\\_|_/',day?0x578c54:0xa6ca83);
      }
    }
  }
  for(let y=0;y<R;y++){
    const r=base+y,d=r/N;
    // Shafts break up into flecks underwater. Keep the trench center clear.
    if(d<.34){
      const drift=round(sin(t*.022+r*.037)*2);
      for(let i=0;i<4;i++){
        const x=round(C*(.14+i*.21)-(r%N)*.27)+drift;
        for(let k=0;k<6;k++){
          const hash=(r*19+k*37+i*7)%43;
          if(hash<14*(1-d/.34))put(x+k,y,hash%2?'/':'.',day?0x86bfc0:0x23566a);
        }
      }
    }else if(d>.55 && d<.95 && r%7===0){
      const x=round(C*(.12+.12*sin(r*17)))+3;
      const glow=sin(r+t*.038);
      put(r%2?x:C-1-x,y,glow>.8?'+':'.',glow>.8?0x68e7cd:0x36849c);
    }
    for(let side=0;side<2;side++){
      const u=r+side*93;
      // The walls recede in the open trench.
      const width=.087+.045*sin(u*.073)+.028*cos(u*.17)+.06*sin(u*.034);
      const edge=round(C*width*(.7+d)*(d<.69?1:1-.58*Math.min(1,(d-.69)*14)));
      for(let i=0;i<edge;i++){
        const x=side?C-1-i:i,h=(i*47+r*13+i*r)%31;
        const rim=i>=edge-2;
        if(rim||h<14)put(x,y,rim?'=:.'[(h%3)]:'.:;+#'[h%5],d>.65?(rim?0x327093:0x174065):day?(rim?0x418793:0x679fa6):(rim?0x28718a:0x134056));
      }
    }
  }
  for(let side=0;side<2;side++){
    const dir=side?-1:1;
    for(let j=0;j<10;j++){
      const d=.087+j*.093+side*.039,y=row(d),x=side?C-1:0;
      if(y<-12||y>R+26)continue;
      const len=round(C*(.14+.095*(1+cos(j*7+side*4))*.5)*(d>.72?.49:1));
      const rim=d>.65?0x4998b2:day?0x346a77:0x419a9d;
      for(let i=0;i<len;i++){
        const lip=y+round(2*sin(i*.16+j)+3*(i/len)**5);
        const X=x+i*dir;
        for(let k=0;k<12*(1-i/len)+1;k++)
          put(X,lip+k,k?'#:%.='[(i*73+k*3)%5]:'_',k?(d>.65?0x23496f:day?0x548995:0x1a5261):rim);
        if((i*19+j*7+side)%17>1)continue;
        const height=4+(i*37+j*3)%13;
        for(let k=1;k<=height;k++){
          const bend=round(sin(k*.32+j+t*.055)*k*.16),a=X+bend;
          if(d>.125&&d<.30&&(i+j)%3!==1){
            const c=day?0xb44844:0xfb9b82;
            put(X,lip-k,'|',c);
            if(k%3===1)for(const s of [-1,1])text(X+(s<0?-3:1),lip-k-1,s<0?'Y_\\':'/_Y',c);
          }else if(d>.69){
            if(k<height*.55)put(X,lip-k,'|',0x38839c);
            if(k===round(height*.55))text(X-1,lip-k,'(*)',sin(t*.09+i)>.2?0x95f8fa:0x48b9d1);
          }else{
            put(a,lip-k,k%2?'(':')',day?0x227165:0x39ad91);
            if(k%3===0)put(a+(k%2?1:-1),lip-k,k%2?'/':'\\',day?0x37736b:0x70c899);
          }
        }
      }
    }
  }
  // Each outcrop tapers back into the wall. The lip and strata share one
  // world-space baseline, keeping plants attached while the camera moves.
  function outcrop(left,y,len,deep=false){
    const rim=deep?0x5695a4:day?0x547770:0x569e8d;
    const rock=deep?0x244568:day?0x437281:0x214c63;
    for(let i=0;i<len;i++){
      const x=left?i:C-1-i;
      const layers=round(1+11*(1-i/len)+1.8*sin(i*.25));
      for(let k=0;k<layers;k++){
        if(k&&((k*23+i*11)%7)<3)continue;
        put(x,y+k,k?'#.:='[(i*13+k)%4]:i%11?'_':'o',k?rock:rim);
      }
    }
  }
  // Fans grow from fixed cracks along the two first reefs. A deeper branch never
  // leaves its parent, so even the finest red tips follow the shelf as it scrolls.
  for(const [f,x,sign,n] of [[.18,.19,1,18],[.219,.83,-1,16],[.273,.17,1,13]]){
    const y=row(f), X=round(C*x);
    if(!near(y,28,4))continue;
    outcrop(sign===1,y+1,round(Math.min(x,1-x)*C)+15);
    const red=day?0xac4348:0xeb7674, peach=day?0xce632a:0xffc07a;
    function branch(x,y,len,angle,depth){
      for(let j=1;j<=len;j++){
        const offset=round(sin(angle)*j*1.28);
        const py=y-round(j*cos(angle)),px=x+offset;
        put(px,py,depth===2?'#':angle<-.3?'\\':angle>.3?'/':'|',depth?red:peach);
        if(depth&&j%3===0)put(px+1,py,'+',peach);
        if(j===len){
          if(depth)for(const v of [-1,1])branch(px,py,Math.ceil(len*.67),angle+.39*v,depth-1);
          else text(px-1,py-1,'vYv',day?0xcd5c49:0xffad8d);
        }
      }
    }
    for(const a of [-.57,0,.56])branch(X,y,Math.ceil(n*.4),a,2);
    for(let i=-8;i<=8;i++)put(X+i,y+1,i%3?'_':'o',red);
    stamp(X+sign*11-3,y-2,['  .o.  ',' (|||) ','  \\_/  '],peach);
    put(X+sign*11,y-2,'*',day?0xa55422:0xfff5cf);
  }
  // Sway increases toward the surface of each blade. Two layers of green frame
  // an open swim lane. The same phase shifts propagate from root to leaf.
  for(const [f,side] of [[.327,1],[.366,0],[.405,1],[.459,0]]){
    const bottom=row(f);
    if(!near(bottom,56,4))continue;
    const dir=side?-1:1;
    outcrop(!side,bottom+1,round(C*.215)+4);
    for(let i=0;i<7;i++){
      const X=round(C*(.12+.012*i));
      const h=20+(i*13+side*5)%31;
      for(let j=0;j<h;j++){
        const wave=sin(t*.044-j*.12+side+i*.36);
        const x=(side?C-1:0)+dir*(X+round(j*.16*wave));
        const stem=day?0x246559:0x389182,leaf=day?0x427b54:0x7ccaa0;
        put(x,bottom-j,wave>0?'(':')',stem);
        if(j%6===2)text(x-3,bottom-j,'\\__|',leaf);
        if(j%6===5)text(x,bottom-j,'|_/',leaf);
        if(j===h-1)put(x,bottom-j,'Y',leaf);
      }
    }
  }
  // A drowned clock tower echoes the one on Nathan's campus map. Minute marks
  // have worn off the dial, and one gear rocks in the current below it.
  const towerY=row(.54);
  if(near(towerY,44,10)){
    const x=round(C*.74),stone=day?0x8cbac6:0x6590a0, brass=day?0xffcb84:0xffd57f;
    outcrop(false,towerY+7,C-x+19,true);
    for(let i=0;i<35;i++){
      const line=i%9===0?'[=============]':i<6?'|#| | | | | |#|':'|#| : : : : |#|';
      text(x-7,towerY-34+i,line,stone);
    }
    for(let j=0;j<5;j++)text(x-3-j,towerY-39+j,'/'+'_'.repeat(5+j*2)+'\\',brass);
    stamp(x-5,towerY-27,['  .-----.  ',' /   |   \\ ','|    |    |','|    o--  |',' \\       / ','  \'-----\'  '],brass);
    text(x-3,towerY-10,sin(t*.04)>.3?'( + )':'( x )',brass);
    for(let j=0;j<8;j++){
      const w=10+j;
      text(x-w,towerY+j,'['+'='.repeat(2*w-1)+']',j%3===0?brass:stone);
    }
    for(let i=0;i<7;i++)put(x+4+sin(i+t*.045),towerY-38-(i+t*.04)%6,'o',0x63b6bc);
  }
  // Mineral stacks, flickering sulphur seams and drifting vapour at the vents.
  for(const [f,frac] of [[.647,.2],[.685,.77],[.715,.17]]){
    const bottom=row(f);
    if(!near(bottom,52,5))continue;
    outcrop(frac<.5,bottom+1,round(C*Math.min(frac,1-frac))+15,true);
    for(let i=-1;i<=1;i++){
      const x=round(C*frac)+i*8,h=19-abs(i)*9;
      for(let j=0;j<h;j++){
        const w=round(5-3*j/h);
        text(x-w,bottom-j,'/'+'#'.repeat(2*w-1)+'\\',j%4?0x2f6682:0x4c8897);
        if(j%7===1)put(x-w+1,bottom-j,'*',0xd8875a);
      }
      text(x-2,bottom-h,'(===)',0xecaa6e);
      for(let j=0;j<24;j++){
        const u=(j*.618+t*.005)%1;
        put(x+sin(j+u*5)*(1+u*4)+u*4,bottom-h-u*28,u<.3?'o':u<.65?':':'.',u<.2?0xe7be70:u<.5?0x66b6c1:0x45849c);
      }
    }
  }
  // Bubble streams rise from individual vents, never from the viewport edge.
  for(const [f,x] of [[.26,.19],[.38,.83],[.58,.27],[.69,.7],[.91,.14],[.97,.59]]){
    const bottom=row(f);
    if(bottom<0||bottom>R+45)continue;
    for(let i=0;i<17;i++){
      const age=(i*.618+t*.008)%1;
      put(C*x+sin(i*47+age*6)*(1+age*4),bottom-age*43,age>.74?'.':i%3?'o':'O',day&&f<.46?0x2a768e:0x5caabb);
    }
  }
  // A broken gate with a shorter second span, rooted in the ruins.
  for(const [f,w,level] of [[.28,.136,.56],[.74,.094,.604]]){
    const cx=round(C*f),rx=round(C*w),ry=round(rx*.57),cy=row(level);
    if(!near(cy,ry+2,ry+31))continue;
    const stone=day?0x49668a:0x446992;
    for(let i=-rx;i<=rx;i++){
      const y=cy-round(ry*Math.sqrt(1-(i/rx)**2));
      if(i>rx*.32&&i<rx*.49)continue;
      for(let k=0;k<4;k++)put(cx+i,y+k,k===0?'_':i%5?'=':'|',k===0?0x78a3ad:stone);
    }
    for(const s of [-1,1])for(let k=0;k<ry+12;k++)
      text(cx+s*rx-3,cy+k,k%6?'|: .:|':'[====]',stone);
    for(let i=-rx-6;i<=rx+6;i++)for(let k=0;k<18-Math.abs(i)*.31;k++){if(cy+ry+12+k>R)break;if(cy+ry+12+k>=0&&(k===0||(i*23+k*37)%7===0))put(cx+i,cy+ry+12+k,k?".":"=",stone)}
  }
  // The nursery roof emerges from the sand near the end of the dive.
  const cx=round(C*.36),ground=row(1)-5,r=Math.min(38,round(C*.215));
  if(!near(ground,r+4,5))return;
  // A walkway, amber guide lamps and tide marks lead back toward the nursery.
  for(let i=0;i<round(C*.34);i++){
    const x=cx+r+i;
    put(x,ground,i%5?'=':'|',0x6f998c);
    if(i%12===3){
      for(let j=1;j<=5;j++)put(x,ground-j,'|',0x6da6ac);
      text(x-1,ground-6,'[+]',sin(i+t*.054)>.2?0xffe6a8:0xca9259);
    }
  }
  for(let i=-r;i<=r;i++){
    const h=round(Math.sqrt(1-(i/r)**2)*r*.55);
    for(let j=0;j<=h;j++){
      const edge=j===h||j===h-1;
      put(cx+i,ground-j,edge?'#':i%8===0?'|':j%5===0?'-':'.',edge?0x71ccd2:0x31667d);
    }
  }
  // Strings of lights inside the dome.
  for(let i=-r+3;i<r-2;i++){
    const y=ground-3-round((r*.29-3)*(1-(i/r)**2))+round(1.2*cos(i*.35));
    put(cx+i,y,i%5===0?'o':'-',i%5===0?0xffd187:0x478d95);
    if(i%5===0)put(cx+i,y+1,'*',sin(t*.09+i)>.25?0xffeea9:0xca885d);
  }
  const house=['      /\\      ','    /====\\    ','  /========\\  ',' | [] __ [] | ',' |    ||    | ',' |____||____| '];
  house.forEach((s,i)=>text(cx-7,ground-5+i,s,i<3?0xff926c:0xffdf97));
  for(let i=-r;i<=r;i++)put(cx+i,ground+1,'=',0x7bb8ad);
}

// Far off in the haze, reef towers stand in the open middle of the trench. They follow only part of the
// scroll, so they hang behind everybody: how deep the top is, where across, how wide, how tall, what grows on it
const TOWERS=[
  [.05,.52,.055,34,'fan'],[.085,.7,.08,44,'fan'],[.125,.4,.07,40,'fan'],[.165,.62,.095,50,'fan'],[.215,.45,.075,42,'fan'],[.255,.66,.07,44,'fan'],
  [.3,.42,.085,48,'kelp'],[.35,.6,.075,46,'kelp'],[.4,.38,.07,44,'kelp'],[.445,.64,.09,50,'kelp'],[.5,.46,.07,44,'stone'],
  [.56,.5,.07,46,'stone'],[.62,.44,.085,50,'stone'],[.675,.52,.075,46,'glow'],[.73,.42,.08,48,'glow'],[.785,.6,.075,46,'glow'],[.84,.45,.08,46,'glow'],
];
// (the water's own color every .15 of the way down, by day and by night: far things fade towards it)
const WATER=[[[182,241,232],[126,206,211],[90,168,186],[61,129,160],[34,81,115],[14,41,74],[15,42,67]],[[16,87,98],[10,60,75],[13,51,75],[19,46,81],[13,33,67],[7,22,50],[7,26,45]]];
const ROCK={fan:[[24,100,122],[70,150,160]],kelp:[[20,74,100],[52,132,138]],stone:[[96,140,164],[104,148,176]],glow:[[52,104,142],[60,118,158]]};
export function towers(G,top,H,t,day){
  const {cols:C,rows:R,ch,putRgb:put}=G,{sin,round,abs,min,max}=Math,view=G.H;
  for(const [n,[f,fx,fw,tall,kind]] of TOWERS.entries()){
    const y0=round(((f*H-top-view/2)*.72+view/2)/ch),cx=round(C*fx);
    const [r0,g0,b0]=WATER[day?0:1][min(6,round(f/.15+.3))],tint=(c,v)=>(round(r0+(c[0]-r0)*v)<<16)|(round(g0+(c[1]-g0)*v)<<8)|round(b0+(c[2]-b0)*v);
    if(y0>R+14||y0+tall<0)continue;
    const w=max(5,C*fw),rock=ROCK[kind][day?0:1],seed=n*37;
    const edge=(j,s)=>w*(.34+.66*min(1,(j/tall)*1.5))+1.8*sin(j*.31+s*2+n)+1.3*sin(j*.83+s+n*3)+(j%11<2?2.5:0);
    for(let j=max(0,-y0);j<tall&&y0+j<R;j++){
      const a=-edge(j,-1),b=edge(j,1),haze=(1-j/tall)**.7,ledge=j%11===0;
      for(let i=round(a);i<=b;i++){
        const h=((i+90)*47+j*31+(i+90)*j*3+seed)%29,u=(i-a)/(b-a);
        const rim=j===0||i-a<1.2||b-i<1.2;
        // (thinning out towards its foot, which is lost in the haze)
        if(!rim&&!ledge&&h>21*haze+3)continue;
        if(rim&&h>26*haze+5)continue;
        const lit=.36+(rim?.24:0)+(ledge?.14:0)+.2*(1-u);
        put(cx+i,y0+j,j===0||ledge?'_':i-a<1.2?'/':b-i<1.2?'\\':u<.35?'.:;'[h%3]:u<.7?':+='[h%3]:'#%='[h%3],tint(rock,lit*(.35+.65*haze)));
      }
      if(!ledge||j>tall*.7)continue;
      // What grows along its ledges
      for(let i=round(a)+1;i<b;i+=3){
        const h=(i*13+j*7+seed+990)%11;
        if(h>6)continue;
        const x=cx+i,y=y0+j-1,fade=.35+.4*haze;
        if(kind==='fan'){
          const c=tint(h%2?[206,96,92]:[214,140,86],fade);
          put(x,y,'|',c);put(x,y-1,'Y',c);
          if(h<4){put(x-1,y-2,'\\',c);put(x+1,y-2,'/',c);put(x,y-2,'|',c);if(h<2){put(x-2,y-3,'v',c);put(x+2,y-3,'v',c);put(x,y-3,'Y',c)}}
        }else if(kind==='kelp'){
          const len=5+h*2,c=tint([58,142,98],fade);
          for(let k=0;k<len;k++){const s=sin(t*.05-k*.3+i)*k*.14;put(x+round(s),y-k,k===len-1?"'":k%4===2?(k%8===2?'\\':'/'):s>0?')':'(',c)}
        }else if(kind==='stone'){
          if(h<3)for(let k=0;k<4+h*2;k++)put(x,y-k,k===3+h*2?'=':k%3?'|':'H',tint(rock,fade*.8));
        }else{
          const on=.5+.5*sin(t*.07+i+n);
          put(x,y,'|',tint([70,150,170],fade));put(x,y-1,h%2?'*':'o',tint(h%2?[120,250,240]:[255,214,130],.35+.5*on*haze));
        }
      }
    }
  }
}
