/* SENTINEL NTA — unified workspace router and startup experience */
(() => {
  if (window.__sentinelShellLoaded) return;
  window.__sentinelShellLoaded = true;

  const root = document.querySelector('.content');
  const nav = document.querySelector('.sidebar nav');
  const sidebar = document.querySelector('.sidebar');
  if (!root || !nav || !sidebar) return;

  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));

  const pages = {
    overview:{title:'Overview',subtitle:'Your network investigation command center.',selectors:['.metrics','.two-columns','.console-panel']},
    network:{title:'Network Operations',subtitle:'Manage and inspect your isolated SOC laboratory.',landing:[['lab','Network Lab','Inspect Docker endpoints and running services.','01'],['topology','Network Topology','View endpoint status and logical connections.','02']]},
    lab:{title:'Network Lab',parent:'network',subtitle:'Inspect your laboratory endpoints and services.',selectors:['#lab','.infrastructure']},
    topology:{title:'Network Topology',parent:'network',subtitle:'Explore the lab network and current Docker endpoint status.',selectors:['#topology']},
    investigation:{title:'Investigation',subtitle:'Examine packet evidence and investigation records.',landing:[['packets','Packet Explorer','Inspect individual packets and protocol details.','01'],['evidence','Evidence Library','Browse saved packet captures.','02'],['reports','Investigation Reports','Review and export analysis reports.','03']]},
    packets:{title:'Packet Explorer',parent:'investigation',subtitle:'Inspect individual packets and network protocols.',selectors:['#packet-explorer']},
    evidence:{title:'Evidence Library',parent:'investigation',subtitle:'Browse and manage your saved PCAP evidence.',selectors:['#captures']},
    reports:{title:'Investigation Reports',parent:'investigation',subtitle:'Review and export generated security reports.',selectors:['#reports']},
    detection:{title:'Detect & Respond',subtitle:'Review alerts, traffic analytics and incidents.',landing:[['analytics','Traffic Analytics','Explore activity extracted from PCAP files.','01'],['alerts','Alert Center','Review suspicious activity indicators.','02'],['incidents','Incident Response','Manage investigation cases and evidence.','03']]},
    analytics:{title:'Traffic Analytics',parent:'detection',subtitle:'Visualize recorded HTTP, DNS and TCP activity.',selectors:['#analytics']},
    alerts:{title:'Alert Center',parent:'detection',subtitle:'Review findings from your detection engines.',selectors:['#alert-center']},
    incidents:{title:'Incident Response',parent:'detection',subtitle:'Manage cases, evidence and analyst investigation notes.',selectors:['#incident-workspace']},
    about:{title:'About SENTINEL',subtitle:'Platform information, capabilities and project identity.',about:true},
    help:{title:'Help Centre',subtitle:'Guides, workflows and troubleshooting for SENTINEL NTA.',help:true}
  };

  // Remove a previous shell container if a stale cached script created one.
  root.querySelector('#sentinelPages')?.remove();
  const host = document.createElement('div');
  host.id = 'sentinelPages';
  root.insertBefore(host, root.firstChild);

  // Capture all original content nodes before moving any parent nodes.
  const selectors = new Set(Object.values(pages).flatMap(page => page.selectors || []));
  const elements = new Map();
  selectors.forEach(selector => {
    const element = root.querySelector(selector);
    if (element) elements.set(selector, element);
  });

  // The old welcome banner is replaced by a consistent page heading.
  root.querySelector('.welcome')?.remove();

  function header(id, page) {
    const element = document.createElement('header');
    element.className = 'app-page-header';
    element.innerHTML = `
      <div>
        <div class="app-breadcrumb">SENTINEL NTA <span>/</span>${page.parent ? esc(pages[page.parent].title)+' / ' : ''}<strong>${esc(page.title)}</strong></div>
        <h1>${esc(page.title)}</h1>
        <p>${esc(page.subtitle)}</p>
      </div>
      <div class="app-page-actions">
        ${page.parent ? `<button class="parent-link" data-route="${page.parent}">← ${esc(pages[page.parent].title)}</button>` : ''}
        <span class="workspace-tag">SENTINEL NTA</span>
        <button class="app-action-button" data-app-action="${id==='overview'?'run':'refresh'}">${id==='overview'?'▶ RUN ANALYSIS':'↻ REFRESH'}</button>
      </div>`;
    return element;
  }

  function landing(items) {
    const panel = document.createElement('div');
    panel.className = 'workspace-landing';
    panel.innerHTML = `
      <div class="landing-intro"><span class="landing-kicker">WORKSPACE NAVIGATION</span><h2>Choose a workspace</h2><p>Select a module to open its dedicated page.</p></div>
      <div class="landing-cards">${items.map(([route,title,description,number])=>`
        <button type="button" class="landing-card" data-route="${route}">
          <span class="landing-number">${number}</span><span class="landing-arrow">↗</span>
          <strong>${esc(title)}</strong><small>${esc(description)}</small><span class="landing-open">OPEN WORKSPACE →</span>
        </button>`).join('')}</div>`;
    return panel;
  }

  function aboutPage() {
    const panel = document.createElement('div');
    panel.className = 'about-grid';
    panel.innerHTML = `
      <div class="about-hero">
        <img class="about-hero-logo" src="/static/icons/sentinel-nta-logo.png?v=5" alt="SENTINEL NTA — Network Traffic Analyzer">
        <span class="workspace-tag">NETWORK SECURITY INVESTIGATION</span>
        <h2>Observe. Investigate. <span>Detect.</span></h2>
        <p>A local network traffic investigation platform for hands-on SOC analyst training. SENTINEL brings packet analysis, detection rules, evidence and case documentation into one workspace.</p>
        <div class="about-version">VERSION 1.0.0 · LOCAL INSTALLATION</div>
      </div>
      <div class="about-card"><h3>Platform Overview</h3><p>SENTINEL NTA analyzes saved packet captures, identifies suspicious connection patterns and organizes analyst investigations.</p><p>It combines Python detection engines, TShark, Docker lab infrastructure, evidence management and incident documentation.</p></div>
      <div class="about-card"><h3>Core Capabilities</h3><div class="about-feature">01 · HTTP and DNS traffic analysis</div><div class="about-feature">02 · TCP port-scan detection</div><div class="about-feature">03 · Connection anomaly detection</div><div class="about-feature">04 · DNS anomaly detection</div><div class="about-feature">05 · Packet Explorer and PCAP evidence</div><div class="about-feature">06 · Incident case management</div><div class="about-feature">07 · Investigation reports</div></div>
      <div class="about-card"><h3>Technology Stack</h3><p>Python · Flask · Wireshark · TShark · TCPDump · Docker · CoreDNS · HTML · CSS · JavaScript</p></div>
      <div class="about-card"><h3>Laboratory Architecture</h3><p><strong>soc-lab-net</strong></p><p>172.30.50.0/24</p><p>Client: 172.30.50.10 · Server: 172.30.50.20 · DNS: 172.30.50.53 · Scanner: 172.30.50.30 (on-demand)</p></div>
      <div class="about-card"><h3>Project Scope</h3><p>This version primarily performs offline PCAP analysis. Docker status is polled live, but topology lines are logical representations and are not live packet telemetry.</p><p>Detection rules are heuristics and require analyst validation.</p></div>`;
    return panel;
  }

  function helpPage() {
    const panel = document.createElement('div');
    panel.className = 'help-grid';
    panel.innerHTML = `
      <div class="help-card"><h3>Getting Started</h3><p>Start with the controlled lab, capture traffic, then analyze the saved PCAP files.</p><ul><li>Open Network Lab to check endpoint status.</li><li>Open Packet Explorer to select a capture and protocol filter.</li><li>Run all analysis from Overview.</li><li>Review detections and create an incident case.</li></ul><button class="help-action" data-route="overview">OPEN OVERVIEW →</button><button class="help-action" data-route="network">OPEN NETWORK LAB →</button></div>
      <div class="help-card"><h3>Packet Explorer</h3><p>Select a PCAP file, choose All, HTTP, DNS, TCP, TCP SYN or DNS NXDOMAIN, then click Inspect Packets. The viewer displays up to 250 matching packets per request.</p><button class="help-action" data-route="packets">OPEN PACKET EXPLORER →</button></div>
      <div class="help-card"><h3>Incident Workflow</h3><p>Create a case from a detection card or use the incident form. Attach a PCAP, record source and destination IPs, assign severity and add analyst notes. A closure summary is required to resolve or close a case.</p><button class="help-action" data-route="incidents">OPEN INCIDENT RESPONSE →</button></div>
      <div class="help-card"><h3>Analysis and Evidence</h3><p>Analysis reads existing PCAP files from the local captures directory. Reports are stored in the reports directory. Original captures are not modified by analysis.</p><button class="help-action" data-route="evidence">OPEN EVIDENCE LIBRARY →</button><button class="help-action" data-route="reports">VIEW REPORTS →</button></div>
      <div class="help-card"><h3>Local Application Controls</h3><p>Run these commands from the project directory in a terminal.</p><code class="help-command">./run-sentinel.sh</code><code class="help-command">./stop-sentinel.sh</code><code class="help-command">.venv/bin/python web/app.py</code></div>
      <div class="help-card"><h3>Troubleshooting</h3><ul><li>If the dashboard does not refresh, press Ctrl+Shift+R.</li><li>If TShark cannot read a PCAP, check the AppArmor staging workaround and file access.</li><li>If the topology shows offline endpoints, run <code>docker ps</code>.</li><li>If analysis fails, inspect <code>data/sentinel.log</code> or the Flask terminal output.</li></ul><button class="help-action" data-route="about">ABOUT SENTINEL →</button></div>`;
    return panel;
  }

  Object.entries(pages).forEach(([id,page]) => {
    const section = document.createElement('section');
    section.className = 'sentinel-page';
    section.id = 'page-' + id;
    section.dataset.view = id;
    section.appendChild(header(id,page));
    const body = document.createElement('div');
    body.className = 'sentinel-page-content';
    if (page.landing) body.appendChild(landing(page.landing));
    else if (page.about) body.appendChild(aboutPage());
    else if (page.help) body.appendChild(helpPage());
    else (page.selectors || []).forEach(selector => {
      const node = elements.get(selector);
      if (node) body.appendChild(node);
    });
    section.appendChild(body);
    host.appendChild(section);
  });

  // The existing global footer is retained as the application footer.
  let footer = root.querySelector('footer');
  if (!footer) { footer = document.createElement('footer'); root.appendChild(footer); }
  footer.className = 'app-footer';
  footer.innerHTML = '<span>SENTINEL NTA · NETWORK TRAFFIC ANALYSIS</span><span>LOCAL SOC WORKSPACE · VERSION 1.0.0</span>';

  // Replace legacy sidebar links with a single functional route tree.
  nav.innerHTML = `
    <a class="nav-item" href="#overview" data-route="overview"><span class="nav-icon">⌂</span><span>Overview</span></a>
    <div class="nav-group"><div class="nav-group-heading"><a href="#network" data-route="network">NETWORK OPERATIONS</a><button type="button" data-group-toggle aria-label="Toggle Network Operations">⌄</button></div><div class="nav-group-links"><a class="nav-item" href="#lab" data-route="lab"><span class="nav-icon">▦</span><span>Network Lab</span></a><a class="nav-item" href="#topology" data-route="topology"><span class="nav-icon">⌁</span><span>Topology</span></a></div></div>
    <div class="nav-group"><div class="nav-group-heading"><a href="#investigation" data-route="investigation">INVESTIGATION</a><button type="button" data-group-toggle aria-label="Toggle Investigation">⌄</button></div><div class="nav-group-links"><a class="nav-item" href="#packets" data-route="packets"><span class="nav-icon">⌕</span><span>Packet Explorer</span></a><a class="nav-item" href="#evidence" data-route="evidence"><span class="nav-icon">▤</span><span>Evidence Library</span></a><a class="nav-item" href="#reports" data-route="reports"><span class="nav-icon">▧</span><span>Reports</span></a></div></div>
    <div class="nav-group"><div class="nav-group-heading"><a href="#detection" data-route="detection">DETECT & RESPOND</a><button type="button" data-group-toggle aria-label="Toggle Detect and Respond">⌄</button></div><div class="nav-group-links"><a class="nav-item" href="#analytics" data-route="analytics"><span class="nav-icon">▥</span><span>Analytics</span></a><a class="nav-item" href="#alerts" data-route="alerts"><span class="nav-icon">◈</span><span>Alert Center</span></a><a class="nav-item" href="#incidents" data-route="incidents"><span class="nav-icon">◎</span><span>Incident Response</span></a></div></div>
    <div class="nav-group"><div class="nav-group-heading"><a href="#help" data-route="help">SUPPORT</a></div><div class="nav-group-links"><a class="nav-item" href="#help" data-route="help"><span class="nav-icon">?</span><span>Help Centre</span></a><a class="nav-item" href="#about" data-route="about"><span class="nav-icon">ⓘ</span><span>About SENTINEL</span></a></div></div>`;

  // Sidebar collapse control.
  let toggle = sidebar.querySelector('#sidebarToggle') || sidebar.querySelector('.sidebar-toggle');
  if (!toggle) {
    toggle = document.createElement('button');
    toggle.id = 'sidebarToggle';
    toggle.className = 'sidebar-toggle';
    sidebar.querySelector('.brand-lockup')?.insertAdjacentElement('afterend',toggle);
  }
  toggle.id = 'sidebarToggle';
  toggle.className = 'sidebar-toggle';
  toggle.type = 'button';
  toggle.innerHTML = '<span>☰</span><span class="toggle-label">Collapse menu</span>'; 
  toggle.onclick = () => {
    document.body.classList.toggle('sidebar-collapsed');
    localStorage.setItem('sentinel-sidebar',document.body.classList.contains('sidebar-collapsed')?'collapsed':'expanded');
  };
  if (localStorage.getItem('sentinel-sidebar') === 'collapsed') document.body.classList.add('sidebar-collapsed');

  // Mobile menu button.
  const topbar = document.querySelector('.topbar');
  if (topbar && !document.getElementById('mobileMenuToggle')) {
    const mobile = document.createElement('button');
    mobile.id = 'mobileMenuToggle';
    mobile.className = 'mobile-menu-button';
    mobile.type = 'button';
    mobile.textContent = '☰';
    mobile.setAttribute('aria-label','Open navigation');
    topbar.prepend(mobile);
    mobile.onclick = () => document.body.classList.toggle('mobile-nav-open');
  }

  function route(id, push=true) {
    if (!pages[id]) id = 'overview';
    document.querySelectorAll('.sentinel-page').forEach(page => {
      const active = page.dataset.view === id;
      page.classList.toggle('active',active);
      page.setAttribute('aria-hidden',String(!active));
    });
    nav.querySelectorAll('[data-route]').forEach(link => {
      link.classList.toggle('active',link.dataset.route === id);
      link.classList.remove('active-parent');
      link.setAttribute('aria-current',link.dataset.route === id?'page':'false');
    });
    if (pages[id].parent) {
      const parent = nav.querySelector(`[data-route="${pages[id].parent}"]`);
      parent?.classList.add('active-parent');
      parent?.closest('.nav-group')?.classList.remove('collapsed');
    }
    const crumb = document.querySelector('.breadcrumb strong');
    if (crumb) crumb.textContent = pages[id].title;
    root.scrollTop = 0;
    document.body.classList.remove('mobile-nav-open');
    document.title = `SENTINEL NTA | ${pages[id].title}`;
    window.sentinelCurrentPage = id;
    if (push) history.pushState({page:id},'',`#${id}`);
    if (id === 'packets') window.loadPacketRows?.();
    if (id === 'incidents') window.loadIncidents?.();
    if (id === 'topology' || id === 'lab') window.loadEnhancements?.();
  }

  // One delegated capture-phase handler avoids conflicts with older menu listeners.
  document.addEventListener('click',event => {
    const groupToggle = event.target.closest('[data-group-toggle]');
    if (groupToggle) {
      event.preventDefault(); event.stopImmediatePropagation();
      const group = groupToggle.closest('.nav-group');
      group.classList.toggle('collapsed');
      groupToggle.setAttribute('aria-expanded',String(!group.classList.contains('collapsed')));
      return;
    }
    const routeTarget = event.target.closest('[data-route]');
    if (routeTarget) {
      event.preventDefault(); event.stopImmediatePropagation();
      route(routeTarget.dataset.route);
      return;
    }
    const action = event.target.closest('[data-app-action]');
    if (action) {
      event.preventDefault(); event.stopImmediatePropagation();
      if (action.dataset.appAction === 'run') window.runAnalysis?.();
      else {
        window.loadDashboard?.(); window.loadEnhancements?.(); window.loadIncidents?.();
        if (window.sentinelCurrentPage === 'packets') window.loadPacketRows?.();
        window.sentinelToast?.('Workspace refreshed');
      }
    }
  },true);

  // Floating quick actions: run analysis, help, and scroll to top.
  const dock = document.createElement('div');
  dock.className = 'sentinel-floating-dock';
  dock.innerHTML = '<button type="button" data-float="run" title="Run analysis">▶<span>Run analysis</span></button><button type="button" data-float="help" title="Open help">? Help</button><button type="button" data-float="top" title="Back to top">↑</button>';
  document.body.appendChild(dock);
  dock.addEventListener('click',event => {
    const button = event.target.closest('[data-float]');
    if (!button) return;
    if (button.dataset.float === 'run') window.runAnalysis?.();
    else if (button.dataset.float === 'help') route('help');
    else root.scrollTo({top:0,behavior:'smooth'});
  });

  // Toast helper.
  const toast = document.createElement('div');
  toast.className = 'sentinel-toast';
  toast.setAttribute('role','status');
  document.body.appendChild(toast);
  let toastTimer;
  window.sentinelToast = message => {
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(()=>toast.classList.remove('visible'),2600);
  };

  // Real Docker status is fetched from the existing Flask enhancement API.
  async function refreshLabStatus() {
    try {
      const response = await fetch('/api/enhancements',{cache:'no-store'});
      if (!response.ok) throw new Error('API unavailable');
      const data = await response.json();
      const running = (data.hosts || []).filter(host=>host.status==='running').length;
      const total = (data.hosts || []).length;
      const badge = document.querySelector('.topbar .live-status');
      if (badge) {
        badge.innerHTML = `<span class="status-dot"></span> ${data.network_internal ? 'ISOLATED LAB' : 'LAB CHECK'} · ${running}/${total} ACTIVE`;
        badge.title = data.network_internal ? 'Docker network is configured as internal' : 'Docker network isolation was not verified';
      }
      const live = document.getElementById('overviewLiveStatus');
      if (live) live.textContent = `${running} of ${total} configured endpoints currently running`;
      const list = document.getElementById('overviewHostStatus');
      if (list) list.innerHTML = (data.hosts || []).map(host=>`
        <div class="overview-host"><span class="overview-host-dot ${host.status==='running'?'online':'offline'}"></span><strong>${esc(host.name)}</strong><small>${esc(host.ip)}</small><em>${esc(host.status.toUpperCase())}</em></div>
      `).join('');
      const network = document.getElementById('overviewNetworkState');
      if (network) network.textContent = data.network_internal ? 'INTERNAL DOCKER NETWORK' : 'NETWORK ISOLATION NOT VERIFIED';
      if (window.renderTopology && data.hosts) window.renderTopology(data);
    } catch (error) {
      const badge = document.querySelector('.topbar .live-status');
      if (badge) badge.innerHTML = '<span class="status-dot status-offline"></span> STATUS UNAVAILABLE';
      console.warn('SENTINEL lab status:',error);
    }
  }

  // Clean Overview: no redundant Lab Health section.
  // Keep metric cards interactive and preserve their navigation.
  const overview = host.querySelector(
    '[data-view="overview"] .sentinel-page-content'
  );

  if (overview) {
    const metricRoutes = [
      'evidence',
      'packets',
      'packets',
      'topology',
      'alerts'
    ];

    overview.querySelectorAll('.metric-card').forEach((card, index) => {
      const target = metricRoutes[index];
      if (!target) return;

      card.classList.add('metric-card-action');
      card.setAttribute('role', 'link');
      card.setAttribute('tabindex', '0');
      card.setAttribute('aria-label', `Open ${pages[target].title}`);
      card.dataset.route = target;

      card.addEventListener('click', () => route(target));

      card.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          route(target);
        }
      });
    });
  }

  // Contextual start screen with the real brand artwork.
  if (!sessionStorage.getItem('sentinel-start-screen-seen')) {
    const splash = document.createElement('div');
    splash.className = 'sentinel-splash';
    splash.innerHTML = `
      <div class="splash-grid"></div>
      <div class="splash-card">
        <img class="splash-logo" src="/static/icons/sentinel-nta-logo.png" alt="SENTINEL NTA — Network Traffic Analyzer">
        <div class="splash-kicker">NETWORK SECURITY INVESTIGATION PLATFORM</div>
        <h1>Observe. Investigate. Detect.</h1>
        <p>Your local SOC workspace for packet analysis, network detections and incident investigations.</p>
        <button class="splash-enter" type="button">OPEN SENTINEL NTA →</button>
        <div class="splash-foot">LOCAL LAB ENVIRONMENT · VERSION 1.0.0</div>
      </div>`;
    document.body.appendChild(splash);
    const leave = () => {
      if (splash.classList.contains('is-leaving')) return;
      sessionStorage.setItem('sentinel-start-screen-seen','1');
      splash.classList.add('is-leaving');
      setTimeout(()=>splash.remove(),500);
    };
    splash.querySelector('.splash-enter').addEventListener('click',leave);
    setTimeout(leave,3200);
  }

  // Keyboard shortcuts: Alt+1..8 switch workspaces; Alt+B toggles sidebar.
  document.addEventListener('keydown',event=>{
    if (!event.altKey) return;
    const map={'1':'overview','2':'network','3':'packets','4':'detection','5':'incidents','6':'reports','7':'about','8':'help'};
    if (map[event.key]) { event.preventDefault(); route(map[event.key]); }
    if (event.key.toLowerCase()==='b') { event.preventDefault(); document.body.classList.toggle('sidebar-collapsed'); }
  });

  window.sentinelNavigate = route;
  window.addEventListener('popstate',()=>route(location.hash.slice(1),false));
  const initial = location.hash.slice(1);
  route(pages[initial]?initial:'overview',false);
  refreshLabStatus();
  setInterval(refreshLabStatus,12000);
})();
