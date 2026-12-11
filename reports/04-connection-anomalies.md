# SOC Suspicious Network Activity Report

Generated: 2026-12-11T06:06:40.838730+00:00
Capture: `03-port-scan.pcap`

## Detection Results

| Source | Destination | Attempts | Unique ports | Refused | Rate/sec | Severity |
|---|---|---:|---:|---:|---:|---|
| 172.30.50.30 | 172.30.50.20 | 1024 | 1024 | 1023 | 296.38 | HIGH |

## Detection Indicators

### 172.30.50.30 → 172.30.50.20

- Severity: **HIGH**
- Total attempts: 1024
- Unique destination ports: 1024
- Open ports: [80]
- Refused connections: 1023
- No response observed: 0
- Connection frequency: 296.38/sec

Indicators:
- `HIGH_PORT_FANOUT`
- `REPEATED_CONNECTION_REFUSALS`
- `HIGH_CONNECTION_FREQUENCY`

## Analyst Assessment

Multiple network indicators can suggest reconnaissance or abnormal connection behavior.

High port fan-out combined with repeated connection refusals and high connection frequency is consistent with port-scanning behavior.

These are heuristic detections. They do not independently prove malicious intent.

## Conclusion

The captured traffic was analyzed using configurable connection-behavior detection rules.
