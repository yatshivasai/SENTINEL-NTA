/* SENTINEL NTA — remove obsolete overview lab-health block and normalize brand logo */
(() => {
  'use strict';

  const norm = el => (el?.innerText || el?.textContent || '')
    .replace(/\s+/g, ' ').trim().toLowerCase();

  function removeLegacyLabHealth() {
    const roots = [
      document.querySelector('#page-overview'),
      document.querySelector('[data-view="overview"]'),
      document.querySelector('#view'),
      document.querySelector('.content'),
      document.querySelector('main')
    ].filter(Boolean);

    for (const root of roots) {
      const candidates = [...root.querySelectorAll('section,article,div,aside')]
        .filter(el => {
          if (el.closest('#sidebar,.sidebar,nav')) return false;
          const t = norm(el);
          return t.includes('network at a glance') &&
                 t.includes('soc-client') &&
                 (t.includes('internal docker network') ||
                  t.includes('configured endpoints') ||
                  t.includes('inspect packets')) &&
                 t.length < 2600;
        })
        .sort((a,b) => norm(a).length - norm(b).length);

      if (candidates.length) {
        candidates[0].remove();
        console.info('[SENTINEL] Removed obsolete Lab Health overview block.');
        return true;
      }
    }
    return false;
  }

  function installFullLogo() {
    const logoUrl = '/static/icons/sentinel-nta-logo.png';

    // V3 About-page mask element: replace with a real, scalable img.
    document.querySelectorAll('.logo-big').forEach(el => {
      if (el.dataset.fullLogoDone) return;
      const img = document.createElement('img');
      img.className = 'sentinel-full-logo';
      img.src = logoUrl;
      img.alt = 'SENTINEL NTA — Network Traffic Analyzer';
      img.dataset.fullLogoDone = '1';
      el.replaceWith(img);
    });

    // Earlier About layout: add the full wordmark inside the hero.
    document.querySelectorAll('.about-hero').forEach(hero => {
      if (hero.querySelector('.sentinel-about-logo')) return;
      const img = document.createElement('img');
      img.className = 'sentinel-about-logo';
      img.src = logoUrl;
      img.alt = 'SENTINEL NTA — Network Traffic Analyzer';
      hero.insertBefore(img, hero.firstChild);
    });

    // Sidebar logo assets should never stretch or crop.
    document.querySelectorAll('.brand img, .brand-lockup img').forEach(img => {
      img.style.maxWidth = '100%';
      img.style.height = 'auto';
      img.style.objectFit = 'contain';
      img.style.objectPosition = 'center';
    });
  }

  function clearSelection() {
    try { window.getSelection()?.removeAllRanges(); } catch (_) {}
  }

  let scheduled = false;
  function apply() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      removeLegacyLabHealth();
      installFullLogo();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', apply, {once:true});
  } else {
    apply();
  }

  const observer = new MutationObserver(apply);
  observer.observe(document.documentElement, {childList:true, subtree:true});
  window.addEventListener('hashchange', apply);
  window.addEventListener('load', clearSelection, {once:true});
})();
