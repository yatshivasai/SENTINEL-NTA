# SOC Port Scan Investigation Report

Generated: 2026-12-11 10:47:41 UTC
Capture: `03-port-scan.pcap`

## 1. Capture Summary

- TCP packets analyzed: 2052
- Detection threshold: 25 unique ports
- Endpoint pairs analyzed: 1

## 2. Detection Results

| Source IP | Destination IP | SYN attempts | Unique ports | Duration (sec) | Result |
|---|---|---:|---:|---:|---|
| 172.30.50.30 | 172.30.50.20 | 1024 | 1024 | 3.455 | POTENTIAL PORT SCAN |

## 3. TCP Port Outcomes

### 172.30.50.30 → 172.30.50.20

- Unique destination ports: 1024
- Attempted port range: 1–1024
- Open ports: [80]
- Closed ports: 1023
- No response observed: 0

## 4. Analyst Observations

- Potential scanning activity from `172.30.50.30` against `172.30.50.20`.
- 1024 unique destination ports were contacted.
- Open ports observed: [80].

## 5. Detection Logic

The engine flags an endpoint pair when it sends initial TCP SYN requests to at least 25 unique destination ports.

This is a configurable heuristic, not definitive proof of malicious activity.

## 6. Conclusion

The PCAP was analyzed for TCP connection attempts, unique destination ports and corresponding TCP responses.

Analyst review is required before classifying an event as malicious.
