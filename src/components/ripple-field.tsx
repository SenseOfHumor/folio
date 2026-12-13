'use client';
import { useEffect, useRef } from 'react';

const WIDTH=300, HEIGHT=168;
type Dot={x:number;y:number;dx:number;dy:number;vx:number;vy:number;depth:number};
type Ripple={x:number;y:number;start:number};

export function RippleField() {
  const canvas=useRef<HTMLCanvasElement>(null);
  const play=useRef<(x?:number,y?:number)=>void>(()=>{});
  useEffect(()=>{
    const element=canvas.current;
    if(!element)return;
    const context=element.getContext('2d');
    if(!context)return;
    const density=Math.min(window.devicePixelRatio||1,2);
    element.width=WIDTH*density;element.height=HEIGHT*density;
    context.scale(density,density);
    const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
    const dots:Dot[]=Array.from({length:21*10},(_,index)=>{
      const col=index%21,row=Math.floor(index/21);
      const wave=Math.sin(col*.36+row*.28);
      return {x:22+col*12.8,y:24+row*12.4+wave*9,dx:0,dy:0,vx:0,vy:0,depth:(wave+1)/2};
    });
    let pointer:{x:number;y:number}|null=null;
    let ripples:Ripple[]=[];
    let frame=0,previous=0,visible=true;
    let muted='#71809a',accent='#315ee9';
    function palette(){
      const style=getComputedStyle(document.documentElement);
      muted=style.getPropertyValue('--muted').trim()||muted;
      accent=style.getPropertyValue('--blue').trim()||accent;
    }
    function draw(time:number) {
      frame=0;
      const dt=Math.min(previous?(time-previous)/16.67:1,2);previous=time;
      ripples=ripples.filter(ripple=>time-ripple.start<1250);
      context!.clearRect(0,0,WIDTH,HEIGHT);
      let settling=false;
      for(const dot of dots) {
        let tx=0,ty=0,energy=0;
        if(pointer) {
          const px=dot.x-pointer.x,py=dot.y-pointer.y;
          const distance=Math.hypot(px,py);
          const force=Math.max(0,1-distance/83);
          tx=px/(distance||1)*force*19;ty=py/(distance||1)*force*19;
          energy=force;
        }
        for(const ripple of ripples) {
          const px=dot.x-ripple.x,py=dot.y-ripple.y;
          const distance=Math.hypot(px,py),age=time-ripple.start;
          const front=distance-age*.29;
          const strength=Math.sin(front*.11)*Math.exp(-Math.abs(front)/28)*13*(1-age/1250);
          tx+=px/(distance||1)*strength;ty+=py/(distance||1)*strength;
          energy=Math.max(energy,Math.exp(-Math.abs(front)/30)*(1-age/1250));
        }
        if(preference.matches){dot.dx=dot.dy=dot.vx=dot.vy=0;}
        else {
          dot.vx=(dot.vx+(tx-dot.dx)*.16)*.73;dot.vy=(dot.vy+(ty-dot.dy)*.16)*.73;
          dot.dx+=dot.vx*dt;dot.dy+=dot.vy*dt;
          if(Math.abs(dot.vx)+Math.abs(dot.vy)+Math.abs(tx-dot.dx)+Math.abs(ty-dot.dy)>.05)settling=true;
        }
        context!.globalAlpha=.27+dot.depth*.3+energy*.4;
        context!.fillStyle=energy>.12?accent:muted;
        context!.beginPath();context!.arc(dot.x+dot.dx,dot.y+dot.dy,1.35+dot.depth*.45+energy*1.1,0,Math.PI*2);context!.fill();
      }
      context!.globalAlpha=1;
      if(!preference.matches&&visible&&!document.hidden&&(settling||ripples.length))frame=requestAnimationFrame(draw);
      else previous=0;
    }
    function wake(){if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(draw);}
    function position(event:PointerEvent){const rect=element!.getBoundingClientRect();return{x:(event.clientX-rect.left)/rect.width*WIDTH,y:(event.clientY-rect.top)/rect.height*HEIGHT};}
    function move(event:PointerEvent){if(event.pointerType==='touch')return;pointer=position(event);wake();}
    function leave(){pointer=null;wake();}
    play.current=(x=WIDTH/2,y=HEIGHT/2)=>{
      if(preference.matches){pointer={x,y};wake();return;}
      ripples=[...ripples.slice(-3),{x,y,start:performance.now()}];wake();
    };
    const theme=new MutationObserver(()=>{palette();wake();});
    theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    const observer=new IntersectionObserver(entries=>{
      visible=entries[0]?.isIntersecting??false;
      if(visible)wake();else {cancelAnimationFrame(frame);frame=0;previous=0;ripples=[];}
    });
    function visibility(){if(document.hidden){cancelAnimationFrame(frame);frame=0;previous=0;ripples=[];}else wake();}
    element.addEventListener('pointermove',move);element.addEventListener('pointerleave',leave);
    document.addEventListener('visibilitychange',visibility);
    preference.addEventListener('change',wake);
    observer.observe(element);palette();wake();
    return ()=>{
      cancelAnimationFrame(frame);theme.disconnect();observer.disconnect();
      element.removeEventListener('pointermove',move);element.removeEventListener('pointerleave',leave);
      document.removeEventListener('visibilitychange',visibility);preference.removeEventListener('change',wake);play.current=()=>{};
    };
  },[]);
  return <button className="ripple-field" aria-label="Play a ripple through the dots" onClick={event=>{
    const rect=canvas.current?.getBoundingClientRect();
    if(!rect||event.detail===0){play.current();return;}
    play.current((event.clientX-rect.left)/rect.width*WIDTH,Math.min(HEIGHT,(event.clientY-rect.top)/rect.height*HEIGHT));
  }} onBlur={()=>canvas.current?.dispatchEvent(new PointerEvent('pointerleave'))}>
    <canvas ref={canvas} aria-hidden="true"/>
  </button>;
}
