import { extractText, getDocumentProxy } from 'unpdf';
import { Document, Packer, Paragraph, TextRun } from 'docx';
import type { OutputFormat } from '@/lib/outputs';

const escape=(text:string)=>text.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
const escapeMarkdown=(text:string)=>text.replace(/[\\`*_{}\[\]<>#+.!|~-]/g,'\\$&');
export async function exportDocument(pdf:Uint8Array,format:OutputFormat) {
  if(format==='pdf')return pdf;
  const document=await getDocumentProxy(new Uint8Array(pdf));
  let text:string[];
  try { ({text}=await extractText(document)); }
  finally {await document.loadingTask.destroy();}
  const pages=text.map((page,index)=>page.trim()||`[Page ${index+1} has no extractable text. Images and scanned pages require OCR, which Folio does not provide.]`);
  if(format==='docx') {
    const doc=new Document({creator:'Folio',title:'Combined document',sections:[{children:pages.flatMap((page,index)=>page.split('\n').map((line,lineIndex)=>new Paragraph({pageBreakBefore:index>0&&lineIndex===0,children:[new TextRun(line)]})))}]});
    return new Uint8Array(await Packer.toBuffer(doc));
  }
  let content:string;
  if(format==='txt')content=pages.join('\n\n\f\n\n')+'\n';
  else if(format==='md')content=pages.map((page,index)=>`## Page ${index+1}\n\n${escapeMarkdown(page)}`).join('\n\n---\n\n')+'\n';
  else content=`<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Combined document · Folio</title><style>body{font:16px/1.7 system-ui,sans-serif;color:#18263d;background:#f7f9fc;max-width:75ch;padding:32px 24px;margin:auto}section{padding:24px 0;border-bottom:1px solid #dce3ee}h2{font-size:14px;color:#617086}pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere}@media print{section{break-after:page}section:last-child{break-after:auto}body{background:white}}</style></head><body>${pages.map((page,index)=>`<section><h2>Page ${index+1}</h2><pre>${escape(page)}</pre></section>`).join('')}</body></html>\n`;
  return new TextEncoder().encode(content);
}
