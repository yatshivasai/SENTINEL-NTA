/* SENTINEL NTA: remove only the legacy Overview Lab Health block.
   Runs after app scripts and watches for client-side rerenders. */
(() => {
  if (window.__sentinelLabHealthFixInstalled) return;
  window.__sentinelLabHealthFixInstalled = true;

  const norm = value => String(value || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const hasBlockSignature = element => {
    const text = norm(element?.innerText || element?.textContent);
    return text.includes('network at a glance') &&
      text.includes('internal docker network') &&
      text.includes('soc-client') &&
      text.includes('endpoint status is polled from docker');
  };

  function removeBlock() {
    // Find the heading wherever the app currently renders it (including hidden views).
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const headings = [];
    let node;
    while ((node = walker.nextNode())) {
      if (norm(node.nodeValue).includes('network at a glance')) {
        headings.push(node.parentElement);
      }
    }

    for (const heading of headings) {
      let current = heading;
      while (current && current !== document.body && current !== document.documentElement) {
        if (hasBlockSignature(current)) {
          // Never remove the entire app shell or the whole view.
          const tag = current.tagName;
          const id = current.id || '';
          if (tag === 'MAIN' || tag === 'BODY' || id === 'view' || id === 'content' || id === 'sentinelPages') {
            break;
          }
          current.classList.add('sentinel-lab-health-removed');
          current.remove();
          console.info('[SENTINEL] Removed legacy Lab Health block:', tag, current.className);
          window.getSelection?.().removeAllRanges();
          return true;
        }
        current = current.parentElement;
      }
    }
    return false;
  }

  function sweep() {
    removeBlock();
  }

  // First pass and short retries for late-rendered overview content.
  sweep();
  let retries = 0;
  const retry = setInterval(() => {
    retries += 1;
    sweep();
    if (retries >= 30) clearInterval(retry);
  }, 400);

  // Keep the fix active if the SPA re-renders Overview after navigation or refresh.
  const observer = new MutationObserver(() => {
    if (!window.__sentinelLabHealthSweepQueued) {
      window.__sentinelLabHealthSweepQueued = true;
      requestAnimationFrame(() => {
        window.__sentinelLabHealthSweepQueued = false;
        sweep();
      });
    }
  });

  const startObserver = () => {
    if (document.body) observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  };

  if (document.body) startObserver();
  else document.addEventListener('DOMContentLoaded', startObserver, { once: true });
})();
