/* SENTINEL NTA final cleanup: remove legacy Lab Health from Overview only. */
(() => {
  const norm = value => String(value || '').replace(/\s+/g, ' ').trim().toLowerCase();

  function cleanupOverview() {
    const overview = document.querySelector('#page-overview');
    if (!overview) return false;

    const candidates = [...overview.querySelectorAll('section, article, div, aside')]
      .filter(element => {
        const text = norm(element.innerText || element.textContent);
        return text.includes('network at a glance') &&
          (text.includes('internal docker network') ||
           text.includes('configured endpoints currently running')) &&
          text.includes('soc-client');
      })
      .sort((a, b) => norm(a.innerText || a.textContent).length -
                      norm(b.innerText || b.textContent).length);

    if (candidates.length) {
      candidates[0].remove();
      window.getSelection?.().removeAllRanges();
      return true;
    }

    // Fallback for older markup where the title and endpoint list are siblings.
    const heading = [...overview.querySelectorAll('h1,h2,h3,h4,p,span,div')]
      .find(element => norm(element.textContent) === 'network at a glance');

    if (heading) {
      let block = heading;
      for (let i = 0; i < 5 && block.parentElement && block.parentElement !== overview; i++) {
        const parentText = norm(block.parentElement.innerText || block.parentElement.textContent);
        if (parentText.includes('internal docker network') && parentText.includes('soc-client')) {
          block = block.parentElement;
          break;
        }
        block = block.parentElement;
      }
      if (block !== overview) {
        block.remove();
        window.getSelection?.().removeAllRanges();
        return true;
      }
    }
    return false;
  }

  function start() {
    cleanupOverview();
    const observer = new MutationObserver(() => cleanupOverview());
    observer.observe(document.body, { childList: true, subtree: true });
    // Disconnect once the legacy block is gone; keep a bounded observer if it is rendered late.
    let checks = 0;
    const timer = setInterval(() => {
      checks++;
      if (cleanupOverview() || checks >= 30) {
        clearInterval(timer);
        if (checks < 30) observer.disconnect();
      }
    }, 300);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
