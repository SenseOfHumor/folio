# How Folio fits together

```mermaid
flowchart LR
  Browser[Upload and arranger] --> API[POST /api/convert]
  API --> Validate[Shared file and format validation]
  Validate --> PDF[Ordered PDF pipeline]
  PDF <--> Gotenberg[Private Gotenberg service]
  PDF --> Export[PDF or text-based export]
  Export --> Stream[Progress + raw output bytes]
  Stream --> Download[Local browser download]
```

## Boundaries

| Location | Responsibility |
| --- | --- |
| `src/app/page.tsx` | Queue state, output selection, progress and download lifecycle |
| `src/components/file-manager.tsx` | Native modal, dnd-kit sorting, drag overlay, snap cues, keyboard controls |
| `src/components/file-preview.tsx` | Lazy local PDF/image previews and Office/text excerpts |
| `src/components/ripple-field.tsx` | Bounded canvas spring/ripple interaction with reduced-motion and visibility handling |
| `src/components/theme-toggle.tsx` | Persistent preference, initialized before hydration in the root layout |
| `src/components/site-footer.tsx` | Large upload CTA |
| `src/lib/formats.ts` | Input allowlist, byte/count limits, display helpers |
| `src/lib/outputs.ts` | Output allowlist, MIME types, UI descriptions |
| `src/lib/conversion/index.ts` | Normalize each input to PDF and copy pages in queue order |
| `src/lib/conversion/export.ts` | Extract text and build DOCX/TXT/MD/HTML output |
| `src/lib/conversion/progress.ts` | Typed stream events and incremental binary-safe reader |
| `src/app/api/convert/route.ts` | Same-origin checks, request validation, per-process admission, HTTP responses |

## Conversion semantics

PDF is the layout-preserving intermediate and default output. Office documents go through LibreOffice. UTF-8 text and sanitized Markdown/HTML go through Chromium. PDFs copy their existing pages. PNG/JPG images occupy one centered A4 page each.

Other outputs are **text-based exports** of the combined PDF. unpdf extracts page text; docx builds an editable Word document; TXT, Markdown and HTML preserve extracted text order with page separation. They do not reconstruct source styles, images, tables, or original Markdown syntax. Pages without extractable text receive an explicit notice rather than silently disappearing. There is no OCR.

This common intermediate gives every output the same ordering, validation and file-specific error behavior. Better source-native adapters can be added to `export.ts` later without changing the upload UI or queue state.

## Progress protocol

The browser sends multipart `files`, optional `filename`, and optional `format` (default `pdf`) to `/api/convert`. Without a special Accept header, the server returns a normal downloadable file with Content-Type, Content-Disposition and X-PDF-Pages headers.

With `Accept: application/x-folio-stream`, the response is newline-delimited JSON followed by raw binary:

```text
{"type":"progress","completed":0,"total":2,"filename":"memo.docx","phase":"converting"}
{"type":"progress","completed":1,"total":2,"filename":"memo.docx","phase":"converting"}
...
{"type":"result","name":"combined.docx","mime":"application/vnd.openxmlformats-officedocument.wordprocessingml.document","pages":3,"size":12345}
<exactly 12345 raw file bytes>
```

The client processes arbitrarily fragmented UTF-8 event lines until `result`, then collects binary chunks and checks the announced byte count. A stream error is an `error` event, never a downloadable partial result. Validation errors arrive as ordinary non-2xx JSON responses before streaming starts.

Progress counts completed files plus a final export/assembly step. Upload is indeterminate. Download reaches 100% only when every announced byte arrives. Percentages are work-step counts, not estimated time remaining.

## Storage and scaling

The app keeps uploads and results in memory for the request. Gotenberg uses temporary working files. Folio has no database, upload history, user accounts, or persistent document store. Browser object URLs are revoked when results change or previews unmount.

The two-job admission limit is local to each Node process. Before running multiple replicas, move admission and conversions to a shared queue and job store. There are no claims of unlimited throughput. Keep Gotenberg on a private network, enforce body limits before multipart parsing, and give long batches adequate timeouts.
