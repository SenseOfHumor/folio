# Run Folio for yourself

The default setup is private and local, consistent with the [personal-use license](../LICENSE). Public hosting, organizational use, and commercial use require separate permission. The commands here do not grant broader rights.

## Option A: Docker only

Install Docker Desktop or Docker Engine with Compose. From the repository root:

```sh
docker compose --profile app up -d --build
```

Open **http://localhost:3210**. Compose builds a production Node 24 image and starts Gotenberg alongside it. Both published ports bind to localhost. The app contacts the converter over the internal Docker network.

To use another local app port:

```sh
FOLIO_PORT=3211 docker compose --profile app up -d --build
```

PowerShell:

```powershell
$env:FOLIO_PORT = "3211"
docker compose --profile app up -d --build
```

```sh
docker compose --profile app logs -f
docker compose --profile app down
```

After pulling changes, repeat the build command. The image build needs network access for npm dependencies, base images, and Google Fonts. On a machine with limited memory, raise Docker's memory allocation if the production build is killed.

## Option B: Node and a converter container

Use Node **24+**. If nvm is installed, `nvm use` reads `.nvmrc`.

```sh
npm ci
docker compose up -d converter
npm run build
npm start
```

For development, replace build/start with `npm run dev`. The app uses port 3210. There is no API key or account setup.

## Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `GOTENBERG_URL` | `http://127.0.0.1:3001` | Server-only conversion service URL. Compose sets `http://converter:3000` for the app container. |
| `FOLIO_PORT` | `3210` | Host port for the Compose app service. |

Copy `.env.example` to `.env.local` only if overriding the Node setup's converter URL. Never put this URL in a `NEXT_PUBLIC_` variable. Docker's app service uses its explicit internal URL.

## Hosting on a server

With permission for the intended use, run the same app and converter containers on a server. Put an HTTPS reverse proxy and authentication in front of the app for remote personal access. Keep Gotenberg private. Configure a 101 MB HTTP body limit, a read timeout appropriate to long conversions, and **disable response buffering** for `/api/convert` so progress arrives as it happens. The app sets `X-Accel-Buffering: no` and `Cache-Control: no-store, no-transform`.

The app accepts 20 files, 25 MB each, up to 100 MB total. Limit total HTTP request bytes at the proxy, before the app parses multipart data. Individual conversions have a 90-second upstream timeout. A full sequential batch can take longer; short-lived serverless functions are a poor fit. Start with at least enough memory for the 2 GB converter and 2 GB app container limits plus your operating system; workload needs vary.

No public deployment is configured automatically. You supply hosting, domain, TLS, access controls, and operational monitoring.

## Can everything run on GitHub Pages?

**No.** [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) hosts static HTML, CSS and JavaScript. It cannot run the Node API, Gotenberg, LibreOffice, or Docker containers that power Folio's mixed-document conversion.

A separate static landing page or documentation site could use Pages. Hosting only a frontend there would still require a separately hosted API, cross-origin/authentication work, and a static-export adaptation. The current app is intentionally not configured as a broken Pages-only deployment.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Docker daemon unavailable | Start Docker Desktop / Docker Engine. |
| Conversion service unavailable | `docker compose ps`, converter logs, and `curl http://localhost:3001/health`. |
| Port 3210 already in use | Stop the other local app or set `FOLIO_PORT=3211` for Compose. For Node, use `npx next dev --port 3211`. |
| Node engine warning | Use Node 24+ and rerun `npm ci`. |
| Worker missing / PDF thumbnail fails | Run `npm ci` or `node scripts/copy-pdf-worker.mjs`. Postinstall normally copies it. |
| Office layout differs | Install source fonts in a custom converter image and check document print settings. |
| Empty text in scans or images | Use PDF output. Text exports do not perform OCR. |
| Progress appears only at the end | Disable proxy/CDN response buffering and check request timeouts. |
| Build cannot download fonts | Allow Google Fonts network access during the image or Next.js build. |
