import type {CSSProperties} from 'react';
import {BusFront,CarFront,Footprints,Plane} from 'lucide-react';
import type {Leg} from '../data/trip';
import {clamp,cutRoute,smooth} from '../geo';
import {screenPath,type Point,type Project} from '../map/projection';
import type {CinematicFrame,RouteTiming} from './full-tour';
import './pilot.css';

const ignition=[ [.045,.075], [.095,.11], [.145,.145], [.195,.185], [.245,.23], [.295,.285], [.345,.36] ] as const;
const litOpacity=1-ignition.reduce((unlit,[,opacity])=>unlit*(1-opacity),1);
export function PilotRoute({leg,elapsed,duration,emphasis,project,tint}:RouteTiming&{project:Project;tint?:string}){
 const dash=leg.mode==='walk'?'2 5':leg.mode==='flight'?'7 6':leg.source==='approx'?'8 6':undefined;
 const fullyLit=elapsed>=duration+ignition.at(-1)![0];
 // Overlapping past positions build up light after passage. Sampling the same
 // clock and path as the actor keeps it on the road, including at bends/seeks.
 return <g className="cine-route" fill="none" data-route-kind={leg.mode} data-completed={elapsed>=duration} data-summary={tint?true:undefined}
  style={{'--cine-day-tint':tint,opacity:emphasis} as CSSProperties}>
  {fullyLit?<path className="cine-light-settled" d={screenPath(leg.arc.path,project)} opacity={litOpacity} strokeDasharray={dash}/>:ignition.map(([lag,opacity],i)=>{
   const age=elapsed-lag;
   if(age<=0)return null;
   const path=cutRoute(leg.arc,smooth(clamp(age/duration,0,1))).path;
   return <path key={lag} className={i===ignition.length-1?'cine-light-settled':'cine-light-wake'}
    d={screenPath(path,project)} opacity={opacity*smooth(clamp(age/.08,0,1))} strokeDasharray={dash}/>;
  })}
 </g>;
}

export function PilotArrival({at,amount}:{at:Point;amount:number}){
 if(amount<=0)return null;
 return <circle className="cine-arrival-ring" cx={at[0]} cy={at[1]} r={8+(1-amount)*22} opacity={amount*.58}/>;
}

function Car(){
 return <svg viewBox="0 0 62 35" aria-hidden="true">
  <ellipse cx="31" cy="27" rx="24" ry="5" fill="#07354b" opacity=".25"/>
  <path d="M11 22h40" stroke="#112f40" strokeWidth="8" strokeLinecap="round"/>
  <circle cx="17" cy="25" r="4" fill="#102a33" stroke="#72a8b5" strokeWidth="1.3"/>
  <circle cx="44" cy="25" r="4" fill="#102a33" stroke="#72a8b5" strokeWidth="1.3"/>
  <path d="m5 19 5-6 8-2 7-5h15l10 7 6 3 1 6-6 1-4-4h-7l-4 4H24l-3-4h-8l-5 4-4-2Z" fill="#086477" stroke="#edffff" strokeWidth="1.7" strokeLinejoin="round"/>
  <path d="m21 12 6-4h12l7 5-12 2Z" fill="#bdf0f5" stroke="#104251" strokeWidth="1"/>
  <path d="m35 10 2 4m-25 2h9m4 2 13 0m13-1 4 1" fill="none" stroke="#edffff" strokeWidth="1.6" strokeLinecap="round"/>
  <path d="m49 16 7 2" stroke="#fff5b6" strokeWidth="2.5" strokeLinecap="round"/>
  <path d="m6 18 4-1" stroke="#f4b182" strokeWidth="2" strokeLinecap="round"/>
 </svg>;
}

function Walker({step}:{step:number}){
 return <svg viewBox="0 0 43 57" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
  <ellipse cx="22" cy="51" rx="13" ry="3.2" fill="#142f45" opacity=".28"/>
  <g transform={'translate(0 '+(-Math.abs(step)*1.5).toFixed(2)+')'}>
   <g className="cine-leg" transform={'rotate('+(-24*step)+' 20 34)'}>
    <path d="m20 34-3 9 1 7h-5" stroke="#193446" strokeWidth="5" fill="none"/>
    <path d="M15 50h-3" stroke="#e6f7fd" strokeWidth="1.5"/>
   </g>
   <g className="cine-leg" transform={'rotate('+(26*step)+' 25 34)'}>
    <path d="m25 34 4 9-1 7h5" stroke="#254b62" strokeWidth="5" fill="none"/>
    <path d="M29 50h4" stroke="#e6f7fd" strokeWidth="1.5"/>
   </g>
   <path d="m14 22-3 9 2 6" stroke="#183b50" strokeWidth="5" fill="none" transform={'rotate('+(25*step)+' 14 22)'}/>
   <path d="M14 21q8-7 15 0l2 16-17 0Z" fill="#2b7c88" stroke="#e4f9ff" strokeWidth="1.4"/>
   <path d="m20 25-2 11m6-9 4 7" stroke="#14536c" strokeWidth="1"/>
   <path d="M28 22q5 4 6 10l-2 4" stroke="#195262" strokeWidth="5" fill="none" transform={'rotate('+(-27*step)+' 28 22)'}/>
   <path d="M16 18q6 5 14-1l-1 4-7 3-1 6" fill="#e3a84e" stroke="#f7d184" strokeWidth="1.4"/>
   <circle cx="23" cy="13" r="6.4" fill="#edbf92" stroke="#eafaff" strokeWidth="1.3"/>
   <path d="M15 14q-.8-9 8-9 7 0 8 7l-6-3-8 5Z" fill="#12384b"/>
   <circle cx="22" cy="4.8" r="2.8" fill="#5293a6"/>
   <path d="M27 13h.6" stroke="#473729" strokeWidth="1.7"/>
  </g>
 </svg>;
}

export function PilotActor({frame,at,heading,arrived=false}:{frame:CinematicFrame;at:Point;heading:number;arrived?:boolean}){
 const mode=frame.mode;
 if(!mode)return null;
 const step=Number(frame.step.toFixed(3)),flip=Math.abs(heading)>90?-1:1;
 const lean=Math.sin(heading*Math.PI/180)*14*flip;
 const transform=mode==='flight'?`translate(-50%,-50%) rotate(${heading+90}deg)`:
  mode==='drive'?`translate(-50%,-63%) rotate(${lean}deg) scaleX(${flip})`:`translate(-50%,-83%) scaleX(${flip})`;
 const lift=arrived?Math.sin((1-frame.arrival)*Math.PI)*6:0;
 return <div aria-hidden="true" className={'cine-actor '+mode} data-actor={mode} data-step={step} data-testid={arrived?undefined:'route-avatar'}
  style={{left:at[0]+(arrived?29:0),top:at[1]+(arrived?13:0)-lift,transform,opacity:arrived?frame.arrival:undefined}}>
  {mode==='drive'?<Car/>:mode==='walk'?<Walker step={step}/>:mode==='flight'?
   <Plane stroke="#724526" fill="#fff6dc" strokeWidth={1.35}/>:<BusFront stroke="#15525e" fill="#eefcfc" strokeWidth={1.55}/>}
 </div>;
}

export function PilotAtmosphere({frame}:{frame:CinematicFrame}){
 return frame.blur>0.01?<div className="cine-transition" aria-hidden="true"
  style={{'--cine-blur':frame.blur.toFixed(2)+'px','--cine-tone':(frame.blur/3.65*.25).toFixed(3)} as CSSProperties}/>:null;
}

export function PilotCaption({frame,leg}:{frame:CinematicFrame;leg?:Leg}){
 if(frame.card){
  const {card}=frame;
  return <div aria-hidden="true" className={'day-card cine-title-card'+(frame.phase==='outro'?' cine-finale':'')} style={{opacity:card.opacity}}>
   <span>{card.kicker}</span><strong>{card.title}</strong><small>{card.detail}</small>
  </div>;
 }
 if(frame.phase==='arrival')return null;
 if(frame.phase==='opening')return <div className="cine-caption cine-opening" aria-hidden="true">
  <strong>12.04</strong><span>哈尔滨老城</span>
 </div>;
 if(!frame.place||!frame.mode)return null;
 const Icon=frame.mode==='drive'?CarFront:frame.mode==='walk'?Footprints:frame.mode==='flight'?Plane:BusFront;
 const way=frame.mode==='drive'?(leg?.source==='approx'?'驾车示意':'驾车'):frame.mode==='walk'?'步行 · 示意路线':frame.mode==='flight'?'航线示意':'景区接驳示意';
 return <div className="cine-caption cine-moving" aria-hidden="true">
  <Icon size={18} strokeWidth={1.65}/><div><strong>{frame.place.name}</strong>
   <span>{way}{leg?.provisional?' · 点位待确认':''}</span></div>
 </div>;
}
