// Single active preview. Draw in a 48 × 40 space to keep the same weight at any pixel density.
export const films = {};
let c,t,u,s,b,x,y;
const mint='#80ebce',gold='#ffdb72',white='#f5f4dc',blue='#7dcaff',red='#ff9a82',ink='#0b2c43';
const pi=Math.PI, tau=2*pi;
function line(color,...xy){
 c.strokeStyle=color;c.beginPath();
 for(let j=0;j<xy.length;j+=2)c.lineTo(xy[j],xy[j+1]);
 c.stroke();
}
function box(x,y,w,h,color=white,fill=false){c.fillStyle=c.strokeStyle=color;fill?c.fillRect(x,y,w,h):c.strokeRect(x,y,w,h)}
function ring(x,y,r,color=gold,a=0,z=tau,solid=false){
 c.fillStyle=c.strokeStyle=color;c.beginPath();c.arc(x,y,Math.max(.1,r),a,z);solid?c.fill():c.stroke()
}
const dot=(x,y,r=2,color=gold)=>ring(x,y,r,color,0,tau,true);
function text(v,x,y,color=gold,size=12){
 c.fillStyle=color;c.font='bold '+size+'px monospace';c.textAlign='center';c.fillText(v,x,y)
}
function spark(x,y,r){line(gold,x-r,y,x+r,y);line(gold,x,y-r,x,y+r)}
function wave(y=30){
 for(let i=3;i<44;i+=7)line(blue,i,y+Math.sin(t*tau+i)*2,i+3,y+2,i+6,y)
}
function sun(x,y,r){
 dot(x,y,r);
 for(let i=0;i<8;i++){
  const a=i*pi/4+t*.8;
  line(gold,x+(r+3)*Math.cos(a),y+(r+3)*Math.sin(a),x+(r+6)*Math.cos(a),y+(r+6)*Math.sin(a))
 }
}
function envelope(x,y){
 text('+---+',x+12,y+3,white,9);
 text('|\\M/|',x+12,y+10,gold,9);
 text('+---+',x+12,y+17,white,9);
}
function speaker(){line(white,6,16,12,16,20,9,20,31,12,24,6,24,6,16)}
function paper(x,y){box(x,y,20,26);line(blue,x+4,y+6,x+15,y+6);line(blue,x+4,y+11,x+12,y+11)}
function tick(x,y,k=1){line(mint,x,y,x+4*k,y+4*k,x+13*k,y-6*k)}
function board(){box(6,6,36,28,mint);box(17,13,14,14,blue);for(let i=0;i<3;i++)line(white,20+i*4,10,20+i*4,13)}
function house(){line(white,8,19,24,6,40,19,36,19,36,34,12,34,12,19,8,19)}
function bubble(){line(white,6,7,42,7,42,28,21,28,13,35,13,28,6,28,6,7)}
function cursor(x,y){line(gold,x-4,y-6,x+2,y,x-4,y+6)}
function arrow(x,y,d){line(gold,x-6*d,y-6,x,y,x-6*d,y+6)}
function folder(){line(gold,5,32,5,10,17,10,21,14,41,14,41,32,5,32)}
// Trace the actual segments at a constant speed along their length.
function follow(points){
 const lengths=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
 let d=lengths.reduce((a,b)=>a+b,0)*u;
 for(let i=0;i<lengths.length;i++){
  if(d<=lengths[i]){
   const [x,y]=points[i], [nx,ny]=points[i+1];
   return [x+(nx-x)*d/lengths[i],y+(ny-y)*d/lengths[i]];
  }
  d-=lengths[i];
 }
 return points.at(-1);
}
const ramp=(start,end)=>Math.min(1,Math.max(0,(t-start)/(end-start)));
function volume(sign){
 speaker();
 for(let i=0;i<3;i++){
  const amount=sign>0?ramp(i*.15,.43+i*.15):1-ramp(.23-i*.1,.55-i*.1);
  if(!amount)continue;
  c.globalAlpha=amount;
  ring(18,20,8+6*i+amount,mint,-.74*amount,.74*amount);
 }
 c.globalAlpha=1;
 if(sign<0){
  const close=ramp(.38,.75),cross=ramp(.49,.86);
  if(close)line(red,26,12,26+15*close,12+16*close);
  if(cross)line(red,41,12,41-15*cross,12+16*cross);
 }
}
Object.assign(films,{
 unmute(){volume(1)},
 mute(){volume(-1)},
 sunrise(){sun(24,27-u*13,6);box(1,26,46,14,ink,true);wave(28)},
 dusk(){dot(24,12+13*u,8,red);box(0,23,48,17,ink,true);wave(24);spark(38,8,3*u);line(gold,18,30,30,30,26,34,22,34)},
 local(){ring(24,20,15,mint);line(white,24,20,17,16);line(gold,24,20,24+12*Math.sin(u*5),20-12*Math.cos(u*5));dot(24,20)},
 weather(){sun(30,15,6);for(let i=0;i<3;i++)dot(9+8*i+u*8,23-i%2*4,7,white);wave(33)},
 terminal(){box(4,6,40,28);cursor(13,20);text('help'.slice(0,1+Math.floor(ramp(.05,.75)*3)),29,23,mint,10);line(gold,20,28,20+18*u,28)},
 talk(){bubble();for(let i=0;i<3;i++)if(u>=i*.3)dot(15+i*9,17-2*Math.sin(6*t+i),2,mint)},
 hush(){bubble();line(red,8,33,8+32*u,33-26*u);for(let i=0;i<3;i++)dot(15+i*9,17,2*(1-u))},
 pause(){for(let i=0;i<2;i++)box(13+15*i,8+8*(1-u),7,8+16*u,gold,true)},
 play(){line(mint,14,7,14+22*u,20,14,33,14,7);line(blue,8,10,8,30)},
 menu(){for(let i=0;i<3;i++){dot(8,10+i*10);line(white,14,10+i*10,14+24*Math.min(1,u*(3-i)),10+i*10)}},
 home(){house();box(20,22,8,12,mint);dot(24,26+3*s,2);line(gold,31,11,31,6+3*s)},
 projects(){folder();paper(13,10-6*u);line(gold,5,32,10,22,43,22,40,32,5,32)},
 delivery(){envelope(3+16*u,10+3*s);for(let j=0;j<3;j++)line(mint,1,14+j*5,2+12*u,14+j*5)},
 resume(){paper(13,6);line(gold,19,28,34+7*u,13-7*u);line(gold,33,6,41,6,41,14)},
 download(){line(white,7,25,7,33,41,33,41,25);line(mint,24,4,24,12+12*u);line(mint,17,5+12*u,24,12+12*u,31,5+12*u)},
 contact(){envelope(5,11);text('@',35,24-5*b,gold,18)},
 profile(){box(4,8,40,24);dot(15,17,4,mint);ring(15,28,6,mint,pi,tau);for(let j=0;j<3;j++)line(gold,25,15+j*5,25+(13-j*2)*u,15+j*5)},
 github(){line(mint,15,7,15,33);line(mint,15,23,32,16,32,7);[7,32].forEach(y=>dot(15,y,3));dot(32,7,3);dot(15+17*u,23-7*u,3,white)},
 linkedin(){for(let i=0;i<3;i++){const a=i*tau/3+t*.6;line(blue,24,20,24+15*Math.cos(a),20+15*Math.sin(a));dot(24+15*Math.cos(a),20+15*Math.sin(a),4,mint)}dot(24,20,5)},
 copy(){box(8,5,20,23,blue);box(8+11*u,5+7*u,20,23,ink,true);box(8+11*u,5+7*u,20,23,white);if(u>.6)tick(23,24,.8)},
 draft(){envelope(10,19);line(gold,12+14*u,18,24+14*u,4);line(mint,10,16,10+14*u,16)},
 vcard(){box(4,5,27,21);dot(12,12,3);ring(12,22,5,mint,pi,tau);line(blue,20,13,26,13);line(gold,37,11,37,19+11*u,31,13+11*u,37,19+11*u,43,13+11*u);line(white,25,35,44,35)},
 close(){box(6+7*u,4+7*u,36-14*u,32-14*u,blue);line(gold,17,13,31,27);line(gold,31,13,17,27)},
 dive(){wave(8);for(let i=0;i<3;i++)ring(13+i*11,33-(u*21+i*6)%23,2+i,blue);line(gold,18,22+u*7,24,28+u*7,30,22+u*7)},
 surface(){wave(13);sun(24,27-15*u,4);line(mint,18,26,24,20,30,26)},
 sonar(){for(let i=0;i<3;i++)ring(24,20,2+((t+i/3)%1)*16,[blue,mint,white][i]);dot(24,20)},
 treasure(){box(8,19,32,14);line(gold,8,18,8,12-7*u,40,12-7*u,40,18);box(21,19,6,8,gold,true);spark(26,15-7*u,4*u)},
 cove(){house();box(20,22,8,12,mint);spark(24,16,3+2*b);spark(38,8,4*u);spark(9,9,3*u)},
 moonlight(){dot(20,19,12,white);dot(26,14,10,ink);spark(35,11,3+2*b);spark(34,23,2+u);wave(34)},
 top(){board();line(gold,8,9,13+19*u,9,13+19*u,17);dot(8,9)},
 bottom(){board();line(red,40,31,34-19*u,31,34-19*u,23);dot(40,31,2,red)},
 power(){const path=[[5,20],[13,20],[19,9],[23,31],[30,13],[34,20],[43,20]];line(mint,...path.flat());dot(...follow(path),3)},
 u2(){line(white,4,20,20,20,20,9,20,31);line(white,44,20,28,20,28,9,28,31);for(let i=0;i<4*u;i++)dot(17,11+i*6,1.5)},
 vias(){line(gold,4,10,24,10);line(blue,24,30,44,30);ring(24,10,4);ring(24,30,4,blue);dot(24,10+20*u,3,white)},
 reset(){ring(24,20,14,mint,-pi/2,pi*(1.23-1.6*u));text('1',24,25);arrow(29,8,-1)},
 vote(){for(let i=0;i<3;i++){line(blue,9,10+i*10,25,20);dot(9,10+i*10,i<2?4:2,i===2?blue:gold)}if(u>.34)tick(28,20,u)},
 layers(){for(let i=0;i<3;i++){const h=17+i*6-u*7;line([gold,mint,blue][i],6,h,24,h-7,42,h,24,h+7,6,h)}},
 replay(){ring(24,20,14,mint,-pi/2,-pi/2+5.9*u);line(gold,21,14,30,20,21,26,21,14)},
 route(){const path=[[8,30],[15,13],[31,25],[40,7]];line(mint,...path.flat());dot(8,30);dot(40,7);dot(...follow(path),3,white)},
 alarm(){for(let i=0;i<3;i++)ring(10+i*14,20,5,i===0?red:blue);dot(10,20,3*b,red)},
 projectBoard(){board();for(let i=0;i<4;i++){dot(9+i*9,29,1.5);line(gold,9+i*9,29,9+i*9,29-5*u)}},
 pixel(){for(let j=0;j<16;j++)if(u*16>=j)box(11+j%4*7,7+Math.floor(j/4)*7,5,5,j%3?mint:gold,true)},
 egg(){c.save();c.translate(24,21);c.rotate(.22*b*Math.sin(t*tau*2));c.beginPath();c.moveTo(0,-14);c.bezierCurveTo(10,-14,19,13,0,13);c.bezierCurveTo(-19,13,-10,-14,0,-14);c.strokeStyle=white;c.stroke();dot(-4,4,2,mint);dot(3,-6,2,gold);line(mint,-10,-3,-4,1+3*b,1,-3,7,2,10,-2);c.restore();spark(37,8,4*u)},
 openMail(){text('PDF',24,18-9*u,mint,10);envelope(12,19)},
 switchOn(){box(5,13,38,14,blue);dot(13+22*u,20,5,mint)},
 switchOff(){box(5,13,38,14,blue);dot(35-22*u,20,5,red)}
});
export function paint(ctx,key,phase){
 c=ctx;t=Math.max(0,Math.min(1,phase));u=t*t*(3-2*t);s=Math.sin(t*tau);b=Math.sin(t*pi);
 c.setTransform(1,0,0,1,0,0);
 c.clearRect(0,0,c.canvas.width,c.canvas.height);
 // Keep a consistent transparent gutter around every action, including the last frame.
 const k=Math.min(c.canvas.width/50,c.canvas.height/42);
 c.setTransform(k,0,0,k,c.canvas.width/2-24*k,c.canvas.height/2-20*k);
 c.lineWidth=1.85;c.lineCap='round';c.lineJoin='round';films[key]();
}
