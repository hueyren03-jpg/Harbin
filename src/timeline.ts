import { V } from './config';
import { byId, days, legs, type Leg, type Place } from './data/trip';
import { clamp, cutRoute, distance, ease, followRoad, lerp, mixCoord, shortestTurn, smooth, surface, type Coord } from './geo';
export type Camera={center:Coord;zoom:number;pitch:number;bearing:number};
export type Preset='dive-in'|'fly-arc'|'orbit'|'follow'|'fit-bounds'|'push-in';
type Frame={start:number;length:number;day:number;kind:'intro'|'day'|'travel'|'arrive'|'outro';preset:Preset;from:Camera;to:Camera;place?:Place;leg?:Leg;finished:number};
const zooms=V.zoom;
const flat=(center:Coord,zoom:number):Camera=>({center,zoom,pitch:0,bearing:0});
export const home:Camera=V.mapHome;
export function fitCamera(points:readonly Coord[],cap:number=V.zoom[1]):Camera{
  if(!points.length)return home;
  const p=points.map(surface);
  const lon=p.map(([x])=>x), lat=points.map(([,y])=>y), y=p.map(([,y])=>y);
  const range=Math.max((Math.max(...lon)-Math.min(...lon))/510,(Math.max(...y)-Math.min(...y))/410,0.000005);
  return flat([(Math.max(...lon)+Math.min(...lon))/2,(Math.max(...lat)+Math.min(...lat))/2],clamp(Math.log2(360/(256*range)),zooms[0],cap));
}
const arrival=(p:Place):Camera=>({center:p.coord,zoom:p.kind==='transit'||p.kind==='airport'?11.8:p.pending?11.4:14.7,pitch:p.pending?29:53,bearing:18});
export function blendCamera(a:Camera,b:Camera,t:number):Camera{
  return {center:mixCoord(a.center,b.center,t),zoom:lerp(a.zoom,b.zoom,t),pitch:lerp(a.pitch,b.pitch,t),bearing:a.bearing+shortestTurn(a.bearing,b.bearing)*t};
}
export function buildTimeline(source:Leg[]){
 const f:Frame[]=[], starts:number[]=[];
 let start=0,previous=flat([121.5,33],3.8),finished=0;
 const add=(kind:Frame['kind'],day:number,length:number,preset:Preset,to:Camera,extra:Pick<Frame,'leg'|'place'>={})=>{
   f.push({kind,day,start,length,preset,from:previous,to,...extra,finished});
   start+=length;previous=to;
 };
 add('intro',0,V.time.intro,'dive-in',home);
 for(const day of days){
   starts.push(start);
   const pl=day.stops.map(([id])=>byId[id]);
   const area=fitCamera([...(day.origin?[byId[day.origin].coord]:[]),...pl.map(p=>p.coord)],pl.length<2?10.4:12.7);
   add('day',day.index,V.time.title,'fit-bounds',area);
   const dayLegs=source.filter(l=>l.day===day.index);
   const first=pl[0];
   if(first&&!dayLegs.some(l=>l.to===first.id)){
     add('arrive',day.index,V.time.first,'push-in',arrival(first),{place:first});
   }
   for(const leg of dayLegs){
     const a=byId[leg.from],b=byId[leg.to],d=distance(a.coord,b.coord);
     const length=leg.mode==='flight'?V.time.flight:clamp(Math.log(1+d)*1.25+1.65,2,8.8);
     add('travel',day.index,length,leg.mode==='drive'?'follow':'fly-arc',flat(b.coord,leg.mode==='flight'?fitCamera([a.coord,b.coord]).zoom+0.9:Math.min(13.3,fitCamera([a.coord,b.coord]).zoom+0.7)),{leg});
     finished++;
     add('arrive',day.index,b.key?V.time.key:V.time.ordinary,b.key?'orbit':'push-in',{...arrival(b),bearing:b.key?84:18},{place:b});
   }
 }
 add('outro',10,V.time.outro,'fit-bounds',fitCamera(Object.values(byId).map(p=>p.coord),7));
 return {frames:f,duration:start,dayStarts:starts};
}
export const {frames,duration,dayStarts}=buildTimeline(legs);
export type Tour=ReturnType<typeof buildTimeline>;
export function modelAt(raw:number,tour:Tour={frames,duration,dayStarts},routes:Leg[]=legs){
 const time=clamp(Number.isFinite(raw)?raw:0,0,tour.duration);
 const fs=tour.frames;
 let low=0,hi=fs.length-1;
 while(low<hi){const mid=(low+hi+1)>>1;if(fs[mid].start<=time)low=mid;else hi=mid-1;}
 const scene=fs[low];
 const p=clamp((time-scene.start)/scene.length,0,1);
 let camera=blendCamera(scene.from,scene.to,ease(p));
 let activePath:Coord[]|undefined,avatar:{coord:Coord; bearing:number; mode:Leg['mode']}|undefined;
 if(scene.leg){
   const full=scene.leg.arc;
   const cut=cutRoute(full,smooth(p));
   const following=scene.preset==='follow';
   const aim=following?followRoad(full,smooth(p),.075):null;
   activePath=cut.path;
   avatar={coord:cut.point,bearing:cut.bearing,mode:scene.leg.mode};
   const target:Camera={center:aim?.center??cutRoute(full,clamp(smooth(p)+.075,0,1)).point,
     zoom:scene.to.zoom,pitch:following?42:12,bearing:aim?.bearing??0};
   camera=blendCamera(scene.from,target,smooth(clamp(p*5,0,1)));
   if(scene.preset==='fly-arc'){
     const nearest=fitCamera([full.path[0],full.path[full.path.length-1]]);
     camera={...camera,zoom:clamp(camera.zoom-Math.sin(Math.PI*p)*Math.min(1.8,Math.max(0.3,13-nearest.zoom)/3),V.zoom[0],V.zoom[1])};
   }
   camera=blendCamera(camera,scene.to,smooth(clamp((p-0.88)/0.12,0,1)));
 }else if(scene.kind==='arrive'){
   const t=smooth(clamp(p*2.4,0,1));
   camera=blendCamera(scene.from,{...scene.to,bearing:scene.preset==='orbit'?lerp(8,scene.to.bearing,smooth(p)):scene.to.bearing,zoom:scene.to.zoom-(1-p)*0.65},t);
 }
 return {time,scene,sceneIndex:low,progress:p,camera,activePath,avatar,finished:routes.slice(0,scene.finished),reveal:smooth(clamp((time-scene.start)/0.75,0,1))};
}
export type FrameView=ReturnType<typeof modelAt>;
