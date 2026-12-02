import { memo } from 'react';
import terrain from '../data/atlas.json';
import { surface, type Coord } from '../geo';
import type { Project, Size } from './projection';

const path=(points:number[][],close=false)=>points.map((p,i)=>{
 const [x,y]=surface([p[0],p[1]]);
 return (i?'L':'M')+x.toFixed(4)+' '+y.toFixed(4);
}).join('')+(close?'Z':'');
const land=terrain.land.map(p=>p.map(r=>path(r,true)).join('')).join('');
const water=terrain.lakes.map(p=>p.map(r=>path(r,true)).join('')).join('');
const rivers=terrain.rivers.map(p=>path(p)).join('');
const grid=[...Array.from({length:16},(_,i)=>[[75+5*i,-10],[75+5*i,65]]),...Array.from({length:15},(_,i)=>[[70,-10+5*i],[153,-10+5*i]])].map(l=>path(l)).join('');
const regions:readonly [string,Coord,number,boolean][]=[
 ['黑龙江',[129.6,46.16],9,false],['吉林',[125.83,43.64],9,false],['辽宁',[123.62,41.32],8.7,false],
 ['松花江',[126.61,46.24],9.5,true],['日本海',[135.9,43.45],8,true],['黄海',[123.63,36.5],8,true],
 ['日本',[138,37.45],7.7,false],['俄罗斯',[130.9,48.2],7.8,false],['蒙古',[108.12,46.6],7,false],['华北',[114.4,36.5],7,false],
 ['东海',[125.1,27.2],7,true],['南海',[115.5,13.1],7,true],
];
const basePaths=memo(function Paths({matrix}:{matrix:string}){
 return <g transform={matrix}>
  <path className="atlas-land" d={land} fillRule="evenodd" vectorEffect="non-scaling-stroke"/>
  <path className="atlas-grid" d={grid} vectorEffect="non-scaling-stroke"/>
  <path className="atlas-water" d={water} fillRule="evenodd" vectorEffect="non-scaling-stroke"/>
  <path className="atlas-rivers" d={rivers} vectorEffect="non-scaling-stroke"/>
 </g>;
});
const Paths=basePaths;
export function AtlasBase({size,matrix,project,zoom}:{size:Size;matrix:string;project:Project;zoom:number}){
 return <svg className="atlas-base" width={size.width} height={size.height} aria-hidden="true">
  <Paths matrix={matrix}/>
  {regions.filter(([, ,max])=>zoom<=max).map(([name,coord,,water])=>{
    const [x,y]=project(coord);return <text key={name} x={x} y={y} className={water?'map-region water-name':'map-region'} textAnchor="middle">{name}</text>;
  })}
 </svg>;
}
