'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { IconArrowDown, IconArrowRight, IconCheck, IconChevronDown, IconDownload, IconFileText, IconLayersIntersect, IconLoader2, IconLock, IconShieldCheck, IconX } from '@tabler/icons-react';
import { FileManager } from '@/components/file-manager';
import { ThemeToggle } from '@/components/theme-toggle';
import { SiteFooter } from '@/components/site-footer';
import { readConversionStream, type ConversionProgress } from '@/lib/conversion/progress';
import { FileUpload } from '@/components/ui/file-upload';
import { GrainGradient } from '@/components/grain-gradient';
import { OUTPUTS, type OutputFormat } from '@/lib/outputs';
import { ACCEPT, formatSize, validateFiles } from '@/lib/formats';
type Entry = {id:string;file:File};
type Result = {url:string;name:string;pages:number;size:number};

export default function Home() {
  const [files,setFiles] = useState<Entry[]>([]);
  const [format,setFormat] = useState<OutputFormat>('pdf');
  const [filename,setFilename] = useState('combined');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [result,setResult] = useState<Result|null>(null);
  const [help,setHelp] = useState(false);
  const [managerOpen,setManagerOpen] = useState(false);
  const [progress,setProgress] = useState<ConversionProgress|null>(null);
  const addInput = useRef<HTMLInputElement>(null);
  const total = files.reduce((sum,f)=>sum+f.file.size,0);
  useEffect(()=>()=>{if(result)URL.revokeObjectURL(result.url);},[result]);
  function clearResult(){setResult(null);setError('');setProgress(null);}
  function addFiles(incoming:File[]) {
    if(busy || !incoming.length)return;
    const merged = [...files,...incoming.map(file=>({id:crypto.randomUUID(),file}))];
    const problem = validateFiles(merged.map(f=>f.file));
    if(problem){setError(problem);return;}
    clearResult();setFiles(merged);
  }
  function move(from:number,to:number){if(to<0||to>=files.length||busy)return;clearResult();setFiles(prev=>{const next=[...prev];next.splice(to,0,next.splice(from,1)[0]);return next;});}
  async function combine(){
    setError('');setResult(null);setProgress(null);setBusy(true);
    const form = new FormData();files.forEach(f=>form.append('files',f.file));form.append('filename',filename);form.append('format',format);
    try {
      const response=await fetch('/api/convert',{method:'POST',body:form,headers:{Accept:'application/x-folio-stream'}});
      if(!response.ok){const body=await response.json();throw new Error(body.error||'Conversion failed. Please try again.');}
      const {blob,name,pages}=await readConversionStream(response,setProgress);
      setResult({url:URL.createObjectURL(blob),name,pages,size:blob.size});
    } catch(err){setError(err instanceof Error?err.message:'Connection interrupted. Please try again.');}
    finally{setBusy(false);}
  }
  return <MotionConfig reducedMotion="user"><div className="app-shell">
    <header className="header"><Link href="/" className="brand" aria-label="Folio home"><span className="brand-mark"><IconLayersIntersect size={24} stroke={1.7}/></span>folio<span className="brand-dot">.</span></Link><nav aria-label="Main navigation"><a className="nav-active" href="#workspace">Combine files</a><button onClick={()=>setHelp(!help)} aria-expanded={help} aria-controls="how-it-works">How it works <IconChevronDown size={14}/></button></nav><span className="header-note"><IconLock size={14}/> No account needed</span><ThemeToggle/></header>
    <main>
      <section className="intro"><h1>Different files.<br/>One <span>beautiful PDF.</span></h1><p>Bring your documents together, in just a few clicks.<br className="desktop-break"/> Drop them in, arrange them, and choose your output format.</p><GrainGradient/><div className="intro-detail"><span className="tiny-dot"/> Less file juggling. More getting things done.</div></section>
      <AnimatePresence>{help&&<motion.section id="how-it-works" className="help" initial={{height:0,opacity:0}} animate={{height:'auto',opacity:1}} exit={{height:0,opacity:0}}><div><h2>A few files. Three simple steps.</h2><ol><li><strong>Add your documents.</strong> Mix PDFs, Office files, text, and images.</li><li><strong>Choose the order.</strong> Drag files or use the arrow buttons.</li><li><strong>Combine and download.</strong> Your files become one PDF.</li></ol><p>Files are processed on this server and its conversion service. Folio doesn’t keep an upload history; temporary conversion files are removed after processing.</p></div></motion.section>}</AnimatePresence>
      <section className="workspace" id="workspace" aria-label="Combine documents workspace">
        <div className="input-panel"><div className="panel-top"><h2>Your documents <span className="count">{files.length.toString().padStart(2,'0')}</span></h2>{files.length>0?<button className="text-button" disabled={busy} onClick={()=>{setFiles([]);clearResult();}}>Clear all</button>:<span className="panel-hint">A little of everything is welcome</span>}</div>
          <FileUpload onChange={addFiles} disabled={busy}/>
          <div className="format-strip"><span>Works with</span><div>{['PDF','DOCX','PPTX','TXT','MD'].map(f=><span key={f} className={`format-badge ${f.toLowerCase()}`}>{f}</span>)}<span className="and-more" title="Also supports DOC, PPT, XLS/XLSX, OpenDocument, RTF, CSV, JSON, XML, YAML, HTML, PNG and JPG">+ more</span></div></div>
          {files.length>0&&<div className="queue-summary"><div className="queue-stack" aria-hidden="true">{files.slice(0,3).map(entry=><span key={entry.id}><IconFileText size={21}/></span>)}</div><div className="queue-summary-copy"><strong>{files.length} {files.length===1?'document':'documents'} ready to combine</strong><p>{files.slice(0,2).map(entry=>entry.file.name).join(', ')}{files.length>2?` +${files.length-2} more`:''}</p></div><button className="secondary" disabled={busy} onClick={()=>setManagerOpen(true)}>Arrange files <IconArrowRight size={16}/></button></div>}
          <input ref={addInput} type="file" multiple accept={ACCEPT} className="sr-only" onChange={e=>{addFiles(Array.from(e.target.files||[]));e.target.value='';}} aria-label="Upload additional documents"/>
        </div>
        <aside className="output-panel"><div className="panel-top"><h2>Your export</h2><span className="output-dot"/></div><div className={`output-preview ${result?'ready':''}`} aria-hidden="true"><div className="preview-sheet"><div className="preview-logo"><IconLayersIntersect size={16}/><span>folio.</span></div><div className="preview-title-line"/><div className="preview-line"/><div className="preview-line short"/><div className="preview-divider"/><div className="preview-line"/><div className="preview-line"/><div className="preview-line short"/><span className="preview-pdf">{format.toUpperCase()}</span></div><span className="preview-label">{result?<><IconCheck size={13}/> Ready to download</>:<><IconLayersIntersect size={13}/> Everything, together</>}</span></div>
          <div className="output-controls"><label htmlFor="output-format">Output format</label><select id="output-format" className="output-select" disabled={busy} value={format} onChange={e=>{setFormat(e.target.value as OutputFormat);clearResult();}}>{Object.entries(OUTPUTS).map(([key,value])=><option key={key} value={key}>{value.label} (.{key})</option>)}</select><p className="format-description">{OUTPUTS[format].description}{format!=='pdf'&&' Scanned pages need OCR; image-only pages are marked.'}</p><label htmlFor="filename">File name</label><div className="filename-input"><input id="filename" value={filename} maxLength={100} onChange={e=>{setFilename(e.target.value);if(result)setResult(null);}} disabled={busy} placeholder="combined"/><span>.{format}</span></div><div className="summary"><span>{files.length} {files.length===1?'document':'documents'}</span><span>{formatSize(total)}</span></div>
          <div aria-live="polite" className="status">{(busy||result)&&<div className={`conversion-progress ${result?'is-complete':''}`}><div className="progress-heading"><strong>{result?`Your ${format.toUpperCase()} is ready`:!progress?'Uploading documents…':progress.phase==='merging'?'Preparing your download…':'Converting documents…'}</strong><span>{result?'100%':progress?`${Math.floor(progress.completed/(progress.total+1)*100)}%`:''}</span></div><div className={`progress-track ${!progress&&!result?'indeterminate':''}`} role="progressbar" aria-label="Conversion progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={result?100:progress?Math.floor(progress.completed/(progress.total+1)*100):undefined} aria-valuetext={!progress&&!result?'Uploading documents':undefined}><span style={{width:result?'100%':progress?`${Math.floor(progress.completed/(progress.total+1)*100)}%`:'35%'}}/></div><p className="progress-detail">{result?`${result.pages} ${format==='pdf'?(result.pages===1?'page':'pages'):(result.pages===1?'source page':'source pages')} · ${formatSize(result.size)} · All together.`:progress?<>{progress.completed} of {progress.total} documents converted<span title={progress.filename}>{progress.phase==='merging'?'Putting the finishing touches on your download.':progress.filename}</span></>:'Your files are on their way. Conversion starts next.'}</p></div>}</div>
          {result?<a className="primary combine" href={result.url} download={result.name}><IconDownload size={18}/> Download {format.toUpperCase()}</a>:<button className="primary combine" disabled={!files.length||busy} onClick={combine}>{busy?<IconLoader2 className="spin" size={18}/>:<IconLayersIntersect size={18}/>} {busy?'Combining…':`Combine into ${format.toUpperCase()}`}{!busy&&<IconArrowRight className="button-arrow" size={17}/>}</button>}
          {result&&<button className="text-button start-over" onClick={()=>{setFiles([]);clearResult();}}>Start a new document <IconArrowRight size={14}/></button>}
          <p className="output-note"><IconShieldCheck size={14}/> No sign-up. No upload history.</p></div>
        </aside>
      </section>
      {error&&!managerOpen&&<div className="error" role="alert"><div><strong>Let’s fix that</strong><p>{error}</p></div><button onClick={()=>setError('')} aria-label="Dismiss error"><IconX size={18}/></button></div>}
      <section className="bottom-notes" aria-label="Conversion details"><div><IconLayersIntersect size={20}/><p><strong>Mix your formats</strong><span>Documents, slides, text, and PDFs.</span></p></div><div><IconArrowDown size={20}/><p><strong>Your order, preserved</strong><span>The first file in is the first page out.</span></p></div><div><IconShieldCheck size={20}/><p><strong>Made for the moment</strong><span>Processed for download, without an archive.</span></p></div></section>
    </main>
    <SiteFooter disabled={busy} onUpload={()=>{if(!busy){document.getElementById('workspace')?.scrollIntoView({behavior:'smooth'});addInput.current?.click();}}}/>
    {managerOpen&&<FileManager files={files} onClose={()=>setManagerOpen(false)} onAdd={addFiles} onMove={move} onRemove={id=>{clearResult();setFiles(prev=>prev.filter(entry=>entry.id!==id));}} error={error}/>}
  </div></MotionConfig>;
}
