from pathlib import Path
from flask import Blueprint, jsonify, send_file, abort
import subprocess
import re
from datetime import datetime, timezone

enhancement_bp = Blueprint("enhancements", __name__)

ROOT = Path(__file__).resolve().parents[1]
REPORTS = ROOT / "reports"
CAPTURES = ROOT / "captures"


def read(name):
    path = REPORTS / name
    return path.read_text(errors="replace") if path.is_file() else ""


def number(content, pattern):
    match = re.search(pattern, content, re.I)
    return int(match.group(1)) if match else 0


def docker_status(name):
    try:
        result = subprocess.run(
            ["docker", "inspect", "-f", "{{.State.Status}}", name],
            capture_output=True,
            text=True,
            timeout=4
        )
        return result.stdout.strip() if result.returncode == 0 else "offline"
    except (OSError, subprocess.TimeoutExpired):
        return "unknown"


def network_status():
    try:
        result = subprocess.run(
            ["docker", "network", "inspect", "-f", "{{.Internal}}", "soc-lab-net"],
            capture_output=True,
            text=True,
            timeout=4
        )
        return result.stdout.strip().lower() == "true"
    except (OSError, subprocess.TimeoutExpired):
        return False


@enhancement_bp.get("/api/enhancements")
def enhancements():

    combined = read("combined-network-analysis.md")
    scan = read("03-port-scan-detection.md")
    connection = read("04-connection-anomalies.md")
    dns = read("05-dns-anomaly-investigation.md")

    hosts = [
        {
            "name": "SOC-CLIENT",
            "ip": "172.30.50.10",
            "role": "Traffic generator",
            "status": docker_status("soc-client"),
            "icon": "C"
        },
        {
            "name": "SOC-SERVER",
            "ip": "172.30.50.20",
            "role": "Nginx / HTTP",
            "status": docker_status("soc-server"),
            "icon": "W"
        },
        {
            "name": "SOC-DNS",
            "ip": "172.30.50.53",
            "role": "CoreDNS",
            "status": docker_status("soc-dns"),
            "icon": "D"
        },
        {
            "name": "SOC-SCANNER",
            "ip": "172.30.50.30",
            "role": "On-demand scanner",
            "status": "on-demand",
            "icon": "S"
        }
    ]

    metrics = {
        "total_packets": number(combined, r"Total packets:\s*(\d+)"),
        "http_requests": number(combined, r"HTTP requests:\s*(\d+)"),
        "http_responses": number(combined, r"HTTP responses:\s*(\d+)"),
        "dns_queries": number(combined, r"DNS queries:\s*(\d+)"),
        "dns_responses": number(combined, r"DNS responses:\s*(\d+)"),
        "nxdomain": number(dns, r"Total NXDOMAIN responses:\s*(\d+)"),
        "scan_attempts": number(connection, r"Total attempts:\s*(\d+)"),
        "unique_ports": number(scan, r"Unique destination ports:\s*(\d+)"),
        "refused": number(connection, r"Refused connections:\s*(\d+)")
    }

    indicators = []

    rules = [
        ("POTENTIAL PORT SCAN", scan, "HIGH",
         "Port scanning", "Multiple destination ports were contacted."),
        ("HIGH_PORT_FANOUT", connection, "HIGH",
         "High port fan-out", "One source contacted many destination ports."),
        ("REPEATED_CONNECTION_REFUSALS", connection, "MEDIUM",
         "Repeated connection refusals", "Multiple TCP connection attempts were refused."),
        ("HIGH_CONNECTION_FREQUENCY", connection, "HIGH",
         "High connection frequency", "Connection attempts occurred at a high rate."),
        ("REPEATED_NXDOMAIN", dns, "MEDIUM",
         "Repeated DNS failures", "Repeated requests received NXDOMAIN responses."),
        ("LONG_DNS_QUERY_NAME", dns, "MEDIUM",
         "Long DNS query name", "An unusually long DNS query name was observed.")
    ]

    for rule, content, severity, title, description in rules:
        if rule in content:
            indicators.append({
                "rule": rule,
                "severity": severity,
                "title": title,
                "description": description
            })

    captures = [
        {
            "name": p.name,
            "size": p.stat().st_size,
            "modified": datetime.fromtimestamp(
                p.stat().st_mtime, timezone.utc
            ).strftime("%d %b %Y %H:%M UTC")
        }
        for p in sorted(CAPTURES.glob("*.pcap"))
    ]

    reports = [
        {
            "name": p.name,
            "size": p.stat().st_size,
            "modified": datetime.fromtimestamp(
                p.stat().st_mtime, timezone.utc
            ).strftime("%d %b %Y %H:%M UTC")
        }
        for p in sorted(
            REPORTS.glob("*.md"),
            key=lambda item: item.stat().st_mtime,
            reverse=True
        )
    ]

    return jsonify({
        "metrics": metrics,
        "hosts": hosts,
        "indicators": indicators,
        "captures": captures,
        "reports": reports,
        "network_internal": network_status(),
        "updated": datetime.now(timezone.utc).isoformat()
    })


@enhancement_bp.get("/api/report/download/<name>")
def download_report(name):

    if Path(name).name != name or not name.endswith(".md"):
        abort(404)

    path = REPORTS / name

    if not path.is_file():
        abort(404)

    return send_file(
        path,
        as_attachment=True,
        download_name=name,
        mimetype="text/markdown"
    )


@enhancement_bp.get("/api/packets")
def packet_explorer():

    import csv
    import io
    import os
    import shutil
    import subprocess
    import tempfile

    from flask import request

    capture = request.args.get("capture", "")
    selected_filter = request.args.get("filter", "all")

    filters = {
        "all": None,
        "http": "http",
        "dns": "dns",
        "tcp": "tcp",
        "syn": "tcp.flags.syn == 1 && tcp.flags.ack == 0",
        "nxdomain": "dns.flags.response == 1 && dns.flags.rcode == 3"
    }

    if selected_filter not in filters:
        return jsonify({"error": "Invalid packet filter."}), 400

    if Path(capture).name != capture or not capture.endswith(".pcap"):
        return jsonify({"error": "Invalid capture filename."}), 400

    pcap = (CAPTURES / capture).resolve()

    if pcap.parent != CAPTURES.resolve() or not pcap.is_file():
        return jsonify({"error": "Capture not found."}), 404

    config_dir = Path("/tmp/soc-wireshark-config")
    config_dir.mkdir(parents=True, exist_ok=True)

    env = os.environ.copy()
    env["WIRESHARK_CONFIG_DIR"] = str(config_dir)

    fields = [
        "frame.number",
        "frame.time_relative",
        "frame.protocols",
        "ip.src",
        "ipv6.src",
        "tcp.srcport",
        "udp.srcport",
        "ip.dst",
        "ipv6.dst",
        "tcp.dstport",
        "udp.dstport",
        "frame.len",
        "tcp.flags",
        "http.request.method",
        "http.request.uri",
        "http.response.code",
        "http.response.phrase",
        "dns.qry.name",
        "dns.flags.rcode"
    ]

    try:

        with tempfile.TemporaryDirectory(prefix="sentinel-packets-") as temp:

            staged = Path(temp) / pcap.name
            shutil.copy2(pcap, staged)

            command = [
                "tshark",
                "-r", str(staged),
                "-T", "fields",
                "-E", "header=y",
                "-E", "separator=\t",
                "-E", "quote=d",
                "-c", "5000"
            ]

            if filters[selected_filter]:
                command.extend([
                    "-Y", filters[selected_filter]
                ])

            for field in fields:
                command.extend(["-e", field])

            result = subprocess.run(
                command,
                capture_output=True,
                text=True,
                env=env,
                timeout=45
            )

            if result.returncode != 0:
                return jsonify({
                    "error": result.stderr[-2000:]
                }), 500

            rows = csv.DictReader(
                io.StringIO(result.stdout),
                delimiter="\t"
            )

            packets = []

            for row in rows:

                stack = row.get("frame.protocols", "").lower().split(":")

                if "http" in stack:
                    protocol = "HTTP"
                    info = (
                        row.get("http.request.method", "")
                        + " "
                        + row.get("http.request.uri", "")
                    ).strip()

                    if not info:
                        code = row.get("http.response.code", "")
                        phrase = row.get("http.response.phrase", "")
                        info = f"HTTP response {code} {phrase}".strip()

                elif "dns" in stack:
                    protocol = "DNS"
                    domain = row.get("dns.qry.name", "")
                    rcode = row.get("dns.flags.rcode", "")
                    info = f"DNS {domain}".strip()

                    if rcode:
                        info += f" RCODE={rcode}"

                elif "tcp" in stack:
                    protocol = "TCP"
                    flags = row.get("tcp.flags", "")
                    info = f"TCP flags={flags}".strip()

                elif "udp" in stack:
                    protocol = "UDP"
                    info = "UDP datagram"

                elif "icmp" in stack:
                    protocol = "ICMP"
                    info = "ICMP packet"

                elif "arp" in stack:
                    protocol = "ARP"
                    info = "Address resolution"

                else:
                    protocol = stack[-1].upper() if stack else "OTHER"
                    info = protocol

                packets.append({
                    "number": row.get("frame.number", ""),
                    "time": row.get("frame.time_relative", ""),
                    "protocol": protocol,
                    "source": row.get("ip.src") or row.get("ipv6.src") or "",
                    "source_port": row.get("tcp.srcport") or row.get("udp.srcport") or "",
                    "destination": row.get("ip.dst") or row.get("ipv6.dst") or "",
                    "destination_port": row.get("tcp.dstport") or row.get("udp.dstport") or "",
                    "length": row.get("frame.len", ""),
                    "info": info
                })

        limit = min(
            max(request.args.get("limit", 150, type=int), 1),
            250
        )

        return jsonify({
            "capture": capture,
            "filter": selected_filter,
            "total": len(packets),
            "displayed": min(len(packets), limit),
            "truncated": len(packets) > limit,
            "packets": packets[:limit]
        })

    except subprocess.TimeoutExpired:
        return jsonify({
            "error": "Packet analysis timed out."
        }), 504

    except OSError as error:
        return jsonify({"error": str(error)}), 500


# ==========================================
# SENTINEL NTA — INCIDENT MANAGEMENT API
# ==========================================

import json
import threading
import uuid

DATA_DIR = ROOT / "data"
INCIDENTS_FILE = DATA_DIR / "incidents.json"
INCIDENT_LOCK = threading.RLock()

SEVERITIES = {"Critical", "High", "Medium", "Low"}
INCIDENT_STATUSES = {
    "New", "In Progress", "Contained", "Resolved", "Closed"
}


def load_incidents():
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    if not INCIDENTS_FILE.exists():
        return []

    try:
        data = json.loads(
            INCIDENTS_FILE.read_text(encoding="utf-8")
        )
        return data if isinstance(data, list) else []
    except json.JSONDecodeError as error:
        raise RuntimeError("Incident database contains invalid JSON.") from error


def save_incidents(incidents):
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    temporary = INCIDENTS_FILE.with_suffix(".tmp")

    temporary.write_text(
        json.dumps(incidents, indent=2),
        encoding="utf-8"
    )

    temporary.replace(INCIDENTS_FILE)


def incident_string(value, field, maximum):
    from flask import abort

    if not isinstance(value, str):
        abort(400, description=f"{field} must be text.")

    value = value.strip()

    if len(value) > maximum:
        abort(400, description=f"{field} is too long.")

    return value


@enhancement_bp.get("/api/incidents")
def get_incidents():
    with INCIDENT_LOCK:
        incidents = load_incidents()

    incidents.sort(
        key=lambda item: item.get("updated_at", ""),
        reverse=True
    )

    return jsonify({"incidents": incidents})


@enhancement_bp.post("/api/incidents")
def create_incident():

    from flask import request

    payload = request.get_json(silent=True)

    if not isinstance(payload, dict):
        return jsonify({"error": "JSON request body required."}), 400

    title = incident_string(payload.get("title", ""), "Title", 120)

    if len(title) < 4:
        return jsonify({"error": "Title must contain at least 4 characters."}), 400

    severity = payload.get("severity", "Medium")

    if severity not in SEVERITIES:
        return jsonify({"error": "Invalid severity."}), 400

    evidence = incident_string(
        payload.get("evidence", ""),
        "Evidence",
        120
    )

    if evidence:
        if Path(evidence).name != evidence:
            return jsonify({"error": "Invalid evidence filename."}), 400

        evidence_path = CAPTURES / evidence

        if not evidence_path.is_file():
            return jsonify({"error": "Selected PCAP does not exist."}), 404

    source_ip = incident_string(
        payload.get("source_ip", ""),
        "Source IP",
        64
    )

    destination_ip = incident_string(
        payload.get("destination_ip", ""),
        "Destination IP",
        64
    )

    description = incident_string(
        payload.get("description", ""),
        "Description",
        2000
    )

    now = datetime.now(timezone.utc).isoformat()

    incident = {
        "id": "INC-" + uuid.uuid4().hex[:8].upper(),
        "title": title,
        "severity": severity,
        "status": "New",
        "source_ip": source_ip,
        "destination_ip": destination_ip,
        "evidence": evidence,
        "description": description,
        "analyst_notes": "",
        "closure_summary": "",
        "assignee": "",
        "activity": [
            {
                "timestamp": now,
                "event": "Incident created",
                "details": "Investigation case opened."
            }
        ],
        "created_at": now,
        "updated_at": now
    }

    with INCIDENT_LOCK:
        incidents = load_incidents()
        incidents.append(incident)
        save_incidents(incidents)

    return jsonify({
        "success": True,
        "incident": incident
    }), 201


@enhancement_bp.patch("/api/incidents/<incident_id>")
def update_incident(incident_id):

    from flask import request

    payload = request.get_json(silent=True)

    if not isinstance(payload, dict):
        return jsonify({"error": "JSON request body required."}), 400

    allowed = {
        "status",
        "severity",
        "analyst_notes",
        "assignee",
        "closure_summary"
    }

    if not payload or not set(payload).issubset(allowed):
        return jsonify({"error": "Invalid incident update fields."}), 400

    with INCIDENT_LOCK:

        incidents = load_incidents()

        incident = next(
            (item for item in incidents if item["id"] == incident_id),
            None
        )

        if incident is None:
            return jsonify({"error": "Incident not found."}), 404

        if "status" in payload:
            if payload["status"] not in INCIDENT_STATUSES:
                return jsonify({"error": "Invalid status."}), 400

            incident["status"] = payload["status"]

        if "severity" in payload:
            if payload["severity"] not in SEVERITIES:
                return jsonify({"error": "Invalid severity."}), 400

            incident["severity"] = payload["severity"]

        if "analyst_notes" in payload:
            incident["analyst_notes"] = incident_string(
                payload["analyst_notes"],
                "Analyst notes",
                10000
            )

        if "assignee" in payload:
            incident["assignee"] = incident_string(
                payload["assignee"],
                "Assignee",
                80
            )

        if "closure_summary" in payload:
            incident["closure_summary"] = incident_string(
                payload["closure_summary"],
                "Closure summary",
                5000
            )

        if (
            incident["status"] in {"Resolved", "Closed"}
            and len(incident.get("closure_summary", "").strip()) < 10
        ):
            return jsonify({
                "error": "A closure summary of at least 10 characters is required."
            }), 400

        if (
            incident["status"] in {"Resolved", "Closed"}
            and len(incident.get("closure_summary", "").strip()) < 10
        ):
            return jsonify({
                "error": "A closure summary of at least 10 characters is required."
            }), 400

        now = datetime.now(timezone.utc).isoformat()

        activity_details = []

        for field in ("status", "severity", "assignee"):
            if field in payload:
                activity_details.append(
                    f"{field.replace('_', ' ').title()}: {incident[field] or 'Unassigned'}"
                )

        if "analyst_notes" in payload:
            activity_details.append("Analyst investigation notes updated.")

        if "closure_summary" in payload:
            activity_details.append("Closure summary updated.")

        incident.setdefault("activity", []).append({
            "timestamp": now,
            "event": "Investigation updated",
            "details": "; ".join(activity_details) or "Case updated."
        })

        incident["updated_at"] = now

        save_incidents(incidents)

    return jsonify({
        "success": True,
        "incident": incident
    })


# ==========================================
# SENTINEL NTA — INCIDENT REPORT EXPORT
# ==========================================

@enhancement_bp.get("/api/incidents/<incident_id>/export")
def export_incident(incident_id):

    from flask import send_file
    from datetime import datetime, timezone

    with INCIDENT_LOCK:
        incidents = load_incidents()

    incident = next(
        (item for item in incidents if item["id"] == incident_id),
        None
    )

    if incident is None:
        return jsonify({"error": "Incident not found."}), 404

    output_dir = REPORTS / "incidents"
    output_dir.mkdir(parents=True, exist_ok=True)

    path = output_dir / f"{incident_id}.md"

    lines = [
        "# SENTINEL NTA — Incident Investigation Report",
        "",
        f"**Incident ID:** {incident['id']}",
        f"**Title:** {incident['title']}",
        f"**Severity:** {incident['severity']}",
        f"**Status:** {incident['status']}",
        "",
        "## 1. Incident Information",
        "",
        f"- Created: {incident['created_at']}",
        f"- Last updated: {incident['updated_at']}",
        f"- Assigned analyst: {incident.get('assignee') or 'Unassigned'}",
        f"- Source IP: {incident.get('source_ip') or 'Not recorded'}",
        f"- Destination IP: {incident.get('destination_ip') or 'Not recorded'}",
        f"- PCAP evidence: {incident.get('evidence') or 'Not attached'}",
        "",
        "## 2. Initial Description",
        "",
        incident.get("description") or "No description provided.",
        "",
        "## 3. Analyst Investigation Notes",
        "",
        incident.get("analyst_notes") or "No analyst notes recorded.",
        "",
        "## 4. Closure Summary",
        "",
        incident.get("closure_summary") or "Case not yet formally closed.",
        "",
        "## 5. Investigation Activity Timeline",
        "",
        "| Timestamp | Event | Details |",
        "|---|---|---|"
    ]

    for event in incident.get("activity", []):

        timestamp = str(event.get("timestamp", "")).replace("|", "\\|")
        title = str(event.get("event", "")).replace("|", "\\|")
        details = str(event.get("details", "")).replace("|", "\\|")

        lines.append(
            f"| {timestamp} | {title} | {details} |"
        )

    lines.extend([
        "",
        "## 6. Analyst Conclusion",
        "",
        "This document records the investigation information "
        "entered into SENTINEL NTA.",
        "",
        "Detection evidence and analyst observations should be "
        "reviewed before treating the incident as confirmed malicious activity.",
        "",
        f"Report generated: {datetime.now(timezone.utc).isoformat()}",
        ""
    ])

    path.write_text("\n".join(lines), encoding="utf-8")

    return send_file(
        path,
        as_attachment=True,
        download_name=f"{incident_id}-investigation.md",
        mimetype="text/markdown"
    )


@enhancement_bp.get("/api/capture/download/<name>")
def download_capture(name):

    from flask import send_file

    if Path(name).name != name or not name.endswith(".pcap"):
        abort(404)

    path = (CAPTURES / name).resolve()

    if path.parent != CAPTURES.resolve() or not path.is_file():
        abort(404)

    return send_file(
        path,
        as_attachment=True,
        download_name=name,
        mimetype="application/vnd.tcpdump.pcap"
    )
