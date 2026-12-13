'use client';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { IconFileText, IconLoader2 } from '@tabler/icons-react';
import { extension, TEXT_EXTENSIONS } from '@/lib/formats';

type Preview = {image?:string;text?:string;label:string};
export function FilePreview({file}:{file:File}) {
  const root=useRef<HTMLDivElement>(null);
  const [preview,setPreview]=useState<Preview|null>(null);
  useEffect(()=>{
    let cancelled=false;
    let revoke:string|undefined;
    let destroy:(()=>void)|undefined;
    async function load() {
      try {
        const ext=extension(file.name);
        let next:Preview;
        if(['png','jpg','jpeg'].includes(ext)) {
          revoke=URL.createObjectURL(file);next={image:revoke,label:'Image preview'};
        } else if(ext==='pdf') {
          const pdfjs=await import('pdfjs-dist');
          if(cancelled)return;
          pdfjs.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';
          const task=pdfjs.getDocument({data:await file.arrayBuffer()});
          destroy=()=>{void task.destroy();};
          const pdf=await task.promise;
          if(cancelled)return;
          const page=await pdf.getPage(1);
          const base=page.getViewport({scale:1});
          const viewport=page.getViewport({scale:Math.min(220/base.width,260/base.height)});
          const canvas=document.createElement('canvas');
          canvas.width=viewport.width;canvas.height=viewport.height;
          await page.render({canvas,viewport}).promise;
          next={image:canvas.toDataURL('image/png'),label:`Page 1 of ${pdf.numPages}`};
          await task.destroy();destroy=undefined;
        } else if(['docx','pptx','odt','odp','xlsx'].includes(ext)) {
          const {default:JSZip}=await import('jszip');
          const zip=await JSZip.loadAsync(file);
          const entry=ext==='docx'?zip.file('word/document.xml'):ext==='pptx'?zip.file('ppt/slides/slide1.xml'):ext==='xlsx'?zip.file('xl/sharedStrings.xml'):zip.file('content.xml');
          // Check the ZIP directory size before inflating an XML preview.
          const size=(entry as unknown as {_data?:{uncompressedSize?:number}})?._data?.uncompressedSize;
          if(!entry||size===undefined||size>2*1024*1024)throw new Error('No small excerpt available');
          const xml=new DOMParser().parseFromString(await entry.async('text'),'application/xml');
          if(xml.querySelector('parsererror'))throw new Error('Invalid XML');
          const nodes=Array.from(xml.getElementsByTagName('*')).filter(node=>['t','p','h'].includes(node.localName)&&!Array.from(node.getElementsByTagName('*')).some(child=>['t','p','h'].includes(child.localName)));
          const text=nodes.map(node=>node.textContent).join(' ').trim().slice(0,650);
          if(!text)throw new Error('No text');
          next={text,label:ext==='pptx'?'First slide excerpt':'Content excerpt'};
        } else if(TEXT_EXTENSIONS.includes(ext)) {
          let text=await file.slice(0,12000).text();
          if(['html','htm','xml'].includes(ext))text=new DOMParser().parseFromString(text,'text/html').body.textContent||'';
          next={text:text.slice(0,650),label:'Content excerpt'};
        } else next={label:'Preview unavailable'};
        if(!cancelled)setPreview(next);
      } catch {if(!cancelled)setPreview({label:'Preview unavailable'});}
    }
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();void load();}
    },{rootMargin:'100px'});
    if(root.current)observer.observe(root.current);
    return ()=>{cancelled=true;observer.disconnect();if(revoke)URL.revokeObjectURL(revoke);destroy?.();};
  },[file]);
  return <div ref={root} className="file-preview" aria-label={`${file.name}: ${preview?.label||'Loading preview'}`}>
    <div className="thumbnail">{!preview?<IconLoader2 size={18} className="spin"/>:preview.image?<Image src={preview.image} alt={`Preview of ${file.name}`} width={110} height={130} unoptimized/>:preview.text?<p>{preview.text}</p>:<IconFileText size={25} stroke={1.3}/>}</div>
    <span>{preview?.label||'Loading…'}</span>
  </div>;
}
