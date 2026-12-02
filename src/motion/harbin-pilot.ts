import {byId,days,type Place} from '../data/trip';
import {clamp,followRoad,lerp,smooth} from '../geo';
import {blendCamera,fitCamera,home,type Camera,type FrameView,type Tour} from '../timeline';
import type {CinematicFrame} from './full-tour';

type Shot=Tour['frames'][number];
type ShotList=readonly [Shot,Shot,Shot,Shot];
export type HarbinPilot={shots:ShotList;start:number;end:number};
export type PilotFrame=CinematicFrame & {
 phase:'opening'|'drive'|'walk'|'arrival'; mode:'drive'|'walk'; place:Place;
};

export function findHarbinPilot(tour:Tour):HarbinPilot|null{
 const i=tour.frames.findIndex(f=>days[f.day].date==='12.04'&&f.kind==='travel'&&f.leg?.from==='tigers'&&f.leg.to==='sophia'&&f.leg.mode==='drive');
 if(i<0)return null;
 const [drive,land,walk,end]=tour.frames.slice(i,i+4);
 if(!end||land.kind!=='arrive'||land.place?.id!=='sophia'
   ||walk.kind!=='travel'||walk.leg?.from!=='sophia'||walk.leg?.to!=='central'||walk.leg?.mode!=='walk'
   ||end.kind!=='arrive'||end.place?.id!=='central'||end.day!==drive.day)return null;
 return {shots:[drive,land,walk,end],start:drive.start,end:end.start+end.length-.001};
}

const ramp=(t:number,a:number,b:number)=>smooth(clamp((t-a)/(b-a),0,1));
const pulse=(t:number,a:number,b:number)=>{
 if(t<=a||t>=b)return 0;
 return Math.sin(Math.PI*(t-a)/(b-a))**2;
};
function rise(elapsed:number,delay:number){
 const t=clamp((elapsed-delay)/.62,0,1);
 // One deliberate, small overshoot; no independent CSS timer.
 return 1-(1-t)**3+Math.sin(Math.PI*t)*t*(1-t)*.92;
}
const walkLanding=(camera:Camera):Camera=>({...camera,zoom:Math.max(14.18,camera.zoom),pitch:31,bearing:-12});
function travelCamera(view:FrameView,reduced:boolean):Camera{
 const {scene,progress:p}=view,leg=scene.leg!;
 const bounds=fitCamera([byId[leg.from].coord,byId[leg.to].coord],12.9);
 if(reduced)return {...bounds,zoom:leg.mode==='walk'?Math.max(13.8,bounds.zoom):bounds.zoom,pitch:18,bearing:0};
 const isWalk=leg.mode==='walk';
 const aim=followRoad(leg.arc,smooth(p),isWalk?.09:.036);
 const to=isWalk?walkLanding(scene.to):scene.to;
 const wide=isWalk?13.45:Math.min(scene.from.zoom,scene.to.zoom,bounds.zoom)-.48;
 const target={
  center:aim.center,zoom:lerp(wide,to.zoom,isWalk?ramp(p,.24,.72):ramp(p,.44,.96)),
  pitch:isWalk?39:46,bearing:isWalk?-14:aim.bearing,
 };
 const follow=blendCamera(scene.from,target,ramp(p,0,isWalk?.30:.23));
 return blendCamera(follow,to,ramp(p,.79,1));
}
function arrivalCamera(view:FrameView,reduced:boolean,walk:boolean):Camera{
 const {scene,progress:p}=view;
 if(reduced)return {...scene.to,bearing:18,pitch:29};
 const from=walk?walkLanding(scene.from):scene.from;
 const camera=blendCamera(from,scene.to,ramp(p,0,.6));
 const orbit=blendCamera(from,scene.to,ramp(p,0,1));
 return {...camera,bearing:orbit.bearing};
}

export function pilotAt(view:FrameView,pilot:HarbinPilot,reduced:boolean):PilotFrame|null{
 if(view.time<pilot.start||view.time>pilot.end+.00001)return null;
 const i=pilot.shots.indexOf(view.scene);
 if(i<0)return null;
 const elapsed=view.time-view.scene.start, travelling=i===0||i===2;
 const opening=i===0&&elapsed<1.16;
 const mode=i<2?'drive':'walk';
 const phase=opening?'opening':travelling?mode:'arrival';
 // These intervals are in timeline seconds, so pause, seek and replay agree.
 const transition=reduced?0:i===0?pulse(elapsed,.80,1.28):i===2?pulse(elapsed,.015,.39):pulse(elapsed,0,.30)*.72;
 const target=travelling?travelCamera(view,reduced):arrivalCamera(view,reduced,mode==='walk');
 const camera=i===0&&!reduced&&elapsed<1.46?{
  ...blendCamera(home,target,ramp(elapsed,0,.88)),
  zoom:lerp(home.zoom,target.zoom,ramp(elapsed,.16,1.46)),
 }:target;
 return {
  scope:'pilot',phase,mode,place:i<2?byId.sophia:byId.central,
  completed:pilot.shots.slice(0,i).flatMap(shot=>shot.leg?[{leg:shot.leg,elapsed:view.time-shot.start,duration:shot.length}]:[]),
  camera,
  elapsed,blur:transition*3.65,
  step:reduced||!travelling?0:Math.sin(elapsed*12.6),
  label:reduced?1:rise(elapsed,.14),
  model:reduced?1:rise(elapsed,0),
  arrival:travelling?0:reduced?0:1-ramp(elapsed,.08,.76),
 };
}
