'use client';
import { useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { DndContext, DragOverlay, PointerSensor, KeyboardSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, useSortable, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { IconArrowDown, IconArrowUp, IconCheck, IconGripVertical, IconPlus, IconX } from '@tabler/icons-react';
import { ACCEPT, extension, formatSize } from '@/lib/formats';
import { FilePreview } from './file-preview';
export type FileEntry={id:string;file:File};
type RowProps={entry:FileEntry;index:number;count:number;placement:'before'|'after'|null;onMove:(from:number,to:number)=>void;onRemove:(id:string)=>void};
function SortableFile({entry,index,count,placement,onMove,onRemove}:RowProps) {
  const {attributes,listeners,setNodeRef,transform,transition,isDragging}=useSortable({id:entry.id});
  return <li ref={setNodeRef} style={{transform:CSS.Transform.toString(transform),transition}} className={`${isDragging?'sort-placeholder':''} ${placement?`drop-${placement}`:''}`} data-file-id={entry.id}>
    {placement&&<span className={`drop-cue ${placement}`} aria-hidden="true">Drop at position {index+1}</span>}
    <span className="file-number">{String(index+1).padStart(2,'0')}</span><button className="drag-handle" {...attributes} {...listeners} aria-label={`Drag ${entry.file.name} to reorder`}><IconGripVertical size={19}/></button><FilePreview file={entry.file}/><div className="file-info"><strong title={entry.file.name}>{entry.file.name}</strong><span>{extension(entry.file.name).toUpperCase()} <span className="toolbar-dot">·</span> {formatSize(entry.file.size)}</span><small>{index===0?'Opens your document':index===count-1?'Closes your document':`Document ${index+1} in your export`}</small></div><div className="file-actions"><button disabled={index===0} aria-label={`Move ${entry.file.name} up`} onClick={()=>onMove(index,index-1)}><IconArrowUp size={17}/></button><button disabled={index===count-1} aria-label={`Move ${entry.file.name} down`} onClick={()=>onMove(index,index+1)}><IconArrowDown size={17}/></button><button aria-label={`Remove ${entry.file.name}`} onClick={()=>onRemove(entry.id)}><IconX size={17}/></button></div>
  </li>;
}
export function FileManager({files,onClose,onAdd,onMove,onRemove,error}:{error:string;files:FileEntry[];onClose:()=>void;onAdd:(files:File[])=>void;onMove:(from:number,to:number)=>void;onRemove:(id:string)=>void}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const input=useRef<HTMLInputElement>(null);
  const [dragged,setDragged]=useState<string|null>(null);
  const [over,setOver]=useState<string|null>(null);
  const [announcement,setAnnouncement]=useState('');
  const reduced=useReducedMotion();
  const sensors=useSensors(useSensor(PointerSensor,{activationConstraint:{distance:5}}),useSensor(KeyboardSensor,{coordinateGetter:sortableKeyboardCoordinates}));
  const active=files.find(file=>file.id===dragged);
  const activeIndex=files.findIndex(file=>file.id===dragged);
  useEffect(()=>{
    const element=dialog.current;
    const oldOverflow=document.body.style.overflow;
    const previousFocus=document.activeElement as HTMLElement|null;
    if(element&&!element.open)element.showModal();
    document.body.style.overflow='hidden';
    return ()=>{document.body.style.overflow=oldOverflow;previousFocus?.focus();};
  },[]);
  return <dialog ref={dialog} className="file-manager" aria-labelledby="manager-title" aria-describedby="manager-description" onClose={onClose} onCancel={event=>{if(dragged)event.preventDefault();}} onKeyDown={event=>{
    if(event.key!=='Tab')return;
    const controls=Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), [href], [tabindex="0"]'));
    const first=controls[0],last=controls[controls.length-1];
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
  }} onClick={event=>{if(event.target===event.currentTarget)onClose();}}>
    <div className="manager-inner">
      <header className="manager-header"><div><h2 id="manager-title">Make room for the right order.</h2><p id="manager-description">Drag from the handle, or use the arrows. Files snap into their new position.</p></div><button className="icon-button" onClick={onClose} aria-label="Close file manager" autoFocus><IconX size={21}/></button></header>
      <div className="manager-toolbar"><span>{files.length} {files.length===1?'document':'documents'} <span className="toolbar-dot">·</span> {formatSize(files.reduce((n,f)=>n+f.file.size,0))}</span><button className="secondary" onClick={()=>input.current?.click()}><IconPlus size={16}/> Add files</button><input ref={input} type="file" tabIndex={-1} multiple accept={ACCEPT} className="sr-only" aria-label="Add more documents" onChange={e=>{onAdd(Array.from(e.target.files||[]));e.target.value='';}}/></div>
      {error&&<div className="manager-error" role="alert">{error}</div>}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={event=>{setDragged(String(event.active.id));setOver(String(event.active.id));}} onDragOver={event=>setOver(event.over?String(event.over.id):null)} onDragCancel={()=>{setDragged(null);setOver(null);setAnnouncement('Reordering cancelled. Original order kept.');}} onDragEnd={event=>{
        if(event.over&&event.active.id!==event.over.id){const from=files.findIndex(file=>file.id===event.active.id),to=files.findIndex(file=>file.id===event.over?.id);if(from>=0&&to>=0){onMove(from,to);setAnnouncement(`Moved ${files[from].file.name} to position ${to+1}.`);}}
        setDragged(null);setOver(null);
      }}>
        <div className="manager-scroll"><SortableContext items={files.map(file=>file.id)} strategy={verticalListSortingStrategy}><ol className="file-list manager-list">{files.map((entry,index)=><SortableFile key={entry.id} entry={entry} index={index} count={files.length} placement={over===entry.id&&dragged!==entry.id?(activeIndex>index?'before':'after'):null} onMove={onMove} onRemove={onRemove}/>)}</ol></SortableContext>{!files.length&&<div className="manager-empty"><h3>A fresh page.</h3><p>Add some documents to start arranging your export.</p><button className="primary" onClick={()=>input.current?.click()}><IconPlus size={17}/> Add files</button></div>}</div>
        <DragOverlay dropAnimation={reduced?null:{duration:180,easing:'cubic-bezier(.2,.8,.2,1)'}}>{active&&<div className="drag-ghost"><IconGripVertical size={19}/><FilePreview file={active.file}/><div><strong>{active.file.name}</strong><span>{extension(active.file.name).toUpperCase()} · {formatSize(active.file.size)}</span><small>Release to place {over?`at position ${files.findIndex(file=>file.id===over)+1}`:''}</small></div></div>}</DragOverlay>
      </DndContext>
      <div className="manager-bottom"><p><IconCheck size={15}/> {active?'Release to set the new order.':'Order updates as you arrange.'}</p><button className="primary" onClick={onClose}>Done arranging <IconCheck size={17}/></button></div><p className="sr-only" role="status">{announcement}</p>
    </div>
  </dialog>;
}
