'use client';
import { GrainGradient } from './grain-gradient';
import { IconArrowUpRight, IconLayersIntersect, IconArrowUp } from '@tabler/icons-react';
export function SiteFooter({onUpload,disabled}:{onUpload:()=>void;disabled:boolean}) {
  return <footer className="site-footer"><div className="footer-top"><p>All those loose ends.<br/>One place to bring them together.</p><a href="#workspace" className="footer-back">Back to your workspace <IconArrowUp size={16}/></a></div><button className="footer-cta" disabled={disabled} onClick={onUpload}><span>Bring it<br/><span className="footer-outline">all together.</span></span><span className="footer-arrow"><GrainGradient variant="seal"/><IconArrowUpRight stroke={1.1}/></span></button><div className="footer-bottom"><a href="#" className="footer-brand"><IconLayersIntersect size={25}/> folio.</a><span>Different files. One beautiful PDF.</span><span>Made with care. Combined with Folio.</span></div></footer>;
}
