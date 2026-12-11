/* SENTINEL NTA — colour scheme switcher (persists in localStorage) */
(() => {
  const KEY = 'sentinel-theme-v3';
  const THEMES = [
    ['ember', 'Black · Orange · White', ['#111111', '#FFFFFF', '#F28C28']],
    ['midnight', 'Midnight', ['#0B1630', '#F4F6FA', '#4F46E5']],
    ['graphite', 'Graphite', ['#090D13', '#151B23', '#2DD4BF']],
    ['paper',    'Paper',    ['#FFFFFF', '#FAFAF8', '#0F766E']],
    ['amber',    'Amber',    ['#0F1B33', '#F6F5F2', '#D97706']],
  ];
  const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const apply = t => {
    if (!THEMES.some(x => x[0] === t)) t = 'ember';
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem(KEY, t); } catch (e) {}
    document.querySelectorAll('.nta-theme-menu button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
    const lbl = document.querySelector('.nta-theme-btn .lbl');
    if (lbl) lbl.textContent = (THEMES.find(x => x[0] === t) || THEMES[0])[1];
  };
  document.documentElement.setAttribute('data-theme', get() || 'ember');   // before first paint
  const build = () => {
    if (document.querySelector('.nta-theme')) return;
    const box = document.createElement('div');
    box.className = 'nta-theme';
    box.innerHTML = '<button type="button" class="nta-theme-btn" aria-haspopup="true"><i class="nta-dot"></i><span class="lbl">Theme</span></button><div class="nta-theme-menu" role="menu">' +
      THEMES.map(([id, name, c]) => `<button type="button" role="menuitem" data-t="${id}"><span class="nta-sw">${c.map(x => `<i style="background:${x}"></i>`).join('')}</span>${name}</button>`).join('') + '</div>';
    const bar = document.querySelector('.topbar');
    if (bar) {
      const anchor = bar.querySelector('.live-status') || bar.querySelector('.avatar');
      anchor ? anchor.parentNode.insertBefore(box, anchor) : bar.appendChild(box);
    } else { box.style.cssText = 'position:fixed;top:12px;right:16px;z-index:50'; document.body.appendChild(box); }
    box.querySelector('.nta-theme-btn').addEventListener('click', e => { e.stopPropagation(); box.classList.toggle('open'); });
    box.querySelector('.nta-theme-menu').addEventListener('click', e => {
      const b = e.target.closest('button[data-t]'); if (b) { apply(b.dataset.t); box.classList.remove('open'); }
    });
    document.addEventListener('click', () => box.classList.remove('open'));
    apply(get() || 'ember');
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', build) : build();
})();
