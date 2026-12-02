import {kinds} from '../config';
import type {Place} from '../data/trip';

export function Emblem({p}:{p:Place}){
 const c=kinds[p.kind].color;
 return <svg viewBox="0 0 104 78" aria-hidden="true" className={p.kind==='airport'?'emblem airport-emblem':'emblem'}>
  <ellipse cx="53" cy="67" rx="31" ry="8" fill="rgba(42,69,85,.18)"/>
  <path d="M18 54 52 70 87 54 87 61 52 76 18 61Z" fill="#a5b4b6"/>
  <path d="M18 54 53 38 87 54 52 70Z" fill="#f6f4e9"/>
  {p.kind==='airport'?
   <>
    <path d="m25 55 37-17 17 8-37 18Z" fill="#334a5f"/>
    <path d="m33 58 37-17" stroke="#eeeee6" strokeWidth="1.3" strokeDasharray="3 2.6"/>
    <path d="m26 54 7-3 3 1.3-7 3.2m42-14 5 2.3-6.4 3" fill="none" stroke="#e6e9e4" strokeWidth="1.1"/>
    <path d="M37 38 50 44 50 52 37 46Z" fill={c}/>
    <path d="M50 44 61 38 61 45 50 52Z" fill="#294a64"/>
    <path d="m34 38 15-7 15 7-14 8Z" fill="#d5e9ec"/>
    <path d="m39 43 9 4v2l-9-4Zm14 3 6-3v2l-6 3Z" fill="#9fe1df"/>
    <path d="M66 24 71 26 71 43 66 40Z" fill="#e8eeeb"/>
    <path d="M71 26 76 24 76 40 71 43Z" fill="#839eac"/>
    <path d="m63 25 8-4 8 4-8 4Z" fill="#35637e"/>
    <path d="M63 25 71 29 71 33 63 29Zm8 4 8-4v4l-8 4Z" fill="#4b95a6"/>
    <path d="M71 21V17" stroke="#455966" strokeWidth="1.2"/>
    <circle cx="71" cy="17" r="1.4" fill="#d89653"/>
   </>:p.kind==='nature'||p.id==='tianchi'?
   <><path d="M29 55 50 18 73 58 52 64Z" fill={c}/><path d="M50 18 73 58 55 64Z" fill="#427362"/><path d="M50 18 41 34 49 32 56 37 61 36Z" fill="#eff5ed"/><path d="M56 59 69 34 83 58 72 64Z" fill="#709984"/><path d="M69 34 64 44 72 41 75 46Z" fill="#eff5ed"/></>:
   <><path d="M36 36 57 43 57 63 36 55Z" fill={c}/><path d="M57 43 72 35 72 54 57 63Z" fill="#7b7c79"/><path d="M32 36 47 18 74 34 57 45Z" fill="#f8f6e9"/><path d="M48 54v-8l5 2v8Z" fill="#f9dfab"/>{p.kind==='landmark'&&<><path d="M55 17h8v15l-8-4Z" fill={c}/><path d="m52 18 7-13 7 12-5 3Z" fill="#597b75"/></>}</>}
 </svg>;
}
