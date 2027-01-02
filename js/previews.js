import {town} from './town.js';
import {paint} from './films.js';
import {sfx} from './sound.js';
const control='button,a[href],.sensor-vote__inputs label,[data-weather],select[data-sky]';
const rules=[
 ['.nest','cove'],['select[data-sky]','weather'],
 ['[data-term-open]','terminal'],['[data-card-open]','profile'],['.menuKey','menu'],
 ['[data-weather]','weather'],['[data-pelipper]','delivery'],['.mail,.delivery','openMail'],
 ['[data-sonar]','sonar'],['[data-dive]','dive'],['.back-pond','surface'],['.daydoor','projects'],['.to-water','dive'],
 ['[data-copy]','copy'],['#compose [type=submit]','draft'],['.vcf','vcard'],['[download]','download'],
 ['[data-close],.tour__x,.card button[type=submit],.tcard button[type=submit]','close'],['[href*="github.com"]','github'],['[href*="linkedin.com"]','linkedin'],
 ['[href^="mailto:"],[href^="contact.html"]','contact'],['[href*=".pdf"]','resume'],
 
 ['[data-layer=top]','top'],['[data-layer=bottom]','bottom'],['[data-spot=power]','power'],['[data-spot=u2]','u2'],['[data-spot=vias]','vias'],
 ['.sensor-vote button','reset'],['[data-open=how]','vote'],['[data-trailer]','play'],['[data-open=play]','alarm'],['[data-open=explore]','layers'],['[data-open=ping],[data-ping]','sonar'],['[data-again],#replay','replay'],
 ['[aria-controls=caleb]','alarm'],['[aria-controls=thermistordaq]','projectBoard'],['[aria-controls=this-pond]','pixel'],['.dexlist__tab','egg'],
 ['.route button','route'],
 ['[href*="dive=combined"]','dive'],['[href^="projects.html"]','projects'],['[href^="index.html"]','home']
];
export function scene(el){
 const on=el.getAttribute('aria-pressed')==='true';
 if(el.matches('select[data-sky]'))return ({evening:'dusk',day:'sunrise',night:'moonlight',auto:'local'})[el.value]||'weather';
 if(el.hasAttribute('data-pelipper')&&['letter','flying'].includes(document.documentElement.dataset.pelipper))return 'openMail';
 if(el.matches('.cue-toggle'))return on?'mute':'unmute';
 if(el.hasAttribute('data-sound'))return on?'mute':'unmute';
 if(el.hasAttribute('data-theme-toggle'))return ({auto:'sunrise',light:'dusk',dark:'local'})[document.documentElement.dataset.mode]||'local';
 if(el.hasAttribute('data-talk-toggle'))return on?'hush':'talk';
 if(el.hasAttribute('data-pause'))return on?'play':'pause';
 if(el.matches('#toggle'))return el.textContent==='Pause'?'pause':'play';
 if(el.matches('.wreck'))return; // (it has a hologram of its own)
 if(el.hasAttribute('data-night'))return on?'play':'pause';
 if(el.matches('.sensor-vote__inputs label'))return el.querySelector('input').checked?'switchOff':'switchOn';
 return rules.find(([selector])=>el.matches(selector))?.[1];
}
const labels={
 sunrise:'Switch to day',dusk:'Switch to dusk',get local(){return `Follow ${town().name} time`},unmute:'Unmute sounds',mute:'Mute sounds',
 home:'Return to the pond',projects:'Browse engineering projects',resume:'Open résumé PDF',download:'Download PDF',
 contact:'Get in touch',profile:'View trainer card',draft:'Prepare email draft',vcard:'Save contact card',github:'View GitHub',linkedin:'View LinkedIn',
 openMail:'Open résumé',sonar:'Send a sonar pulse',vote:'Test two-of-three logic',reset:'Reset sensor vote',layers:'Inspect copper layers',top:'Show top copper',bottom:'Show bottom copper',power:'Trace board power',u2:'Find U2 capacitors',vias:'Follow the reset trace',
 alarm:'CALEB · sensor logic',projectBoard:'ThermistorDAQ · PCB',pixel:'How the pond works',
 route:'Choose a stop',cove:'Say hi to the babies',dive:'Dive into Route 28',surface:'Return to the surface',
 switchOn:'Enable sensor',switchOff:'Disable sensor',
 play:'Resume playback',pause:'Pause playback',close:'Close',egg:'Inspect this egg'
};
export function bindHints(tip,details){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 tip.popover='manual';
 const art=document.createElement('canvas');
 art.width=96;art.height=80;art.setAttribute('aria-hidden','true');
 tip.prepend(art);
 const ctx=window.dye(art.getContext('2d'),'gold');
 let active=null,raf,delay,timer,film,original,owner;
 const canPopover=typeof tip.showPopover==='function';
 let keyboard=false;
 function stop(){
  clearTimeout(delay);clearTimeout(timer);cancelAnimationFrame(raf);
  if(owner){
   if(original)owner.setAttribute('aria-describedby',original);else owner.removeAttribute('aria-describedby');
  }
  active=owner=null;film=null;
  if(canPopover&&tip.matches(':popover-open'))tip.hidePopover();
  tip.hidden=true;
 }
 function render(){
  if(!active)return;
  if(!active.isConnected||active.disabled||!active.getClientRects().length)return stop();
  const key=scene(active);
  if(!key)return stop();
  const desc=details(active)||[];
  const title=active.getAttribute('aria-label')||active.textContent.trim().replace(/\s+/g,' ');
  if(active.matches('select[data-sky]'))desc.push('Change the sky',active.selectedOptions[0]?.textContent);
  if(active.matches('.sensor-vote__inputs label'))desc.push(title,key==='switchOff'?'Turn this input off':'Turn this input on');
  if(active.matches('[data-night]'))desc.push(active.textContent);
  if(!desc.length)desc.push(labels[key]||title);
  if(active.matches('[data-sound]'))desc[1]=labels[key];
  if(active.matches('.cue-toggle'))desc[1]=document.querySelector('[data-sound]')?.getAttribute('aria-pressed')==='true'?'Clicks and discovery chimes':'Speaker is muted';
  for(let i=0;i<3;i++){
   const child=tip.children[i+1],copy=desc[i]||'';
   if(child.textContent!==copy)child.textContent=copy;
  }
  // A top-layer tooltip belongs to its open dialog, including when using a screen reader.
  const host=active.closest('dialog[open]')||document.body;
  if(tip.parentElement!==host)host.append(tip);
  const anchor=active;
  const r=anchor.getBoundingClientRect();
  const vw=document.documentElement.clientWidth,vh=document.documentElement.clientHeight;
  if(r.bottom<0||r.top>vh||r.right<0||r.left>vw)return stop();
  tip.hidden=false;
  if(canPopover&&!tip.matches(':popover-open'))tip.showPopover();
  const width=tip.offsetWidth,height=tip.offsetHeight;
  const left=Math.max(8,Math.min(vw-width-8,r.left+(r.width-width)/2));
  const above=r.bottom+height+14>vh&&r.top>=height+14;
  const top=above?r.top-height-9:r.bottom+9;
  tip.style.left=Math.round(left)+'px';
  tip.style.top=Math.max(6,Math.min(vh-height-6,Math.round(top)))+'px';
  tip.style.setProperty('--stem',Math.max(14,Math.min(width-14,r.left+r.width/2-left))+'px');
  tip.classList.toggle('above',above);
  if(film===key)return;
  film=key;tip.dataset.film=key;cancelAnimationFrame(raf);
  const start=performance.now();
  function run(now){
   const elapsed=now-start;
   const progress=Math.max(0,Math.min(1,elapsed/900));
   const phase=reduced.matches?1:progress;
   paint(ctx,key,phase);
   if(!reduced.matches&&progress<1)raf=requestAnimationFrame(run);
  }
  run(start);
 }
 function start(el,wait=260){
  // (a plain link in a menu says where it goes already, and a tip there would cover the next one)
  if(!el||el.disabled||!scene(el)||el.closest('#scene-picker')||el.matches('#links a:not([data-pelipper]),.cmd__list a:not([data-pelipper])'))return stop();
  stop();active=el;
  owner=el.matches('.sensor-vote__inputs label')?el.querySelector('input'):el;
  original=owner.getAttribute('aria-describedby');
  delay=setTimeout(()=>{
   if(!active)return;
   render();
   owner?.setAttribute('aria-describedby',((original||'')+' '+tip.id).trim());
  },wait);
 }
 const find=e=>e.target.closest?.(control);
 document.addEventListener('pointerover',e=>{
  const el=find(e);
  if(!el||e.pointerType==='touch'||(active===el&&el.contains(e.relatedTarget)))return;
  if(keyboard&&active&&owner===document.activeElement)return;
  keyboard=false;
  if(el.matches('.sonar')&&!el.matches(':focus-visible'))return;
  start(el);
 });
 document.addEventListener('pointerout',e=>{
  if(active&&active.contains(e.target)&&!active.contains(e.relatedTarget)&&!(keyboard&&owner===document.activeElement))stop();
 });
 document.addEventListener('pointerdown',()=>{keyboard=false;stop()},{capture:true});
 document.addEventListener('focusin',e=>{
  if(e.target.matches(':focus-visible')){keyboard=true;start(find(e),0)}
 });
 document.addEventListener('change',e=>{if(owner===e.target)render()});
 document.addEventListener('focusout',e=>{if(active?.contains(e.target))stop()});
 document.addEventListener('click',e=>{
  const el=find(e);
  if(!el)return;
  stop();
  if(!el.matches('button,a[href]'))sfx('button'); // (theirs are in press.js)
  if(el.isConnected && el.matches('.cue-toggle,[data-sound],[data-theme-toggle],[data-pause],[data-talk-toggle],#toggle')){
   start(el,10);timer=setTimeout(stop,2100);
  }
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active&&!tip.hidden){e.preventDefault();stop()}},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 document.addEventListener('scroll',()=>{
  if(!active)return;
  if(active.matches(':hover,:focus-visible')||active.contains(document.activeElement)){
   if(!tip.hidden)render();
  }else stop();
 },true);
 document.addEventListener('close',stop,true);
 window.addEventListener('resize',stop);
 reduced.addEventListener('change',()=>{film=null;render()});
 return ()=>{if(!tip.hidden)render()};
}
