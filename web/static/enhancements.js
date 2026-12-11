const enhancementEscape = value =>
    String(value).replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[c]);

async function loadEnhancements() {
    try {
        const response = await fetch("/api/enhancements");
        if (!response.ok) throw new Error("API unavailable");

        const data = await response.json();

        renderTopology(data);
        renderTrafficCharts(data.metrics);
        renderAlertCenter(data.indicators);

        attachEvidenceDownloads();
        applyEvidenceSearch();

        const timestamp = new Date(data.updated);
        const isolation = data.network_internal
            ? "● INTERNAL NETWORK VERIFIED"
            : "⚠ INTERNAL NETWORK NOT VERIFIED";

        const isolationElement = document.getElementById(
            "networkIsolation"
        );

        if (isolationElement) {
            isolationElement.textContent =
                isolation + " · " + timestamp.toLocaleTimeString();
        }

    } catch (error) {
        console.error("SENTINEL enhancement error:", error);
    }
}


function renderTopology(data) {
    const container = document.getElementById("topologyNodes");
    if (!container) return;

    const hosts = data.hosts;

    container.innerHTML = hosts.map(host => {

        const running = host.status === "running";
        const stateClass = running ? "running" : "inactive";

        const label = host.status.toUpperCase();

        return `
            <div class="topology-node ${stateClass}">
                <div class="topology-node-icon">
                    ${enhancementEscape(host.icon)}
                </div>

                <div class="topology-node-name">
                    ${enhancementEscape(host.name)}
                </div>

                <div class="topology-node-ip">
                    ${enhancementEscape(host.ip)}
                </div>

                <div class="topology-node-role">
                    ${enhancementEscape(host.role)}
                </div>

                <span class="topology-state ${stateClass}">
                    ${enhancementEscape(label)}
                </span>
            </div>
        `;
    }).join("");
}


function renderBarChart(containerId, values) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const maximum = Math.max(
        1,
        ...values.map(item => item.value)
    );

    container.innerHTML = values.map(item => {

        const width = Math.max(
            0,
            Math.min(100, item.value / maximum * 100)
        );

        return `
            <div class="analytics-row">

                <div class="analytics-label">
                    <span>${enhancementEscape(item.label)}</span>
                    <strong>${Number(item.value).toLocaleString()}</strong>
                </div>

                <div class="analytics-track">
                    <div class="analytics-fill ${item.color}"
                         style="width:${width}%"></div>
                </div>

            </div>
        `;
    }).join("");
}


function renderTrafficCharts(m) {

    renderBarChart("protocolChart", [
        {
            label: "HTTP Requests",
            value: m.http_requests,
            color: "fill-cyan"
        },
        {
            label: "HTTP Responses",
            value: m.http_responses,
            color: "fill-blue"
        },
        {
            label: "DNS Queries",
            value: m.dns_queries,
            color: "fill-purple"
        },
        {
            label: "DNS Responses",
            value: m.dns_responses,
            color: "fill-green"
        }
    ]);

    renderBarChart("securityChart", [
        {
            label: "TCP Scan Attempts",
            value: m.scan_attempts,
            color: "fill-orange"
        },
        {
            label: "Unique Ports",
            value: m.unique_ports,
            color: "fill-cyan"
        },
        {
            label: "Refused Connections",
            value: m.refused,
            color: "fill-red"
        },
        {
            label: "DNS NXDOMAIN",
            value: m.nxdomain,
            color: "fill-purple"
        }
    ]);
}


function renderAlertCenter(indicators) {
    const container = document.getElementById("alertCards");
    if (!container) return;

    if (!indicators.length) {
        container.innerHTML = `
            <div class="empty-state">
                No saved detection indicators found.
                Run all analysis to refresh the reports.
            </div>
        `;
        return;
    }

    container.innerHTML = indicators.map(item => {

        const severity = item.severity.toLowerCase();

        return `
            <div class="alert-card ${severity}">

                <div class="alert-top">
                    <span class="severity-pill ${severity}">
                        ${enhancementEscape(item.severity)}
                    </span>
                    <span class="alert-mark">●</span>
                </div>

                <h3>${enhancementEscape(item.title)}</h3>

                <p>${enhancementEscape(item.description)}</p>

                <code>${enhancementEscape(item.rule)}</code>

            </div>
        `;
    }).join("");
}


function applyEvidenceSearch() {

    const captureSearch = document.getElementById("captureSearch");
    const reportSearch = document.getElementById("reportSearch");

    if (captureSearch) {

        const query = captureSearch.value.toLowerCase();

        document.querySelectorAll("#captureTable tr").forEach(row => {
            row.style.display =
                row.textContent.toLowerCase().includes(query)
                    ? ""
                    : "none";
        });
    }

    if (reportSearch) {

        const query = reportSearch.value.toLowerCase();

        document.querySelectorAll("#reportGrid .report-card").forEach(card => {
            card.style.display =
                card.textContent.toLowerCase().includes(query)
                    ? ""
                    : "none";
        });
    }
}


function attachEvidenceDownloads() {

    document.querySelectorAll(
        "#reportGrid .report-card"
    ).forEach(card => {

        if (card.querySelector(".download-button")) return;

        const viewButton = card.querySelector("[data-report]");
        if (!viewButton) return;

        const name = viewButton.dataset.report;

        const download = document.createElement("a");

        download.className = "download-button";
        download.href =
            "/api/report/download/" + encodeURIComponent(name);

        download.textContent = "↓";
        download.title = "Download Markdown report";
        download.setAttribute("aria-label", "Download report");

        card.appendChild(download);
    });
}


// Browser print dialog supports saving the displayed report as PDF.
function printReport() {

    const content = document.getElementById("modalContent");
    const title = document.getElementById("modalTitle");

    if (!content || !title) return;

    const popup = window.open("", "_blank");

    if (!popup) {
        alert("Allow pop-ups to export the report as PDF.");
        return;
    }

    const safeTitle = enhancementEscape(title.textContent);
    const safeContent = enhancementEscape(content.textContent);

    popup.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>${safeTitle}</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    color: #182334;
                    margin: 35px;
                }
                h1 {
                    font-size: 21px;
                    border-bottom: 2px solid #0891b2;
                    padding-bottom: 12px;
                }
                pre {
                    white-space: pre-wrap;
                    overflow-wrap: anywhere;
                    font-family: monospace;
                    font-size: 11px;
                    line-height: 1.65;
                }
                @page {
                    size: A4;
                    margin: 15mm;
                }
            </style>
        </head>
        <body>
            <h1>${safeTitle}</h1>
            <pre>${safeContent}</pre>
        </body>
        </html>
    `);

    popup.document.close();
    popup.focus();

    setTimeout(() => popup.print(), 300);
}


// Search boxes remain effective when the original dashboard
// refreshes its tables and report cards.
["captureTable", "reportGrid"].forEach(id => {

    const element = document.getElementById(id);
    if (!element) return;

    new MutationObserver(() => {
        attachEvidenceDownloads();
        applyEvidenceSearch();
    }).observe(element, {
        childList: true,
        subtree: true
    });
});


document.getElementById("captureSearch")?.addEventListener(
    "input",
    applyEvidenceSearch
);

document.getElementById("reportSearch")?.addEventListener(
    "input",
    applyEvidenceSearch
);


// Refresh additional information after the original analysis finishes.
if (typeof window.runAnalysis === "function") {

    const originalAnalysis = window.runAnalysis;

    window.runAnalysis = async function () {
        await originalAnalysis();
        await loadEnhancements();
    };
}


loadEnhancements();

setInterval(loadEnhancements, 15000);

/* ==========================================
   SENTINEL NTA — INTERACTIVE NAVIGATION
   ========================================== */

(() => {

    const initializeNavigation = () => {

        const sidebar = document.querySelector(".sidebar");
        const brand = sidebar?.querySelector(".brand");

        if (!sidebar || !brand || sidebar.querySelector(".sidebar-toggle")) {
            return;
        }

        const toggle = document.createElement("button");

        toggle.className = "sidebar-toggle";
        toggle.innerHTML = `
            <span class="toggle-icon">☰</span>
            <span class="toggle-label">Collapse navigation</span>
        `;

        toggle.type = "button";
        toggle.title = "Collapse or expand navigation";

        brand.insertAdjacentElement("afterend", toggle);

        const saved = localStorage.getItem("sentinel-sidebar");

        if (saved === "collapsed") {
            document.body.classList.add("sidebar-collapsed");
        }

        toggle.addEventListener("click", () => {

            document.body.classList.toggle("sidebar-collapsed");

            const collapsed = document.body.classList.contains(
                "sidebar-collapsed"
            );

            localStorage.setItem(
                "sentinel-sidebar",
                collapsed ? "collapsed" : "expanded"
            );

            toggle.title = collapsed
                ? "Expand navigation"
                : "Collapse navigation";

            toggle.querySelector(".toggle-label").textContent =
                collapsed
                    ? "Expand navigation"
                    : "Collapse navigation";
        });

        const links = document.querySelectorAll(
            ".sidebar nav .nav-item"
        );

        links.forEach(link => {

            const target = document.querySelector(
                link.getAttribute("href")
            );

            if (!target) return;

            const title = link.textContent.trim();

            link.title = title;

            link.addEventListener("click", event => {

                event.preventDefault();

                target.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });

                links.forEach(item =>
                    item.classList.remove("active")
                );

                link.classList.add("active");
            });

        });

        const targets = [...links]
            .map(link => document.querySelector(
                link.getAttribute("href")
            ))
            .filter(Boolean);

        if ("IntersectionObserver" in window) {

            const observer = new IntersectionObserver(entries => {

                entries.forEach(entry => {

                    if (!entry.isIntersecting) return;

                    links.forEach(link => {

                        const active =
                            link.getAttribute("href") ===
                            "#" + entry.target.id;

                        link.classList.toggle("active", active);
                    });

                });

            }, {
                threshold: 0.12,
                rootMargin: "-100px 0px -55% 0px"
            });

            targets.forEach(target => observer.observe(target));
        }
    };

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initializeNavigation
        );
    } else {
        initializeNavigation();
    }

})();


/* ============================================
   SENTINEL NTA 3.0 — INTERACTIVE NETWORK MAP
   ============================================ */

window.sentinelTopologyData = null;
window.sentinelSelectedHost = "SOC-CLIENT";

function renderTopology(data) {

    window.sentinelTopologyData = data;

    const container = document.getElementById("topologyNodes");
    if (!container) return;

    const hosts = data.hosts;

    const selected = hosts.find(
        host => host.name === window.sentinelSelectedHost
    ) || hosts[0];

    const positions = {
        "SOC-CLIENT": "node-client",
        "SOC-SERVER": "node-server",
        "SOC-DNS": "node-dns",
        "SOC-SCANNER": "node-scanner"
    };

    const nodes = hosts.map(host => {

        const running = host.status === "running";
        const state = running ? "running" : "inactive";
        const active = host.name === selected.name ? "selected" : "";

        return `
            <button
                type="button"
                class="map-node ${positions[host.name]} ${state} ${active}"
                data-node="${enhancementEscape(host.name)}"
                aria-label="Inspect ${enhancementEscape(host.name)}"
                aria-pressed="${host.name === selected.name}"
            >
                <span class="map-node-heading">
                    <span class="map-node-icon">
                        ${enhancementEscape(host.icon)}
                    </span>
                    <span class="map-node-state ${state}">
                        <i></i>
                        ${enhancementEscape(host.status.toUpperCase())}
                    </span>
                </span>

                <strong>${enhancementEscape(host.name)}</strong>

                <span class="map-node-ip">
                    ${enhancementEscape(host.ip)}
                </span>

                <span class="map-node-role">
                    ${enhancementEscape(host.role)}
                </span>
            </button>
        `;
    }).join("");

    container.innerHTML = `

        <div class="interactive-map">

            <svg class="map-connections"
                 viewBox="0 0 1000 500"
                 preserveAspectRatio="none"
                 aria-hidden="true">

                <defs>
                    <linearGradient id="mapFlow"
                        x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="#27e5ff"/>
                        <stop offset="100%" stop-color="#647bff"/>
                    </linearGradient>

                    <filter id="mapGlow">
                        <feGaussianBlur stdDeviation="4"
                            result="blur"/>
                        <feMerge>
                            <feMergeNode in="blur"/>
                            <feMergeNode in="SourceGraphic"/>
                        </feMerge>
                    </filter>

                    <marker id="mapArrow"
                        markerWidth="9"
                        markerHeight="9"
                        refX="6"
                        refY="3"
                        orient="auto">
                        <path d="M0,0 L0,6 L8,3 z"
                            fill="#27e5ff"/>
                    </marker>
                </defs>

                <!-- Logical endpoint-to-core connections -->

                <path d="M260 125 L430 225"
                    class="connection-path"/>

                <path d="M740 125 L570 225"
                    class="connection-path blue-flow"/>

                <path d="M260 375 L430 275"
                    class="connection-path orange-flow"/>

                <path d="M740 375 L570 275"
                    class="connection-path purple-flow"/>

                <!-- Animated network traffic -->

                <circle r="5" class="traffic-particle">
                    <animateMotion
                        dur="2.4s"
                        repeatCount="indefinite"
                        path="M260 125 L430 225"/>
                </circle>

                <circle r="5" class="traffic-particle blue-particle">
                    <animateMotion
                        dur="2.8s"
                        repeatCount="indefinite"
                        path="M740 125 L570 225"/>
                </circle>

                <circle r="5" class="traffic-particle purple-particle">
                    <animateMotion
                        dur="3s"
                        repeatCount="indefinite"
                        path="M740 375 L570 275"/>
                </circle>

                <!-- Central observation hub -->

                <circle cx="500" cy="250" r="76"
                    class="hub-outer"/>

                <circle cx="500" cy="250" r="55"
                    class="hub-inner"/>

                <circle cx="500" cy="250" r="40"
                    class="hub-center"/>

                <text x="500" y="245"
                    text-anchor="middle"
                    class="hub-letter">S</text>

                <text x="500" y="266"
                    text-anchor="middle"
                    class="hub-caption">SOC CORE</text>

            </svg>

            ${nodes}

        </div>

        <div class="topology-details" id="topologyDetails">

            <div class="detail-icon">
                ${enhancementEscape(selected.icon)}
            </div>

            <div class="detail-main">
                <span class="detail-label">SELECTED ENDPOINT</span>
                <strong>${enhancementEscape(selected.name)}</strong>
                <small>${enhancementEscape(selected.role)}</small>
            </div>

            <div class="detail-property">
                <span>IP ADDRESS</span>
                <strong>${enhancementEscape(selected.ip)}</strong>
            </div>

            <div class="detail-property">
                <span>CONTAINER STATUS</span>
                <strong class="${selected.status === "running"
                    ? "text-green" : "text-orange"}">
                    ${enhancementEscape(selected.status.toUpperCase())}
                </strong>
            </div>

        </div>
    `;

    container.querySelectorAll(".map-node").forEach(button => {

        button.addEventListener("click", () => {

            window.sentinelSelectedHost =
                button.dataset.node;

            renderTopology(window.sentinelTopologyData);
        });

    });
}

/* =========================================
   SENTINEL NTA — PACKET EXPLORER
   ========================================= */

async function loadPacketRows() {

    const capture = document.getElementById("packetCapture")?.value;
    const filter = document.getElementById("packetFilter")?.value || "all";

    const tbody = document.getElementById("packetTable");
    const summary = document.getElementById("packetSummary");
    const count = document.getElementById("packetCount");
    const button = document.getElementById("loadPackets");

    if (!capture || !tbody) return;

    button.disabled = true;
    button.textContent = "ANALYZING...";

    summary.textContent = "Extracting packet information...";
    tbody.innerHTML = `
        <tr><td colspan="7">Reading PCAP evidence...</td></tr>
    `;

    try {

        const params = new URLSearchParams({
            capture,
            filter,
            limit: "250"
        });

        const response = await fetch(
            "/api/packets?" + params.toString()
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Packet analysis failed.");
        }

        tbody.innerHTML = data.packets.map(packet => {

            const protocol = packet.protocol || "OTHER";
            const badge = protocol.toLowerCase().replace(
                /[^a-z0-9_-]/g,
                ""
            );

            const source = packet.source_port
                ? `${packet.source}:${packet.source_port}`
                : packet.source;

            const destination = packet.destination_port
                ? `${packet.destination}:${packet.destination_port}`
                : packet.destination;

            return `
                <tr class="packet-row">
                    <td>${enhancementEscape(packet.number)}</td>
                    <td>${Number(packet.time).toFixed(6)}s</td>
                    <td>
                        <span class="protocol-badge ${badge}">
                            ${enhancementEscape(protocol)}
                        </span>
                    </td>
                    <td class="packet-address">
                        ${enhancementEscape(source)}
                    </td>
                    <td class="packet-address">
                        ${enhancementEscape(destination)}
                    </td>
                    <td>${enhancementEscape(packet.length)} B</td>
                    <td class="packet-info">
                        ${enhancementEscape(packet.info)}
                    </td>
                </tr>
            `;
        }).join("");

        if (!data.packets.length) {
            tbody.innerHTML = `
                <tr><td colspan="7">No matching packets found.</td></tr>
            `;
        }

        summary.innerHTML = `
            <span class="packet-summary-dot"></span>
            <strong>${data.total.toLocaleString()}</strong>
            matching packets in
            <strong>${enhancementEscape(data.capture)}</strong>
            using the
            <strong>${enhancementEscape(data.filter.toUpperCase())}</strong>
            filter.
        `;

        count.textContent =
            `${data.displayed} displayed / ${data.total} matching`;

        if (data.truncated) {
            count.textContent += " · Showing first 250 packets";
        }

        tbody.querySelectorAll(".packet-row").forEach(row => {

            row.addEventListener("click", () => {

                tbody.querySelectorAll(".packet-row").forEach(
                    item => item.classList.remove("selected-packet")
                );

                row.classList.add("selected-packet");
            });

        });

    } catch (error) {

        summary.textContent = "Packet inspection failed.";

        tbody.innerHTML = `
            <tr><td colspan="7">
                ${enhancementEscape(error.message)}
            </td></tr>
        `;

    } finally {

        button.disabled = false;
        button.textContent = "INSPECT PACKETS";
    }
}


async function initializePacketExplorer() {

    try {

        const response = await fetch("/api/enhancements");
        if (!response.ok) throw new Error("Capture inventory unavailable.");

        const data = await response.json();

        const select = document.getElementById("packetCapture");

        if (!select) return;

        if (!data.captures.length) {
            select.innerHTML = '<option value="">No captures available</option>';
            return;
        }

        select.innerHTML = data.captures.map(file => `
            <option value="${enhancementEscape(file.name)}">
                ${enhancementEscape(file.name)}
            </option>
        `).join("");

        // Prefer the HTTP capture as the first demonstration.
        const preferred = data.captures.find(
            file => file.name === "01-http-session.pcap"
        );

        if (preferred) {
            select.value = preferred.name;
        }

        loadPacketRows();

    } catch (error) {
        console.error("Packet Explorer initialization:", error);
    }
}


document.getElementById("loadPackets")?.addEventListener(
    "click",
    loadPacketRows
);

document.getElementById("packetCapture")?.addEventListener(
    "change",
    loadPacketRows
);

document.getElementById("packetFilter")?.addEventListener(
    "change",
    loadPacketRows
);

initializePacketExplorer();


/* =========================================
   SENTINEL NTA — INCIDENT WORKSPACE
   ========================================= */

let sentinelIncidents = [];
let selectedIncidentId = null;


async function loadIncidents() {

    try {

        const response = await fetch("/api/incidents");

        if (!response.ok) {
            throw new Error("Incident API unavailable.");
        }

        const data = await response.json();

        sentinelIncidents = data.incidents || [];

        updateIncidentMetrics();
        renderIncidentQueue();

        const captureResponse = await fetch("/api/enhancements");

        if (captureResponse.ok) {

            const evidenceData = await captureResponse.json();

            const select = document.getElementById("incidentEvidence");

            if (select) {

                const current = select.value;

                select.innerHTML =
                    '<option value="">No attachment</option>' +
                    evidenceData.captures.map(file => `
                        <option value="${enhancementEscape(file.name)}">
                            ${enhancementEscape(file.name)}
                        </option>
                    `).join("");

                if (
                    [...select.options].some(
                        option => option.value === current
                    )
                ) {
                    select.value = current;
                }
            }
        }

        if (
            selectedIncidentId &&
            sentinelIncidents.some(
                item => item.id === selectedIncidentId
            )
        ) {
            renderIncidentDetails(
                selectedIncidentId
            );
        }

    } catch (error) {

        console.error("Incident loading error:", error);

        document.getElementById(
            "incidentQueue"
        ).innerHTML = `
            <div class="empty-state">
                ${enhancementEscape(error.message)}
            </div>
        `;
    }
}


function updateIncidentMetrics() {

    const total = sentinelIncidents.length;

    const open = sentinelIncidents.filter(item =>
        !["Resolved", "Closed"].includes(item.status)
    ).length;

    const critical = sentinelIncidents.filter(item =>
        ["Critical", "High"].includes(item.severity) &&
        !["Resolved", "Closed"].includes(item.status)
    ).length;

    const resolved = sentinelIncidents.filter(item =>
        ["Resolved", "Closed"].includes(item.status)
    ).length;

    document.getElementById("incidentTotal").textContent = total;
    document.getElementById("incidentOpen").textContent = open;
    document.getElementById("incidentCritical").textContent = critical;
    document.getElementById("incidentResolved").textContent = resolved;
}


function renderIncidentQueue() {

    const container = document.getElementById("incidentQueue");

    if (!container) return;

    const search = (
        document.getElementById("incidentSearch")?.value || ""
    ).toLowerCase();

    const filtered = sentinelIncidents.filter(item => {

        const searchable = [
            item.id,
            item.title,
            item.source_ip,
            item.destination_ip,
            item.status,
            item.severity
        ].join(" ").toLowerCase();

        return searchable.includes(search);
    });

    if (!filtered.length) {

        container.innerHTML = `
            <div class="empty-state">
                ${sentinelIncidents.length
                    ? "No matching incidents."
                    : "No incidents created yet. Open your first investigation."}
            </div>
        `;

        return;
    }

    container.innerHTML = filtered.map(item => {

        const severity = item.severity.toLowerCase();
        const selected = item.id === selectedIncidentId
            ? " selected"
            : "";

        return `
            <button
                type="button"
                class="incident-queue-card${selected}"
                data-incident="${enhancementEscape(item.id)}"
            >

                <div class="incident-queue-top">

                    <span class="incident-id">
                        ${enhancementEscape(item.id)}
                    </span>

                    <span class="incident-severity ${severity}">
                        ${enhancementEscape(item.severity)}
                    </span>

                </div>

                <strong>${enhancementEscape(item.title)}</strong>

                <div class="incident-queue-meta">
                    <span>${enhancementEscape(item.status)}</span>
                    <span>${enhancementEscape(item.source_ip || "Source unavailable")}</span>
                </div>

            </button>
        `;
    }).join("");

    container.querySelectorAll("[data-incident]").forEach(button => {

        button.addEventListener("click", () => {

            selectIncident(button.dataset.incident);

        });
    });
}


function selectIncident(id) {

    selectedIncidentId = id;

    renderIncidentQueue();
    renderIncidentDetails(id);
}


function renderIncidentDetails(id) {

    const item = sentinelIncidents.find(
        incident => incident.id === id
    );

    const container = document.getElementById("incidentDetails");

    if (!item || !container) return;

    const statuses = [
        "New",
        "In Progress",
        "Contained",
        "Resolved",
        "Closed"
    ];

    const severities = [
        "Low",
        "Medium",
        "High",
        "Critical"
    ];

    container.innerHTML = `

        <div class="incident-detail-header">

            <div>
                <div class="eyebrow">INVESTIGATION RECORD</div>
                <h3>${enhancementEscape(item.title)}</h3>
                <span class="incident-id">
                    ${enhancementEscape(item.id)}
                </span>
            </div>

            <span class="incident-severity ${item.severity.toLowerCase()}">
                ${enhancementEscape(item.severity)}
            </span>

        </div>

        <div class="incident-facts">

            <div>
                <span>SOURCE IP</span>
                <strong>${enhancementEscape(item.source_ip || "Not recorded")}</strong>
            </div>

            <div>
                <span>DESTINATION IP</span>
                <strong>${enhancementEscape(item.destination_ip || "Not recorded")}</strong>
            </div>

            <div>
                <span>CREATED</span>
                <strong>${enhancementEscape(item.created_at)}</strong>
            </div>

            <div>
                <span>EVIDENCE</span>
                <strong>${enhancementEscape(item.evidence || "Not attached")}</strong>
            </div>

        </div>

        <div class="incident-description">
            <span class="incident-label">INITIAL INCIDENT DESCRIPTION</span>
            <p>${enhancementEscape(item.description || "No description provided.")}</p>
        </div>

        <div class="incident-edit-grid">

            <div>
                <label class="incident-label" for="editIncidentStatus">
                    INCIDENT STATUS
                </label>

                <select id="editIncidentStatus" class="incident-input">
                    ${statuses.map(status => `
                        <option value="${status}"
                            ${item.status === status ? "selected" : ""}>
                            ${status}
                        </option>
                    `).join("")}
                </select>
            </div>

            <div>
                <label class="incident-label" for="editIncidentSeverity">
                    SEVERITY
                </label>

                <select id="editIncidentSeverity" class="incident-input">
                    ${severities.map(severity => `
                        <option value="${severity}"
                            ${item.severity === severity ? "selected" : ""}>
                            ${severity}
                        </option>
                    `).join("")}
                </select>
            </div>

            <div>
                <label class="incident-label" for="editIncidentAssignee">
                    ASSIGNED ANALYST
                </label>

                <input
                    id="editIncidentAssignee"
                    class="incident-input"
                    maxlength="80"
                    value="${enhancementEscape(item.assignee || "")}"
                    placeholder="Analyst name"
                >
            </div>

        </div>

        <label class="incident-label" for="editIncidentNotes">
            ANALYST INVESTIGATION NOTES
        </label>

        <textarea
            id="editIncidentNotes"
            class="incident-input incident-textarea"
            maxlength="10000"
            placeholder="Record observed evidence, investigation steps, findings and recommended actions..."
        >${enhancementEscape(item.analyst_notes || "")}</textarea>

        <div class="incident-save-row">

            <span class="incident-updated">
                Last updated: ${enhancementEscape(item.updated_at)}
            </span>

            <button
                type="button"
                class="create-incident-button"
                id="saveIncidentChanges"
            >
                SAVE INVESTIGATION →
            </button>

        </div>

        <div id="incidentUpdateStatus"
             class="incident-form-status"></div>
    `;

    document.getElementById(
        "saveIncidentChanges"
    ).addEventListener("click", () => {

        saveIncident(id);
    });
}


async function saveIncident(id) {

    const statusElement = document.getElementById(
        "incidentUpdateStatus"
    );

    const payload = {
        status: document.getElementById(
            "editIncidentStatus"
        ).value,

        severity: document.getElementById(
            "editIncidentSeverity"
        ).value,

        assignee: document.getElementById(
            "editIncidentAssignee"
        ).value,

        analyst_notes: document.getElementById(
            "editIncidentNotes"
        ).value
    };

    statusElement.textContent = "Saving investigation...";

    try {

        const response = await fetch(
            "/api/incidents/" + encodeURIComponent(id),
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Update failed.");
        }

        statusElement.textContent =
            "✓ Investigation updated successfully.";

        await loadIncidents();

    } catch (error) {

        statusElement.textContent = error.message;
    }
}


document.getElementById("incidentForm")?.addEventListener(
    "submit",
    async event => {

        event.preventDefault();

        const form = event.currentTarget;
        const status = document.getElementById(
            "incidentFormStatus"
        );

        const formData = new FormData(form);

        const payload = Object.fromEntries(
            formData.entries()
        );

        status.textContent = "Creating investigation...";

        try {

            const response = await fetch("/api/incidents", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Incident creation failed.");
            }

            form.reset();

            status.textContent =
                "✓ Case created: " + data.incident.id;

            await loadIncidents();

            selectIncident(data.incident.id);

        } catch (error) {

            status.textContent = error.message;
        }
    }
);


document.getElementById("incidentSearch")?.addEventListener(
    "input",
    renderIncidentQueue
);


// Start the incident workspace.
if (document.getElementById("incidentWorkspace") ||
    document.getElementById("incident-workspace")) {

    loadIncidents();
}


/* ==========================================
   SENTINEL NTA 5.0 — ALERT TO INCIDENT
   ========================================== */

const incidentFindingMap = {
    PORT_SCAN_DETECTED: {
        title: "Potential TCP Port Scanning",
        severity: "High",
        source_ip: "172.30.50.30",
        destination_ip: "172.30.50.20",
        evidence: "03-port-scan.pcap",
        description:
            "Detection identified TCP connection attempts across 1024 unique destination ports. " +
            "One open service was identified on TCP/80. " +
            "This was generated during an authorized SOC lab simulation."
    },

    HIGH_PORT_FANOUT: {
        title: "High TCP Destination-Port Fan-out",
        severity: "High",
        source_ip: "172.30.50.30",
        destination_ip: "172.30.50.20",
        evidence: "03-port-scan.pcap",
        description:
            "The connection detector observed 1024 unique destination ports " +
            "from one source endpoint."
    },

    REPEATED_CONNECTION_REFUSALS: {
        title: "Repeated TCP Connection Refusals",
        severity: "Medium",
        source_ip: "172.30.50.30",
        destination_ip: "172.30.50.20",
        evidence: "03-port-scan.pcap",
        description:
            "The captured scan produced 1023 refused TCP connection attempts."
    },

    HIGH_CONNECTION_FREQUENCY: {
        title: "High TCP Connection Frequency",
        severity: "High",
        source_ip: "172.30.50.30",
        destination_ip: "172.30.50.20",
        evidence: "03-port-scan.pcap",
        description:
            "The captured traffic contained a high-frequency sequence of TCP connection attempts."
    },

    REPEATED_NXDOMAIN: {
        title: "Repeated Failed DNS Resolution",
        severity: "Medium",
        source_ip: "172.30.50.10",
        destination_ip: "172.30.50.53",
        evidence: "05-dns-nxdomain.pcap",
        description:
            "Three NXDOMAIN responses were observed for ghost.soc.test " +
            "during the controlled DNS investigation."
    },

    LONG_DNS_QUERY_NAME: {
        title: "Unusually Long DNS Query Name",
        severity: "Medium",
        source_ip: "172.30.50.10",
        destination_ip: "172.30.50.53",
        evidence: "05-dns-nxdomain.pcap",
        description:
            "The DNS analyzer identified a 67-character query name " +
            "during the controlled investigation."
    }
};


async function createIncidentFromFinding(rule) {

    const finding = incidentFindingMap[rule];

    if (!finding) {
        alert("No incident template exists for this detection.");
        return;
    }

    const button = document.querySelector(
        `[data-create-incident="${rule}"]`
    );

    if (button) {
        button.disabled = true;
        button.textContent = "CREATING...";
    }

    try {

        const response = await fetch("/api/incidents", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(finding)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Incident creation failed.");
        }

        alert(
            "Investigation created successfully: " +
            data.incident.id
        );

        await loadIncidents();

        selectIncident(data.incident.id);

        document.getElementById(
            "incident-workspace"
        )?.scrollIntoView({
            behavior: "smooth"
        });

    } catch (error) {

        alert(error.message);

    } finally {

        if (button) {
            button.disabled = false;
            button.textContent = "CREATE CASE →";
        }
    }
}


renderAlertCenter = function(indicators) {

    const container = document.getElementById("alertCards");

    if (!container) return;

    if (!indicators.length) {
        container.innerHTML = `
            <div class="empty-state">
                No saved detections. Run analysis first.
            </div>
        `;
        return;
    }

    container.innerHTML = indicators.map(item => {

        const severity = item.severity.toLowerCase();
        const template = incidentFindingMap[item.rule];

        return `
            <div class="alert-card ${severity}">

                <div class="alert-top">
                    <span class="severity-pill ${severity}">
                        ${enhancementEscape(item.severity)}
                    </span>
                    <span class="alert-mark">●</span>
                </div>

                <h3>${enhancementEscape(item.title)}</h3>

                <p>${enhancementEscape(item.description)}</p>

                <code>${enhancementEscape(item.rule)}</code>

                ${
                    template
                    ? `
                        <button
                            class="create-case-from-alert"
                            data-create-incident="${enhancementEscape(item.rule)}">
                            CREATE CASE →
                        </button>
                    `
                    : ""
                }

            </div>
        `;
    }).join("");

    container.querySelectorAll("[data-create-incident]").forEach(button => {

        button.addEventListener("click", () => {

            createIncidentFromFinding(
                button.dataset.createIncident
            );

        });
    });
};


/* ==========================================
   TIMESTAMPED INCIDENT INVESTIGATION
   ========================================== */

renderIncidentDetails = function(id) {

    const item = sentinelIncidents.find(
        incident => incident.id === id
    );

    const container = document.getElementById("incidentDetails");

    if (!item || !container) return;

    const options = values => values.map(value => `
        <option value="${enhancementEscape(value)}"
            ${item.status === value || item.severity === value
                ? "selected"
                : ""}>
            ${enhancementEscape(value)}
        </option>
    `).join("");

    const activity = item.activity || [];

    container.innerHTML = `

        <div class="incident-detail-header">

            <div>
                <div class="eyebrow">INVESTIGATION RECORD</div>

                <h3>${enhancementEscape(item.title)}</h3>

                <span class="incident-id">
                    ${enhancementEscape(item.id)}
                </span>
            </div>

            <span class="incident-severity ${item.severity.toLowerCase()}">
                ${enhancementEscape(item.severity)}
            </span>

        </div>

        <div class="incident-facts">

            <div>
                <span>SOURCE IP</span>
                <strong>${enhancementEscape(item.source_ip || "Not recorded")}</strong>
            </div>

            <div>
                <span>DESTINATION IP</span>
                <strong>${enhancementEscape(item.destination_ip || "Not recorded")}</strong>
            </div>

            <div>
                <span>STATUS</span>
                <strong>${enhancementEscape(item.status)}</strong>
            </div>

            <div>
                <span>PCAP EVIDENCE</span>
                <strong>${enhancementEscape(item.evidence || "Not attached")}</strong>
            </div>

        </div>

        <div class="incident-description">

            <span class="incident-label">INITIAL DESCRIPTION</span>

            <p>${enhancementEscape(item.description || "No description recorded.")}</p>

            ${
                item.evidence
                ? `
                    <a class="evidence-download-link"
                       href="/api/capture/download/${encodeURIComponent(item.evidence)}">
                        ↓ DOWNLOAD ASSOCIATED PCAP
                    </a>
                `
                : ""
            }

        </div>

        <div class="incident-section-title timeline-heading">

            <span class="incident-section-icon">◷</span>

            <div>
                <h3>Investigation Timeline</h3>
                <p>Chronological record of case activity</p>
            </div>

        </div>

        <div class="incident-timeline">

            ${
                activity.length
                ? activity.map(entry => `
                    <div class="timeline-entry">

                        <span class="timeline-dot"></span>

                        <div class="timeline-content">

                            <strong>${enhancementEscape(entry.event)}</strong>

                            <p>${enhancementEscape(entry.details)}</p>

                            <small>
                                ${enhancementEscape(entry.timestamp)}
                            </small>

                        </div>
                    </div>
                `).join("")
                : '<div class="empty-state">No activity has been recorded.</div>'
            }

        </div>

        <div class="incident-edit-grid">

            <div>
                <label class="incident-label">STATUS</label>

                <select id="editIncidentStatus" class="incident-input">
                    ${options([
                        "New",
                        "In Progress",
                        "Contained",
                        "Resolved",
                        "Closed"
                    ])}
                </select>
            </div>

            <div>
                <label class="incident-label">SEVERITY</label>

                <select id="editIncidentSeverity" class="incident-input">
                    ${options([
                        "Low",
                        "Medium",
                        "High",
                        "Critical"
                    ])}
                </select>
            </div>

            <div>
                <label class="incident-label">ASSIGNED ANALYST</label>

                <input
                    id="editIncidentAssignee"
                    class="incident-input"
                    maxlength="80"
                    value="${enhancementEscape(item.assignee || "")}"
                    placeholder="Analyst name"
                >
            </div>

        </div>

        <label class="incident-label">ANALYST INVESTIGATION NOTES</label>

        <textarea
            id="editIncidentNotes"
            class="incident-input incident-textarea"
            maxlength="10000"
            placeholder="Record analysis, findings, evidence and recommended actions..."
        >${enhancementEscape(item.analyst_notes || "")}</textarea>


        <label class="incident-label">CLOSURE / RESOLUTION SUMMARY</label>

        <textarea
            id="editClosureSummary"
            class="incident-input incident-textarea"
            maxlength="5000"
            placeholder="Document containment actions, final findings and resolution..."
        >${enhancementEscape(item.closure_summary || "")}</textarea>

        <div class="incident-save-row">

            <span class="incident-updated">
                Updated: ${enhancementEscape(item.updated_at)}
            </span>

            <button
                id="saveIncidentChanges"
                class="create-incident-button">
                SAVE INVESTIGATION →
            </button>

        </div>

        <div class="incident-form-status"
             id="incidentUpdateStatus"></div>

        <a class="incident-export-button"
           href="/api/incidents/${encodeURIComponent(item.id)}/export">
            ↓ EXPORT INCIDENT INVESTIGATION REPORT
        </a>

    `;

    document.getElementById("saveIncidentChanges").addEventListener(
        "click",
        () => saveIncident(id)
    );
};


/* Save updated incident details */

saveIncident = async function(id) {

    const status = document.getElementById("editIncidentStatus").value;

    const closure = document.getElementById(
        "editClosureSummary"
    ).value;

    if (
        ["Resolved", "Closed"].includes(status) &&
        closure.trim().length < 10
    ) {
        document.getElementById(
            "incidentUpdateStatus"
        ).textContent =
            "Add a closure summary before resolving or closing this case.";

        return;
    }

    const payload = {
        status,
        severity: document.getElementById("editIncidentSeverity").value,
        assignee: document.getElementById("editIncidentAssignee").value,
        analyst_notes: document.getElementById("editIncidentNotes").value,
        closure_summary: closure
    };

    const feedback = document.getElementById(
        "incidentUpdateStatus"
    );

    feedback.textContent = "Saving investigation...";

    try {

        const response = await fetch(
            "/api/incidents/" + encodeURIComponent(id),
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Update failed.");
        }

        await loadIncidents();

        feedback.textContent =
            "✓ Investigation and activity timeline updated.";

    } catch (error) {

        feedback.textContent = error.message;
    }
};


/* Incident buttons added by alert rendering */


// Match the port-scan label generated by the backend.
incidentFindingMap["POTENTIAL PORT SCAN"] =
    incidentFindingMap["PORT_SCAN_DETECTED"];
