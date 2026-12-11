#!/usr/bin/env python3

import argparse
import socket
import time

parser = argparse.ArgumentParser(
    description="SOC Lab TCP Connect Scanner"
)

parser.add_argument("--target", default="172.30.50.20")
parser.add_argument("--start-port", type=int, default=1)
parser.add_argument("--end-port", type=int, default=1024)
parser.add_argument("--delay", type=float, default=0.003)

args = parser.parse_args()

if not (1 <= args.start_port <= args.end_port <= 65535):
    parser.error("Invalid port range")

print("=" * 55)
print("SOC LAB - AUTHORIZED TCP CONNECT SCAN")
print("=" * 55)
print(f"Target: {args.target}")
print(f"Port range: {args.start_port}-{args.end_port}")
print()

open_ports = []

for port in range(args.start_port, args.end_port + 1):

    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.settimeout(0.5)

    try:
        result = sock.connect_ex((args.target, port))

        if result == 0:
            open_ports.append(port)
            print(f"[OPEN] TCP/{port}")

    except OSError as error:
        print(f"[ERROR] TCP/{port}: {error}")

    finally:
        sock.close()

    time.sleep(args.delay)

print()
print("=" * 55)
print("SCAN COMPLETED")
print("Ports scanned:", args.end_port - args.start_port + 1)
print("Open ports:", open_ports)
print("=" * 55)
