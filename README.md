<p align="center">
  <img src="docs/assets/banner.svg" alt="folio. Bring it all together." width="100%" />
</p>

<p align="center">
  <strong>A thoughtful workspace for scattered documents.</strong><br/>
  Drop in your files. Put them in order. Take away one clean download.
</p>

<p align="center">
  <a href="https://github.com/SenseOfHumor/folio/actions/workflows/ci.yml"><img src="https://github.com/SenseOfHumor/folio/actions/workflows/ci.yml/badge.svg" alt="Validation status" /></a>
  <img src="https://img.shields.io/badge/Node.js-24%2B-242427?style=flat-square&amp;logo=nodedotjs&amp;logoColor=8ba6ff" alt="Node.js 24+" />
  <img src="https://img.shields.io/badge/Next.js-16-242427?style=flat-square&amp;logo=nextdotjs" alt="Next.js 16" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-personal_use_only-547cf3?style=flat-square" alt="Source available, personal use only" /></a>
</p>

<p align="center">
  <a href="#start-in-a-minute">Get started</a> ·
  <a href="#choose-your-output">Output formats</a> ·
  <a href="docs/DEPLOYMENT.md">Self-host</a> ·
  <a href="CONTRIBUTING.md">Contribute</a> ·
  <a href="#license-and-credit">License</a>
</p>

---

## Different files. One place to bring them together.

Folio combines PDFs, Word documents, slide decks, text, Markdown, and images in a focused workspace. It pairs an Aceternity upload experience with real conversion progress, an arranger with document previews, and a choice of downloadable formats. Fine paper grain, an interactive dot field, and a prismatic footer button add character while keeping the work area clear. Hover or click the dots to send a ripple through them; they settle when you leave.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/workspace-dark.png" />
  <img src="docs/assets/workspace-light.png" alt="Folio's upload workspace, document preview and output format selector" width="100%" />
</picture>

| Less friction | More control |
| --- | --- |
| Drag in mixed formats in one batch | Choose PDF, DOCX, TXT, Markdown, or HTML |
| Keep the page compact, even with 20 files | Arrange in a scrollable modal with local previews |
| See which document is converting | Follow actual completed-file progress |
| Work in light or charcoal dark mode | Save your preference, or start from your system theme |
| Run on your own machine | No account, API key, or third-party conversion SaaS required |

## Start in a minute

**For personal use with Docker:** install [Docker](https://docs.docker.com/get-started/get-docker/), start it, then:

```sh
git clone https://github.com/SenseOfHumor/folio.git
cd folio
docker compose --profile app up -d --build
```

Open **[localhost:3210](http://localhost:3210)**. The first build downloads dependencies and conversion tools, so allow a few minutes. Subsequent starts reuse the images.

The app and converter bind to localhost by default. No cloud account or conversion API key is needed. This setup is for the private personal use permitted by [LICENSE](LICENSE).

<details>
<summary><strong>Prefer running Node locally?</strong></summary>

Use **Node 24+**, npm, and a running Docker installation. `.nvmrc` is included for nvm users.

```sh
git clone https://github.com/SenseOfHumor/folio.git
cd folio
nvm use                         # optional, if you use nvm
npm ci
docker compose up -d converter
npm run dev
```

Open **http://localhost:3210**. For a production Node process:

```sh
npm run build
npm start
```

`npm ci` also installs the local PDF preview worker. The converter runs on localhost:3001. Set `GOTENBERG_URL` in `.env.local` only if using another converter; `.env.example` shows the default.

</details>

<details>
<summary><strong>Another port, logs, or shutdown?</strong></summary>

```sh
FOLIO_PORT=3211 docker compose --profile app up -d --build
docker compose --profile app logs -f
docker compose --profile app down
```

The first command uses port 3211 instead of 3210. PowerShell equivalents and troubleshooting are in the [deployment guide](docs/DEPLOYMENT.md).

</details>

## Make them one

1. **Add your documents.** Drop files into the workspace, or use Browse files.
2. **Set the order.** Open Arrange files. Drag from a handle to see a floating preview, dashed placeholder, and live destination cue. Arrow buttons also work.
3. **Choose your output.** Select a format and name your download.
4. **Combine and download.** Follow conversion progress, then download the completed file.

The arranger supports touch handles, keyboard sorting, local PDF/image thumbnails, Office/text excerpts, Escape to close, and focus return to the workspace. Unsupported previews do not block file ordering or conversion.

<details>
<summary><strong>See the arranger and drag feedback</strong></summary>

![Scrollable document arranger with previews](docs/assets/arranger.png)

![Floating file preview, dashed placeholder and destination cue while dragging](docs/assets/drag-feedback.png)

</details>

## Choose your output

| Output | Best for | What to expect |
| --- | --- | --- |
| **PDF** | Sharing a complete document | Preserves existing PDF pages and converts Office layouts; includes images. |
| **DOCX** | Editing extracted content in Word | Rebuilds an editable document from extracted text, with page breaks. |
| **TXT** | Plain-text workflows | Extracted text in page order, separated by page breaks. |
| **Markdown** | Notes and text-based tools | Extracted text grouped under page headings; not a reconstruction of source Markdown. |
| **HTML** | Reading in a browser | A standalone, escaped, styled document with page sections. |

**PDF is the layout-preserving export.** Other formats are text-based: source styling, tables, and images are not reconstructed. Scanned/image-only pages receive an explicit notice because Folio does not perform OCR. Office conversion can differ if the original fonts are unavailable. These limitations are also shown in the format selector.

## Bring a little of everything

| Input family | Formats |
| --- | --- |
| PDF | `.pdf` |
| Office documents | `.doc`, `.docx`, `.ppt`, `.pptx`, `.xls`, `.xlsx`, `.rtf` |
| OpenDocument | `.odt`, `.odp`, `.ods` |
| UTF-8 text | `.txt`, `.md`, `.markdown`, `.csv`, `.tsv`, `.json`, `.xml`, `.yaml`, `.yml`, `.log` |
| HTML | `.html`, `.htm` — sanitized, without scripts or external styling |
| Images | `.png`, `.jpg`, `.jpeg` — one centered image per A4 page in PDF output |

**20 files · 25 MB each · 100 MB total.** A damaged or password-protected file stops the job with a file-specific error. Unlock protected documents first. Arbitrary binary formats are rejected rather than guessed. No partial bundle is presented as a successful export.

## Your workspace. Your setup.

Folio runs a **Next.js / TypeScript app** beside a **Gotenberg container** with LibreOffice and Chromium. pdf-lib keeps PDF pages ordered; unpdf and docx power text-based exports. PDF.js renders previews locally in your browser. Motion, Tailwind, Aceternity, and dnd-kit handle the interface.

```mermaid
flowchart LR
  Upload[Upload + arrange] --> Convert[Validate + convert]
  Convert <--> Gotenberg[Private Gotenberg container]
  Convert --> Export[PDF · DOCX · TXT · MD · HTML]
  Export --> Download[Progress + download]
```

Files go to **your running server and its converter**. Folio does not keep an upload history or database. The app processes bytes in memory; the converter uses temporary working files. This is self-hosted processing, not a claim that every conversion happens entirely in the browser.

See [architecture](docs/ARCHITECTURE.md), [deployment and troubleshooting](docs/DEPLOYMENT.md), and [security](SECURITY.md) for the details.

### Can the entire app run on GitHub Pages?

**No.** [GitHub Pages serves static sites](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages); it cannot run the Node API, LibreOffice, or Docker converter. A static project page could live there, but the working converter needs a server. The included Docker setup runs the complete application.

## Build something useful with us

Start with the [contribution guide](CONTRIBUTING.md). Documentation improvements, reproducible conversion fixes, accessible interactions, and synthetic test fixtures all help.

```sh
npm ci
docker compose up -d converter
npx playwright install chromium
npm run lint
npm run build
npm test
```

Playwright starts the app when needed. On Linux, use `npx playwright install --with-deps chromium`. CI runs lint, the production build, and integration/browser tests with a real converter. Tests cover mixed formats, output types, downloads, progress streaming, keyboard behavior, 20-file arrangement, drag feedback, themes, and mobile layouts.

Keep PRs focused. Explain the user-visible change and its limitations. Use synthetic documents only; never attach private files. Read the contribution license grant **before** submitting work.

## License and credit

**Copyright © 2026 SWAPNIL ([SenseOfHumor](https://github.com/SenseOfHumor)) and respective contributors.**

Folio is **source available under the [Folio Personal Use Source-Available License](LICENSE)**. You may study, privately modify, and self-host it for private personal use, and prepare contribution forks under the license. Commercial or organizational use, public hosted services, and independent republication require separate written permission.

This is not an OSI-approved open-source license. Contributors retain their copyright and grant the maintainer the rights described in [CONTRIBUTING.md](CONTRIBUTING.md) and section 3 of LICENSE. The license does not claim ownership of documents or outputs merely because Folio processes them, and it does not claim copyright over an abstract idea or independent implementation.

Third-party code and fonts retain their own terms. The upload interaction adapts the free Aceternity File Upload component by Manu Arora. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for attribution and upstream licenses.

---

<p align="center"><strong>A little less scattered. A little more together.</strong><br/><sub>Made with care. Combined with Folio.</sub></p>
