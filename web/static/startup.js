/* SENTINEL NTA — startup screen */
(() => {
  if (window.self !== window.top || document.getElementById('ntaSplash')) return;
  const splash = document.createElement('div');
  splash.id = 'ntaSplash';
  splash.innerHTML = `
    <div class="nta-splash-card">
      <div class="nta-splash-logo" role="img" aria-label="SENTINEL NTA — Network Traffic Analyzer"></div>
      <div class="nta-splash-rule"></div>
      <p>Observe · Investigate · Detect</p>
      <div class="nta-splash-status"><span></span> LOCAL WORKSPACE READY</div>
      <button type="button" id="ntaEnter">Open workspace&nbsp; →</button>
      <small>LOCAL INSTANCE · V2.0</small>
    </div>`;
  document.body.appendChild(splash);
  const enter = () => { splash.classList.add('nta-splash-exit'); setTimeout(() => splash.remove(), 400); };
  const timer = setTimeout(enter, 3500);
  document.getElementById('ntaEnter').addEventListener('click', () => { clearTimeout(timer); enter(); });
})();
