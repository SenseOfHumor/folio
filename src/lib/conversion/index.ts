import { PDFDocument } from 'pdf-lib';
import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';
import { extension, OFFICE_EXTENSIONS, TEXT_EXTENSIONS } from '@/lib/formats';

import type { ConversionProgress } from './progress';

export class ConversionError extends Error {}
const escape = (s: string) => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));

async function render(form: FormData, engine: 'libreoffice' | 'chromium') {
  let response: Response;
  try {
    response = await fetch(`${process.env.GOTENBERG_URL || 'http://127.0.0.1:3001'}/forms/${engine}/convert${engine === 'chromium' ? '/html' : ''}`, {method:'POST', body:form, signal:AbortSignal.timeout(90000)});
  } catch {
    throw new ConversionError('The document conversion service is unavailable or timed out. Please try again shortly.');
  }
  if (!response.ok) throw new ConversionError('This document could not be converted. Check that it opens correctly and is not password-protected.');
  return new Uint8Array(await response.arrayBuffer());
}

async function toPdf(file: File): Promise<Uint8Array> {
  const ext = extension(file.name);
  const data = new Uint8Array(await file.arrayBuffer());
  if (ext === 'pdf') return data;
  if (['png','jpg','jpeg'].includes(ext)) {
    const doc = await PDFDocument.create();
    const image = ext === 'png' ? await doc.embedPng(data) : await doc.embedJpg(data);
    const dims = image.scaleToFit(515, 762);
    const page = doc.addPage([595.28, 841.89]);
    page.drawImage(image,{x:(595.28-dims.width)/2,y:(841.89-dims.height)/2,...dims});
    return doc.save();
  }
  const form = new FormData();
  if (OFFICE_EXTENSIONS.includes(ext)) {
    form.append('files', new Blob([data]), `document.${ext}`);
    return render(form,'libreoffice');
  }
  if (TEXT_EXTENSIONS.includes(ext)) {
    const text = new TextDecoder('utf-8',{fatal:true}).decode(data);
    const raw = ['md','markdown'].includes(ext) ? await marked(text) : ['html','htm'].includes(ext) ? text : `<pre>${escape(text)}</pre>`;
    const content = sanitizeHtml(raw,{allowedTags:sanitizeHtml.defaults.allowedTags.concat(['h1','h2']),allowedAttributes:{},disallowedTagsMode:'discard'});
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>@page{size:A4;margin:20mm}body{font:12px/1.6 Arial,sans-serif;color:#182134}h1,h2,h3{line-height:1.25;break-after:avoid}pre,code{font-family:monospace;white-space:pre-wrap;overflow-wrap:anywhere}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:6px}a{color:inherit}p,li{overflow-wrap:anywhere}</style></head><body>${content}</body></html>`;
    form.append('files',new Blob([html],{type:'text/html'}),'index.html');
    form.append('preferCssPageSize','true');
    return render(form,'chromium');
  }
  throw new ConversionError('Unsupported document format.');
}

export async function combineDocuments(files: File[], onProgress?: (progress:ConversionProgress)=>void) {
  const combined = await PDFDocument.create();
  let completed = 0;
  for (const file of files) {
    onProgress?.({completed,total:files.length,filename:file.name,phase:'converting'});
    try {
      const source = await PDFDocument.load(await toPdf(file));
      if (!source.getPageCount()) throw new ConversionError('This document has no pages.');
      const pages = await combined.copyPages(source,source.getPageIndices());
      pages.forEach(page => combined.addPage(page));
      completed++;
      onProgress?.({completed,total:files.length,filename:file.name,phase:completed===files.length?'merging':'converting'});
    } catch (err) {
      const reason = err instanceof ConversionError ? err.message : 'The file is damaged, encrypted, or not a valid document. Save a new copy and try again.';
      throw new ConversionError(`“${file.name}”: ${reason}`);
    }
  }
  combined.setCreator('Folio');
  combined.setProducer('Folio');
  return {bytes:await combined.save(), pages:combined.getPageCount()};
}
