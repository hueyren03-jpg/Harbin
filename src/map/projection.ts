import { surface, unsurface, clamp, type Coord } from '../geo';
import type { Camera } from '../timeline';
export type Size={width:number;height:number};
export type Point=readonly [number,number];
export type Project=(coord:Coord)=>Point;
export function atlasProjection(camera:Camera,{width,height}:Size){
 const theta=camera.bearing*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta),p=Math.cos(camera.pitch*Math.PI/225);
 const scale=(256*2**camera.zoom/360)*clamp(Math.min(width/820,height/610),0.55,1.35);
 const a=c*scale,b=-s*scale*p,d=-c*scale*p,e=-s*scale;
 const [x,y]=surface(camera.center);
 const cx=width*0.52,cy=height*0.51;
 const ox=cx-a*x-e*y,oy=cy-b*x-d*y;
 return {
  matrix:'matrix('+[a,b,e,d,ox,oy].join(' ')+')',
  project:((coord:Coord)=>{const [i,j]=surface(coord);return [i*a+j*e+ox,i*b+j*d+oy];}) as Project,
  pan(dx:number,dy:number):Coord{
    const det=a*d-b*e, t=unsurface([x-(d*dx-e*dy)/det,y-(-b*dx+a*dy)/det]);
    return [clamp(t[0],72,150),clamp(t[1],-8,62)];
  },
 };
}
export function screenPath(path:readonly Coord[], project:Project) {
 return path.map((p,i)=>{const [x,y]=project(p);return (i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);}).join('');
}
