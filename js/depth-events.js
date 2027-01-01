// Scenery and hit tests share the reef's world coordinates, in glyphs.
import { FANS, BEDS, VENTS, STREAMS, TOWER } from "./reef.js?v=1257";

export function createTides(G, sound) {
  const { sin, cos, round, abs, min, max } = Math;
  const gold = 0xffda85, ice = 0xb6fff2, amber = 0xe69350;
  let active, wound = -Infinity, bridge = false, struck = false;
  const month = new Date().getMonth();
  const bloom = Math.random() < .14;
  function tap(x, y, N, t) {
    if (active && t - active.t < 5) return false;
    const C = G.cols;
    function start(kind, a, b, s) {
      active = {kind, x:a/C, y:b/N, t};
      sound(s, undefined, 2*a/C-1);
      return true;
    }
    for (const u of [.09,.235]) if (abs(x-C*u)<6 && y<27) return start("wood", C*u, y, "rustle");
    if (x>C*.62 && y<13) return start("lily", x, y, "drip");
    const tower = TOWER*N, axis = .74*C;
    if (abs(x-axis)<9) {
      if (abs(y-tower+10)<5) {
        wound=t;
        return start("wind",axis,tower-10,"button");
      }
      if (abs(y-tower+24)<5) {
        struck=t-wound<96;
        wound=-Infinity;
        return start("bell",axis,tower-24,struck?"level":"trail");
      }
    }
    for (const [d,u] of FANS) if(abs(x-C*u)<15 && abs(y-N*d+8)<13)
      return start("polyps",C*u,N*d-7,"bubble");
    for (const [d,right] of BEDS) if((right?C-x:x)<C*.22 && abs(y-N*d+6)<9)
      return start("seed",x,N*d-3,"rustle");
    for (const [d,u] of VENTS) if(abs(x-C*u)<13 && abs(y-N*d+15)<11)
      return start("vent",C*u,N*d-19,"splash");
    for (const [d,u] of STREAMS) if(abs(x-C*u)<6 && N*d-y<42 && N*d-y>0)
      return start("ring",C*u,y,"pop");
    if(y>N-10 && x>C*.36+min(38,C*.215) && x<C*.36+min(38,C*.215)+C*.34) {
      bridge=!bridge;
      return start("walk",x,N-7,"button");
    }
    return false;
  }

  function draw(row,N,t,{weather,lit,day,still}) {
    const {cols:C,rows:R,putRgb:put,cw,ch}=G;
    const hue = day ? 0x246c81 : ice;
    const text = (x,y,str,color) => {
      for(let i=0;i<str.length;i++) if(str[i]!==" ") put(round(x)+i,round(y),str[i],color);
    };
    if(row<50) {
      if(weather==="rain"||weather==="storm") for(let i=0;i<(weather==="storm"?16:7);i++) {
        const u=(t*.09+i*.731)%1, x=C*((i*.347+Math.floor(t*.09+i*.731)*.137)%1);
        for(const side of [-1,1]) G.dot(x+side*u*7,(3-row+sin(u*3)*2)*2,hue);
      }
      // A fallen leaf tumbles under the landing each autumn.
      if(month>=8&&month<=10) {
        const a=t*.06, y=(t*.17)%60-row;
        text(C*.31+y*.22+sin(a)*4,y,cos(a)>0?"<%/":"\\%>",amber);
      }
    }
    // On some dives the fans release ribbons of eggs together.
    if(bloom && t%550<94) for(const [d,u] of FANS) {
      const y=N*d-row-10;
      if(y<0 || y>R+42) continue;
      for(let i=0;i<31;i++){
        const a=t%550-i;
        if(a>0&&a<63)put(C*u+sin(i*7)*10+a*.18+sin(a*.19),y-a*.59,a<26?"o":".",0xffbda4);
      }
    }
    // Lamplight picks out an ammonite impression in the trench wall.
    const fy=.757*N-row, fx=.16*C;
    if(fy>-6 && fy<R+6) {
      const light=lit(fx*cw,fy*ch,1.25);
      for(let i=0;i<51;i++){
        const a=.26*i,r=i*.16;
        G.dot(fx+cos(a)*r,(fy+sin(a)*r*.52)*2,light?i%3?gold:0xc89a52:0x2c5468);
      }
    }
    if(bridge && N-row<R+12){
      for(let i=3;i<C*.34;i+=12) text(C*.36+min(38,C*.215)+i-1,N-row-7,"(*)",gold);
    }
    if(still) return;
    if(t-wound<96) {
      const y=N*TOWER-row;
      text(C*.74-3,y-10,["( | )","( / )","( - )","( \\ )"][Math.floor(t/2)%4],ice);
      put(C*.74,y-11-(t-wound)%11,"+",gold);
    }
    if(!active) return;
    const a=t-active.t;
    if(a<0||a>46)return;
    const {kind}=active,x=C*active.x,y=N*active.y-row;
    if(y< -34||y>R+40)return;
    switch(kind){
      case "wood":
        for(let i=0;i<23;i++)put(x+sin(i*8)*(4+a*.14),y+a*(.25+i%6*.08),i%4?".":":",i%2?amber:gold);
        break;
      case "lily":
        for(let i=0;i<13;i++){
          const h=28-i*1.7-.8*a;
          if(h>0)put(x+sin(h*.3+i)*3,2-row+h,h<5?"O":"o",hue);
          else if(h>-9) for(const s of [-1,1])put(x+s*h,3-row,"~",hue);
        }
        break;
      case "bell":
        for(const s of [-1,1])for(let i=0;i<3;i++){
          const r=a-i*6;
          if(r>5&&r<32)put(x+s*r,y+i,s<0?"(":")",gold);
        }
        if(struck){
          text(x-6,y-13," /\\_/\\_/\\_/\\ ",gold);
          for(let j=0;j<4;j++)text(x-4,y+j*5,"[]  []  []",j*4<a?gold:amber);
        }
        break;
      case "polyps":
        for(let i=0;i<21;i++){
          const r=3+9*Math.exp(-a*.26)+max(0,a-17)*.31;
          put(x+cos(i*3)*r,y+sin(i*3)*r*.63,r<6?".":i%2?"*":"+",r<6?0xae4851:0xff9780);
        }
        break;
      case "seed":
        for(let i=0;i<7;i++)text(x+sin(i)*6+a*.54*cos(i*.3),y-a*(.18+i*.092),sin(i+a*.23)>0?"v/":"\\v",0x96d68e);
        break;
      case "vent":
        for(let i=0;i<68;i++){
          const h=a-i%13;
          if(h<0)continue;
          const r=max(0,h-9)*.51;
          put(x+sin(i*7)*(2+r),y-min(h,19)+cos(i*11)*r*.46,h<10?"^":h<18?"o":".",h<12?gold:ice);
        }
        break;
      case "ring":
        for(let i=0;i<28;i++)put(x+cos(i)*(.38*a+2),y-a*.6+sin(i)*(.13*a+1),a<25?"o":".",ice);
        break;
      case "walk":
        for(const s of [-1,1])text(x+s*a,y-1,s<0?"<<":">>",ice);
    }
  }
  return {tap,draw};
}
