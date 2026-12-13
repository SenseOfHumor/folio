'use client';
import { IconMoon, IconSun } from '@tabler/icons-react';
import { useSyncExternalStore } from 'react';
const subscribe=(callback:()=>void)=>{
  const observer=new MutationObserver(callback);
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  return ()=>observer.disconnect();
};
export function ThemeToggle() {
  const dark=useSyncExternalStore(subscribe,()=>document.documentElement.dataset.theme==='dark',()=>false);
  function toggle(){
    const theme=dark?'light':'dark';
    document.documentElement.dataset.theme=theme;
    try{localStorage.setItem('folio-theme',theme);}catch{}
  }
  return <button className="theme-toggle icon-button" aria-label={dark?'Switch to light mode':'Switch to dark mode'} onClick={toggle} title={dark?'Light mode':'Dark mode'}><IconMoon size={19} className="moon-icon"/><IconSun size={19} className="sun-icon"/></button>;
}
