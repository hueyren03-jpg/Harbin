import { distance,fromGcj,type Coord } from '../geo';
export type CachedRoute={path:Coord[];distanceM:number;durationS?:number;origin:Coord;destination:Coord};
export type RouteCache=Record<string,CachedRoute>;
const point=(v:unknown):v is Coord=>Array.isArray(v)&&v.length===2&&typeof v[0]==='number'&&typeof v[1]==='number'&&Number.isFinite(v[0])&&Number.isFinite(v[1])&&Math.abs(v[0])<=180&&Math.abs(v[1])<=90;
const same=(a:Coord,b:Coord)=>a[0]===b[0]&&a[1]===b[1];
const object=(v:unknown):v is Record<string,unknown>=>typeof v==='object'&&v!==null&&!Array.isArray(v);
export function validCachedRoute(v:unknown,origin:Coord,destination:Coord):v is CachedRoute{
 return object(v)&&point(v.origin)&&point(v.destination)&&same(v.origin,origin)&&same(v.destination,destination)&&
   typeof v.distanceM==='number'&&Number.isFinite(v.distanceM)&&v.distanceM>0&&Array.isArray(v.path)&&v.path.length>=2&&v.path.length<=1200&&
   v.path.every(point)&&distance(v.path[0],origin)<=0.01&&distance(v.path[v.path.length-1],destination)<=0.01;
}
export function parseDrivingResult(payload:unknown,origin:Coord,destination:Coord):CachedRoute{
 if(!object(payload)||payload.status!=='1'){
   const info=object(payload)&&typeof payload.info==='string'&&/^[A-Z_0-9]{1,60}$/.test(payload.info)?payload.info:'未知错误';
   throw Error('高德路线请求失败：'+info);
 }
 const route=payload.route;
 const trip=object(route)&&Array.isArray(route.paths)?route.paths[0]:null;
 if(!object(trip)||!Array.isArray(trip.steps))throw Error('高德未返回路线步骤');
 const m=Number(trip.distance),s=object(trip.cost)?Number(trip.cost.duration):NaN;
 if(!Number.isFinite(m)||m<=0)throw Error('高德未返回有效里程');
 const coords:Coord[]=[];
 for(const step of trip.steps){
   if(!object(step)||typeof step.polyline!=='string'||!step.polyline)continue;
   for(const raw of step.polyline.split(';')){
     if(!raw)continue;
     const parts=raw.split(',');
     if(parts.length!==2||parts.some(x=>!x.trim()))throw Error('高德返回无效坐标');
     const p=parts.map(Number);
     if(!point(p))throw Error('高德返回无效坐标');
     const w=fromGcj(p).map(v=>Number(v.toFixed(5))) as unknown as Coord;
     if(!coords.length||!same(coords[coords.length-1],w))coords.push(w);
   }
 }
 if(coords.length<2)throw Error('高德未返回有效路线坐标');
 if(distance(coords[0],origin)>3||distance(coords[coords.length-1],destination)>3)throw Error('高德路线起点或终点离行程点太远');
 if(!same(coords[0],origin))coords.unshift(origin);
 if(!same(coords[coords.length-1],destination))coords.push(destination);
 const stride=Math.max(1,Math.ceil((coords.length-1)/1100));
 const path=coords.filter((_,i)=>i===coords.length-1||i%stride===0);
 return {path,origin,destination,distanceM:m,...(Number.isFinite(s)&&s>0?{durationS:s}:{})};
}
