import {sfx} from './sound.js';
import {annArbor, WORDS} from './weather.js';
import {campus,refreshCampusClock} from './campus.js';
const stops=[
 ['The Diag',483,509,'I’m Nathan, a Michigan engineering student. Pick a project stamp below to follow my work from sensor circuits to the software behind this pond.','See my work','projects.html'],
 ['Burton Tower',478,126,'Check the hands on the tower. I tied them to Ann Arbor time, just like the sun and moon over my pond. Try a summer night to catch the meteors.','Watch meteors','stars'],
 ['Hill Auditorium',392,208,'I turned CALEB’s ultrasonic sensing into Echo Pond. Send a ping to see whether the expanding ring reaches its moving target.','Send a ping','projects.html#this-pond/ping'],
 ['Angell Hall',303,544,'For CALEB, I designed the sensor vote, so one bad reading can’t set off the brakes. Switch on two sensors to see which pair makes the decision.','Try my vote','projects.html#caleb/how'],
 ['Michigan Union',132,787,'Want to talk about a hardware role, a board layout or the code behind this pond? You can reach me at napham@umich.edu.','Contact me','contact.html'],
 ['Law Quad',351,901,'Look for the stone gates and courtyard. I drew this map in code, so the trees and roofs can change with the season. Try the winter preview.','See snowfall','snow'],
 ['Hatcher Library',476,612,'My résumé brings together the two sides of my work at Michigan, from PCB layout for Supermileage to the digital logic in CALEB.','Open my résumé ↗','assets/nathan-pham-resume.pdf'],
 ['Shapiro Library',600,738,'I routed a temperature sensor board for Michigan Supermileage. Switch to bottom copper to follow the reset trace underneath the power line.','Inspect the PCB','projects.html#thermistordaq/explore'],
 ['Chemistry',611,373,'I hid a second Burton Tower underwater. Look for its clock face at the Sunken Arch, then follow Route 28 to Lantern Cove.','Start the dive','projects.html?dive=combined&depth=0']
];
const presets = {
 flock:['Migration','season=fall&time=day&weather=clear&snow=0'],
 stars:['Meteors','season=summer&time=night&weather=clear&snow=0'],
 storm:['Thunderstorm','season=summer&time=evening&weather=storm&wx=rain:0.4,wind:16&snow=0'],
 snow:['Snowfall','season=winter&time=day&weather=snow&wx=snow:0.7,temp:25&snow=0']
};
const preview = key=>'index.html?event='+key+'&'+presets[key][1];
const current=new URLSearchParams(location.search).get('event');
const menu=document.querySelector('#links');
menu?.insertAdjacentHTML('afterbegin','<button class="atlas-open" aria-haspopup="dialog">My Michigan</button>');
if(Object.hasOwn(presets,current)){
 const end=document.createElement('a');
 end.className='end-preview';
 end.href='index.html';end.textContent=presets[current][0]+' · Exit preview ×';
 document.querySelector('.nav__pages')?.replaceWith(end);
}
const dialog=document.createElement('dialog');
dialog.className='atlas';
dialog.setAttribute('aria-labelledby','campus-title');
dialog.innerHTML=`
<header><div><small>NATHAN PHAM &nbsp; / &nbsp; CLASS OF 2028</small><h2 id="campus-title">My Michigan</h2></div>
<button data-close aria-label="Close map" autofocus>×</button></header>
<div class="map-grid">
<div class="viewport">
 <div class="sheet">
  <canvas aria-hidden="true"></canvas>
  <svg aria-hidden="true" viewBox="0 0 1000 1000"><g class="campus-bus">
   <defs><linearGradient id="bus-beam"><stop stop-color="#fffac4"/><stop offset="1" stop-color="#fffac4" stop-opacity="0"/></linearGradient></defs>
   <path fill="url(#bus-beam)" d="M20 -7L78 -22V4L20 -4ZM20 3L78 -5V21L20 6Z"/>
   <rect x="-19" y="-7" width="40" height="18" rx="4" fill="#18324466"/>
   <rect x="-20" y="-9" width="40" height="17" rx="4" fill="#082b46" stroke="#ffdc65" stroke-width="2"/>
   <path d="M-16 -5H12V4H-16Z" fill="#4d84a1"/><path d="M-14 0H11M16 -5V5" stroke="#ffda52" stroke-width="3"/>
   <path stroke="#ff493d" stroke-width="5" d="M-20 -6v2M-20 3v2">
    <animate attributeName="opacity" values=".25;1;1;.25;1;1;.25" keyTimes="0;.28;.33;.34;.7;.76;1" dur="32s" repeatCount="indefinite" calcMode="discrete"/>
   </path>
   <animateMotion dur="32s" repeatCount="indefinite" keyTimes="0;.29;.33;.71;.76;1" keyPoints="0;.304;.304;.72;.72;1" calcMode="linear" rotate="auto" path="M206 1025V308Q206 291 229 291H691Q703 291 713 302L1030 630"/>
  </g><path class="trail-border"/><path class="trail"/><g class="walker" shape-rendering="crispEdges">
 <ellipse cx="0" cy="0" rx="16" ry="4" fill="#16374755"/>
 <path fill="#082b43" d="M-10 -19h20v16h-20z"/>
 <path class="shoe" stroke="#182f46" stroke-width="6" d="M-6 -7v7"/>
 <path class="shoe" stroke="#182f46" stroke-width="6" d="M6 -7v7"/>
 <path fill="#fed158" d="M-8 -17H8v7H-8z"/>
 <path fill="#a65934" d="M-15 -19h6v12h-6z"/>
 <path fill="#ffcd98" stroke="#132e44" stroke-width="2" d="M-10 -32h21v14H-10z"/>
 <path fill="#183048" d="M-12 -36h20v5h7v4H-8v6h-4zM1 -26h3v4H1zM8 -26h2v4H8z"/>
 <path fill="#ffcd43" d="M-9 -35h12v3H-9z"/>
</g></svg>
  ${stops.map(([name,x,y],i)=>`<button class="pin" data-place="${i}" aria-label="${i+1}. ${name}" style="left:${x/10}%;top:${(i===0?440:y)/10}%"><span>${i+1}</span><b>${name}</b></button>`).join('')}
 </div>
 <div class="north"><span aria-hidden="true">↑ N</span><button class="bus-toggle" aria-label="Pause bus">Ⅱ</button></div>
 <div class="zoom"><button aria-label="Zoom out">−</button><button aria-label="Reset map">Fit</button><button aria-label="Zoom in">+</button></div>
</div>
<div class="map-side">
 <div class="choose-stop"><button aria-label="Previous stop">←</button><label class="jump-label"><select aria-label="Choose a campus stop">${stops.map(([name],i)=>`<option value="${i}">${i+1}. ${name}</option>`).join('')}</select></label><button aria-label="Next stop">→</button></div>
 <section class="caption" aria-live="polite"></section>
 <section class="stampbook"><strong>Project stamps</strong><span></span>
 <div><button data-stamp="logic">Logic</button><button data-stamp="pcb">PCB</button><button data-stamp="echo">Sonar</button></div>
 <p class="reward-hint">Try all three demos to unlock a campus postcard.</p>
 <a class="postcard" hidden download="My-Michigan.png" href="#">Save my campus postcard <span aria-hidden="true">↓</span></a></section>
 <footer><strong>Pond weather</strong><a data-live href="index.html">Return to live weather</a>
 <div class="forecasts">${Object.entries(presets).map(([key,[title]])=>`<a href="${preview(key)}">${title}</a>`).join('')}</div></footer>
 <small class="credit">Central Campus · Ann Arbor &nbsp; <a href="https://ltp.umich.edu/wp-content/uploads/central_south.pdf" target="_blank" rel="noopener">Official U-M map ↗</a></small>
</div></div>`;
document.body.append(dialog);
const $=s=>dialog.querySelector(s);
const pins=[...dialog.querySelectorAll('.pin')];
const checkPoints=[3,7,2];
const postcard=$('.postcard');
// Generate the souvenir locally with this visit's map, colors and tower clock.
postcard.onclick=()=>{
 const card=document.createElement('canvas');
 card.width=1600;card.height=1000;
 const c=card.getContext('2d');
 const navy='#082c48',maize='#ffcd43',cream='#fff8df';
 c.fillStyle=cream;c.fillRect(0,0,1600,1000);
 c.fillStyle=navy;c.fillRect(25,25,1550,950);
 c.drawImage($('.sheet canvas'),48,48,904,904);
 const label=(txt,x,y,font,color)=>{
   c.fillStyle=color;c.font=font;c.fillText(txt,x,y);
 };
 c.textAlign='center';
 label('GREETINGS FROM',1260,147,'bold 34px monospace',maize);
 label('Ann Arbor',1260,259,'bold 92px Georgia',cream);
 label('CENTRAL CAMPUS  /  MI',1260,326,'28px monospace',cream);
 c.strokeStyle=maize;c.lineWidth=3;
 c.beginPath();c.moveTo(1024,383);c.lineTo(1496,383);c.stroke();
 for(const [j,stop] of checkPoints.entries()){
  const [,x,y]=stops[stop],px=48+x*.904,py=48+y*.904;
  c.fillStyle=navy;c.beginPath();c.arc(px,py,30,0,Math.PI*2);c.fill();c.stroke();
  label(String(j+1),px,py+11,'bold 32px monospace',cream);
  const row=470+j*91;
  c.textAlign='left';
  label('0'+(j+1),1030,row,'bold 32px monospace',maize);
  label(['CALEB logic','ThermistorDAQ','Echo Pond'][j],1115,row,'bold 40px Georgia',cream);
 }
 c.textAlign='center';
 label('Thanks for exploring my work.',1260,802,'italic 36px Georgia',cream);
 label('NATHAN PHAM   /   2028',1260,887,'bold 27px monospace',maize);
 postcard.href=card.toDataURL('image/png');
};
const sheet=$('.sheet'), view=$('.viewport'), caption=$('.caption');
const stories=['My starting point','Ann Arbor time','Echo Pond','CALEB · digital logic','Get in touch','The seasons in code','My résumé','Supermileage PCB','Lantern Cove'];
pins.forEach((pin,i)=>pin.dataset.story=stories[i]);
const badges=['logic','pcb','echo'];
const journal=new Set();
const labels=['Sensor vote','Board explorer','Echo Pond'];
function syncJournal(){
 for(const id of badges)try{if(localStorage.getItem('pond-stamp-'+id))journal.add(id)}catch{}
 postcard.hidden=journal.size!==3;
 $('.reward-hint').hidden=!postcard.hidden;
 $('.stampbook span').textContent=journal.size===3?'All collected':journal.size+' / 3';
 for(const b of dialog.querySelectorAll('[data-stamp]')){
  const id=b.dataset.stamp,done=journal.has(id);
  b.classList.toggle('earned',done);
  pins[checkPoints[badges.indexOf(id)]].classList.toggle('collected',done);
  b.setAttribute('aria-label',labels[badges.indexOf(id)]+(done?', collected':', uncollected'));
 }
}
function stamp(id){
 if(journal.has(id))return;
 journal.add(id);
 sfx("stamp");
 try{localStorage.setItem('pond-stamp-'+id,'1')}catch{}
 syncJournal();
 const notice=document.createElement('button');
 notice.className='earnedNotice';
 notice.textContent=journal.size===3?'All stamps earned · Get your postcard':labels[badges.indexOf(id)]+' stamp earned · My Michigan';
 notice.onclick=()=>{index=checkPoints[badges.indexOf(id)];openMap();notice.remove()};
 document.querySelector('.earnedNotice')?.remove();
 document.body.append(notice);
 setTimeout(()=>notice.remove(),4200);
}
dialog.querySelectorAll('[data-stamp]').forEach((b,i)=>b.onclick=()=>choose(checkPoints[i]));
document.addEventListener('change',e=>{
 if(e.target.closest('[data-sensor-vote]')&&document.querySelectorAll('[data-sensor-vote] input:checked').length>=2)stamp('logic');
});
document.addEventListener('click',e=>{
 if(e.target.closest('[data-board] [data-spot="vias"],[data-board] [data-layer="bottom"]'))stamp('pcb');
 if(e.target.closest('[data-echo] :is(button,pre)'))stamp('echo');
});
document.addEventListener('sonarrecord',()=>stamp('echo'));
window.addEventListener('storage',syncJournal);
window.addEventListener('pageshow',syncJournal);
syncJournal();
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let index=0,level=1,dx=0,dy=0,drag,rendered=false,frame;
const motion=$('svg');
let paused=false;
function syncMotion(){
 const off=paused||reduced.matches||!dialog.open;
 if(off)motion.pauseAnimations();else motion.unpauseAnimations();
 $('.bus-toggle').hidden=reduced.matches;
 $('.bus-toggle').textContent=paused?'▶':'Ⅱ';
 $('.bus-toggle').setAttribute('aria-label',paused?'Play bus':'Pause bus');
}
$('.bus-toggle').onclick=()=>{paused=!paused;syncMotion()};
reduced.addEventListener('change',syncMotion);
syncMotion();
const limit=v=>Math.max(1-level,Math.min(0,v));
function position(x,y){
 dx=limit(x);dy=limit(y);
 sheet.style.transform='translate('+dx*100+'%,'+dy*100+'%) scale('+level+')';
 sheet.style.setProperty('--inverse',1/level);
 $('.zoom button').disabled=level<=1;
 $('.zoom button:last-child').disabled=level>=2.5;
}
function focusStop(){
 const [,x,y]=stops[index];
 position(.5-x*level/1000,.5-y*level/1000);
}
[...dialog.querySelectorAll('.zoom button')].forEach((b,i)=>b.onclick=()=>{
 level=i===1?1:Math.min(2.5,Math.max(1,level+(i===2?.5:-.5)));
 focusStop();
});
view.addEventListener('pointerdown',e=>{
 if(level===1||e.target.closest('button')||!e.isPrimary)return;
 view.setPointerCapture(e.pointerId);
 drag={x:e.clientX,y:e.clientY,dx,dy};sheet.classList.add('dragging');
});
view.onpointermove=e=>{
 if(!drag)return;
 position(drag.dx+(e.clientX-drag.x)/view.clientWidth,drag.dy+(e.clientY-drag.y)/view.clientHeight);
};
view.onlostpointercapture=()=>{drag=null;sheet.classList.remove('dragging')};
// Each route radiates from the brass M, following the diagram's pedestrian paths.
const paths=['','L482 290 477 146 478 126','L337 430 338 285 344 199 392 208','L388 568 315 568 303 544','L388 568 320 667 214 801 132 787','L388 568 390 797 350 835 351 901','L483 565 476 612','L557 508 557 665 600 738','L598 425 611 373'];
function trace(){
 cancelAnimationFrame(frame);
 const path=$('.trail'), walker=$('.walker');
 const d='M483 509 '+paths[index];
 path.setAttribute('d',d);$('.trail-border').setAttribute('d',d);
 const len=path.getTotalLength();
 const start=performance.now(),duration=Math.min(1690,510+len*1.9);
 function draw(now){
  const u=reduced.matches||!len?1:Math.max(0,Math.min(1,(now-start)/duration));
  const dist=len*u*u*(3-2*u);
  const p=path.getPointAtLength(dist);
  path.style.strokeDasharray=dist+' '+(len+1);
  const step=Math.sin(dist*.24), side=path.getPointAtLength(Math.min(len,dist+3)).x<p.x?-1:1;
  walker.setAttribute('transform','translate('+p.x+' '+(p.y-3-Math.abs(step)*3)+') scale('+side*1.25+' 1.25)');
  walker.querySelectorAll('.shoe').forEach((shoe,i)=>shoe.setAttribute('transform','translate(0 '+(step*(i?3:-3))+')'));
  walker.hidden=u===1;
  walker.style.opacity=u===1?'0':'1';
  if(u<1)frame=requestAnimationFrame(draw);
  else if(!reduced.matches) pins[index].querySelector('span').animate([
   {boxShadow:'0 0 0 2px #fff8ce,0 0 0 4px #ffcb05'},
   {boxShadow:'0 0 0 14px #fff8ce00,0 0 0 19px #ffcb0500'}
  ],{duration:680,easing:'ease-out'});
 }
 draw(start);
}
function choose(i){
 index=(i+stops.length)%stops.length;
 const [name,,,info,label,target]=stops[index];
 pins.forEach((b,j)=>b.setAttribute('aria-pressed',String(index===j)));
 const activeBadge=badges[checkPoints.indexOf(index)];
 if(dialog.open&&innerWidth<=850&&caption.getBoundingClientRect().top<$('.choose-stop').getBoundingClientRect().bottom){
   dialog.scrollTo({top:Math.max(0,view.offsetTop+view.offsetHeight-$('header').offsetHeight-100),behavior:reduced.matches?'instant':'smooth'});
 }
 const stage=activeBadge?(journal.has(activeBadge)?'Stamp earned':'Earn a stamp'):'Stop 0'+(index+1)+' / 09';
 $('select').value=index;
 caption.innerHTML=`<div class="story-tag">${stage} · ${name}</div><h3>${stories[index]}</h3><p>${info}</p><a href="${Object.hasOwn(presets,target)?preview(target):target}" ${target.endsWith('pdf')?'target="_blank" rel="noopener"':''}>${label} ${target.endsWith('pdf')?'':'→'}</a>`;
 if(!reduced.matches)caption.animate([{opacity:.4,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:210,easing:'ease-out'});
 focusStop();trace();
}
pins.forEach((b,i)=>{
 b.onclick=()=>{
   choose(i);
   // In short windows keep the selected marker and description in the same view.
   if(innerWidth<=850){
    const threshold=dialog.getBoundingClientRect().bottom;
    const amount=caption.getBoundingClientRect().bottom-threshold+12;
    const max=b.getBoundingClientRect().top-$('header').getBoundingClientRect().bottom-10;
    if(amount>0&&max>0)dialog.scrollBy({top:Math.min(amount,max),behavior:reduced.matches?'instant':'smooth'});
   }
 };
});
$('select').onchange=e=>choose(+e.target.value);
$('.choose-stop button').onclick=()=>choose(index-1);
$('.choose-stop button:last-child').onclick=()=>choose(index+1);
dialog.addEventListener('keydown',e=>{
 if(e.target.tagName==='SELECT'||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey)return;
 if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
 e.preventDefault();
 const pin=pins.indexOf(e.target);
 const onLink=caption.contains(e.target);
 choose((pin<0?index:pin)+(e.key==='ArrowLeft'?-1:1));
 if(pin>=0)pins[index].focus();
 if(onLink)caption.querySelector('a').focus();
});
$('[data-close]').onclick=()=>dialog.close();
dialog.onclose=()=>{cancelAnimationFrame(frame);syncMotion();if(location.hash==='#map')history.replaceState(null,'',location.pathname+location.search)};
dialog.onclick=e=>{
 const r=dialog.getBoundingClientRect();
 if(e.target===dialog && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
};
function openMap(){
 if(dialog.open)return;
 menu?.hidePopover();
 if(!rendered){campus($('canvas'),current);rendered=true}
 refreshCampusClock($('canvas'));syncJournal();dialog.showModal();syncMotion();dialog.scrollTop=0;choose(index);
}
document.querySelectorAll('.atlas-open').forEach(b=>b.onclick=openMap);
function weatherLink(wx){
 const live=$('[data-live]');
 live.textContent=current?'Return to live weather':wx?'Ann Arbor · '+wx.temp+'°F · '+WORDS[wx.kind]:'Weather unavailable';
}
annArbor().then(weatherLink);
document.addEventListener('weatherreading',e=>weatherLink(e.detail));
if(location.hash==='#map')openMap();
window.addEventListener('hashchange',()=>{if(location.hash==='#map')openMap()});
caption.addEventListener('click',event=>{
 const a=event.target.closest('a');
 if(!a || a.target || event.ctrlKey || event.metaKey || event.shiftKey)return;
 const dest=new URL(a.href);
 if(dest.pathname===location.pathname && dest.search===location.search){
  dialog.close();
  if(dest.hash)requestAnimationFrame(()=>document.getElementById(dest.hash.slice(1))?.scrollIntoView({block:'start'}));
 }
});

setInterval(()=>{if(dialog.open)refreshCampusClock($('canvas'))},60000);
