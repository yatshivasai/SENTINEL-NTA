# SOC Network Traffic Investigation Report

Generated: 2026-12-11 10:47:41 UTC

## 1. Investigation Summary

- PCAP files analyzed: 2
- Total packets: 72
- HTTP requests: 6
- HTTP responses: 6
- DNS queries: 3
- DNS responses: 3

## 2. HTTP Analysis

### HTTP status codes

| Status code | Count |
|---|---:|
| 200 | 4 |
| 404 | 2 |

### HTTP requests

| Capture | Frame | Source | Destination | Method | URI |
|---|---:|---|---|---|---|
| 01-http-session.pcap | 4 | 172.30.50.10:45956 | 172.30.50.20:80 | GET | / |
| 01-http-session.pcap | 16 | 172.30.50.10:45962 | 172.30.50.20:80 | GET | /not-found |
| 01-http-session.pcap | 26 | 172.30.50.10:45970 | 172.30.50.20:80 | GET | / |
| 01-http-session.pcap | 38 | 172.30.50.10:42162 | 172.30.50.20:80 | GET | / |
| 01-http-session.pcap | 49 | 172.30.50.10:42174 | 172.30.50.20:80 | GET | /not-found |
| 01-http-session.pcap | 59 | 172.30.50.10:42186 | 172.30.50.20:80 | GET | / |

### HTTP responses

| Capture | Frame | Source | Destination | Status | Description |
|---|---:|---|---|---:|---|
| 01-http-session.pcap | 8 | 172.30.50.20 | 172.30.50.10 | 200 | OK |
| 01-http-session.pcap | 18 | 172.30.50.20 | 172.30.50.10 | 404 | Not Found |
| 01-http-session.pcap | 30 | 172.30.50.20 | 172.30.50.10 | 200 | OK |
| 01-http-session.pcap | 41 | 172.30.50.20 | 172.30.50.10 | 200 | OK |
| 01-http-session.pcap | 51 | 172.30.50.20 | 172.30.50.10 | 404 | Not Found |
| 01-http-session.pcap | 62 | 172.30.50.20 | 172.30.50.10 | 200 | OK |

## 3. DNS Analysis

### DNS queries

| Capture | Frame | Source | DNS Server | Domain | Query Type |
|---|---:|---|---|---|---|
| 02-dns-investigation.pcap | 1 | 172.30.50.10 | 172.30.50.53 | web.soc.test | 1 |
| 02-dns-investigation.pcap | 3 | 172.30.50.10 | 172.30.50.53 | soc-server.soc.test | 1 |
| 02-dns-investigation.pcap | 5 | 172.30.50.10 | 172.30.50.53 | web.soc.test | 1 |

### DNS responses

| Capture | Frame | Domain | RCODE | Resolved IP |
|---|---:|---|---:|---|
| 02-dns-investigation.pcap | 2 | web.soc.test | 0 | 172.30.50.20 |
| 02-dns-investigation.pcap | 4 | soc-server.soc.test | 0 | 172.30.50.20 |
| 02-dns-investigation.pcap | 6 | web.soc.test | 0 | 172.30.50.20 |

### DNS response code summary

| RCODE | Count |
|---|---:|
| 0 (NOERROR) | 3 |

## 4. Network Endpoint Analysis

### Source IP addresses

| IP address | Packet count |
|---|---:|
| 172.30.50.10 | 41 |
| 172.30.50.20 | 28 |
| 172.30.50.53 | 3 |

### Destination IP addresses

| IP address | Packet count |
|---|---:|
| 172.30.50.20 | 38 |
| 172.30.50.10 | 31 |
| 172.30.50.53 | 3 |

## 5. Analyst Observations

- HTTP communication was observed between lab endpoints.
- HTTP response codes were extracted.
- DNS queries and responses were successfully identified.
- DNS response code 0 indicates successful DNS processing.
- A 404 response indicates a missing resource, not necessarily an attack.
- No malicious activity is established by these captures alone.

## 6. Investigation Conclusion

The analyzed PCAP files demonstrate controlled HTTP and DNS communication inside the isolated SOC Docker environment.
The extracted evidence establishes a baseline for future network security investigations.
