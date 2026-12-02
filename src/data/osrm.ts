import { distance,type Coord } from '../geo';
export type OsrmRoute={provider:'osrm';path:Coord[];distanceM:number;durationS:number;origin:Coord;destination:Coord};
export type OsrmCache=Record<string,OsrmRoute>;
const same=(a:Coord,b:Coord)=>a[0]===b[0]&&a[1]===b[1];
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const point=(p:unknown):p is Coord=>Array.isArray(p)&&p.length===2&&p.every(v=>typeof v==='number'&&Number.isFinite(v))&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90;
const positive=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>0;
const MAX_SNAP_KM=1.5;
const plausible=(meters:number,a:Coord,b:Coord)=>meters<=Math.max(5000,distance(a,b)*5000+900);
function endpoints(path:Coord[],a:Coord,b:Coord){
 return distance(path[0],a)<=MAX_SNAP_KM&&distance(path[path.length-1],b)<=MAX_SNAP_KM;
}
export function validOsrmRoute(value:unknown,a:Coord,b:Coord):value is OsrmRoute{
 return obj(value)&&value.provider==='osrm'&&point(value.origin)&&same(value.origin,a)&&point(value.destination)&&same(value.destination,b)&&
   positive(value.distanceM)&&plausible(value.distanceM,a,b)&&positive(value.durationS)&&
   Array.isArray(value.path)&&value.path.length>=2&&value.path.length<=650&&value.path.every(point)&&endpoints(value.path,a,b);
}
// Iterative simplification, in local metres, preserving starts and ends.
function simplify(path:Coord[],tol:number):Coord[]{
 if(path.length<=2)return path;
 const mean=path.reduce((sum,p)=>sum+p[1],0)/path.length;
 const lonScale=111195*Math.cos(mean*Math.PI/180),latScale=111195;
 const pts=path.map(([lon,lat])=>[lon*lonScale,lat*latScale]);
 const stack:Array<[number,number]>=[[0,path.length-1]],keep=new Set([0,path.length-1]);
 while(stack.length){
  const [start,end]=stack.pop()!;
  const [x,y]=pts[start],dx=pts[end][0]-x,dy=pts[end][1]-y,den=dx*dx+dy*dy;
  let max=tol*tol,ind=-1;
  for(let i=start+1;i<end;i++){
   const u=pts[i][0]-x,v=pts[i][1]-y;
   const f=den?Math.min(1,Math.max(0,(u*dx+v*dy)/den)):0;
   const delta=(u-f*dx)**2+(v-f*dy)**2;
   if(delta>max){max=delta;ind=i;}
  }
  if(ind!==-1){keep.add(ind);stack.push([start,ind],[ind,end]);}
 }
 return path.filter((_,i)=>keep.has(i));
}
export function parseOsrmDrivingResult(payload:unknown,origin:Coord,destination:Coord):OsrmRoute{
 if(!obj(payload)||payload.code!=='Ok')throw Error('OSRM 未返回路线：'+(obj(payload)&&typeof payload.code==='string'&&/^[A-Za-z]{1,32}$/.test(payload.code)?payload.code:'未知原因'));
 const r=Array.isArray(payload.routes)?payload.routes[0]:null;
 if(!obj(r)||!positive(r.distance)||!positive(r.duration))throw Error('OSRM 未返回有效里程或时间');
 const g=r.geometry;
 if(!obj(g)||g.type!=='LineString'||!Array.isArray(g.coordinates)||g.coordinates.length<2||!g.coordinates.every(point))throw Error('OSRM 路线坐标无效');
 if(!endpoints(g.coordinates,origin,destination))throw Error('道路吸附点离行程点超过 1.5 公里');
 if(!plausible(r.distance,origin,destination))throw Error('规划路线绕行过远');
 const dedup:Coord[]=g.coordinates.filter((v,i,all)=>!i||!same(v,all[i-1]));
 if(dedup.length<2)throw Error('道路位置重合');
 let tol=8,path=simplify(dedup,tol);
 while(path.length>650){tol*=1.6;path=simplify(dedup,tol);}
 return {provider:'osrm',path,distanceM:r.distance,durationS:r.duration,origin,destination};
}
