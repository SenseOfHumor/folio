'use client';
import { useId } from 'react';

/** Decorative, static prismatic ribbon. Texture stays inside the gradient shapes. */
export function GrainGradient({variant='ribbon'}:{variant?:'ribbon'|'seal'}) {
  const id=useId().replace(/:/g,'');
  return <span className={`grain-accent grain-accent-${variant}`} aria-hidden="true">
    {variant==='ribbon'?<svg viewBox="0 0 300 180" fill="none">
      <defs>
        <linearGradient id={`${id}-front`} x1="35" y1="120" x2="244" y2="50" gradientUnits="userSpaceOnUse"><stop stopColor="#304aa3"/><stop offset=".35" stopColor="#7c9fef"/><stop offset=".65" stopColor="#c1b5db"/><stop offset="1" stopColor="#e5b8a1"/></linearGradient>
        <linearGradient id={`${id}-back`} x1="40" y1="120" x2="232" y2="44" gradientUnits="userSpaceOnUse"><stop stopColor="#6177be"/><stop offset=".38" stopColor="#aaa6ce"/><stop offset=".72" stopColor="#587ce0"/><stop offset="1" stopColor="#3047a3"/></linearGradient>
        <filter id={`${id}-texture`} x="-10%" y="-40%" width="120%" height="180%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" stitchTiles="stitch" result="grain"/><feColorMatrix in="grain" type="saturate" values="0"/><feComposite in2="SourceGraphic" operator="in" result="clipped"/><feBlend in="SourceGraphic" in2="clipped" mode="soft-light"/></filter>
      </defs>
      <g strokeWidth="39" strokeLinecap="round" filter={`url(#${id}-texture)`}>
        <path d="M48 116C43 89 96 61 145 47C190 33 226 37 240 62C252 85 234 104 209 115" stroke={`url(#${id}-back)`}/>
        <path d="M48 116C70 139 124 137 170 122C207 110 231 88 240 62" stroke={`url(#${id}-front)`}/>
      </g>
    </svg>:<span className="grain-seal-surface"/>}
  </span>;
}
