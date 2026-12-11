(() => {
  const logo = "/static/icons/sentinel-nta-logo.png";
  const mark = "/static/icons/sentinel-nta-mark.png";
  const icon = "/static/icons/sentinel-nta-icon.png";
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => [...r.querySelectorAll(s)];

  // Use the actual supplied logo in the persistent application sidebar.
  const brand = $(".sidebar .brand");
  if (brand) {
    brand.className = "brand brand-lockup";
    brand.innerHTML = `<a href="#overview" data-route="overview" title="SENTINEL NTA home"><img src="${logo}" alt="SENTINEL NTA — Network Traffic Analyzer"></a>`;
  }

  // Replace the letter tile with clear, consistent SVG menu icons.
  const icons = {
    overview:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    network:'<rect x="9" y="2.5" width="6" height="6" rx="1.3"/><rect x="2.5" y="16" width="6" height="6" rx="1.3"/><rect x="15.5" y="16" width="6" height="6" rx="1.3"/><path d="M12 8.5v3M5.5 16v-3.5h13V16"/>',
    topology:'<circle cx="12" cy="12" r="2.5"/><circle cx="4.5" cy="5" r="2"/><circle cx="19.5" cy="5" r="2"/><circle cx="4.5" cy="19" r="2"/><circle cx="19.5" cy="19" r="2"/><path d="m10 10-4-4m8 4 4-4m-8 8-4 4m8-4 4 4"/>',
    packets:'<path d="M4 5h16M4 12h16M4 19h16"/><circle cx="8" cy="5" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="10" cy="19" r="1.5"/>',
    evidence:'<path d="M3 7.5h7l2 2h9v9.8a1.7 1.7 0 0 1-1.7 1.7H4.7A1.7 1.7 0 0 1 3 19.3z"/><path d="M3 7V5.7A1.7 1.7 0 0 1 4.7 4h4.8l2 2H19"/>',
    reports:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5M9 12h6M9 16h6"/>',
    analytics:'<path d="M4 20V4M4 20h17"/><path d="m7 15 4-4 3 2 5-7"/><path d="M16 6h3v3"/>',
    alerts:'<path d="M12 3 20 6v5c0 5-3.4 8.5-8 10-4.6-1.5-8-5-8-10V6z"/><path d="M12 8v5m0 3h.01"/>',
    incidents:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18m-11 0v2h4v-2"/>',
    about:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
    help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.6 2.6 0 1 1 4.5 1.8c-1.2 1.1-2 1.4-2 3m0 3h.01"/>'
  };
  const svg = key => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[key]||icons.overview}</svg>`;

  // Replace existing sidebar contents with a predictable, working menu tree.
  const nav = $(".sidebar nav");
  if (nav) {
    nav.innerHTML = `
      <a class="nav-item" href="#overview" data-route="overview"><span class="nav-icon">${svg('overview')}</span><span>Overview</span></a>
      <div class="nav-group"><div class="nav-group-heading"><a href="#network" data-route="network">NETWORK OPERATIONS</a><button type="button" data-group-toggle aria-label="Toggle Network Operations">⌄</button></div><div class="nav-group-links">
        <a class="nav-item" href="#lab" data-route="lab"><span class="nav-icon">${svg('network')}</span><span>Network Lab</span></a>
        <a class="nav-item" href="#topology" data-route="topology"><span class="nav-icon">${svg('topology')}</span><span>Topology</span></a>
      </div></div>
      <div class="nav-group"><div class="nav-group-heading"><a href="#investigation" data-route="investigation">INVESTIGATION</a><button type="button" data-group-toggle aria-label="Toggle Investigation">⌄</button></div><div class="nav-group-links">
        <a class="nav-item" href="#packets" data-route="packets"><span class="nav-icon">${svg('packets')}</span><span>Packet Explorer</span></a>
        <a class="nav-item" href="#evidence" data-route="evidence"><span class="nav-icon">${svg('evidence')}</span><span>Evidence Library</span></a>
        <a class="nav-item" href="#reports" data-route="reports"><span class="nav-icon">${svg('reports')}</span><span>Reports</span></a>
      </div></div>
      <div class="nav-group"><div class="nav-group-heading"><a href="#detection" data-route="detection">DETECT &amp; RESPOND</a><button type="button" data-group-toggle aria-label="Toggle Detect and Respond">⌄</button></div><div class="nav-group-links">
        <a class="nav-item" href="#analytics" data-route="analytics"><span class="nav-icon">${svg('analytics')}</span><span>Analytics</span></a>
        <a class="nav-item" href="#alerts" data-route="alerts"><span class="nav-icon">${svg('alerts')}</span><span>Alert Center</span></a>
        <a class="nav-item" href="#incidents" data-route="incidents"><span class="nav-icon">${svg('incidents')}</span><span>Incident Response</span></a>
      </div></div>
      <div class="nav-group"><div class="nav-group-heading"><a href="#about" data-route="about">PLATFORM</a></div><div class="nav-group-links">
        <a class="nav-item" href="#about" data-route="about"><span class="nav-icon">${svg('about')}</span><span>About SENTINEL</span></a>
        <button class="nav-item" type="button" data-open-help><span class="nav-icon">${svg('help')}</span><span>Help Centre</span></button>
      </div></div>`;
  }

  // Remove the stray legacy Lab Health / endpoint summary block.
  const overview = $("#page-overview .sentinel-page-content");
  if (overview) {
    [...overview.children].forEach(el => {
      const text = (el.innerText || "").toLowerCase();
      if (text.includes("lab health") || text.includes("network at a glance") || text.includes("internal docker network")) el.remove();
    });
  }
  // Also hide un-routed legacy content accidentally left beside the router.
  const content = $(".content");
  if (content) {
    [...content.children].forEach(el => {
      if (el.id !== "sentinelPages" && !el.matches("footer,.app-footer")) el.remove();
    });
  }

  // Fix About-page branding: bounded wordmark, never a giant cropped background.
  const about = $("#page-about .about-hero");
  if (about && !$(".about-hero-logo", about)) {
    const image = document.createElement("img");
    image.className = "about-hero-logo";
    image.src = logo;
    image.alt = "SENTINEL NTA Network Traffic Analyzer";
    about.prepend(image);
  }

  // Help Centre overlay with concise, usable instructions.
  const help = document.createElement("div");
  help.className = "snt-help-overlay";
  help.id = "sntHelpOverlay";
  help.innerHTML = `<section class="snt-help-card" role="dialog" aria-modal="true" aria-labelledby="sntHelpTitle">
    <div class="snt-help-head"><div><span class="snt-help-kicker">SENTINEL NTA SUPPORT</span><h2 id="sntHelpTitle">Help Centre</h2><p>Quick guidance for the local network investigation workspace.</p></div><button class="snt-help-close" data-close-help aria-label="Close help">×</button></div>
    <div class="snt-help-grid">
      <article class="snt-help-item"><strong>Overview</strong><p>Review saved PCAP metrics and detection summaries. Select a metric card to open its related workspace.</p></article>
      <article class="snt-help-item"><strong>Network Lab &amp; Topology</strong><p>Inspect Docker endpoints and their current container state. The topology lines are a logical map, not live packet telemetry.</p></article>
      <article class="snt-help-item"><strong>Packet Explorer</strong><p>Choose a PCAP file, apply HTTP, DNS, TCP, SYN or NXDOMAIN filters, then inspect packet fields and endpoint information.</p></article>
      <article class="snt-help-item"><strong>Detection Center</strong><p>Review heuristic findings from saved captures. A detection is an investigation lead, not proof of malicious activity.</p></article>
      <article class="snt-help-item"><strong>Incident Response</strong><p>Create a case, attach a capture, record source and destination IPs, update severity and status, and document analyst notes.</p></article>
      <article class="snt-help-item"><strong>Reports &amp; Evidence</strong><p>Open generated Markdown reports and download permitted capture evidence for further analysis.</p></article>
      <article class="snt-help-item"><strong>Run Analysis</strong><p>Use Run Analysis to execute the local Python/TShark investigation modules. It may take a little time to process the captures.</p></article>
      <article class="snt-help-item"><strong>Local data</strong><p>Incident records are stored in the project's data directory. Back up your data and captures before moving or reinstalling the project.</p></article>
    </div></section>`;
  document.body.appendChild(help);

  // Floating toolbar.
  const dock = document.createElement("div");
  dock.className = "snt-float-dock";
  dock.innerHTML = `<button type="button" data-float-run>▶ Run analysis</button><button type="button" data-open-help>Help</button><button type="button" data-float-top aria-label="Back to top">↑</button>`;
  document.body.appendChild(dock);

  const toast = document.createElement("div");
  toast.className = "snt-toast";
  toast.id = "sntToast";
  document.body.appendChild(toast);
  let toastTimer;
  window.sentinelToast = msg => { toast.textContent = msg; toast.classList.add("show"); clearTimeout(toastTimer); toastTimer=setTimeout(()=>toast.classList.remove("show"),2300); };

  // Splash is shown at application start once per browser tab session.
  if (!sessionStorage.getItem("sentinel-startup-shown")) {
    const splash = document.createElement("div");
    splash.className = "snt-splash";
    splash.innerHTML = `<div class="snt-splash-card"><img class="snt-splash-logo" src="${logo}" alt="SENTINEL NTA"><div class="snt-splash-kicker">NETWORK SECURITY INVESTIGATION PLATFORM</div><h1>Observe. Investigate. Detect.</h1><p>Analyse packet captures, investigate network activity and document security findings in one local workspace.</p><button type="button" class="snt-splash-button">OPEN SENTINEL NTA&nbsp; →</button><div class="snt-splash-meta">LOCAL SOC LAB &nbsp;·&nbsp; PCAP ANALYSIS &nbsp;·&nbsp; INCIDENT RESPONSE</div></div>`;
    document.body.appendChild(splash);
    const enter = () => { sessionStorage.setItem("sentinel-startup-shown","1"); splash.classList.add("is-hidden"); setTimeout(()=>splash.remove(),480); };
    $(".snt-splash-button",splash).addEventListener("click",enter);
  }

  // All app controls use one delegated handler; navigation router remains in charge of data-route.
  document.addEventListener("click", event => {
    if (event.target.closest("[data-open-help]")) { help.classList.add("open"); return; }
    if (event.target.closest("[data-close-help]")) { help.classList.remove("open"); return; }
    if (event.target === help) help.classList.remove("open");
    if (event.target.closest("[data-float-run]")) window.runAnalysis?.();
    if (event.target.closest("[data-float-top]")) content?.scrollTo({top:0,behavior:"smooth"});
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") help.classList.remove("open"); });

  // Metrics are live navigation shortcuts, not decorative tiles.
  const metricRoutes = ["evidence","packets","packets","alerts","alerts"];
  $$("#page-overview .metric-card").forEach((card,index) => {
    card.setAttribute("role","button");
    card.setAttribute("tabindex","0");
    card.setAttribute("aria-label","Open related workspace");
    card.addEventListener("click", () => window.sentinelNavigate?.(metricRoutes[index] || "overview"));
    card.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); window.sentinelNavigate?.(metricRoutes[index] || "overview"); } });
  });

  // Browser title and visible icon.
  document.title = "SENTINEL NTA | Network Traffic Analyzer";
  let favicon = $("link[rel~='icon']");
  if (!favicon) { favicon=document.createElement("link"); favicon.rel="icon"; document.head.appendChild(favicon); }
  favicon.href = icon + "?v=2";

  // Make the visible brand link route home.
  $(".brand a")?.addEventListener("click", e => { e.preventDefault(); window.sentinelNavigate?.("overview"); });

})();
