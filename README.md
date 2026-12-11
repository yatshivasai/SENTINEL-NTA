<p align="center">
  <img src="web/static/icons/sentinel-nta-logo.png" width="520" alt="SENTINEL NTA">
</p>

<h1 align="center">SENTINEL NTA</h1>
<p align="center"><strong>Network Traffic Analyzer & Security Investigation Platform</strong></p>
<p align="center">Observe. Investigate. Detect.</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.x-blue?logo=python">
  <img src="https://img.shields.io/badge/Flask-black?logo=flask">
  <img src="https://img.shields.io/badge/Docker-blue?logo=docker">
  <img src="https://img.shields.io/badge/Wireshark-TShark-purple?logo=wireshark">
  <img src="https://img.shields.io/badge/Platform-Ubuntu-orange?logo=ubuntu">
</p>

---

## Overview

**SENTINEL NTA** is a Python-based network traffic analysis and security investigation platform developed for practical cybersecurity learning and SOC operations training.

It combines packet analysis, network anomaly detection, an isolated Docker laboratory, evidence investigation and security reporting in a centralized web dashboard.

## Core Features

| Module | Capabilities |
|---|---|
| Traffic Analysis | PCAP analysis, packet statistics, HTTP and DNS inspection |
| Port Scan Detection | Detection of suspicious TCP SYN scanning patterns |
| Connection Anomalies | High connection frequency and repeated refused connections |
| DNS Analysis | Repeated NXDOMAIN and unusually long DNS query detection |
| Packet Explorer | Inspect captured network traffic |
| SOC Dashboard | Centralized security investigation interface |
| Network Topology | Visual representation of the lab environment |
| Incident Workspace | Organize investigation findings and evidence |
| Reporting | Generate Markdown investigation reports |
| Docker Lab | Isolated environment for controlled traffic generation |

## Architecture

```mermaid
flowchart TD
    A[Security Analyst] --> B[SENTINEL NTA Dashboard]
    B --> C[Flask Backend]
    C --> D[PCAP Analysis Engine]
    C --> E[Detection Engines]
    C --> F[Investigation Workspace]
    D --> G[TShark]
    G --> H[Packet Evidence]
    E --> I[Port Scan Detection]
    E --> J[Connection Anomaly Detection]
    E --> K[DNS Anomaly Detection]
    H --> L[Investigation Reports]
    I --> L
    J --> L
    K --> L
    M[Docker SOC Lab] --> N[Generated Lab Traffic]
    N --> O[Packet Capture]
    O --> H
```

## Technology Stack

| Layer | Technologies |
|---|---|
| Backend | Python, Flask |
| Frontend | HTML, CSS, JavaScript |
| Packet Analysis | Wireshark, TShark |
| Packet Capture | TCPDump |
| Containerization | Docker |
| DNS Lab | CoreDNS |
| HTTP Lab | Nginx |
| Operating System | Ubuntu Linux |

## Docker SOC Laboratory

The project uses an isolated Docker network for controlled traffic generation and security testing.

| Component | Configuration |
|---|---|
| Network | `soc-lab-net` |
| Subnet | `172.30.50.0/24` |
| SOC Client | `172.30.50.10` |
| SOC Server | `172.30.50.20` |
| DNS Server | `172.30.50.53` |
| On-demand Scanner | `172.30.50.30` |

## Detection Testing

Validated using controlled laboratory traffic:

| Scenario | Observed Result |
|---|---|
| Port scan simulation | 1,024 SYN attempts across unique ports |
| Port scan investigation | Port 80 open; 1,023 ports closed |
| Connection anomaly | High connection frequency and refused connections detected |
| DNS anomaly | Repeated NXDOMAIN responses detected |
| Baseline PCAP analysis | 72 packets across two capture files |

Detection results are heuristic findings intended to support security investigation, not definitive proof of malicious activity.

## Getting Started

### Prerequisites

- Ubuntu Linux
- Python 3
- Docker
- Wireshark / TShark
- TCPDump

### Clone the Repository

```bash
git clone https://github.com/yatshivasai/SENTINEL-NTA.git
cd SENTINEL-NTA
```

### Start the Platform

```bash
chmod +x run-sentinel.sh stop-sentinel.sh
./run-sentinel.sh
```

Open the dashboard:

`http://127.0.0.1:5055`

### Stop the Platform

```bash
./stop-sentinel.sh
```

## Project Scope

SENTINEL NTA currently focuses on offline PCAP analysis and controlled SOC laboratory investigations. It is an educational and demonstration platform for network security analysis, detection engineering and incident investigation, not a production SIEM or continuous live-network monitoring system.

## Responsible Use

This project is intended for educational purposes, defensive security research and authorized laboratory environments. Only capture or analyze network traffic that you own or have permission to inspect.

## ☕ Support This Project

Enjoying SENTINEL NTA? Your support helps me continue building open-source cybersecurity tools and improving this project.

<p align="center">
  <a href="https://buymeacoffee.com/mokagan">
    <img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" height="60">
  </a>
</p>

## Author

**Shiva Sai**

Cybersecurity | Network Security | SOC Analysis

GitHub: [@yatshivasai](https://github.com/yatshivasai)

---

<p align="center">
  <strong>SENTINEL NTA</strong><br>
  Observe. Investigate. Detect.
</p>
