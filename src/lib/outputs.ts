export const OUTPUTS = {
  pdf: {label:'PDF',mime:'application/pdf',description:'Original pages, slides, and images. Best for preserving layout.'},
  docx: {label:'Word document',mime:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',description:'Editable extracted text. Layout, tables, and images are not preserved.'},
  txt: {label:'Plain text',mime:'text/plain; charset=utf-8',description:'Extracted text in page order, without formatting or images.'},
  md: {label:'Markdown',mime:'text/markdown; charset=utf-8',description:'Extracted text grouped by page. Original Markdown structure is not restored.'},
  html: {label:'HTML document',mime:'text/html; charset=utf-8',description:'A standalone, readable document with extracted text grouped by page.'},
} as const;
export type OutputFormat = keyof typeof OUTPUTS;
export function isOutputFormat(value:unknown):value is OutputFormat {
  return typeof value==='string'&&Object.hasOwn(OUTPUTS,value);
}
