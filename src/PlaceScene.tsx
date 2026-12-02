import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {ArrowDown,ArrowUp,Camera,ChevronLeft,DoorOpen,ScanLine,X} from 'lucide-react';
import {days} from './data/trip';
import {CheckIn} from './journal/CheckIn';
import type {SophiaRoom,SophiaView} from './map/sophia-walkthrough';
import './journal/journal.css';
import './place-scene.css';

export default function PlaceScene({day,onClose}:{day:number;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),host=useRef<HTMLDivElement>(null);
 const photo=useRef<HTMLButtonElement>(null),door=useRef<HTMLButtonElement>(null);
 const back=useRef<HTMLButtonElement>(null),ahead=useRef<HTMLButtonElement>(null),alternate=useRef<HTMLDivElement>(null);
 const stationShortcut=useRef<HTMLButtonElement>(null),albumTrigger=useRef<HTMLButtonElement|null>(null);
 const close=useRef<HTMLButtonElement>(null),albumClose=useRef<HTMLButtonElement>(null);
 const view=useRef<SophiaView|null>(null);
 const [room,setRoom]=useState<SophiaRoom>('outside');
 const [state,setState]=useState<'loading'|'ready'|'fallback'>('loading');
 const [revision,retry]=useState(0);
 const [album,setAlbum]=useState(false);
 const [visitedAlbum,setVisitedAlbum]=useState(false);
 const outside=room==='outside';
 const visit=days[day].date+':sophia'+(outside?'':':interior');
 useLayoutEffect(()=>{
  const box=dialog.current;
  if(!box)return;
  box.showModal();close.current?.focus({preventScroll:true});
  return ()=>{if(box.open)box.close();};
 },[]);
 useEffect(()=>{
  const modelHost=host.current,photoButton=photo.current,previous=back.current,next=ahead.current,backup=alternate.current;
  if(!modelHost||!photoButton||!previous||!next||!backup)return;
  let stopped=false;
  void import('./map/sophia-walkthrough').then(({mountSophiaView})=>{
   if(stopped)return;
   view.current=mountSophiaView(modelHost,room,{photo:photoButton,door:door.current,arrows:[previous,next],alternate:backup},value=>{
    if(!stopped)setState(value);
   });
  }).catch(()=>{if(!stopped)setState('fallback');});
  return ()=>{stopped=true;view.current?.dispose();view.current=null;};
 },[room,revision]);
 const switchRoom=()=>{
  setAlbum(false);setVisitedAlbum(false);setState('loading');setRoom(outside?'inside':'outside');
 };
 const openAlbum=(trigger:HTMLButtonElement)=>{
  albumTrigger.current=trigger;setVisitedAlbum(true);setAlbum(true);
 };
 useLayoutEffect(()=>{if(album)albumClose.current?.focus({preventScroll:true});},[album]);
 const closeAlbum=()=>{
  setAlbum(false);
  requestAnimationFrame(()=>{
   const trigger=albumTrigger.current;
   if(trigger?.getClientRects().length)trigger.focus({preventScroll:true});
   else (photo.current?.hidden?stationShortcut.current:photo.current)?.focus({preventScroll:true});
  });
 };
 return <dialog ref={dialog} className="place-scene" aria-label="索菲亚教堂"
  onCancel={e=>{if(e.target===e.currentTarget){e.preventDefault();if(album)closeAlbum();else onClose();}}}>
  <div className="scene-view" inert={album} data-viewer-model={state} aria-busy={state==='loading'}>
   <div className="scene-canvas" ref={host} aria-hidden={state!=='ready'} />
   {state!=='ready'&&<div className={'scene-fallback'+(outside?' scene-fallback-photo':'')}>
    {outside&&<img src="/sophia-night.webp" alt="" />}
    <div className="scene-message">
     <p role="status">{state==='loading'?'正在加载…':'暂时打不开，请重试'}</p>
     {state==='fallback'&&<button type="button" onClick={()=>{setState('loading');retry(n=>n+1);}}>重新加载</button>}
    </div>
   </div>}
   <div className="scene-hotspots">
    <button ref={photo} className="scene-hotspot scene-photo-pin" type="button" hidden
      onClick={e=>openAlbum(e.currentTarget)}><Camera size={19} aria-hidden="true"/><span>打卡照片</span></button>
    {outside&&<button ref={door} className="scene-hotspot door" type="button" aria-label="教堂正门" hidden
      onClick={switchRoom}><DoorOpen size={19} aria-hidden="true"/><span>正门</span></button>}
    <button ref={back} className="scene-hotspot scene-road-arrow" type="button" aria-label="后退" title="后退" hidden onClick={()=>view.current?.walk(-1)}><ArrowUp size={25} strokeWidth={2.4} aria-hidden="true"/></button>
    <button ref={ahead} className="scene-hotspot scene-road-arrow" type="button" aria-label="前进" title="前进" hidden onClick={()=>view.current?.walk(1)}><ArrowUp size={25} strokeWidth={2.4} aria-hidden="true"/></button>
   </div>
  </div>
  <header className="scene-header" inert={album}>
   <button ref={close} className="scene-button scene-back" type="button" aria-label="返回地图" onClick={onClose}>
    <ChevronLeft size={21} aria-hidden="true"/><span>地图</span>
   </button>
   <div className="scene-heading"><p>圣索菲亚</p><h2>{outside?'教堂外景':'教堂室内'}</h2></div>
   <button className="scene-button scene-reset" type="button" aria-label="重置视角" title="重置视角" disabled={state!=='ready'} onClick={()=>view.current?.reset()}><ScanLine size={21} aria-hidden="true"/></button>
  </header>
  <div className="scene-footer" inert={album}>
   <p className="scene-tip">拖动旋转 · <span className="scene-tip-mouse">滚轮缩放</span><span className="scene-tip-touch">双指缩放</span></p>
   <div className="scene-controls">
    <div className="scene-walk" ref={alternate} aria-label="沿路移动">
     <button className="scene-button" type="button" aria-label="后退" title="后退" disabled={state!=='ready'} onClick={()=>view.current?.walk(-1)}><ArrowDown size={21} aria-hidden="true"/></button>
     <button className="scene-button" type="button" aria-label="前进" title="前进" disabled={state!=='ready'} onClick={()=>view.current?.walk(1)}><ArrowUp size={21} aria-hidden="true"/></button>
    </div>
    <div className="scene-actions">
     {state==='fallback'&&<button ref={stationShortcut} className="scene-button scene-check" type="button"
       onClick={e=>openAlbum(e.currentTarget)}><Camera size={20} aria-hidden="true"/>打卡照片</button>}
     <button className="scene-button scene-enter" type="button" onClick={switchRoom}>
      <DoorOpen size={18} aria-hidden="true"/>{outside?'进入教堂':'返回外景'}
     </button>
    </div>
   </div>
  </div>
  {visitedAlbum&&<aside className="scene-drawer" aria-label={outside?'外景相册':'室内相册'} hidden={!album}>
   <button ref={albumClose} className="scene-button scene-album-close" type="button" aria-label="关闭相册" onClick={closeAlbum}><X size={21} aria-hidden="true"/></button>
   <CheckIn key={visit} visit={visit} name={outside?'外景打卡照':'室内打卡照'}/>
  </aside>}
 </dialog>;
}
