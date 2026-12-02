import {useEffect,useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,Play} from 'lucide-react';
import type {SceneDriver} from './sophia-scene';

type SceneState='loading'|'ready'|'playing'|'poster';
export function SnowScene({onReplayEnd}:{onReplayEnd:()=>void}){
 const host=useRef<HTMLDivElement>(null),driver=useRef<SceneDriver|null>(null);
 const [state,setState]=useState<SceneState>('loading');
 useEffect(()=>{
  if(!host.current)return;
  const container=host.current,reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let disposed=false,version=0;
  const setup=()=>{
   const token=++version;
   driver.current?.dispose();driver.current=null;
   if(reduce.matches){setState('poster');return;}
   setState('loading');
   void import('./sophia-scene').then(({mountScene})=>{
    if(disposed||token!==version)return;
    driver.current=mountScene(container,()=>{driver.current?.dispose();driver.current=null;setState('poster');});
    setState('ready');
   }).catch(()=>{if(!disposed&&token===version)setState('poster');});
  };
  setup();
  reduce.addEventListener('change',setup);
  return ()=>{disposed=true;reduce.removeEventListener('change',setup);driver.current?.dispose();driver.current=null;};
 },[]);
 const replay=()=>{
  if(!driver.current||state!=='ready')return;
  setState('playing');
  driver.current.play(()=>{
   setState('ready');
   onReplayEnd();
  });
 };
 return <figure className="journal-feature">
  <div className="snow-stage" data-scene={state}>
   <img className="snow-poster" src="/sophia-night.webp" alt="索菲亚教堂雪夜微缩场景" width="960" height="740"/>
   <div ref={host} className="snow-canvas" aria-hidden="true"/>
   <div className="snow-viewfinder" aria-hidden="true"><i/><i/><i/><i/></div>
  </div>
  <figcaption>
   <div className="scene-name"><strong>索菲亚 · 雪夜</strong><span>12.04 / 哈尔滨 · 3D 场景演绎</span></div>
   {(state==='ready'||state==='playing')?<div className="snow-controls">
    <button type="button" aria-label="向左旋转场景" disabled={state==='playing'} onClick={()=>driver.current?.turn(-1)}><ChevronLeft size={18}/></button>
    <button type="button" aria-label="向右旋转场景" disabled={state==='playing'} onClick={()=>driver.current?.turn(1)}><ChevronRight size={18}/></button>
    <button type="button" className="snow-play" disabled={state==='playing'} onClick={replay}><Play size={15} aria-hidden="true"/>回放雪夜</button>
   </div>:<button type="button" className="snow-open" onClick={onReplayEnd}>看这个地点的照片</button>}
  </figcaption>
 </figure>;
}
