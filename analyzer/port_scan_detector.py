#!/usr/bin/env python3

"""
SOC Port Scan Detection Engine v1.0

Analyzes TCP connection attempts from PCAP files.
Detects potential port scanning using unique destination
port counts and classifies observed TCP responses.

TShark runs against a temporary PCAP copy to accommodate
the current Ubuntu AppArmor restrictions.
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
    "frame.number",
    "frame.time_epoch",
    "ip.src",
    "ip.dst",
    "tcp.srcport",
    "tcp.dstport",
    "tcp.flags.syn",
    "tcp.flags.ack",
    "tcp.flags.reset",
]


def flag(row, name):
    return row.get(name, "").strip() in ("1", "True")


def extract_packets(pcap):

    CONFIG_DIR.mkdir(parents=True, exist_ok=True)

    env = os.environ.copy()
    env["WIRESHARK_CONFIG_DIR"] = str(CONFIG_DIR)

    with tempfile.TemporaryDirectory(prefix="soc-scan-") as temp:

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

        if result.returncode != 0:
            raise RuntimeError(result.stderr)

        return list(csv.DictReader(
            io.StringIO(result.stdout)
        ))


def detect_scans(rows, threshold):

    attempts = {}
    replies = defaultdict(list)
    groups = defaultdict(list)

    for row in rows:

        src = row.get("ip.src", "")
        dst = row.get("ip.dst", "")
        sport = row.get("tcp.srcport", "")
        dport = row.get("tcp.dstport", "")

        if not all((src, dst, sport, dport)):
            continue

        packet_key = (src, dst, sport, dport)

        syn = flag(row, "tcp.flags.syn")
        ack = flag(row, "tcp.flags.ack")
        rst = flag(row, "tcp.flags.reset")

        # Initial TCP connection attempt
        if syn and not ack:

            attempts[packet_key] = row

        # Record TCP replies for matching connection attempts
        if syn and ack:
            replies[packet_key].append("OPEN")

        elif rst:
            replies[packet_key].append("CLOSED")

    for key, row in attempts.items():

        src, dst, sport, dport = key

        groups[(src, dst)].append(row)

    detections = []

    for (src, dst), group in groups.items():

        unique_ports = sorted({
            int(row["tcp.dstport"])
            for row in group
        })

        outcomes = {
            "OPEN": [],
            "CLOSED": [],
            "NO_RESPONSE": []
        }

        for row in group:

            sport = row["tcp.srcport"]
            dport = row["tcp.dstport"]

            reverse_key = (
                dst, src, dport, sport
            )

            states = replies.get(reverse_key, [])

            if "OPEN" in states:
                outcomes["OPEN"].append(int(dport))

            elif "CLOSED" in states:
                outcomes["CLOSED"].append(int(dport))

            else:
                outcomes["NO_RESPONSE"].append(int(dport))

        timestamps = [
            float(row["frame.time_epoch"])
            for row in group
            if row.get("frame.time_epoch")
        ]

        duration = (
            max(timestamps) - min(timestamps)
            if len(timestamps) >= 2 else 0
        )

        detected = len(unique_ports) >= threshold

        detections.append({
            "source": src,
            "destination": dst,
            "attempts": len(group),
            "unique_ports": unique_ports,
            "duration": duration,
            "detected": detected,
            "outcomes": outcomes,
        })

    return detections


def generate_report(pcap, output, threshold):

    rows = extract_packets(pcap)

    detections = detect_scans(rows, threshold)

    now = datetime.now(timezone.utc).strftime(
        "%Y-%m-%d %H:%M:%S UTC"
    )

    lines = [
        "# SOC Port Scan Investigation Report",
        "",
        f"Generated: {now}",
        f"Capture: `{pcap.name}`",
        "",
        "## 1. Capture Summary",
        "",
        f"- TCP packets analyzed: {len(rows)}",
        f"- Detection threshold: {threshold} unique ports",
        f"- Endpoint pairs analyzed: {len(detections)}",
        "",
        "## 2. Detection Results",
        "",
        "| Source IP | Destination IP | SYN attempts | Unique ports | Duration (sec) | Result |",
        "|---|---|---:|---:|---:|---|"
    ]

    for item in detections:

        status = (
            "POTENTIAL PORT SCAN"
            if item["detected"]
            else "Below threshold"
        )

        lines.append(
            f"| {item['source']} "
            f"| {item['destination']} "
            f"| {item['attempts']} "
            f"| {len(item['unique_ports'])} "
            f"| {item['duration']:.3f} "
            f"| {status} |"
        )

    lines.extend([
        "",
        "## 3. TCP Port Outcomes",
        ""
    ])

    for item in detections:

        lines.extend([
            f"### {item['source']} → {item['destination']}",
            "",
            f"- Unique destination ports: {len(item['unique_ports'])}",
            f"- Attempted port range: "
            f"{min(item['unique_ports']) if item['unique_ports'] else 'N/A'}–"
            f"{max(item['unique_ports']) if item['unique_ports'] else 'N/A'}",
            f"- Open ports: {item['outcomes']['OPEN']}",
            f"- Closed ports: {len(item['outcomes']['CLOSED'])}",
            f"- No response observed: {len(item['outcomes']['NO_RESPONSE'])}",
            ""
        ])

    lines.extend([
        "## 4. Analyst Observations",
        ""
    ])

    detected_items = [
        item for item in detections if item["detected"]
    ]

    if detected_items:

        for item in detected_items:

            lines.append(
                f"- Potential scanning activity from "
                f"`{item['source']}` against `{item['destination']}`."
            )

            lines.append(
                f"- {len(item['unique_ports'])} unique destination "
                f"ports were contacted."
            )

            if item["outcomes"]["OPEN"]:
                lines.append(
                    f"- Open ports observed: "
                    f"{item['outcomes']['OPEN']}."
                )

    else:
        lines.append(
            "- No endpoint pair exceeded the configured detection threshold."
        )

    lines.extend([
        "",
        "## 5. Detection Logic",
        "",
        f"The engine flags an endpoint pair when it sends initial "
        f"TCP SYN requests to at least {threshold} unique destination ports.",
        "",
        "This is a configurable heuristic, not definitive proof of malicious activity.",
        "",
        "## 6. Conclusion",
        "",
        "The PCAP was analyzed for TCP connection attempts, unique "
        "destination ports and corresponding TCP responses.",
        "",
        "Analyst review is required before classifying an event as malicious.",
        ""
    ])

    output.parent.mkdir(parents=True, exist_ok=True)

    output.write_text(
        "\n".join(lines),
        encoding="utf-8"
    )

    print("\n========== PORT SCAN ANALYSIS ==========")

    for item in detections:

        print(
            f"{item['source']} -> {item['destination']}"
        )

        print("SYN attempts:", item["attempts"])
        print("Unique ports:", len(item["unique_ports"]))
        print("Open ports:", item["outcomes"]["OPEN"])
        print("Closed ports:", len(item["outcomes"]["CLOSED"]))

        print(
            "Detection:",
            "POTENTIAL PORT SCAN"
            if item["detected"] else "Below threshold"
        )

    print("\nReport generated:", output)


def main():

    parser = argparse.ArgumentParser(
        description="SOC Port Scan Detection Engine"
    )

    parser.add_argument(
        "--pcap",
        default="captures/03-port-scan.pcap"
    )

    parser.add_argument(
        "--threshold",
        type=int,
        default=25
    )

    parser.add_argument(
        "--report",
        default="reports/03-port-scan-detection.md"
    )

    args = parser.parse_args()

    if args.threshold < 1:
        parser.error("Threshold must be positive.")

    pcap = Path(args.pcap)

    if not pcap.is_absolute():
        pcap = BASE_DIR / pcap

    report = Path(args.report)

    if not report.is_absolute():
        report = BASE_DIR / report

    if not pcap.is_file():
        parser.error(f"PCAP file not found: {pcap}")

    try:
        generate_report(
            pcap,
            report,
            args.threshold
        )

    except (RuntimeError, OSError) as error:
        parser.exit(1, f"\n[ERROR] {error}\n")


if __name__ == "__main__":
    main()
