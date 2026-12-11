/* SENTINEL NTA Help Centre — independent child page integrated with app-shell routing. */
(() => {
  const host = document.getElementById('sentinelPages');
  const nav = document.querySelector('.sidebar nav');
  if (!host || !nav || document.getElementById('page-help')) return;

  const guides = [
    {id:'getting-started',title:'Getting started',icon:'01',desc:'Understand the SENTINEL workspace and the investigation workflow.',body:'<p>Start from Overview to review saved analysis metrics. Open Network Lab to check your Docker endpoints, then use Packet Explorer to inspect saved PCAP evidence.</p><ol><li>Confirm the SOC lab containers are running.</li><li>Select a PCAP file in Packet Explorer.</li><li>Choose a protocol filter and inspect packet rows.</li><li>Review the Detection Center and create an incident when a finding needs investigation.</li></ol>'},
    {id:'network-lab',title:'Network Lab & Topology',icon:'02',desc:'Check isolated Docker endpoints and the logical lab map.',body:'<p>The lab uses the internal Docker bridge network <code>soc-lab-net</code> on <code>172.30.50.0/24</code>. The main endpoints include the client, HTTP server and DNS server. The scanner container is created on demand.</p><p>Endpoint status is read from Docker. Animated topology lines are illustrative logical links, not packet telemetry.</p><button data-go-page="lab" class="help-action">Open Network Lab →</button> <button data-go-page="topology" class="help-action">Open Topology →</button>'},
    {id:'packet-explorer',title:'Packet Explorer',icon:'03',desc:'Load a PCAP and filter HTTP, DNS, TCP, SYN or NXDOMAIN packets.',body:'<p>Choose a capture file and a protocol filter, then select <strong>Inspect Packets</strong>. Results show frame number, timestamp, protocol, source, destination, length and packet information.</p><p>The interface currently displays up to 250 matching packets per request. TShark performs the decoding against a staged copy of the selected capture.</p><button data-go-page="packets" class="help-action">Open Packet Explorer →</button>'},
    {id:'detections',title:'Detection Center',icon:'04',desc:'Review port-scan, connection and DNS anomaly indicators.',body:'<p>Detection findings are generated from saved PCAP captures using heuristic rules. A high severity or an alert label does not independently prove malicious intent. Review packet evidence and surrounding context before assigning a final classification.</p><button data-go-page="alerts" class="help-action">Open Alert Center →</button> <button data-go-page="analytics" class="help-action">Open Analytics →</button>'},
    {id:'incident-response',title:'Incident Response',icon:'05',desc:'Create cases, attach evidence, document findings and close investigations.',body:'<p>Create an incident from a detection or the Incident Workspace. Add source and destination addresses, attach a PCAP, assign an analyst, record notes and update the case status. A closure summary is required before marking a case Resolved or Closed.</p><button data-go-page="incidents" class="help-action">Open Incident Response →</button>'},
    {id:'evidence-reports',title:'Evidence & Reports',icon:'06',desc:'Find packet captures and export investigation reports.',body:'<p>Evidence Library lists locally stored PCAP files. Reports contain decoded traffic summaries and detection observations. Individual incident reports can be exported as Markdown from the incident detail view.</p><button data-go-page="evidence" class="help-action">Open Evidence Library →</button> <button data-go-page="reports" class="help-action">Open Reports →</button>'},
    {id:'troubleshooting',title:'Troubleshooting',icon:'07',desc:'Common local lab and packet-analysis issues.',body:'<p><strong>Packet file permission errors:</strong> Ubuntu AppArmor may restrict TShark access to home-directory paths. The analyzer stages PCAP files in a temporary directory and uses a temporary Wireshark configuration. Do not disable AppArmor to work around this restriction.</p><p><strong>Docker endpoint offline:</strong> Check <code>docker ps</code> and <code>docker network inspect soc-lab-net</code>.</p><p><strong>Dashboard changes not visible:</strong> Restart Flask and hard-refresh the browser with <code>Ctrl + Shift + R</code>.</p>'}
  ];

  const page = document.createElement('section');
  page.className = 'sentinel-page';
  page.id = 'page-help';
  page.dataset.view = 'help';
  page.innerHTML = `
    <header class="app-page-header">
      <div><div class="app-breadcrumb">SENTINEL NTA <span>/</span> SUPPORT <span>/</span> <strong>HELP CENTRE</strong></div><h1>Help Centre</h1><p>Guides and practical help for your network investigation workspace.</p></div>
      <div class="app-page-actions"><span class="workspace-tag">DOCUMENTATION</span></div>
    </header>
    <div class="sentinel-page-content">
      <div class="help-hero"><div class="help-hero-mark">?</div><div><span>SENTINEL NTA SUPPORT</span><h2>How can we help?</h2><p>Search the guides or choose a topic below.</p></div></div>
      <label class="help-search-wrap"><span>⌕</span><input id="helpSearch" type="search" placeholder="Search packet analysis, incidents, Docker, reports..."></label>
      <div class="help-grid" id="helpGrid"></div>
      <article class="help-article" id="helpArticle" hidden></article>
      <div class="help-status">This is local project documentation. It describes the current SENTINEL NTA workflow; it does not represent a remote support service.</div>
    </div>`;
  host.appendChild(page);

  // Put Help Centre in the Support section above Platform/About.
  let group = nav.querySelector('.support-group');
  if (!group) {
    group = document.createElement('div');
    group.className = 'nav-group support-group';
    group.innerHTML = '<div class="nav-group-heading"><span>SUPPORT</span><button type="button" aria-label="Toggle Support">⌄</button></div><div class="nav-group-links"></div>';
    const platform = nav.querySelector('.platform-group');
    nav.insertBefore(group, platform || null);
    group.querySelector('button').addEventListener('click', () => {
      group.classList.toggle('collapsed');
    });
  }
  if (!group.querySelector('a[href="#help"]')) {
    const link = document.createElement('a');
    link.className = 'nav-item';
    link.href = '#help';
    link.innerHTML = '<span class="nav-icon">?</span><span>Help Centre</span>';
    group.querySelector('.nav-group-links').appendChild(link);
  }

  const grid = page.querySelector('#helpGrid');
  const article = page.querySelector('#helpArticle');
  function renderCards(query='') {
    const q = query.toLowerCase();
    const list = guides.filter(g => (g.title+' '+g.desc+' '+g.body).toLowerCase().includes(q));
    grid.innerHTML = list.length ? list.map(g => `
      <section class="help-card"><div class="help-card-icon">${g.icon}</div><h3>${g.title}</h3><p>${g.desc}</p><button type="button" data-read-guide="${g.id}">Read guide →</button></section>
    `).join('') : '<div class="help-card"><h3>No matching guides</h3><p>Try another search term.</p></div>';
    article.hidden = true;
    grid.hidden = false;
  }
  function showGuide(id) {
    const g = guides.find(x => x.id === id);
    if (!g) return;
    grid.hidden = true;
    article.hidden = false;
    article.innerHTML = `<button type="button" class="help-back" data-help-back>← All guides</button><div class="eyebrow">HELP ARTICLE / ${g.icon}</div><h2>${g.title}</h2>${g.body}`;
  }
  function openHelp() {
    document.querySelectorAll('.sentinel-page').forEach(p => {
      p.classList.toggle('active', p === page);
      p.setAttribute('aria-hidden', String(p !== page));
    });
    nav.querySelectorAll('.nav-item').forEach(a => a.classList.remove('active','active-parent'));
    nav.querySelector('a[href="#help"]')?.classList.add('active');
    const crumb = document.querySelector('.breadcrumb strong');
    if (crumb) crumb.textContent = 'Help Centre';
    document.title = 'SENTINEL NTA | Help Centre';
    window.sentinelCurrentPage = 'help';
    history.replaceState(null, '', '#help');
    document.querySelector('.content')?.scrollTo({top:0,behavior:'smooth'});
    renderCards(document.getElementById('helpSearch')?.value || '');
  }

  document.addEventListener('click', event => {
    const helpLink = event.target.closest('a[href="#help"]');
    if (helpLink) {
      event.preventDefault();
      event.stopPropagation();
      openHelp();
      return;
    }
    const read = event.target.closest('[data-read-guide]');
    if (read) { showGuide(read.dataset.readGuide); return; }
    if (event.target.closest('[data-help-back]')) { renderCards(document.getElementById('helpSearch')?.value || ''); return; }
    const go = event.target.closest('[data-go-page]');
    if (go) { window.sentinelNavigate?.(go.dataset.goPage); }
  }, true);

  page.querySelector('#helpSearch').addEventListener('input', e => renderCards(e.target.value));
  renderCards();
  const originalNavigate = window.sentinelNavigate;
  if (typeof originalNavigate === 'function') {
    window.sentinelNavigate = id => id === 'help' ? openHelp() : originalNavigate(id);
  }
})();
