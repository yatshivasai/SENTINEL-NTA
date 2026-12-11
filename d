 .gitignore                                      |   45 [32m+[m
 README.md                                       |    0
 analyzer/analyzer.py                            |  434 [32m++++++[m
 analyzer/connection_anomaly_detector.py         |  370 [32m++++++[m
 analyzer/dns_anomaly_detector.py                |  527 [32m++++++++[m
 analyzer/port_scan_detector.py                  |  387 [32m++++++[m
 data/.gitkeep                                   |    0
 docs/architecture.md                            |    0
 lab/dns/Corefile                                |    5 [32m+[m
 lab/dns/db.soc.test                             |   16 [32m+[m
 lab/port_scan.py                                |   55 [32m+[m
 lab/www/index.html                              |   11 [32m+[m
 reports/01-http-analysis.md                     |   56 [32m+[m
 reports/03-port-scan-detection.md               |   44 [32m+[m
 reports/04-connection-anomalies.md              |   39 [32m+[m
 reports/05-dns-anomaly-investigation.md         |   71 [32m+[m
 reports/combined-network-analysis.md            |   99 [32m++[m
 run-sentinel.sh                                 |   42 [32m+[m
 sentinel-nta-design-v2(1).sh                    | 5618 [32m++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++[m
 stop-sentinel.sh                                |   28 [32m+[m
 web/app.py                                      |  218 [32m+++[m
 web/enhancements.py                             |  762 [32m+++++++++++[m
 web/static/app-shell.js                         |  360 [32m+++++[m
 web/static/app-shell.js.cleanup-backup          |  353 [32m+++++[m
 web/static/brand-final.css                      |  240 [32m++++[m
 web/static/brand-theme.css                      |  282 [32m++++[m
 web/static/dashboard.css                        | 5584 [32m+++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++[m
 web/static/dashboard.css.v2                     | 2406 [32m+++++++++++++++++++++++++++++++++[m
 web/static/enhancements.js                      | 1880 [32m++++++++++++++++++++++++++[m
 web/static/enhancements.js.v2                   |  508 [32m+++++++[m
 web/static/final-cleanup.js                     |   69 [32m+[m
 web/static/final-graphite.css                   |  211 [32m+++[m
 web/static/final-graphite.js                    |   98 [32m++[m
 web/static/final-lab-health-fix.js              |   83 [32m++[m
 web/static/final-visual-fix.css                 |   38 [32m+[m
 web/static/help-centre.js                       |  110 [32m++[m
 web/static/icons/favicon.png                    |  Bin [31m0[m -> [32m3638[m bytes
 web/static/icons/sentinel-nta-icon.png          |  Bin [31m0[m -> [32m36664[m bytes
 web/static/icons/sentinel-nta-logo.png          |  Bin [31m0[m -> [32m184493[m bytes
 web/static/icons/sentinel-nta-mark.png          |  Bin [31m0[m -> [32m70235[m bytes
 web/static/icons/sentinel.svg                   |   19 [32m+[m
 web/static/identity-fix.css                     |  144 [32m++[m
 web/static/identity-fix.js                      |  111 [32m++[m
 web/static/overview-cleanup.js                  |   34 [32m+[m
 web/static/remove-lab-health.js                 |   96 [32m++[m
 web/static/startup.js                           |   19 [32m+[m
 web/static/theme-switcher.js                    |   40 [32m+[m
 web/static/ui-refresh.css                       |  189 [32m+++[m
 web/static/ui-refresh.js                        |  152 [32m+++[m
 web/templates/dashboard.html                    | 1059 [32m+++++++++++++++[m
 web/templates/dashboard.html.before-lab-removal |  940 [32m+++++++++++++[m
 web/templates/dashboard.html.cleanup-backup     |  928 [32m+++++++++++++[m
 52 files changed, 24780 insertions(+)
