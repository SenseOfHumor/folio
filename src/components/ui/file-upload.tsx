'use client';
// Adapted from Aceternity UI's File Upload (Manu Arora).
// https://ui.aceternity.com/components/file-upload
import { useSyncExternalStore } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useDropzone } from 'react-dropzone';
import { IconArrowUp, IconFileText, IconPlus } from '@tabler/icons-react';
import { ACCEPT } from '@/lib/formats';

const subscribeReady=()=>()=>{};

export function FileUpload({onChange,disabled}:{onChange:(files:File[])=>void;disabled:boolean}) {
  const reduced = useReducedMotion();
  const hydrated=useSyncExternalStore(subscribeReady,()=>true,()=>false);
  const unavailable=disabled||!hydrated;
  const {getRootProps,getInputProps,isDragActive,open} = useDropzone({onDrop:onChange,multiple:true,disabled:unavailable,noClick:true,noKeyboard:true});
  return <div {...getRootProps()}><motion.div className={`drop-zone ${isDragActive?'drag-active':''}`} whileHover={reduced ? undefined : 'hover'} animate={isDragActive ? 'hover' : 'rest'}>
    <input {...getInputProps()} accept={ACCEPT} aria-label="Upload documents" />
    <div className="paper-scene" aria-hidden="true">
      <motion.div className="paper paper-back" variants={{rest:{rotate:-13,x:-35,y:8},hover:{rotate:-20,x:-48,y:1}}} transition={{type:'spring',stiffness:260,damping:22}}><span className="paper-type word">DOCX</span><i/><i/><i/><i/></motion.div>
      <motion.div className="paper paper-middle" variants={{rest:{rotate:12,x:35,y:6},hover:{rotate:20,x:48,y:0}}} transition={{type:'spring',stiffness:260,damping:22}}><span className="paper-type slides">PPTX</span><div className="slide-shape"/><i/></motion.div>
      <motion.div className="paper paper-front" variants={{rest:{y:0},hover:{y:-12}}} transition={{type:'spring',stiffness:260,damping:22}}><IconFileText size={27} stroke={1.3}/><i/><i/><i/><span className="paper-type pdf">PDF</span></motion.div>
      <span className="upload-orb"><IconArrowUp size={19}/></span>
    </div>
    <h2>{isDragActive?'Drop them right here':'Good things come together.'}</h2>
    <p>Drag & drop your documents here</p>
    <div className="or-line"><span/>or<span/></div>
    <button className="primary browse" onClick={open} disabled={unavailable}><IconPlus size={18}/> Browse files</button>
    <small>Up to 20 files · 25 MB each · 100 MB total</small>
  </motion.div></div>;
}
