const WORK = [
  ["projects.html#michillion", "assets/michillion-home.webp", "MICHILLION", "Play today's game"],
  ["projects.html#caleb", "assets/caleb-photo.webp", "CALEB", "Roll a pencil at it"],
  ["projects.html#thermistordaq", "assets/thermistordaq-top.webp", "ThermistorDAQ", "Trace a signal across two layers"],
  ["projects.html#this-pond", "assets/pond/campus.webp", "This Pond", "Meet 41 Pokémon made of letters"],
];
for (const nav of document.querySelectorAll(".nav__pages")) {
  const projects = [...nav.querySelectorAll("a")].find((a) => /projects\.html$/.test(a.getAttribute("href") || ""));
  if (!projects || projects.closest(".nav__work")) continue;
  const wrap = document.createElement("div");
  wrap.className = "nav__work";
  projects.replaceWith(wrap);
  wrap.append(projects);
  const list = document.createElement("div");
  list.className = "nav__work-list";
  list.setAttribute("aria-label", "Projects");
  const prefix = (projects.getAttribute("href") || "").startsWith("/") ? "/" : "";
  list.innerHTML = WORK.map(([href, src, name, line]) => `<a href="${prefix}${href}"><img src="${prefix}${src}" alt="" loading="lazy"><span>${name}<small>${line}</small></span></a>`).join("");
  wrap.append(list);
}
const links=document.querySelector('#links');
const menuButton = document.querySelector('.menuKey');
if (links && menuButton) {
  menuButton.setAttribute('aria-keyshortcuts', 'Control+k Meta+k');
  const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';
  menuButton.innerHTML = 'Menu <kbd>' + shortcut + '</kbd>';
  const projects = links.querySelector('[href="projects.html"]');
  projects.insertAdjacentHTML('afterend', `
    <div class="quick-work">
      <a href="projects.html#michillion"><img src="assets/michillion-home.webp" alt="" loading="lazy"><span>MICHILLION<small>Play today's game</small></span></a>
      <a href="projects.html#caleb"><img src="assets/caleb-photo.webp" alt="" loading="lazy"><span>CALEB<small>Roll a pencil at it</small></span></a>
      <a href="projects.html#thermistordaq"><img src="assets/thermistordaq-top.webp" alt="" loading="lazy"><span>ThermistorDAQ<small>Trace a signal across two layers</small></span></a>
      <a href="projects.html#this-pond"><img src="assets/og.png?v=2" alt="" loading="lazy"><span>This Pond<small>Meet 41 Pokémon made of letters</small></span></a>
    </div>`);
  // (places first, then the projects, then the way out)
  const resume = [...links.querySelectorAll('a[href$="nathan-pham-resume.pdf"]')].find((a) => !a.hasAttribute("download"));
  const shortcuts = [links.querySelector('[href="index.html"]'), projects, links.querySelector('[href="contact.html"]'), resume].filter(Boolean);
  links.prepend(...shortcuts, links.querySelector('.quick-work'));
  const page = location.pathname.split('/').pop() || 'index.html';
  for (const link of shortcuts) {
    link.classList.add('menu__shortcut');
    if (link.getAttribute('href') === page) link.setAttribute('aria-current', 'page');
  }
  menuButton.setAttribute('aria-controls', links.id);
  const expanded = () => menuButton.setAttribute('aria-expanded', String(links.matches(':popover-open')));
  links.addEventListener('toggle', expanded);
  expanded();
  links.querySelectorAll(':scope > *, .quick-work > a').forEach((el, n) => el.style.setProperty('--n', n));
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
import './hints.js?v=1261';
import './press.js?v=1260';
import './scene-keys.js';
