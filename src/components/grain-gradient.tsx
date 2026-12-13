/** Static grain and color accents; decorative and separate from document controls. */
export function GrainGradient({variant='seal'}:{variant?:'seal'|'wash'}) {
  if(variant==='wash')return <span className="header-color-wash" aria-hidden="true"><span className="wash-pigment"/><span className="wash-grain"/></span>;
  return <span className="grain-accent grain-accent-seal" aria-hidden="true"><span className="grain-seal-surface"/></span>;
}
