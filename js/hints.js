import {bindHints} from './previews.js?v=1260';
import {annArbor,michiganTime,weatherWords,otherTemp,against,weatherMood} from './weather.js';
import {town,prank} from './town.js';
const query=new URLSearchParams(location.search);
const preview=!!weatherMood()||['event','time','weather','wx','snow','season','sun'].some(k=>query.has(k));
const tip=document.createElement('div');
tip.id='pond-tip';
tip.role='tooltip';
tip.innerHTML='<strong></strong><span></span><small></small>';
tip.hidden=true;
document.body.append(tip);
let reading,gap=null; // (gap: how warm it is in the other town, while the site's in Austin)
const root=document.documentElement;
function details(el){
 const on=el.getAttribute('aria-pressed')==='true';
 if(el.matches('[data-theme-toggle],[data-weather]')){
  const theme=el.hasAttribute('data-theme-toggle');
  const mode=theme?root.dataset.mode:'auto';
  const next={auto:'Day',light:'Dusk',dark:town().name+' time'};
  const mood=weatherMood(), now=mood ? `Preview · ${town().name}` : mode==='auto'?(preview?'Preview':town().name+' time')+' · '+michiganTime():mode==='light'?'Day · fixed light':'Dusk · fixed light';
  const conditions=reading?reading.temp+'°F · '+weatherWords(reading):'Weather unavailable';
  const age=reading?.observed?reading.source+' · '+Math.max(0,Math.round((Date.now()-reading.observed)/60000))+' min ago':'';
  return [now,preview?'Simulated conditions · '+conditions:conditions, [preview?'':age,theme?'Next · '+next[mode]:''].filter(Boolean).join('\n')];
 }
 if(el.hasAttribute('data-sound'))return ['Sound · '+(on?'on':'off'),on?'Mute pond sounds':'Hear splashes and calls'];
 if(el.hasAttribute('data-talk-toggle'))return ['Pond dialogue · '+(on?'on':'off'),on?'Hide the text box':'Show the text box'];
 if(el.hasAttribute('data-pause'))return [on?'Pond paused':'Pond in motion',on?'Resume animation':'Pause animation'];
 if(el.hasAttribute('data-term-open'))return ['Pond terminal','Press / to open commands'];
 if(el.hasAttribute('data-card-open'))return ['Trainer card','Education, tools and badges'];
 if(el.hasAttribute('data-pelipper')){
  if(root.dataset.pelipper==='letter')return ['Open résumé PDF','Your letter has arrived'];
  if(root.dataset.pelipper==='flying')return ['Open résumé PDF now','Skip the delivery'];
  return ['Résumé PDF','Opens in a new tab. Pelipper also brings a letter'];
 }
 if(el.matches('.menuKey'))return ['Menu','Projects, contact and links'];
}
const render=bindHints(tip,details);
new MutationObserver(render).observe(root,{attributes:true,attributeFilter:['data-mode']});
const station=document.querySelector('[data-weather]');
function clock(){
 if(station&&!preview)station.textContent=town().name+' · '+michiganTime()+(reading?' · '+reading.temp+'°F, '+weatherWords(reading)+(gap===null?'':' · '+against(reading.temp,gap)):' · offline');
 render();
}
function update(wx){
 reading=wx;gap=null;clock();
 if(wx&&town().id==='tx'&&!prank())otherTemp().then(t=>{if(reading===wx){gap=t;clock()}});
}
annArbor().then(update);
document.addEventListener('townchange',()=>update(null));
document.addEventListener('weatherreading',e=>update(e.detail));
let lastMinute=Math.floor(Date.now()/60000);
setInterval(()=>{
 const minute=Math.floor(Date.now()/60000);
 if(!document.hidden&&minute!==lastMinute){lastMinute=minute;clock()}
},1000);
document.addEventListener('visibilitychange',clock);
