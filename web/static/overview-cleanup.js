/* Remove only the legacy Lab Health block from the Overview workspace. */
(() => {
  function cleanOverview() {
    const scope = document.querySelector('.content');
    if (!scope) return false;
    const all = [...scope.querySelectorAll('div,section,article,aside')];
    const candidates = all.filter(el => {
      if (el.id === 'sentinelPages' || el.classList.contains('sentinel-page')) return false;
      const text = (el.innerText || '').replace(/\s+/g, ' ').toLowerCase();
      return text.includes('network at a glance') &&
             text.includes('internal docker network') &&
             text.includes('soc-client');
    }).sort((a,b) => (a.innerText || '').length - (b.innerText || '').length);
    if (candidates.length) candidates[0].remove();
    scope.querySelectorAll('#lab-health,.lab-health,.lab-health-panel,[data-section="lab-health"]').forEach(el => el.remove());
    scope.querySelectorAll('h1,h2,h3,h4,p,button,a,span').forEach(el => {
      const text = (el.innerText || el.textContent || '').trim().toLowerCase();
      if (text === 'lab health' || text === 'network at a glance' ||
          text === 'inspect packets' || text === 'review detections' ||
          text === 'manage incidents') el.remove();
    });
    window.getSelection?.().removeAllRanges();
    return candidates.length > 0;
  }
  let attempts = 0;
  const timer = setInterval(() => {
    attempts++;
    cleanOverview();
    if (attempts >= 20) clearInterval(timer);
  }, 250);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', cleanOverview, {once:true});
  } else cleanOverview();
})();
