# Third-party materials

The Folio personal-use license applies only to original Folio material. It does not replace, restrict, or claim ownership of third-party materials or their licenses. Preserve applicable notices when distributing permitted copies.

## Aceternity UI

The upload component in `src/components/ui/file-upload.tsx` adapts the freely available [File Upload component](https://ui.aceternity.com/components/file-upload) by **Manu Arora / Aceternity**. Its spring motion and upload interaction are adapted into the Folio application. The original registry is [here](https://ui.aceternity.com/registry/file-upload.json); the upstream [Aceternity license](https://ui.aceternity.com/licence) governs the Aceternity material. It is not represented as Folio's original invention, MIT-licensed code, a standalone component distribution, or a component marketplace product. No paid Pro templates or blocks are included.

## Fonts

Geist and Geist Mono are fetched by Next.js during builds and distributed with the app under the SIL Open Font License. See [Geist](docs/licenses/Geist-OFL.txt) and [Geist Mono](docs/licenses/GeistMono-OFL.txt) for their notices and license text.

## Application dependencies

Dependencies keep their own copyright and licenses, supplied in their installed packages. Notable packages include Next.js and React (MIT), Tailwind CSS (MIT), Motion (MIT), Tabler Icons (MIT), dnd-kit (MIT), react-dropzone (MIT), pdf-lib (MIT), unpdf (MIT), docx (MIT), JSZip (MIT or GPL-3.0-or-later; used here under MIT), sanitize-html (MIT), marked (MIT), and PDF.js / pdfjs-dist (Apache-2.0). The PDF.js worker is generated from the installed package; its license banner is retained.

Package versions and transitive dependencies are recorded in `package-lock.json`. Their license grants are independent of the restrictions placed on original Folio code. Their terms remain controlling for their respective materials.

## Conversion service

[Gotenberg](https://github.com/gotenberg/gotenberg) is run as a separate container and includes independently licensed software such as LibreOffice and Chromium. The container and those programs retain their upstream license and source obligations. Consult the image's upstream distribution notices before redistributing a modified image.

## Test and documentation assets

Office fixtures are synthetic documents created for testing. Repository screenshots show synthetic or empty workspaces. The Folio banner and brand artwork are original project assets under LICENSE. No real user documents are intentionally included.
