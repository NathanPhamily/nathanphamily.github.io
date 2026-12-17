// Low-resolution scenery behind the shared ASCII sprite grid.
import {timeOfDay} from './sky.js';
import {annArbor} from './weather.js';

const skies={
 day:['#65b5d3','#94d2df','#c9e9e2','#fff1bc'],
 morning:['#637db0','#e0a39b','#ffcf93','#ffe9af'],
 evening:['#14284d','#415087','#a97791','#ffb17b'],
 night:['#081330','#152950','#274368','#38718a']
};
export function nursery(canvas){
 const picker=canvas.closest('#daycare').querySelector('[data-sky]');
 let look,wx,minute=-1,auto;
 annArbor().then(value=>{wx=value;minute=-1});
 document.addEventListener('weatherreading',e=>{wx=e.detail;minute=-1});
 function lighting(){
  if(picker.value!=='auto')return picker.value;
  const bucket=Math.floor(Date.now()/60000);
  if(bucket!==minute){minute=bucket;auto=timeOfDay(wx)}
  return auto;
 }
 const g=canvas.getContext('2d');
 let W,H,land,seed,blendStart=-Infinity;
 const previous=document.createElement('canvas');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const block=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))};
 const oval=(x,y,w,h,c)=>{
  for(let j=-h;j<=h;j++){const r=Math.round(w*Math.sqrt(1-j*j/(h*h)));block(x-r,y+j,2*r+1,1,c)}
 };
 function glow(x,y,r,color){
  const a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,color);a.addColorStop(1,color.slice(0,7)+'00');
  block(x-r,y-r,r*2,r*2,a)
 }
 function tree(x,y,h,far){
  block(x-1,y-h,3,h,far?'#314e63':'#382f42');
  for(let j=0;j<h*.93;j++){
   const w=Math.floor(j*.21+(j%(h*.27))*.34);
   block(x-w,y-h+j,w*2+1,1,far?'#27465b':'#123849');
   block(x-w,y-h+j,w,1,far?'#426677':'#23555a');
   if(j%4===0)block(x-w,y-h+j,2,1,far?'#59777c':'#43846f')
  }
 }
 function build(width,height){
  W=canvas.width=Math.round(width/2);H=canvas.height=Math.round(height/2);seed=621;
  const sky=g.createLinearGradient(0,0,0,H*.49);
  skies[look].forEach((c,i)=>sky.addColorStop(i/3,c));
  block(0,0,W,H,sky);
  const day=look==='day'||look==='morning',night=look==='night';
  glow(.65*W,.19*H,35,day?'#ffe388bb':'#ffdd9655');
  oval(.65*W,.19*H,9,9,night?'#fcffe3':'#fff4bd');
  if(night)oval(.65*W+4,.19*H-3,8,8,'#172e55');
  for(let i=0;i<65;i++)block(rand()*W,rand()*H*.28,1,1,day?'transparent':'#fff9d591');
  for(let i=0;i<13;i++)block(rand()*W,rand()*H*.18+H*.2,rand()*30+6,1,day?'#fffff993':'#ffcc9e65');
  const hills=day?['#80acb2','#528a91','#326576']:night?['#264562','#1c3752','#102c43']:['#725d7d','#514e74','#354e67'];
  for(let k=0;k<3;k++)for(let x=0;x<W;x++){
   const y=H*(.32+.065*k+.052*Math.sin(x*.036+2*k)+.023*Math.sin(x*.074)+.009*Math.sin(x*.27));
   block(x,y,1,H,hills[k])
  }
  const shore=Math.round(H*.48);
  for(let i=0;i<W/3;i++){const x=rand()*W;tree(x,shore,4+rand()*15,true)}
  block(0,shore,W,H,day?'#448fa1':night?'#184461':'#31667c');
  for(let i=0;i<240;i++)block(rand()*W,shore+rand()*H*.17,2+rand()*12,1,day?(i%2?'#69b7ba':'#33798b'):night?(i%2?'#215674':'#103652'):(i%2?'#417e8e':'#294f70'));
  for(const side of [0,1])for(let i=0;i<10;i++)tree(side?W-rand()*W*.13:rand()*W*.15,H*.59,14+rand()*H*.46,false);
  // Timber cottage with shingled eaves and an attic window.
  const x=Math.floor(W*.29),y=shore+2;
  oval(x,y,45,5,'#213f43');block(x-25,y-20,50,20,'#78473b');
  for(let j=1;j<20;j+=3)block(x-24,y-j,48,1,'#a56242');
  block(x+10,y-39,5,17,'#703c44');block(x+9,y-41,7,3,'#3e3346');
  for(let j=0;j<19;j++){
   const r=30-j;
   block(x-r,y-19-j,2*r,1,j%4?'#a64742':'#d3714e');
   block(x-r,y-19-j,3,1,'#ffb55e');
   block(x+r-4,y-19-j,4,1,'#6d3840')
  }
  block(x-31,y-20,62,3,'#432d39');block(x-30,y-18,60,1,'#f8ae60');
  block(x-5,y-14,10,14,'#322d3b');block(x-3,y-13,6,6,'#ffcf69');block(x+2,y-5,1,1,'#ffde9d');
  for(const xx of [x-16,x+16]){
   block(xx-6,y-14,12,11,'#3d303c');block(xx-4,y-13,8,8,'#ffcf68');
   block(xx,y-13,1,8,'#9e563a');block(xx-4,y-10,8,1,'#9e563a');glow(xx,y-9,17,'#ffb02c66')
  }
  oval(x,y-28,5,5,'#4a3041');oval(x,y-28,3,3,'#ffda73');
  const bank=H*.62;
  for(let i=0;i<W;i++){
   const v=bank+Math.sin(i*.052)*2+rand()*3;
   block(i,v,1,H,'#48775d');block(i,v+4,1,H,'#295849');block(i,v+13,1,H,'#173f3e')
  }
  for(let j=0;j<6;j++)block(x-6-j,y+j*3,12+j*2,2,'#cc9566');
  for(let j=0;j<W*1.3;j++){
   const xx=rand()*W, yy=bank+rand()*H*.37;
   block(xx,yy,1,2,j%2?'#669768':'#356b55');
   if(j%7===0)block(xx-1,yy-1,2,1,['#ffa57d','#ffda74','#9dd2c8'][j%3])
  }
  for(let z=0;z<3;z++){
   const xx=(z+.5)*W/3,r=Math.min(37,Math.floor(W/7)),yy=H*.79;
   oval(xx,yy+2,r,6,'#113434');oval(xx,yy,r-2,5,'#b88449');oval(xx,yy-1,r-4,4,'#704a36');
   for(let j=-r+3;j<r-3;j+=3)block(xx+j,yy+3-j*j*3/(r*r),2,1,'#f6cd7c')
  }
  // Shadow under the foreground silhouettes separates their ASCII cells from the lake.
  for(let k=0;k<3;k++)glow((k+.5)*W/3,H*.65,Math.min(W/6,H*.27),'#071b2ca6');
  // A narrow pier and a maize pennant on the far bank.
  if(W>230){
   const pier=Math.floor(W*.76);
   for(let j=0;j<5;j++)block(pier+j*4,shore+5,3,6,'#b58462');
   for(const i of [0,18])block(pier+i,shore+3,2,11,'#593d3d');
   block(pier+6,shore-13,1,19,'#e8d5ac');
   for(let j=0;j<6;j++)block(pier+7,shore-13+j,10-Math.abs(3-j)*2,1,'#ffcb46');
  }
  if(night)block(0,shore,W,H-shore,'#04163833');
  if(day)block(0,shore,W,H-shore,'#cecb6e14');
  land=g.getImageData(0,0,W,H)
 }
 return (width,height,time,stars)=>{
  const next=lighting();
  if(W!==Math.round(width/2)||H!==Math.round(height/2)||look!==next){
   const sameSize=W===Math.round(width/2)&&H===Math.round(height/2);
   if(sameSize&&!reduced.matches&&document.querySelector('[data-night]')?.getAttribute('aria-pressed')!=='true'){
    previous.width=W;previous.height=H;
    previous.getContext('2d').drawImage(canvas,0,0);
    blendStart=time;
   }else blendStart=-Infinity;
   look=next;
   build(width,height);
  }
  g.putImageData(land,0,0);
  const {sin,cos}=Math;
  const day=look==='day'||look==='morning';
  if(stars.length===3&&stars.every(Boolean)){
   // Completion lights travel along two folds with different phase speeds.
   for(let j=0;j<2;j++)for(let x=0;x<W;x+=2){
    const pos=x/W;
    const crest=H*(.16+.046*sin(pos*9+time*.34+j)+.029*cos(pos*16-time*.24)+.032*j);
    const rise=H*(.07+.055*cos(pos*27+time*.27+j));
    const peak=.18+.12*sin(pos*12+time*.5);
    for(let k=0;k<5;k++){
     g.globalAlpha=peak*(1-k/5);
     block(x,crest-rise*k/5,2,Math.max(1,rise/5),j?'#aab1ff':'#69ffcd');
    }
   }
   g.globalAlpha=1;
  }
  // A small sailboat drifts between the dock and the cottage.
  const boat=W*(.55+.12*sin(time*.11)),by=H*.552+sin(time*1.4);
  block(boat-9,by+4,16,1,'#92cbd1');
  block(boat-6,by,13,2,'#603e39');block(boat-4,by+2,9,1,'#ba7849');
  block(boat,by-11,1,11,'#3b4459');
  for(let j=0;j<9;j++)block(boat+1,by-10+j,1+j*.59,1,'#ffefc9');
  for(let j=0;j<6;j++)block(boat-j*.75-1,by-7+j,1+j*.75,1,'#e2ac50');
  for(let j=0;j<12;j++){
   const y=H*.49+j*H*.011;
   block(W*.65-6+sin(j*13+time*2)*6,y,4+cos(time+j)*3,1,'#f4cc9377');
  }
  for(let j=0;j<5;j++){
   const a=(time*.22+j/5)%1;
   oval(W*.29+12+sin(a*6+time)*a*6,H*.48-36-a*25,1+Math.floor(a*3),1,'#f2dece69')
  }
  for(let j=0;j<3;j++){
   const x=(j+.5)*W/3,y=H*.075+sin(time*1.4+j);
   block(x,0,1,y,'#182b44');block(x-4,y,9,11,'#192f3c');
   const lit=stars[j], phase=time*3+j*7;
   const flame=.79+.13*sin(phase)+.08*sin(phase*2.7);
   block(x-3,y+2,7,7,lit?'#ffb636':day?'#5b7380':'#975c35');
   if(!day||lit){
    g.globalAlpha=flame;
    glow(x,y+5,lit?28:15,lit?'#ffc250a0':'#ff954566');
    block(x-1,y+5,3,4,lit?'#fff4a5':'#ffb664');
    block(x,y+3+Math.round(sin(phase)),1,5,'#fff3b8');
    for(let k=0;k<6;k++){
     g.globalAlpha=flame*(1-k/7)*(lit?.85:.5);
     block(x-3+sin(phase*.6+k*4)*3,H*.49+k*H*.017,7+cos(phase+k)*3,1,'#ffcb74');
    }
    g.globalAlpha=1;
   }
  }
  for(let j=0;j<16;j++){
   const x=(j*.618%1)*W+sin(time+j)*6,y=H*(.57+.21*sin(j*17))+cos(time*.79+j)*4;
   if(day){if(j%4===0){block(x,y,2,2,'#ffd16d');block(x+3,y+sin(time*7),2,2,'#ffea98')}}else if(sin(time*1.7+j*3)>.25){glow(x,y,5,'#dcff7166');block(x,y,1,1,'#fff398')}
  }
  const fade=(time-blendStart)/.55;
  if(fade>=0&&fade<1&&!reduced.matches){
   g.globalAlpha=1-fade*fade*(3-2*fade);
   g.drawImage(previous,0,0);
   g.globalAlpha=1;
  }
 }
}
