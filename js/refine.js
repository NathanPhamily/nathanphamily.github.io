import './atlas.js?v=1229';
const links=document.querySelector('#links');
const menuButton = document.querySelector('.menuKey');
if (links && menuButton) {
  menuButton.setAttribute('aria-keyshortcuts', 'Control+k Meta+k');
  const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';
  menuButton.innerHTML = 'Menu <kbd>' + shortcut + '</kbd>';
  const projects = links.querySelector('[href="projects.html"]');
  projects.insertAdjacentHTML('afterend', `
    <div class="quick-work">
      <a href="projects.html#caleb"><img src="assets/caleb-photo.webp" alt="" loading="lazy"><span>CALEB<small>Roll a pencil at it</small></span></a>
      <a href="projects.html#thermistordaq"><img src="assets/thermistordaq-top.webp" alt="" loading="lazy"><span>ThermistorDAQ<small>Trace a signal across two layers</small></span></a>
      <a href="projects.html#this-pond"><img src="assets/og.png" alt="" loading="lazy"><span>This Pond<small>Send a sonar ping</small></span></a>
      <a href="projects.html#michillion"><img src="assets/michillion-question.webp" alt="" loading="lazy"><span>MICHILLION<small>Try a trivia question</small></span></a>
    </div>`);
  links.prepend(links.querySelector('[href="index.html"]'), projects, links.querySelector('.quick-work'));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && links.matches(':popover-open')) {
      event.preventDefault();
      links.hidePopover();
      menuButton.focus();
      return;
    }
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k' || event.altKey || event.shiftKey ||
        event.target.closest('input,textarea,select,[contenteditable]') || document.querySelector('dialog[open]')) return;
    event.preventDefault();
    if (event.repeat) return;
    if (links.matches(':popover-open')) {
      links.hidePopover();
      menuButton.focus();
    } else {
      menuButton.focus();
      links.showPopover();
      links.querySelector('a').focus();
    }
  });
}
links?.addEventListener('click',e=>{
 if(e.target.closest('a'))links.hidePopover();
});
const feedback=document.createElement('a');
feedback.href='assets/nathan-pham-resume.pdf';
feedback.target='_blank';
feedback.rel='noopener';
feedback.className='delivery';
document.body.append(feedback);
function update(){
 const state=document.documentElement.dataset.pelipper;
 feedback.hidden=!['flying','letter'].includes(state);
 feedback.textContent=state==='flying'?'In flight · Open now ↗':'✉  Open résumé ↗';
}
new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['data-pelipper']});
update();
import './hints.js?v=1229';

// Native clicks include keyboard activation. Keep hover transforms independent.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
document.addEventListener('click', event => {
  const control = event.target.closest('button:enabled, a[href], summary');
  if (!control || !event.isTrusted) return;
  const frames = reducedMotion.matches
    ? [{opacity: .86}, {}]
    : [{scale: '.975'}, {scale: '1.008', offset: .65}, {scale: '1'}];
  control.animate(frames, {duration: 180, easing: 'ease-out'});
}, true);

const tour = document.querySelector('#tour');
if (tour) {
  const trigger = document.querySelector('.tour-open');
  trigger.hidden = false;
  trigger.onclick = () => tour.showModal();
  tour.onclick = event => {
    if (event.target !== tour) return;
    const box = tour.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) tour.close();
  };
}
