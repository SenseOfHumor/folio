import { test, expect, type Page } from '@playwright/test';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import path from 'node:path';
import fs from 'node:fs/promises';

async function openWorkspace(page:Page) {
  await page.goto('/');
  await expect(page.getByRole('button',{name:'Browse files'})).toBeEnabled();
}

async function pdf(text:string) {
  const document = await PDFDocument.create();
  const font = await document.embedFont(StandardFonts.Helvetica);
  document.addPage().drawText(text,{x:50,y:700,font});
  return Buffer.from(await document.save());
}

test('mixed Office, Markdown, text, image and PDF documents produce a real combined PDF', async ({request})=>{
  const files = [
    {name:'first.pdf',mimeType:'application/pdf',buffer:await pdf('FIRST PDF')},
    {name:'notes.md',mimeType:'text/markdown',buffer:Buffer.from('# SECOND MARKDOWN\nUnicode: café — 日本語')},
    {name:'memo.docx',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',buffer:await fs.readFile(path.join(__dirname,'fixtures/memo.docx'))},
    {name:'slides.pptx',mimeType:'application/vnd.openxmlformats-officedocument.presentationml.presentation',buffer:await fs.readFile(path.join(__dirname,'fixtures/slides.pptx'))},
    {name:'notes.txt',mimeType:'text/plain',buffer:Buffer.from('FIFTH TEXT\nA plain-text document.')},
    {name:'image.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aY1sAAAAASUVORK5CYII=','base64')},
  ];
  // Multipart allows repeated field names through FormData.
  const form=new FormData();
  for(const file of files) form.append('files',new Blob([file.buffer]),file.name);
  form.append('filename','Review bundle');
  const response=await fetch('http://localhost:3210/api/convert',{method:'POST',body:form});
  expect(response.status,await response.clone().text()).toBe(200);
  expect(response.headers.get('content-disposition')).toContain('Review bundle.pdf');
  const bytes=Buffer.from(await response.arrayBuffer());
  const document=await PDFDocument.load(bytes);
  expect(document.getPageCount()).toBe(6);
  await fs.mkdir('test-results',{recursive:true});
  await fs.writeFile('test-results/mixed.pdf',bytes);
  const invalid=await request.post('/api/convert',{multipart:{files:{name:'broken.pdf',mimeType:'application/pdf',buffer:Buffer.from('invalid')}}});
  expect(invalid.status()).toBe(422);
  expect((await invalid.json()).error).toContain('broken.pdf');
});

test('API validates empty submissions, unsupported formats, and cross-origin requests',async({request})=>{
  const empty=await request.post('/api/convert',{multipart:{filename:'empty'}});
  expect(empty.status()).toBe(400);
  const unsupported=await request.post('/api/convert',{multipart:{files:{name:'program.exe',mimeType:'application/octet-stream',buffer:Buffer.from('content')}}});
  expect(unsupported.status()).toBe(400);
  const forbidden=await request.post('/api/convert',{headers:{origin:'https://example.org'},multipart:{filename:'empty'}});
  expect(forbidden.status()).toBe(403);
});

test('upload, reorder, remove and download work in the browser',async({page})=>{
  await openWorkspace(page);
  await expect(page.getByRole('heading',{name:'Different files. One beautiful PDF.'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Combine into PDF'})).toBeDisabled();
  await page.screenshot({path:'test-results/desktop.png',fullPage:true,animations:'disabled'});
  await page.getByLabel('Upload documents').setInputFiles([
    {name:'first.pdf',mimeType:'application/pdf',buffer:await pdf('FIRST')},
    {name:'second.pdf',mimeType:'application/pdf',buffer:await pdf('SECOND')},
  ]);
  await expect(page.locator('.file-list li')).toHaveCount(0);
  await page.getByRole('button',{name:'Arrange files'}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('.file-list li')).toHaveCount(2);
  await page.getByRole('button',{name:'Move second.pdf up'}).click();
  await expect(page.locator('.file-info strong').first()).toHaveText('second.pdf');
  await expect(page.getByAltText('Preview of first.pdf')).toBeVisible();
  await page.getByRole('button',{name:'Done arranging'}).click();
  await page.getByLabel('File name',{exact:true}).fill('my-bundle');
  await page.getByRole('button',{name:'Combine into PDF'}).click();
  await expect(page.getByRole('link',{name:'Download PDF'})).toBeVisible();
  const downloaded=page.waitForEvent('download');
  await page.getByRole('link',{name:'Download PDF'}).click();
  const download=await downloaded;
  expect(download.suggestedFilename()).toBe('my-bundle.pdf');
  await download.saveAs('test-results/browser-download.pdf');
  await page.screenshot({path:'test-results/complete.png',fullPage:true,animations:'disabled'});
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow','100');
  await page.getByRole('button',{name:'Arrange files'}).click();
  await page.getByRole('button',{name:'Remove first.pdf'}).click();
  await expect(page.locator('.file-list li')).toHaveCount(1);
  await page.getByRole('button',{name:'Done arranging'}).click();
  await expect(page.getByRole('button',{name:'Combine into PDF'})).toBeEnabled();
  await page.getByRole('button',{name:'Clear all'}).click();
  await expect(page.locator('.file-list li')).toHaveCount(0);
  await page.getByLabel('Upload documents').setInputFiles({name:'bad.exe',mimeType:'application/octet-stream',buffer:Buffer.from('bad')});
  await expect(page.getByRole('alert').filter({hasText:'Let’s fix that'})).toContainText('isn’t a supported format');
});

test('mobile layout fits and help can be opened with a keyboard',async({page})=>{
  await page.setViewportSize({width:375,height:812});
  await openWorkspace(page);
  await page.getByRole('button',{name:'How it works'}).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading',{name:'A few files. Three simple steps.'})).toBeVisible();
  await page.getByRole('button',{name:'How it works'}).click();
  await expect(page.locator('#how-it-works')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Browse files'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await page.screenshot({path:'test-results/mobile.png',fullPage:true,animations:'disabled'});
});

test('drag-and-drop accepts files and a failed conversion can be retried',async({page})=>{
  await openWorkspace(page);
  // A synthetic drop is not replayed by React during hydration; wait for a working control.
  await page.getByRole('button',{name:'How it works'}).click();
  await expect(page.locator('#how-it-works')).toBeVisible();
  await page.getByRole('button',{name:'How it works'}).click();
  await expect(page.locator('#how-it-works')).toHaveCount(0);
  const data=await page.evaluateHandle(()=>{
    const transfer=new DataTransfer();
    transfer.items.add(new File(['# Dropped notes'],'dropped.md',{type:'text/markdown'}));
    return transfer;
  });
  await page.locator('.drop-zone').dispatchEvent('drop',{dataTransfer:data});
  await expect(page.locator('.queue-summary')).toContainText('dropped.md');
  await page.route('**/api/convert',async route=>{
    await route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'The conversion service is unavailable. Please try again shortly.'})});
  });
  await page.getByRole('button',{name:'Combine into PDF'}).click();
  await expect(page.locator('.error')).toContainText('Please try again shortly');
  await expect(page.getByRole('button',{name:'Combine into PDF'})).toBeEnabled();
  await page.unroute('**/api/convert');
  await page.getByRole('button',{name:'Combine into PDF'}).click();
  await expect(page.getByRole('link',{name:'Download PDF'})).toBeVisible();
});

test('theme follows the system, persists a manual choice, and footer CTA uploads files',async({page})=>{
  await page.emulateMedia({colorScheme:'dark'});
  await openWorkspace(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await page.getByRole('button',{name:'Switch to light mode'}).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  await page.getByRole('button',{name:'Switch to dark mode'}).click();
  await page.screenshot({path:'test-results/dark-desktop.png',fullPage:true,animations:'disabled'});
  const chooser=page.waitForEvent('filechooser');
  await page.getByRole('button',{name:'Bring it all together.'}).click();
  await (await chooser).setFiles({name:'footer.txt',mimeType:'text/plain',buffer:Buffer.from('A file from the footer')});
  await expect(page.locator('.queue-summary')).toContainText('footer.txt');
});

test('20 files stay compact and previews, focus, scrolling and mobile arrangement work',async({page})=>{
  await openWorkspace(page);
  const before=await page.locator('.workspace').evaluate(element=>element.getBoundingClientRect().height);
  await page.getByLabel('Upload documents').setInputFiles([
    {name:'cover.pdf',mimeType:'application/pdf',buffer:await pdf('COVER PREVIEW')},
    {name:'memo.docx',mimeType:'application/octet-stream',buffer:await fs.readFile(path.join(__dirname,'fixtures/memo.docx'))},
    {name:'slides.pptx',mimeType:'application/octet-stream',buffer:await fs.readFile(path.join(__dirname,'fixtures/slides.pptx'))},
    ...Array.from({length:17},(_,i)=>({name:`notes-${i+1}.txt`,mimeType:'text/plain',buffer:Buffer.from(`Preview content for notes ${i+1}.`)}))
  ]);
  await expect(page.locator('.queue-summary')).toContainText('20 documents');
  const after=await page.locator('.workspace').evaluate(element=>element.getBoundingClientRect().height);
  expect(after-before).toBeLessThan(110);
  await expect(page.locator('.file-list')).toHaveCount(0);
  await page.getByRole('button',{name:'Arrange files'}).click();
  const dialog=page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(page.getByAltText('Preview of cover.pdf')).toBeVisible();
  await expect(page.getByLabel('memo.docx: Content excerpt')).toContainText('THIRD OFFICE');
  await expect(page.getByLabel('slides.pptx: First slide excerpt')).toContainText('FOURTH SLIDES');
  expect(await page.locator('.manager-scroll').evaluate(e=>e.scrollHeight>e.clientHeight)).toBe(true);
  expect(await page.evaluate(()=>document.body.style.overflow)).toBe('hidden');
  await page.getByRole('button',{name:'Close file manager'}).focus();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('button',{name:'Done arranging'})).toBeFocused();
  await page.screenshot({path:'test-results/arranger-light.png',fullPage:false,animations:'disabled'});
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Arrange files'})).toBeFocused();
  await page.getByRole('button',{name:'Switch to dark mode'}).click();
  await page.getByRole('button',{name:'Arrange files'}).click();
  await expect(page.getByAltText('Preview of cover.pdf')).toBeVisible();
  await page.screenshot({path:'test-results/arranger-dark.png',fullPage:false,animations:'disabled'});
  await page.setViewportSize({width:375,height:812});
  expect(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  await page.screenshot({path:'test-results/arranger-mobile.png',fullPage:false,animations:'disabled'});
  await page.getByRole('button',{name:'Done arranging'}).click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await page.screenshot({path:'test-results/dark-mobile.png',fullPage:true,animations:'disabled'});
});

test('stream reports actual completed files and carries a valid PDF or named error',async()=>{
  const {readConversionStream}=await import('../src/lib/conversion/progress');
  const form=new FormData();
  form.append('files',new Blob([await pdf('STREAM ONE')]),'one.pdf');
  form.append('files',new Blob([await pdf('STREAM TWO')]),'two.pdf');
  form.append('filename','stream-bundle');
  const response=await fetch('http://localhost:3210/api/convert',{method:'POST',headers:{Accept:'application/x-folio-stream'},body:form});
  expect(response.headers.get('content-type')).toBe('application/x-folio-stream');
  const counts:number[]=[];
  const result=await readConversionStream(response,event=>counts.push(event.completed));
  expect(counts).toEqual([0,1,1,2]);
  expect(result.name).toBe('stream-bundle.pdf');
  expect((await PDFDocument.load(await result.blob.arrayBuffer())).getPageCount()).toBe(2);
  const bad=new FormData();bad.append('files',new Blob(['invalid']),'corrupt.pdf');
  const failure=await fetch('http://localhost:3210/api/convert',{method:'POST',headers:{Accept:'application/x-folio-stream'},body:bad});
  await expect(readConversionStream(failure,()=>{})).rejects.toThrow('corrupt.pdf');
});

test('stream reader handles fragmented events, binary boundaries and interrupted downloads',async()=>{
  const {readConversionStream}=await import('../src/lib/conversion/progress');
  const bytes=await pdf('FRAGMENTED PDF');
  const events=Buffer.from(JSON.stringify({type:'progress',completed:1,total:2,filename:'café.pdf',phase:'converting'})+'\n'+JSON.stringify({type:'result',name:'result.pdf',pages:1,size:bytes.length})+'\n');
  const all=Buffer.concat([events,bytes]);
  const stream=new ReadableStream({start(controller){for(let offset=0;offset<all.length;offset+=7)controller.enqueue(all.subarray(offset,offset+7));controller.close();}});
  const counts:number[]=[];
  const result=await readConversionStream(new Response(stream),event=>counts.push(event.completed));
  expect(counts).toEqual([1]);
  expect(Buffer.from(await result.blob.arrayBuffer()).equals(bytes)).toBe(true);
  await expect(readConversionStream(new Response(all.subarray(0,all.length-20)),()=>{})).rejects.toThrow('interrupted');
});

test('conversion progress disables changes during upload and reaches 100 only for a complete result',async({page})=>{
  const bytes=await pdf('PROGRESS');
  let release:()=>void=()=>{};
  const ready=new Promise<void>(resolve=>{release=resolve;});
  await page.route('**/api/convert',async route=>{
    await ready;
    const header=JSON.stringify({type:'progress',completed:1,total:1,filename:'progress.pdf',phase:'merging'})+'\n'+JSON.stringify({type:'result',name:'combined.pdf',pages:1,size:bytes.length})+'\n';
    await route.fulfill({contentType:'application/x-folio-stream',body:Buffer.concat([Buffer.from(header),bytes])});
  });
  await openWorkspace(page);
  await page.getByLabel('Upload documents').setInputFiles({name:'progress.pdf',mimeType:'application/pdf',buffer:bytes});
  await page.getByRole('button',{name:'Combine into PDF'}).click();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuetext','Uploading documents');
  await expect(page.getByRole('button',{name:'Arrange files'})).toBeDisabled();
  await expect(page.getByLabel('File name',{exact:true})).toBeDisabled();
  release();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow','100');
  await expect(page.getByRole('link',{name:'Download PDF'})).toBeVisible();
});

test('all text-based outputs have correct MIME, filename, and ordered content',async({request})=>{
  const JSZip=(await import('jszip')).default;
  const source=await pdf('EXPORT CONTENT <script> & test');
  for(const format of ['docx','txt','md','html']) {
    const response=await request.post('/api/convert',{multipart:{files:{name:'source.pdf',mimeType:'application/pdf',buffer:source},filename:`bundle.${format}`,format}});
    expect(response.status(),await response.text()).toBe(200);
    expect(response.headers()['content-disposition']).toContain(`bundle.${format}"`);
    const data=await response.body();
    if(format==='docx') {
      expect(response.headers()['content-type']).toContain('wordprocessingml');
      const zip=await JSZip.loadAsync(data);
      expect(await zip.file('word/document.xml')!.async('string')).toContain('EXPORT CONTENT');
    } else {
      const text=data.toString('utf8');expect(text).toContain('EXPORT CONTENT');
      if(format==='html'){expect(response.headers()['content-type']).toContain('text/html');expect(text).toContain('&lt;script&gt;');expect(text).not.toContain('<script>');}
      if(format==='md')expect(text).toContain('## Page 1');
      if(format==='txt')expect(response.headers()['content-type']).toContain('text/plain');
    }
  }
  const unsupported=await request.post('/api/convert',{multipart:{files:{name:'source.pdf',mimeType:'application/pdf',buffer:source},format:'exe'}});
  expect(unsupported.status()).toBe(400);
});

test('non-PDF stream carries the right download type and image-only pages are explained',async()=>{
  const {readConversionStream}=await import('../src/lib/conversion/progress');
  const form=new FormData();form.append('files',new Blob([await pdf('STREAMED WORD')]),'word.pdf');form.append('format','docx');
  const response=await fetch('http://localhost:3210/api/convert',{method:'POST',body:form,headers:{Accept:'application/x-folio-stream'}});
  const result=await readConversionStream(response,()=>{});
  expect(result.name).toBe('combined.docx');expect(result.blob.type).toContain('wordprocessingml');
  const empty=await PDFDocument.create();empty.addPage();
  const scan=new FormData();scan.append('files',new Blob([new Uint8Array(await empty.save())]),'blank.pdf');scan.append('format','txt');
  const text=await fetch('http://localhost:3210/api/convert',{method:'POST',body:scan});
  expect(text.status).toBe(200);expect(await text.text()).toContain('no extractable text');
});

test('output selection updates controls, downloads Word and clears stale results',async({page})=>{
  await openWorkspace(page);
  await page.getByLabel('Upload documents').setInputFiles({name:'source.pdf',mimeType:'application/pdf',buffer:await pdf('WORD DOWNLOAD')});
  await page.getByLabel('Output format').selectOption('docx');
  await expect(page.locator('.filename-input')).toContainText('.docx');
  await expect(page.locator('.format-description')).toContainText('not preserved');
  await page.getByRole('button',{name:'Combine into DOCX'}).click();
  await expect(page.getByRole('link',{name:'Download DOCX'})).toBeVisible();
  const download=page.waitForEvent('download');await page.getByRole('link',{name:'Download DOCX'}).click();expect((await download).suggestedFilename()).toBe('combined.docx');
  await page.getByLabel('Output format').selectOption('txt');
  await expect(page.getByRole('link',{name:'Download DOCX'})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Combine into TXT'})).toBeEnabled();
  await expect(page.getByRole('progressbar')).toHaveCount(0);
});

test('dragging shows a floating preview, placeholder and destination cue before dropping',async({page})=>{
  await openWorkspace(page);
  await page.getByLabel('Upload documents').setInputFiles([
    {name:'first.txt',mimeType:'text/plain',buffer:Buffer.from('FIRST')},
    {name:'second.txt',mimeType:'text/plain',buffer:Buffer.from('SECOND')},
    {name:'third.txt',mimeType:'text/plain',buffer:Buffer.from('THIRD')},
  ]);
  await page.getByRole('button',{name:'Arrange files'}).click();
  const handle=page.getByRole('button',{name:'Drag first.txt to reorder'});
  const box=(await handle.boundingBox())!;
  const second=(await page.locator('.manager-list li').nth(1).boundingBox())!;
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
  await page.mouse.move(box.x+box.width/2+10,box.y+box.height/2+10,{steps:3});
  await expect(page.locator('.drag-ghost')).toContainText('first.txt');
  await page.mouse.move(box.x+box.width/2,second.y+second.height*.7,{steps:12});
  await expect(page.locator('.sort-placeholder')).toHaveCount(1);
  await expect(page.locator('.drop-cue')).toHaveCount(1);
  await page.screenshot({path:'test-results/drag-feedback.png',animations:'disabled'});
  await page.mouse.up();
  await expect(page.locator('.manager-list .file-info strong').nth(1)).toHaveText('first.txt');
  await expect(page.locator('.drag-ghost')).toHaveCount(0);
});

test('export status clears the preview in both themes and at phone widths',async({page})=>{
  await openWorkspace(page);
  await page.getByLabel('Output format',{exact:true}).selectOption('md');
  await page.getByLabel('Upload documents').setInputFiles({name:'alignment.pdf',mimeType:'application/pdf',buffer:await pdf('ALIGNMENT CHECK')});
  await page.getByRole('button',{name:'Combine into MD'}).click();
  await expect(page.getByRole('link',{name:'Download MD'})).toBeVisible();
  for(const theme of ['light','dark']) {
    if(theme==='dark')await page.getByRole('button',{name:'Switch to dark mode'}).click();
    for(const width of [1280,375]) {
      await page.setViewportSize({width,height:900});
      const sheet=(await page.locator('.output-preview .preview-sheet').boundingBox())!;
      const label=(await page.locator('.output-preview .preview-label').boundingBox())!;
      const stage=(await page.locator('.output-preview').boundingBox())!;
      expect(label.y-(sheet.y+sheet.height)).toBeGreaterThanOrEqual(10);
      expect(Math.abs(label.x+label.width/2-(stage.x+stage.width/2))).toBeLessThan(2);
      expect(label.y+label.height).toBeLessThan(stage.y+stage.height);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      await page.screenshot({path:`test-results/export-alignment-${theme}-${width}.png`,animations:'disabled'});
    }
  }
});

test('the larger dot field responds to pointer and keyboard without a visible caption',async({page})=>{
  await openWorkspace(page);
  const field=page.getByRole('button',{name:'Play a ripple through the dots'});
  await expect(field).toBeVisible();
  await expect(field).toHaveText('');
  expect((await field.boundingBox())!.width).toBe(360);
  const canvas=field.locator('canvas');
  await expect.poll(()=>canvas.evaluate(e=>{const node=e as HTMLCanvasElement;return node.getContext('2d')!.getImageData(0,0,node.width,node.height).data.some(value=>value>0);})).toBe(true);
  const before=await canvas.evaluate(e=>(e as HTMLCanvasElement).toDataURL());
  await field.hover();
  await expect.poll(()=>canvas.evaluate(e=>(e as HTMLCanvasElement).toDataURL())).not.toBe(before);
  await page.mouse.move(20,20);
  await field.focus();
  await page.keyboard.press('Enter');
  await expect(field).toBeFocused();
  await page.emulateMedia({reducedMotion:'reduce'});
  await field.click();
  await expect(page.getByRole('button',{name:'Browse files'})).toBeEnabled();
  await page.screenshot({path:'test-results/dots-reduced-motion.png',fullPage:true,animations:'disabled'});
});
