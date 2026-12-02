import { byId,days,type Place } from './trip';

export const placeVisits=(id:string)=>days.filter(day=>day.stops.some(([stop])=>stop===id));
export function preferredPlaceDay(id:string,preferred:number){
 const visits=placeVisits(id);
 return visits.find(day=>day.index===preferred)?.index??visits[0]?.index??0;
}
export type PlaceRoute={kind:'place';place:Place;day:number}|{kind:'map'|'missing'};
export const isPlacePath=(path:string)=>/^\/place(?:\/|$)/.test(path);
export function resolvePlaceRoute(path:string,search:string):PlaceRoute{
 if(!isPlacePath(path))return {kind:'map'};
 const id=/^\/place\/([a-z0-9-]+)\/?$/.exec(path)?.[1];
 if(!id||!Object.hasOwn(byId,id))return {kind:'missing'};
 const date=new URLSearchParams(search).get('day');
 const asked=days.find(day=>day.date===date)?.index??0;
 return {kind:'place',place:byId[id],day:preferredPlaceDay(id,asked)};
}
export function placeHref(id:string|null,day:number,search:string){
 if(id!==null&&!Object.hasOwn(byId,id))throw new Error('Unknown place.');
 const params=new URLSearchParams(search);
 if(id!==null)params.set('day',days[preferredPlaceDay(id,day)].date);
 else params.delete('day');
 const q=params.toString();
 return (id===null?(params.has('atlas')?'/':'/map'):'/place/'+encodeURIComponent(id))+(q?'?'+q:'');
}
