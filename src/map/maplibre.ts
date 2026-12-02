import type { Map as LibreMap, MapOptions, StyleSpecification } from 'maplibre-gl';
import { clamp } from '../geo';
import type { Camera } from '../timeline';
import type { MapAdapter,OnlineTheme } from './MapAdapter';
import type { Size } from './projection';

export const satelliteCredit='by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2025)';
const satellite:StyleSpecification={
 version:8,
 sources:{sentinel:{
  type:'raster',
  tiles:['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2025_3857/default/g/{z}/{y}/{x}.jpg'],
  tileSize:256,minzoom:0,maxzoom:14,
 }},
 layers:[
  {id:'ocean',type:'background',paint:{'background-color':'#24394b'}},
  {id:'sentinel',type:'raster',source:'sentinel',paint:{'raster-fade-duration':0}},
 ],
};
const styleUrl={
 light:'https://tiles.openfreemap.org/styles/positron',
 dark:'https://tiles.openfreemap.org/styles/dark',
};
function view(c:Camera,size:Size){
 const scale=clamp(Math.min(size.width/820,size.height/610),0.55,1.35);
 // Our timeline uses a 256px world at zoom 0; MapLibre's world tile is 512px.
 return {center:[...c.center] as [number,number],zoom:clamp(c.zoom-1+Math.log2(scale),1,19),pitch:c.pitch,bearing:c.bearing};
}
function untilRendered(map:LibreMap,signal:AbortSignal){
 return new Promise<void>((resolve,reject)=>{
  const timer=window.setTimeout(()=>done(new Error('地图加载超时')),14_000);
  const loaded=()=>done();
  const aborted=()=>done(new Error('地图加载取消'));
  const error=(event:{error:Error})=>{
   // A non-essential glyph or sprite can fail while the basemap remains useful.
   if(/(?:sprite|glyph|fonts)/i.test(event.error.message))return;
   done(event.error);
  };
  function done(e?:Error){
   window.clearTimeout(timer);
   map.off('load',loaded);map.off('error',error);
   signal.removeEventListener('abort',aborted);
   if(e)reject(e);else resolve();
  }
  map.on('load',loaded);map.on('error',error);
  signal.addEventListener('abort',aborted,{once:true});
  if(signal.aborted)aborted();
 });
}
export async function connectMapLibre(node:HTMLDivElement,theme:OnlineTheme,camera:Camera,size:Size,signal:AbortSignal,onContextLost:()=>void):Promise<MapAdapter>{
 const [{Map}]=await Promise.all([import('maplibre-gl'),import('maplibre-gl/dist/maplibre-gl.css')]);
 signal.throwIfAborted();
 const options:MapOptions={
  container:node,
  style:theme==='satellite'?satellite:styleUrl[theme],
  ...view(camera,size),
  attributionControl:false,interactive:false,renderWorldCopies:false,
  maxPitch:65,trackResize:false,fadeDuration:0,
  localIdeographFontFamily:'sans-serif',
 };
 const map=new Map(options);
 let dead=false,previous=size;
 const onLateError=()=>{}; // Keep non-fatal tile failures from taking down the player.
 const destroy=()=>{
  if(dead)return;
  dead=true;
  map.off('webglcontextlost',onContextLost);
  map.remove();
 };
 map.on('error',onLateError);
 try{await untilRendered(map,signal);signal.throwIfAborted();}catch(error){destroy();throw error;}
 map.on('webglcontextlost',onContextLost);
 return {
  setCamera(c,s){
   if(dead)return;
   if(s.width!==previous.width||s.height!==previous.height){map.resize();previous=s;}
   map.jumpTo(view(c,s));
  },
  project(coord){
   const point=map.project([coord[0],coord[1]]);
   return [point.x,point.y];
  },
  destroy,
 };
}
