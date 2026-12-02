import {byId,days,places,type Leg,type Place} from '../data/trip';
import {clamp,followRoad,lerp,smooth} from '../geo';
import {blendCamera,fitCamera,home,type Camera,type FrameView,type Tour} from '../timeline';

export type RouteTiming={leg:Leg;elapsed:number;duration:number;emphasis?:number};
type Card={kicker:string;title:string;detail:string;opacity:number};
export type CinematicFrame={
 scope:'tour'|'pilot';
 phase:'opening'|'day'|'arrival'|'outro'|Leg['mode']; mode?:Leg['mode']; place?:Place;
 camera:Camera; blur:number; step:number; label:number; model:number; arrival:number; elapsed:number;
 completed:RouteTiming[]; card?:Card; simple?:boolean;
};

type Shot=Tour['frames'][number];
export function makeCinematicTour(tour:Tour){
 const travels=tour.frames.flatMap(s=>s.leg?[{leg:s.leg,start:s.start,length:s.length}]:[]);
 const byDay=days.map(d=>travels.filter(t=>t.leg.day===d.index));
 const km=Math.round(travels.reduce((total,shot)=>total+shot.leg.arc.total,0));
 const bounds=new Map(travels.map(({leg})=>[leg.id,fitCamera(leg.arc.path,12.9)]));
 return {travels,byDay,km,bounds};
}

const ramp=(v:number,a:number,b:number)=>smooth(clamp((v-a)/(b-a),0,1));
const pulse=(v:number,a:number,b:number)=>v<=a||v>=b?0:Math.sin(Math.PI*(v-a)/(b-a))**2;
const rise=(t:number)=>1-(1-t)**3+Math.sin(Math.PI*t)*t*(1-t)*.68;

function travelCamera(scene:Shot,leg:Leg,p:number,bounds:Camera,reduced:boolean):Camera{
 const flying=leg.mode==='flight',walking=leg.mode==='walk';
 const aim=followRoad(leg.arc,smooth(p),walking?.04:flying?.016:.029);
 const wide=flying?bounds.zoom-.30:Math.min(scene.to.zoom,bounds.zoom+.08)-(walking?.34:.5);
 const near=walking?Math.min(14.3,scene.to.zoom+.68):scene.to.zoom;
 const target:Camera=reduced?{...bounds,zoom:wide,pitch:0,bearing:0}:{
  center:aim.center,
  zoom:flying?wide-Math.sin(Math.PI*p)*.42:lerp(wide,near,ramp(p,.39,.87)),
  pitch:flying?9:walking?36:44,
  bearing:flying?0:walking?-10:aim.bearing,
 };
 return blendCamera(blendCamera(scene.from,target,ramp(p,0,.30)),scene.to,ramp(p,.76,1));
}

export function fullTourAt(view:FrameView,score:ReturnType<typeof makeCinematicTour>,reduced:boolean):CinematicFrame{
 const {scene,progress:p,time}=view,{leg}=scene;
 const elapsed=time-scene.start, phase=leg?.mode??(scene.kind==='intro'?'opening':scene.kind==='arrive'?'arrival':scene.kind==='travel'?'day':scene.kind);
 const travelling=leg!==undefined,arriving=phase==='arrival';
 const day=days[scene.day];
 const all=phase==='outro';
 const completed=(all?score.travels:score.byDay[scene.day])
  .filter(shot=>shot.start+shot.length<=scene.start+1e-6)
  .map((shot,i,shots)=>{
   const newest=i===shots.length-1;
   const emphasis=all||newest&&arriving?1:newest?lerp(1,.46,ramp(elapsed,0,.27)):.46;
   return {leg:shot.leg,duration:shot.length,elapsed:Math.max(shot.length,time-shot.start),emphasis};
  });
 let camera=leg?travelCamera(scene,leg,p,score.bounds.get(leg.id)!,reduced):blendCamera(scene.from,scene.to,ramp(p,0,1));
 // Start on the map the visitor was looking at, then pull back before the dive.
 if(phase==='opening')camera=reduced?home:p<.33?blendCamera(home,scene.from,ramp(p,0,.33)):blendCamera(scene.from,home,ramp(p,.33,1));
 if(reduced)camera={...camera,pitch:0,bearing:0};
 let card:Card|undefined;
 if(phase==='opening')card={kicker:'12.03 — 12.13',title:'循雪而行',detail:'东北 · 2026',opacity:reduced?1:ramp(p,0,.13)*(1-ramp(p,.55,.85))};
 if(phase==='day')card={kicker:`DAY ${String(scene.day+1).padStart(2,'0')} · ${day.date}`,title:day.title,
  detail:day.stops.length?day.subtitle:day.note??day.subtitle,opacity:reduced?1:ramp(p,0,.15)*(1-ramp(p,.70,1))};
 if(all)card={kicker:'12.13 · 行程结束',title:'一路向北，终有归期',
  detail:`${days.length} 天 · ${places.length} 个行程节点 · 约 ${score.km.toLocaleString('zh-CN')} 公里（示意）`,opacity:reduced?1:ramp(p,.20,.68)};
 return {
  scope:'tour',phase, mode:leg?.mode??(arriving?completed.at(-1)?.leg.mode:undefined),place:leg?byId[leg.to]:scene.place,
  camera,completed,elapsed,card,simple:reduced,
  blur:reduced?0:travelling?pulse(elapsed,.03,.34)*(leg.mode==='flight'?3.5:2.7):arriving?pulse(elapsed,0,.30)*2.2:0,
  step:reduced||leg?.mode!=='walk'?0:Math.sin(elapsed*12.6),
  label:reduced||!arriving?1:rise(ramp(elapsed,.08,.60)),model:reduced||!arriving?1:rise(ramp(elapsed,0,.64)),
  arrival:reduced||!arriving?0:1-ramp(elapsed,.08,.76),
 };
}
