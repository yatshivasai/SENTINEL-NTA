# SOC Network Traffic Investigation

## Investigation details

- Capture: `01-http-session.pcap`
- Generated: 2026-12-11 05:52:20 UTC
- Total packets: 66
- HTTP requests: 6
- HTTP responses: 6

## HTTP response summary

| Status code | Count |
|---|---:|
| 200 | 4 |
| 404 | 2 |

## HTTP requests

| Frame | Source IP | Source port | Destination IP | Destination port | Method | URI | Host |
|---:|---|---:|---|---:|---|---|---|
| 4 | 172.30.50.10 | 45956 | 172.30.50.20 | 80 | GET | / | 172.30.50.20 |
| 16 | 172.30.50.10 | 45962 | 172.30.50.20 | 80 | GET | /not-found | 172.30.50.20 |
| 26 | 172.30.50.10 | 45970 | 172.30.50.20 | 80 | GET | / | 172.30.50.20 |
| 38 | 172.30.50.10 | 42162 | 172.30.50.20 | 80 | GET | / | 172.30.50.20 |
| 49 | 172.30.50.10 | 42174 | 172.30.50.20 | 80 | GET | /not-found | 172.30.50.20 |
| 59 | 172.30.50.10 | 42186 | 172.30.50.20 | 80 | GET | / | 172.30.50.20 |

## HTTP responses

| Frame | Source IP | Destination IP | Status | Description |
|---:|---|---|---:|---|
| 8 | 172.30.50.20 | 172.30.50.10 | 200 | OK |
| 18 | 172.30.50.20 | 172.30.50.10 | 404 | Not Found |
| 30 | 172.30.50.20 | 172.30.50.10 | 200 | OK |
| 41 | 172.30.50.20 | 172.30.50.10 | 200 | OK |
| 51 | 172.30.50.20 | 172.30.50.10 | 404 | Not Found |
| 62 | 172.30.50.20 | 172.30.50.10 | 200 | OK |

## Source IP summary

| Source IP | Request count |
|---|---:|
| 172.30.50.10 | 6 |

## Analyst observations

- HTTP traffic was observed between the lab client and server.
- HTTP status codes were extracted successfully.
- A 404 response indicates a requested resource was not found.
- A 404 response alone does not establish malicious activity.
- Further investigation is required before classifying suspicious traffic.

## Investigation conclusion

The capture demonstrates HTTP communication between two isolated Docker lab machines. The extracted traffic provides baseline evidence for future security investigations.
