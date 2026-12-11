#!/usr/bin/env python3

"""
SOC Network Traffic Analyzer v1.1

Features:
- Multiple PCAP analysis
- Packet counting
- HTTP request and response extraction
- HTTP status analysis
- DNS query and response extraction
- DNS resolution analysis
- Source and destination IP analysis
- Combined Markdown report

AppArmor workaround:
PCAP files are staged in /tmp and TShark uses a
temporary configuration directory.
"""

import argparse
import csv
import io
import os
import shutil
import subprocess
import tempfile

from collections import Counter
from datetime import datetime, timezone
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parents[1]
CONFIG_DIR = Path("/tmp/soc-wireshark-config")


def extract_fields(pcap, env, display_filter, fields):

    command = ["tshark", "-r", str(pcap)]

    if display_filter:
        command.extend(["-Y", display_filter])

    command.extend([
        "-T", "fields",
        "-E", "header=y",
        "-E", "separator=\t",
        "-E", "quote=d"
    ])

    for field in fields:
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
        io.StringIO(result.stdout),
        delimiter="\t",
        quotechar='"'
    ))


def value(row, key):
    return (row.get(key) or "").strip()


def analyze_capture(pcap, env):

    results = {}

    results["packets"] = extract_fields(
        pcap, env, None, ["frame.number"]
    )

    results["ip_packets"] = extract_fields(
        pcap, env, "ip", ["ip.src", "ip.dst"]
    )

    results["http_requests"] = extract_fields(
        pcap, env, "http.request",
        [
            "frame.number",
            "ip.src",
            "tcp.srcport",
            "ip.dst",
            "tcp.dstport",
            "http.request.method",
            "http.request.uri",
            "http.host"
        ]
    )

    results["http_responses"] = extract_fields(
        pcap, env, "http.response",
        [
            "frame.number",
            "ip.src",
            "ip.dst",
            "http.response.code",
            "http.response.phrase"
        ]
    )

    results["dns_queries"] = extract_fields(
        pcap, env, "dns.flags.response == 0",
        [
            "frame.number",
            "ip.src",
            "ip.dst",
            "dns.qry.name",
            "dns.qry.type"
        ]
    )

    results["dns_responses"] = extract_fields(
        pcap, env, "dns.flags.response == 1",
        [
            "frame.number",
            "ip.src",
            "ip.dst",
            "dns.qry.name",
            "dns.flags.rcode",
            "dns.a"
        ]
    )

    return results


def generate_report(captures, report_path):

    CONFIG_DIR.mkdir(parents=True, exist_ok=True)

    env = os.environ.copy()
    env["WIRESHARK_CONFIG_DIR"] = str(CONFIG_DIR)

    all_results = []

    with tempfile.TemporaryDirectory(
        prefix="soc-pcap-"
    ) as temp_dir:

        for index, pcap in enumerate(captures):

            staged = Path(temp_dir) / f"{index}_{pcap.name}"

            shutil.copy2(pcap, staged)

            print(f"[+] Analyzing: {pcap.name}")

            result = analyze_capture(staged, env)
            result["capture"] = pcap.name

            all_results.append(result)

    total_packets = sum(
        len(r["packets"]) for r in all_results
    )

    http_requests = [
        row for r in all_results
        for row in r["http_requests"]
    ]

    http_responses = [
        row for r in all_results
        for row in r["http_responses"]
    ]

    dns_queries = [
        row for r in all_results
        for row in r["dns_queries"]
    ]

    dns_responses = [
        row for r in all_results
        for row in r["dns_responses"]
    ]

    status_counts = Counter(
        value(row, "http.response.code")
        for row in http_responses
    )

    dns_rcodes = Counter(
        value(row, "dns.flags.rcode")
        for row in dns_responses
    )

    source_ips = Counter()
    destination_ips = Counter()

    for result in all_results:
        for row in result["ip_packets"]:
            src = value(row, "ip.src")
            dst = value(row, "ip.dst")

            if src:
                source_ips[src] += 1

            if dst:
                destination_ips[dst] += 1

    lines = [
        "# SOC Network Traffic Investigation Report",
        "",
        f"Generated: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')}",
        "",
        "## 1. Investigation Summary",
        "",
        f"- PCAP files analyzed: {len(captures)}",
        f"- Total packets: {total_packets}",
        f"- HTTP requests: {len(http_requests)}",
        f"- HTTP responses: {len(http_responses)}",
        f"- DNS queries: {len(dns_queries)}",
        f"- DNS responses: {len(dns_responses)}",
        "",
        "## 2. HTTP Analysis",
        "",
        "### HTTP status codes",
        "",
        "| Status code | Count |",
        "|---|---:|"
    ]

    for code, count in sorted(status_counts.items()):
        lines.append(f"| {code} | {count} |")

    lines.extend([
        "",
        "### HTTP requests",
        "",
        "| Capture | Frame | Source | Destination | Method | URI |",
        "|---|---:|---|---|---|---|"
    ])

    for result in all_results:
        for row in result["http_requests"]:
            lines.append(
                f"| {result['capture']} "
                f"| {value(row, 'frame.number')} "
                f"| {value(row, 'ip.src')}:{value(row, 'tcp.srcport')} "
                f"| {value(row, 'ip.dst')}:{value(row, 'tcp.dstport')} "
                f"| {value(row, 'http.request.method')} "
                f"| {value(row, 'http.request.uri')} |"
            )

    lines.extend([
        "",
        "### HTTP responses",
        "",
        "| Capture | Frame | Source | Destination | Status | Description |",
        "|---|---:|---|---|---:|---|"
    ])

    for result in all_results:
        for row in result["http_responses"]:
            lines.append(
                f"| {result['capture']} "
                f"| {value(row, 'frame.number')} "
                f"| {value(row, 'ip.src')} "
                f"| {value(row, 'ip.dst')} "
                f"| {value(row, 'http.response.code')} "
                f"| {value(row, 'http.response.phrase')} |"
            )

    lines.extend([
        "",
        "## 3. DNS Analysis",
        "",
        "### DNS queries",
        "",
        "| Capture | Frame | Source | DNS Server | Domain | Query Type |",
        "|---|---:|---|---|---|---|"
    ])

    for result in all_results:
        for row in result["dns_queries"]:
            lines.append(
                f"| {result['capture']} "
                f"| {value(row, 'frame.number')} "
                f"| {value(row, 'ip.src')} "
                f"| {value(row, 'ip.dst')} "
                f"| {value(row, 'dns.qry.name')} "
                f"| {value(row, 'dns.qry.type')} |"
            )

    lines.extend([
        "",
        "### DNS responses",
        "",
        "| Capture | Frame | Domain | RCODE | Resolved IP |",
        "|---|---:|---|---:|---|"
    ])

    for result in all_results:
        for row in result["dns_responses"]:
            lines.append(
                f"| {result['capture']} "
                f"| {value(row, 'frame.number')} "
                f"| {value(row, 'dns.qry.name')} "
                f"| {value(row, 'dns.flags.rcode')} "
                f"| {value(row, 'dns.a')} |"
            )

    lines.extend([
        "",
        "### DNS response code summary",
        "",
        "| RCODE | Count |",
        "|---|---:|"
    ])

    for code, count in sorted(dns_rcodes.items()):
        description = "NOERROR" if code == "0" else "Other/Error"
        lines.append(f"| {code} ({description}) | {count} |")

    lines.extend([
        "",
        "## 4. Network Endpoint Analysis",
        "",
        "### Source IP addresses",
        "",
        "| IP address | Packet count |",
        "|---|---:|"
    ])

    for ip, count in source_ips.most_common():
        lines.append(f"| {ip} | {count} |")

    lines.extend([
        "",
        "### Destination IP addresses",
        "",
        "| IP address | Packet count |",
        "|---|---:|"
    ])

    for ip, count in destination_ips.most_common():
        lines.append(f"| {ip} | {count} |")

    lines.extend([
        "",
        "## 5. Analyst Observations",
        "",
        "- HTTP communication was observed between lab endpoints.",
        "- HTTP response codes were extracted.",
        "- DNS queries and responses were successfully identified.",
        "- DNS response code 0 indicates successful DNS processing.",
        "- A 404 response indicates a missing resource, not necessarily an attack.",
        "- No malicious activity is established by these captures alone.",
        "",
        "## 6. Investigation Conclusion",
        "",
        "The analyzed PCAP files demonstrate controlled HTTP and DNS "
        "communication inside the isolated SOC Docker environment.",
        "The extracted evidence establishes a baseline for future "
        "network security investigations.",
        ""
    ])

    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text("\n".join(lines), encoding="utf-8")

    print("\n========== ANALYSIS COMPLETE ==========")
    print("PCAP files:", len(captures))
    print("Total packets:", total_packets)
    print("HTTP requests:", len(http_requests))
    print("HTTP responses:", len(http_responses))
    print("HTTP status codes:", dict(status_counts))
    print("DNS queries:", len(dns_queries))
    print("DNS responses:", len(dns_responses))
    print("DNS response codes:", dict(dns_rcodes))
    print("Report:", report_path)


def main():

    parser = argparse.ArgumentParser(
        description="SOC Network Traffic Analyzer v1.1"
    )

    parser.add_argument(
        "--pcap",
        nargs="+",
        help="One or more PCAP files"
    )

    parser.add_argument(
        "--report",
        default="reports/combined-network-analysis.md"
    )

    args = parser.parse_args()

    default_pcaps = [
        "captures/01-http-session.pcap",
        "captures/02-dns-investigation.pcap"
    ]

    selected = args.pcap or default_pcaps

    captures = []

    for item in selected:
        path = Path(item)

        if not path.is_absolute():
            path = BASE_DIR / path

        if not path.is_file():
            parser.error(f"PCAP not found: {path}")

        captures.append(path)

    report = Path(args.report)

    if not report.is_absolute():
        report = BASE_DIR / report

    generate_report(captures, report)


if __name__ == "__main__":
    main()
