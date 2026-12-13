# Design system
Folio is a document workbench for use at a desk in normal daylight. Light cool-white surfaces, deep blue ink, and cobalt primary actions make files and controls easy to read.
Typography: Geist, with a compact medium-weight wordmark and generously spaced display copy. Secondary text retains accessible contrast.
Layout: slim navigation, spacious heading, main upload workspace beside an output summary. On phones the output summary follows the upload workspace. Uploaded files appear as a compact count and filename summary; the full list lives in a scrollable native dialog with local thumbnails and ordering controls. Borders define surfaces; shadows are reserved for floating document sheets.
Aceternity File Upload supplies the spring-animated upload treatment, adapted for multiple files, accessible keyboard input, external queue state, and reduced motion. Functional file controls remain static and predictable.

Themes: retain the light palette and add neutral black and charcoal surfaces with pale blue actions and readable secondary text. Start from system preference, persist explicit user choice, and apply before hydration.
Progress: use server-reported completed documents plus final assembly, with an indeterminate upload stage and 100% only after all PDF bytes arrive.
Footer: a full-width deep blue region (charcoal in dark mode) with a large two-line “Bring it all together.” upload CTA, circular arrow control, restrained supporting navigation, and brand signature. It adapts to both themes and phone widths.

Export controls: compact preview, format selector, explicit format semantics, filename and progress. The input region stretches to match the output panel on desktop. Non-PDF outputs extract text and disclose layout/OCR limits.
Arranger feedback: dnd-kit handle sorting, floating preview, dashed placeholder, destination line and animated neighbor displacement. Respect reduced motion.

Material accents: static, fine monochrome paper grain across the page; a muted blue/lilac grainy gradient seal inside the footer arrow. The headline typography stays clear; a caption-free interactive dot field occupies the open space to its right. These are decorative, non-interactive and do not cover controls.

User refinement: remove the decorative hero ring; preserve the footer gradient button and page grain. Avoid unrelated floating objects beside the headline.

Export preview alignment: document art and status use normal column flow with a fixed gap and independent centering at desktop and phone widths. No absolute positioning for the status. Export format selection remains only in the output panel.

Current header treatment: a 360px-wide canvas dot field on desktop, scaled at tablet widths and hidden on phones. Hover gently repels dots with springs; clicking or keyboard activation sends an outward ripple. No visible caption or repeated export controls. Frames are requested only while settling or interacting; offscreen/hidden animation stops. Reduced motion keeps dot positions fixed and retains color feedback.
