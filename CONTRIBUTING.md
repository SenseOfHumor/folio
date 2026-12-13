# Bring something good to Folio.

Small improvements count: a clearer error, a better keyboard interaction, a conversion fix, or a useful test. Read the [README](README.md) for setup and the [architecture guide](docs/ARCHITECTURE.md) for the code map.

## Before your first PR

Folio is **source available**, not OSI open source. [LICENSE](LICENSE) permits private personal use and contribution forks; commercial use, independent republication, and public hosted instances require permission.

**Contribution grant:** by intentionally submitting work for inclusion, you keep your copyright and grant SWAPNIL (SenseOfHumor) the perpetual, worldwide, non-exclusive, royalty-free, irrevocable right to use, modify, distribute, and sublicense it within Folio and derivatives, including future commercial licenses. This is the grant in section 3 of LICENSE, not a copyright assignment. Submit only work you own or can license this way; clearly identify third-party code and terms. Do not submit employer-owned work without authorization.

For a substantial feature, open an issue explaining the user task, intended behavior, and tradeoffs before implementation. Reproducible bug fixes and documentation corrections can go straight to a PR.

## Local workflow

```sh
git clone https://github.com/YOUR-USERNAME/folio.git
cd folio
nvm use
npm ci
docker compose up -d converter
npm run dev
```

Fork only for the purposes allowed in LICENSE; keep the notices and identify the fork as unofficial. Create a focused branch, make your change, and run:

```sh
npm run lint
npm run build
npx playwright install chromium
npm test
```

The tests start the app automatically if port 3210 is free. Gotenberg must be running. On Linux, use `npx playwright install --with-deps chromium` to install browser system dependencies as well.

## Keep the product coherent

- Prefer small, understandable changes. UI components live in `src/components`; conversion adapters live in `src/lib/conversion`.
- Validate input and output formats on the server. A browser accept filter is convenience, not validation.
- Never replace real conversion progress with a timer. Preserve the binary stream's result size checks and failure handling.
- State what an export preserves. Text exports do not preserve source layouts or perform OCR.
- Check light and charcoal themes, phone and desktop layouts, visible focus, reduced motion, and dialog keyboard behavior.
- Keep filenames readable, allow error recovery, and avoid expanding the main workspace with per-file rows.
- Add meaningful tests for behavioral changes. Do not commit `node_modules`, `.next`, generated workers, test outputs, real personal documents, or credentials.

## A useful pull request

Describe the problem, resulting user behavior, and verification. Include light/dark screenshots for UI work and synthetic fixtures for conversion changes. Note limitations honestly. Confirm the contribution terms in the PR template.

CI runs lint, the production build, and the integration/browser suite with a real Gotenberg service. A passing suite helps review; it does not automatically approve a contribution or change the license.

## Sensitive reports

Follow [SECURITY.md](SECURITY.md). Never attach private documents to public issues.
