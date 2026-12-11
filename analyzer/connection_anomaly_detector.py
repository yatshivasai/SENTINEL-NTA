#!/usr/bin/env python3

"""
SOC Connection Anomaly Detection Engine v1.0

Detects:
- High destination-port fan-out
- Repeated refused TCP connections
- High TCP connection frequency
- Potential network scanning activity

Uses TShark and temporary PCAP staging
to accommodate Ubuntu AppArmor restrictions.
"""

import argparse
import csv
import io
import os
import shutil
import subprocess
import tempfile

from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parents[1]
CONFIG_DIR = Path("/tmp/soc-wireshark-config")

FIELDS = [
    "frame.time_epoch",
    "ip.src",
    "ip.dst",
    "tcp.srcport",
    "tcp.dstport",
    "tcp.flags.syn",
    "tcp.flags.ack",
    "tcp.flags.reset",
]


def extract_packets(pcap):

    CONFIG_DIR.mkdir(parents=True, exist_ok=True)

    env = os.environ.copy()
    env["WIRESHARK_CONFIG_DIR"] = str(CONFIG_DIR)

    with tempfile.TemporaryDirectory(
        prefix="soc-anomaly-"
    ) as temp:

        staged = Path(temp) / pcap.name
        shutil.copy2(pcap, staged)

        command = [
            "tshark",
            "-r", str(staged),
            "-Y", "tcp && ip",
            "-T", "fields",
            "-E", "header=y",
            "-E", "separator=,",
            "-E", "quote=d",
        ]

        for field in FIELDS:
            command.extend(["-e", field])

        result = subprocess.run(
            command,
            capture_output=True,
            text=True,
            env=env
        )

        if result.returncode:
            raise RuntimeError(result.stderr)

        return list(csv.DictReader(
            io.StringIO(result.stdout)
        ))


def enabled(row, field):
    return row.get(field, "").strip() in ("1", "True")


def analyze(rows, port_threshold, failure_threshold, rate_threshold):

    attempts = defaultdict(list)
    responses = defaultdict(list)

    for row in rows:

        src = row.get("ip.src", "")
        dst = row.get("ip.dst", "")
        sport = row.get("tcp.srcport", "")
        dport = row.get("tcp.dstport", "")

        if not all((src, dst, sport, dport)):
            continue

        key = (src, dst, sport, dport)

        syn = enabled(row, "tcp.flags.syn")
        ack = enabled(row, "tcp.flags.ack")
        rst = enabled(row, "tcp.flags.reset")

        if syn and not ack:

            attempts[(src, dst)].append({
                "key": key,
                "port": int(dport),
                "time": float(row["frame.time_epoch"])
            })

        elif syn and ack:

            reverse_key = (dst, src, dport, sport)
            responses[reverse_key].append("OPEN")

        elif rst:

            reverse_key = (dst, src, dport, sport)
            responses[reverse_key].append("REFUSED")

    results = []

    for (src, dst), connections in attempts.items():

        ports = sorted({
            item["port"] for item in connections
        })

        open_ports = []
        refused_ports = []
        unanswered_ports = []

        for item in connections:

            states = responses.get(item["key"], [])

            if "OPEN" in states:
                open_ports.append(item["port"])

            elif "REFUSED" in states:
                refused_ports.append(item["port"])

            else:
                unanswered_ports.append(item["port"])

        timestamps = [
            item["time"] for item in connections
        ]

        duration = (
            max(timestamps) - min(timestamps)
            if len(timestamps) > 1 else 0
        )

        rate = (
            len(connections) / duration
            if duration > 0 else 0
        )

        indicators = []

        if len(ports) >= port_threshold:
            indicators.append("HIGH_PORT_FANOUT")

        if len(refused_ports) >= failure_threshold:
            indicators.append("REPEATED_CONNECTION_REFUSALS")

        if rate >= rate_threshold:
            indicators.append("HIGH_CONNECTION_FREQUENCY")

        if len(indicators) >= 3:
            severity = "HIGH"
        elif len(indicators) == 2:
            severity = "MEDIUM"
        elif len(indicators) == 1:
            severity = "LOW"
        else:
            severity = "INFORMATIONAL"

        results.append({
            "source": src,
            "destination": dst,
            "attempts": len(connections),
            "unique_ports": len(ports),
            "ports": ports,
            "open": sorted(set(open_ports)),
            "refused": len(refused_ports),
            "unanswered": len(unanswered_ports),
            "duration": duration,
            "rate": rate,
            "indicators": indicators,
            "severity": severity
        })

    return results


def generate_report(results, output, pcap):

    lines = [
        "# SOC Suspicious Network Activity Report",
        "",
        f"Generated: {datetime.now(timezone.utc).isoformat()}",
        f"Capture: `{pcap.name}`",
        "",
        "## Detection Results",
        "",
        "| Source | Destination | Attempts | Unique ports | Refused | Rate/sec | Severity |",
        "|---|---|---:|---:|---:|---:|---|"
    ]

    for item in results:

        lines.append(
            f"| {item['source']} "
            f"| {item['destination']} "
            f"| {item['attempts']} "
            f"| {item['unique_ports']} "
            f"| {item['refused']} "
            f"| {item['rate']:.2f} "
            f"| {item['severity']} |"
        )

    lines.extend([
        "",
        "## Detection Indicators",
        ""
    ])

    for item in results:

        lines.extend([
            f"### {item['source']} → {item['destination']}",
            "",
            f"- Severity: **{item['severity']}**",
            f"- Total attempts: {item['attempts']}",
            f"- Unique destination ports: {item['unique_ports']}",
            f"- Open ports: {item['open']}",
            f"- Refused connections: {item['refused']}",
            f"- No response observed: {item['unanswered']}",
            f"- Connection frequency: {item['rate']:.2f}/sec",
            "",
            "Indicators:"
        ])

        if item["indicators"]:
            for indicator in item["indicators"]:
                lines.append(f"- `{indicator}`")
        else:
            lines.append("- No configured threshold exceeded.")

        lines.append("")

    lines.extend([
        "## Analyst Assessment",
        "",
        "Multiple network indicators can suggest reconnaissance "
        "or abnormal connection behavior.",
        "",
        "High port fan-out combined with repeated connection "
        "refusals and high connection frequency is consistent "
        "with port-scanning behavior.",
        "",
        "These are heuristic detections. They do not independently "
        "prove malicious intent.",
        "",
        "## Conclusion",
        "",
        "The captured traffic was analyzed using configurable "
        "connection-behavior detection rules.",
        ""
    ])

    output.parent.mkdir(parents=True, exist_ok=True)

    output.write_text(
        "\n".join(lines),
        encoding="utf-8"
    )


def main():

    parser = argparse.ArgumentParser(
        description="SOC Connection Anomaly Detector"
    )

    parser.add_argument(
        "--pcap",
        default="captures/03-port-scan.pcap"
    )

    parser.add_argument(
        "--port-threshold",
        type=int,
        default=25
    )

    parser.add_argument(
        "--failure-threshold",
        type=int,
        default=25
    )

    parser.add_argument(
        "--rate-threshold",
        type=float,
        default=20.0
    )

    parser.add_argument(
        "--report",
        default="reports/04-connection-anomalies.md"
    )

    args = parser.parse_args()

    if min(args.port_threshold, args.failure_threshold) < 1:
        parser.error("Count thresholds must be positive.")

    if args.rate_threshold <= 0:
        parser.error("Rate threshold must be positive.")

    pcap = Path(args.pcap)

    if not pcap.is_absolute():
        pcap = BASE_DIR / pcap

    output = Path(args.report)

    if not output.is_absolute():
        output = BASE_DIR / output

    if not pcap.is_file():
        parser.error(f"PCAP not found: {pcap}")

    results = analyze(
        extract_packets(pcap),
        args.port_threshold,
        args.failure_threshold,
        args.rate_threshold
    )

    generate_report(results, output, pcap)

    print("\n========== ANOMALY DETECTION ==========")

    for item in results:

        print(f"\n{item['source']} -> {item['destination']}")
        print("Attempts:", item["attempts"])
        print("Unique ports:", item["unique_ports"])
        print("Refused connections:", item["refused"])
        print("Rate:", round(item["rate"], 2), "/sec")
        print("Indicators:", item["indicators"])
        print("Severity:", item["severity"])

    print("\nReport:", output)


if __name__ == "__main__":
    main()
