export type Coord=readonly [number,number];
const pi=Math.PI, rad=pi/180, deg=180/pi;
export const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
export const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
export const mixCoord=(a:Coord,b:Coord,t:number):Coord=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
export const shortestTurn=(a:number,b:number)=>((b-a+180)%360+360)%360-180;
export const smooth=(t:number)=>t*t*(3-2*t);
export const ease=(t:number)=>t<0.5?4*t*t*t:1-(-2*t+2)**3/2;
export function surface(a:Coord):Coord {return [a[0], Math.log(Math.tan(pi/4+clamp(a[1],-80,80)*rad/2))*deg];}
export function unsurface(a:Coord):Coord {return [a[0],(2*Math.atan(Math.exp(a[1]*rad))-pi/2)*deg];}
export function distance(a:Coord,b:Coord){
  const h=Math.sin((b[1]-a[1])*rad/2)**2+Math.cos(a[1]*rad)*Math.cos(b[1]*rad)*Math.sin((b[0]-a[0])*rad/2)**2;
  return 12742*Math.asin(Math.sqrt(clamp(h,0,1)));
}
export function direction(a:Coord,b:Coord){
  const p=a[1]*rad,q=b[1]*rad,l=(b[0]-a[0])*rad;
  return Math.atan2(Math.sin(l)*Math.cos(q),Math.cos(p)*Math.sin(q)-Math.sin(p)*Math.cos(q)*Math.cos(l))*deg;
}
function vec(c:Coord){const p=c[1]*rad,l=c[0]*rad;return [Math.cos(p)*Math.cos(l),Math.cos(p)*Math.sin(l),Math.sin(p)];}
export function greatCircle(a:Coord,b:Coord,steps=80):Coord[]{
  const x=vec(a),y=vec(b);
  const angle=Math.acos(clamp(x[0]*y[0]+x[1]*y[1]+x[2]*y[2],-1,1));
  const denom=Math.sin(angle);
  if(Math.abs(denom)<1e-9)return [a,b];
  return Array.from({length:steps+1},(_,i)=>{
    if(!i)return a;
    if(i===steps)return b;
    const m=Math.sin((1-i/steps)*angle)/denom,n=Math.sin(i/steps*angle)/denom;
    const [u,v,w]=x.map((v,j)=>m*v+n*y[j]);
    return [Math.atan2(v,u)*deg,Math.atan2(w,Math.hypot(u,v))*deg];
  });
}
export function prepareRoute(path:readonly Coord[]){
  if(path.length<2) throw new Error('A route needs two points');
  const counts=[0];
  for(let i=1;i<path.length;i++) counts.push(counts[i-1]+distance(path[i-1],path[i]));
  return {path,counts,total:counts[counts.length-1]};
}
export type Arc=ReturnType<typeof prepareRoute>;
function routeSample(route:Arc,progress:number){
  const {path,counts,total}=route;
  const meters=clamp(progress,0,1)*total;
  let lo=1,hi=counts.length-1;
  while(lo<hi){const mid=(lo+hi)>>1;if(counts[mid]<meters)lo=mid+1;else hi=mid;}
  const span=counts[lo]-counts[lo-1];
  const p=span>0?clamp((meters-counts[lo-1])/span,0,1):0;
  const a=path[lo-1],b=path[lo];
  const long=a[0]+shortestTurn(a[0],b[0])*p;
  const point:Coord=progress>=1?path[path.length-1]:progress<=0?path[0]:[long>180?long-360:long<-180?long+360:long,lerp(a[1],b[1],p)];
  return {point,bearing:direction(a,b),index:lo};
}
export function cutRoute(route:Arc,progress:number){
  const {point,bearing,index}=routeSample(route,progress);
  return {point,bearing,path:[...route.path.slice(0,index),point]};
}
export function pointOnRoute(route:Arc,progress:number){return routeSample(route,progress).point;}
export function remainingRoute(route:Arc,progress:number){
 const {point,index}=routeSample(route,progress);
 return [point,...route.path.slice(index)];
}

// The actor follows the real polyline. The camera uses a wider window so it
// follows the road, not the individual bearing of every short road segment.
export function followRoad(route:Arc,progress:number,lookAhead:number){
  const at=(p:number)=>routeSample(route,clamp(p,0,1)).point;
  const centerAt=clamp(progress+lookAhead,0,1),mid=at(centerAt);
  const near=at(centerAt-.05),far=at(centerAt+.05);
  const center:Coord=[
    mid[0]+.22*(shortestTurn(mid[0],near[0])+shortestTurn(mid[0],far[0])),
    mid[1]+.22*(near[1]+far[1]-2*mid[1]),
  ];
  const lo=clamp(progress-.13,0,1),hi=clamp(progress+.13,0,1);
  const trailing=at(lo),leading=at(hi),arcLength=route.total*(hi-lo);
  const reference=direction(route.path[0],route.path[route.path.length-1]);
  const chord=distance(trailing,leading);
  const weight=arcLength>0?chord/Math.max(chord,arcLength*.70):0;
  // A signed lateral component has no discontinuity at the ±180° seam.
  const bearing=16*weight*Math.sin(rad*(direction(trailing,leading)-reference));
  return {center,bearing};
}
// Standard GCJ offset for mainland preview inputs only; not a substitute for surveyed points.
export function toGcj(c:Coord):Coord{
  const [lon,lat]=c;
  // Apply on this itinerary's mainland band; no offset for the Malaysian anchor.
  if(lon<72.004||lon>137.8347||lat<17.5||lat>55.8271)return c;
  const x=lon-105,y=lat-35, s=(v:number)=>Math.sin(v*pi);
  const common=(20*s(6*x)+20*s(2*x))*2/3;
  const dy=-100+2*x+3*y+0.2*y*y+0.1*x*y+0.2*Math.sqrt(Math.abs(x))+common+(20*s(y)+40*s(y/3))*2/3+(160*s(y/12)+320*s(y/30))*2/3;
  const dx=300+x+2*y+0.1*x*x+0.1*x*y+0.1*Math.sqrt(Math.abs(x))+common+(20*s(x)+40*s(x/3))*2/3+(150*s(x/12)+300*s(x/30))*2/3;
  const ee=0.006693421622965943, a=6378245, p=lat*rad, magic=1-ee*Math.sin(p)**2,root=Math.sqrt(magic);
  return [lon+dx*deg/(a/root*Math.cos(p)),lat+dy*deg/(a*(1-ee)/(magic*root))];
}
export function fromGcj(c:Coord):Coord{
  let p=c;
  for(let i=0;i<5;i++){const g=toGcj(p); p=[p[0]+c[0]-g[0],p[1]+c[1]-g[1]];}
  return p;
}
