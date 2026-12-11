#!/usr/bin/env python3

"""
SOC DNS Anomaly Detection Engine v1.0

Detects:
- Repeated NXDOMAIN responses
- Repeated requests to nonexistent domains
- Unusually long DNS query names
- High DNS query frequency

Uses TShark with temporary PCAP staging
to accommodate Ubuntu AppArmor restrictions.
"""

import argparse
import csv
import io
import os
import shutil
import subprocess
import tempfile

from collections import Counter, defaultdict, deque
from datetime import datetime, timezone
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parents[1]
CONFIG_DIR = Path("/tmp/soc-wireshark-config")


QUERY_FIELDS = [
    "frame.number",
    "frame.time_epoch",
    "ip.src",
    "ip.dst",
    "dns.qry.name",
    "dns.qry.type",
]

RESPONSE_FIELDS = [
    "frame.number",
    "frame.time_epoch",
    "ip.src",
    "ip.dst",
    "dns.qry.name",
    "dns.flags.rcode",
]


def run_tshark(pcap, env, display_filter=None, fields=None):

    command = ["tshark", "-r", str(pcap)]

    if display_filter:
        command.extend(["-Y", display_filter])

    command.extend([
        "-T", "fields",
        "-E", "header=y",
        "-E", "separator=,",
        "-E", "quote=d",
    ])

    for field in fields or []:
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


def normalize_domain(domain):
    return domain.strip().rstrip(".").lower()


def get_query_rate(queries, window_seconds):

    by_source = defaultdict(list)

    for row in queries:

        try:
            timestamp = float(row["frame.time_epoch"])
        except (ValueError, KeyError):
            continue

        source = row.get("ip.src", "")

        if source:
            by_source[source].append(timestamp)

    peak_rates = {}

    for source, timestamps in by_source.items():

        timestamps.sort()
        window = deque()
        maximum = 0

        for timestamp in timestamps:

            window.append(timestamp)

            while (
                window and
                timestamp - window[0] > window_seconds
            ):
                window.popleft()

            maximum = max(maximum, len(window))

        peak_rates[source] = maximum

    return peak_rates


def analyze_dns(
    queries,
    responses,
    long_threshold,
    repeat_threshold,
    burst_threshold,
    window_seconds
):

    source_queries = defaultdict(list)
    nxdomain_counts = Counter()
    response_codes = Counter()

    for row in queries:

        source = row.get("ip.src", "")
        domain = normalize_domain(
            row.get("dns.qry.name", "")
        )

        if source and domain:
            source_queries[source].append(domain)

    for row in responses:

        client = row.get("ip.dst", "")
        domain = normalize_domain(
            row.get("dns.qry.name", "")
        )

        code = row.get("dns.flags.rcode", "")

        if not code:
            continue

        response_codes[code] += 1

        if code == "3" and client and domain:
            nxdomain_counts[(client, domain)] += 1

    long_queries = []

    for row in queries:

        domain = normalize_domain(
            row.get("dns.qry.name", "")
        )

        if len(domain) >= long_threshold:

            long_queries.append({
                "source": row.get("ip.src", ""),
                "domain": domain,
                "length": len(domain),
                "frame": row.get("frame.number", "")
            })

    peak_rates = get_query_rate(
        queries,
        window_seconds
    )

    results = {}

    all_sources = (
        set(source_queries) |
        {client for client, domain in nxdomain_counts}
    )

    for source in all_sources:

        indicators = []

        repeated_domains = {
            domain: count
            for (client, domain), count
            in nxdomain_counts.items()
            if client == source and count >= repeat_threshold
        }

        source_long_queries = [
            item for item in long_queries
            if item["source"] == source
        ]

        if repeated_domains:
            indicators.append("REPEATED_NXDOMAIN")

        if source_long_queries:
            indicators.append("LONG_DNS_QUERY_NAME")

        query_burst = peak_rates.get(source, 0)

        if query_burst >= burst_threshold:
            indicators.append("HIGH_DNS_QUERY_FREQUENCY")

        severity = (
            "HIGH" if len(indicators) >= 2
            else "MEDIUM" if len(indicators) == 1
            else "INFORMATIONAL"
        )

        results[source] = {
            "queries": len(source_queries[source]),
            "nxdomain": sum(
                count
                for (client, domain), count
                in nxdomain_counts.items()
                if client == source
            ),
            "repeated_domains": repeated_domains,
            "long_queries": source_long_queries,
            "query_burst": query_burst,
            "indicators": indicators,
            "severity": severity
        }

    return results, response_codes, nxdomain_counts, long_queries


def generate_report(
    pcap,
    output,
    queries,
    responses,
    results,
    response_codes,
    nxdomain_counts,
    long_queries,
    long_threshold,
    repeat_threshold
):

    lines = [
        "# SOC DNS Anomaly Investigation Report",
        "",
        f"Generated: {datetime.now(timezone.utc).isoformat()}",
        f"Capture: `{pcap.name}`",
        "",
        "## 1. Capture Summary",
        "",
        f"- DNS queries: {len(queries)}",
        f"- DNS responses: {len(responses)}",
        f"- Total NXDOMAIN responses: {response_codes.get('3', 0)}",
        f"- Successful NOERROR responses: {response_codes.get('0', 0)}",
        "",
        "## 2. DNS Response Codes",
        "",
        "| RCODE | Meaning | Count |",
        "|---:|---|---:|",
        f"| 0 | NOERROR | {response_codes.get('0', 0)} |",
        f"| 2 | SERVFAIL | {response_codes.get('2', 0)} |",
        f"| 3 | NXDOMAIN | {response_codes.get('3', 0)} |",
        "",
        "## 3. Repeated Failed Domain Lookups",
        "",
        "| Client IP | Domain | NXDOMAIN count |",
        "|---|---|---:|"
    ]

    if nxdomain_counts:

        for (client, domain), count in sorted(
            nxdomain_counts.items()
        ):
            lines.append(
                f"| {client} | {domain} | {count} |"
            )

    else:
        lines.append("| None | None | 0 |")

    lines.extend([
        "",
        "## 4. Long DNS Query Names",
        "",
        f"Configured length threshold: {long_threshold} characters.",
        "",
        "| Source IP | Domain | Length | Frame |",
        "|---|---|---:|---:|"
    ])

    for item in long_queries:

        lines.append(
            f"| {item['source']} | {item['domain']} "
            f"| {item['length']} | {item['frame']} |"
        )

    if not long_queries:
        lines.append("| None | None | 0 | N/A |")

    lines.extend([
        "",
        "## 5. Source-Level Detection Results",
        "",
        "| Source IP | Queries | NXDOMAIN | Peak queries/window | Severity |",
        "|---|---:|---:|---:|---|"
    ])

    for source, item in sorted(results.items()):

        lines.append(
            f"| {source} | {item['queries']} "
            f"| {item['nxdomain']} "
            f"| {item['query_burst']} "
            f"| {item['severity']} |"
        )

    lines.extend([
        "",
        "## 6. Detection Indicators",
        ""
    ])

    for source, item in sorted(results.items()):

        lines.extend([
            f"### {source}",
            "",
            f"- Severity: **{item['severity']}**",
            f"- DNS queries: {item['queries']}",
            f"- NXDOMAIN responses: {item['nxdomain']}",
            f"- Repeated domains: {item['repeated_domains']}",
            f"- Long query names: {len(item['long_queries'])}",
            f"- Peak queries in configured window: {item['query_burst']}",
            "",
            "Indicators:"
        ])

        if item["indicators"]:
            for indicator in item["indicators"]:
                lines.append(f"- `{indicator}`")
        else:
            lines.append("- No configured detection threshold exceeded.")

        lines.append("")

    lines.extend([
        "## 7. Analyst Assessment",
        "",
        "Repeated NXDOMAIN responses can indicate mistyped domains, "
        "misconfigured applications, domain discovery or other activity.",
        "",
        "Long DNS names can be associated with tunnelling or unusual "
        "application behavior, but length alone is not proof.",
        "",
        "High DNS query frequency can indicate automated activity. "
        "Additional context is required before classifying an event.",
        "",
        "## 8. Investigation Conclusion",
        "",
        "DNS traffic was analyzed for failed domain resolutions, "
        "repeated requests, long query names and query frequency.",
        "",
        "All findings require analyst validation.",
        ""
    ])

    output.parent.mkdir(parents=True, exist_ok=True)

    output.write_text(
        "\n".join(lines),
        encoding="utf-8"
    )


def main():

    parser = argparse.ArgumentParser(
        description="SOC DNS Anomaly Detection Engine v1.0"
    )

    parser.add_argument(
        "--pcap",
        default="captures/05-dns-nxdomain.pcap"
    )

    parser.add_argument(
        "--long-threshold",
        type=int,
        default=50
    )

    parser.add_argument(
        "--repeat-threshold",
        type=int,
        default=3
    )

    parser.add_argument(
        "--burst-threshold",
        type=int,
        default=20
    )

    parser.add_argument(
        "--window",
        type=float,
        default=10.0
    )

    parser.add_argument(
        "--report",
        default="reports/05-dns-anomaly-investigation.md"
    )

    args = parser.parse_args()

    if min(
        args.long_threshold,
        args.repeat_threshold,
        args.burst_threshold
    ) < 1 or args.window <= 0:
        parser.error("All thresholds and window must be positive.")

    pcap = Path(args.pcap)

    if not pcap.is_absolute():
        pcap = BASE_DIR / pcap

    output = Path(args.report)

    if not output.is_absolute():
        output = BASE_DIR / output

    if not pcap.is_file():
        parser.error(f"PCAP not found: {pcap}")

    CONFIG_DIR.mkdir(parents=True, exist_ok=True)

    env = os.environ.copy()
    env["WIRESHARK_CONFIG_DIR"] = str(CONFIG_DIR)

    try:

        with tempfile.TemporaryDirectory(
            prefix="soc-dns-"
        ) as temp:

            staged = Path(temp) / pcap.name
            shutil.copy2(pcap, staged)

            queries = run_tshark(
                staged, env,
                "dns.flags.response == 0",
                QUERY_FIELDS
            )

            responses = run_tshark(
                staged, env,
                "dns.flags.response == 1",
                RESPONSE_FIELDS
            )

        results, codes, nxdomain, long_queries = analyze_dns(
            queries,
            responses,
            args.long_threshold,
            args.repeat_threshold,
            args.burst_threshold,
            args.window
        )

        generate_report(
            pcap,
            output,
            queries,
            responses,
            results,
            codes,
            nxdomain,
            long_queries,
            args.long_threshold,
            args.repeat_threshold
        )

        print("\n========== DNS ANOMALY DETECTION ==========")
        print("DNS queries:", len(queries))
        print("DNS responses:", len(responses))
        print("NXDOMAIN:", codes.get("3", 0))
        print("NOERROR:", codes.get("0", 0))

        for source, item in sorted(results.items()):

            print(f"\nSource: {source}")
            print("Repeated domains:", item["repeated_domains"])
            print("Long DNS queries:", len(item["long_queries"]))
            print("Indicators:", item["indicators"])
            print("Severity:", item["severity"])

        print("\nReport:", output)

    except (RuntimeError, OSError) as error:
        parser.exit(1, f"\n[ERROR] {error}\n")


if __name__ == "__main__":
    main()
