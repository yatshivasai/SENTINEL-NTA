from flask import Flask, render_template, jsonify, abort
from pathlib import Path
import subprocess
import sys
import threading
import re
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parents[1]
REPORTS = ROOT / "reports"
CAPTURES = ROOT / "captures"
TOOLKIT = ROOT / "analyzer" / "soc_toolkit.py"

app = Flask(__name__)

from enhancements import enhancement_bp
app.register_blueprint(enhancement_bp)

run_lock = threading.Lock()

run_state = {
    "running": False,
    "success": None,
    "last_run": None,
    "output": "No analysis executed during this session."
}


def read_report(name):
    path = REPORTS / name
    return path.read_text(errors="replace") if path.is_file() else ""


def extract_number(content, pattern):
    match = re.search(pattern, content, re.IGNORECASE)
    return int(match.group(1)) if match else 0


@app.route("/")
def dashboard():
    return render_template("dashboard.html")


@app.route("/api/status")
def status():

    combined = read_report("combined-network-analysis.md")
    scan = read_report("03-port-scan-detection.md")
    connection = read_report("04-connection-anomalies.md")
    dns = read_report("05-dns-anomaly-investigation.md")

    reports = sorted(
        REPORTS.glob("*.md"),
        key=lambda p: p.stat().st_mtime,
        reverse=True
    )

    captures = sorted(
        CAPTURES.glob("*.pcap"),
        key=lambda p: p.stat().st_mtime,
        reverse=True
    )

    indicator_names = [
        "HIGH_PORT_FANOUT",
        "REPEATED_CONNECTION_REFUSALS",
        "HIGH_CONNECTION_FREQUENCY",
        "REPEATED_NXDOMAIN",
        "LONG_DNS_QUERY_NAME"
    ]

    all_reports = "\n".join([
        scan, connection, dns
    ])

    detected_rules = [
        name for name in indicator_names
        if name in all_reports
    ]

    if "POTENTIAL PORT SCAN" in scan:
        detected_rules.append("PORT_SCAN_DETECTED")

    scan_ports = extract_number(
        scan,
        r"Unique destination ports:\s*(\d+)"
    )

    capture_data = [
        {
            "name": p.name,
            "size": p.stat().st_size,
            "modified": datetime.fromtimestamp(
                p.stat().st_mtime,
                timezone.utc
            ).strftime("%d %b %Y %H:%M UTC")
        }
        for p in captures
    ]

    report_data = [
        {
            "name": p.name,
            "size": p.stat().st_size,
            "modified": datetime.fromtimestamp(
                p.stat().st_mtime,
                timezone.utc
            ).strftime("%d %b %Y %H:%M UTC")
        }
        for p in reports
    ]

    return jsonify({
        "metrics": {
            "pcaps": len(captures),
            "http": extract_number(
                combined, r"HTTP requests:\s*(\d+)"
            ),
            "dns": extract_number(
                combined, r"DNS queries:\s*(\d+)"
            ),
            "scan_ports": scan_ports,
            "detections": len(detected_rules)
        },
        "indicators": detected_rules,
        "captures": capture_data,
        "reports": report_data,
        "run": run_state
    })


@app.route("/api/run", methods=["POST"])
def run_analysis():

    if not run_lock.acquire(blocking=False):
        return jsonify({
            "success": False,
            "error": "Analysis is already running."
        }), 409

    run_state["running"] = True

    try:

        if not TOOLKIT.is_file():
            raise FileNotFoundError(
                "SOC toolkit was not found."
            )

        result = subprocess.run(
            [sys.executable, str(TOOLKIT)],
            cwd=ROOT,
            capture_output=True,
            text=True,
            timeout=300
        )

        output = result.stdout + "\n" + result.stderr

        run_state.update({
            "running": False,
            "success": result.returncode == 0,
            "last_run": datetime.now(
                timezone.utc
            ).strftime("%d %b %Y %H:%M UTC"),
            "output": output[-12000:]
        })

        return jsonify({
            "success": result.returncode == 0,
            "output": run_state["output"]
        }), 200 if result.returncode == 0 else 500

    except Exception as error:

        run_state.update({
            "running": False,
            "success": False,
            "output": str(error)
        })

        return jsonify({
            "success": False,
            "error": str(error)
        }), 500

    finally:
        run_lock.release()


@app.route("/api/report/<name>")
def view_report(name):

    path = (REPORTS / name).resolve()

    if path.parent != REPORTS.resolve():
        abort(404)

    if not path.is_file() or path.suffix != ".md":
        abort(404)

    return path.read_text(encoding="utf-8")


if __name__ == "__main__":

    print("=" * 50)
    print(" SENTINEL NTA | NETWORK SECURITY")
    print("=" * 50)
    print("Local address: http://127.0.0.1:5055")
    print("Press CTRL+C to stop.")

    app.run(
        host="127.0.0.1",
        port=5055,
        debug=False,
        threaded=True
    )
