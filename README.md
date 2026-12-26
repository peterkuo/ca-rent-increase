# Canada Rent Cap Check

A 100% local, zero-upload static Web App for tenants and landlords to verify **Ontario (ON)**, **British Columbia (BC)**, and **Quebec (QC)** annual residential rent increase guidelines, exemptions, and written notice rules.

> **Disclaimer:** For local estimation and reference only — not formal legal advice. Always verify special circumstances (such as Above Guideline Increases, capital expenditures, or municipal bylaws) with the provincial board ([Ontario LTB](https://www.ontario.ca), [BC RTB](https://www2.gov.bc.ca), or [Quebec TAL](https://www.tal.gouv.qc.ca)).

## Features

- **Ontario (`ON`)**: Checks 2025 (2.5%), 2026 (2.1%), and 2027 (1.9%) RTA guidelines, the post-November 15, 2018 residential occupancy exemption, Form N1/N2 requirements, 90-day written notice timing, and 12-month increase intervals.
- **British Columbia (`BC`)**: Checks 2025 (3.0%), 2026 (2.3%), and 2027 (2.2%) RTA limits (no rounding up past the statutory percentage), non-profit/co-op exemptions, Form RTB-7, 3 full calendar months' receipt deadlines, and s.42(4) automatic delay calculation.
- **Quebec (`QC`)**: Checks TAL 2025 (~5.9% baseline) and 2026 (3.1% base index) references, 3–6 month notice windows for 12-month+ leases (1–2 months under 12 months), 1-month tenant response deadlines, and Section F ≤5-year exemptions with Bill 31 max-rent disclosure notes.
- **Canadian Bilingual UI (`en-CA` / `fr-CA`)**: Instant switch between English and French, saved locally.
- **100% Offline & Private**: Zero external runtime CDN, zero analytics tracking of inputs, and one-click downloadable standalone `offline.html` (`Ctrl+S` / `⌘S`).

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/ca-rent-increase/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
