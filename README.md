# visa-vamp-ratio-cli

![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)
![Node.js >=18](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)
![Dependencies: 0](https://img.shields.io/badge/dependencies-0-informational.svg)
![Network: Offline](https://img.shields.io/badge/network-offline%20local-black.svg)

Zero-dependency Node.js (ESM) CLI for ecommerce merchants, subscription operators, and payment risk teams to track Visa Acquirer Monitoring Program (VAMP) combined `(TC40 fraud + TC15 disputes - qualifying exclusions) / TC05 settled transactions` ratios against the `1.50%` excessive threshold.

- **Interactive Browser Monitor (`$0.00 USD`):** [Visa VAMP 1.50% Risk Monitor](https://tools.universomaoai.com/tools/visa-vamp-monitor/)

## Quickstart

```bash
git clone https://github.com/maicolortz/visa-vamp-ratio-cli.git
cd visa-vamp-ratio-cli
node --test

# Run bundled monthly merchant snapshot
node bin/cli.mjs --demo

# JSON export for alerting pipelines
node bin/cli.mjs --demo --json

# Stress-test elevated TC40 fraud reports
node bin/cli.mjs --input examples/merchant-monthly.json --tc40 180 --tc15 100
```

## Worked Output (`node bin/cli.mjs --demo`)

| Metric | Value | Notes |
| :--- | ---: | :--- |
| Settled transactions (`TC05`) | `14,800` | Denominator |
| Fraud reports (`TC40`) | `112` | Included in numerator |
| Disputes / chargebacks (`TC15`) | `86` | `$1,290.00 USD` est. dispute fees |
| Qualifying exclusions (`CE3.0` + `RDR`) | `-23` | Deducted from numerator |
| **Net Counted Events** | **`175`** | **`1.18%` net ratio (`EARLY_WARNING`)** |
| Headroom to `1.50%` cap | `47` | Events remaining (`222` max allowed) |

## Browser Tool & Offline Pack (Explicit USD)

| Edition | Pricing (One-Time USD) | Included Capabilities |
| :--- | :--- | :--- |
| **MIT Open-Source CLI (`this repo`)** | `$0.00 USD` | TC40/TC15/TC05 ratio math, CE3.0/RDR exclusions, headroom calculator |
| **Local Browser Monitor** | `$0.00 USD` | Interactive monthly tracker and card-enumeration diagnostics |
| **VAMP Risk Offline Pack** | `$49.00 USD` | Standalone HTML monitor, CE3.0 evidence checklists, and acquirer response templates |

- Open the browser tool or review the Offline Pack: [https://tools.universomaoai.com/tools/visa-vamp-monitor/](https://tools.universomaoai.com/tools/visa-vamp-monitor/)

## License

MIT License. See [LICENSE](./LICENSE).
