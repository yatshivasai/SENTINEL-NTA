# SOC DNS Anomaly Investigation Report

Generated: 2026-12-11T10:47:42.598196+00:00
Capture: `05-dns-nxdomain.pcap`

## 1. Capture Summary

- DNS queries: 7
- DNS responses: 7
- Total NXDOMAIN responses: 6
- Successful NOERROR responses: 1

## 2. DNS Response Codes

| RCODE | Meaning | Count |
|---:|---|---:|
| 0 | NOERROR | 1 |
| 2 | SERVFAIL | 0 |
| 3 | NXDOMAIN | 6 |

## 3. Repeated Failed Domain Lookups

| Client IP | Domain | NXDOMAIN count |
|---|---|---:|
| 172.30.50.10 | ghost.soc.test | 3 |
| 172.30.50.10 | missing-one.soc.test | 1 |
| 172.30.50.10 | missing-two.soc.test | 1 |
| 172.30.50.10 | this-is-a-deliberately-long-dns-query-name-for-soc-testing.soc.test | 1 |

## 4. Long DNS Query Names

Configured length threshold: 50 characters.

| Source IP | Domain | Length | Frame |
|---|---|---:|---:|
| 172.30.50.10 | this-is-a-deliberately-long-dns-query-name-for-soc-testing.soc.test | 67 | 11 |

## 5. Source-Level Detection Results

| Source IP | Queries | NXDOMAIN | Peak queries/window | Severity |
|---|---:|---:|---:|---|
| 172.30.50.10 | 7 | 6 | 7 | HIGH |

## 6. Detection Indicators

### 172.30.50.10

- Severity: **HIGH**
- DNS queries: 7
- NXDOMAIN responses: 6
- Repeated domains: {'ghost.soc.test': 3}
- Long query names: 1
- Peak queries in configured window: 7

Indicators:
- `REPEATED_NXDOMAIN`
- `LONG_DNS_QUERY_NAME`

## 7. Analyst Assessment

Repeated NXDOMAIN responses can indicate mistyped domains, misconfigured applications, domain discovery or other activity.

Long DNS names can be associated with tunnelling or unusual application behavior, but length alone is not proof.

High DNS query frequency can indicate automated activity. Additional context is required before classifying an event.

## 8. Investigation Conclusion

DNS traffic was analyzed for failed domain resolutions, repeated requests, long query names and query frequency.

All findings require analyst validation.
