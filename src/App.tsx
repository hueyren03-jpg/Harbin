import { lazy,Suspense,useCallback,useEffect,useMemo,useRef,useState,type CSSProperties } from 'react';
import { ArrowDownRight,ArrowLeft,ArrowRight,CalendarDays,ChevronRight,Compass,Gauge,LocateFixed,Maximize,PanelTopOpen,Pause,Play,RotateCcw,Route,Snowflake,X } from 'lucide-react';
import { days,byId,makeLegs,places,type Leg,type Place } from './data/trip';
import type { OsrmCache } from './data/osrm';
import { buildTimeline,blendCamera,fitCamera,home,modelAt,type Camera } from './timeline';
import { V } from './config';
import { clamp,smooth } from './geo';
import { MapStage } from './map/MapStage';
import { DriveReview } from './DriveReview';
import { PlaceDetails } from './PlaceDetails';
import { isPlacePath,placeHref,preferredPlaceDay,resolvePlaceRoute } from './data/place-details';
import { reviewDriveRoutes,roadMatched } from './data/route-review';
import {findHarbinPilot,pilotAt} from './motion/harbin-pilot';
import {fullTourAt,makeCinematicTour} from './motion/full-tour';
const PlaceScene=lazy(()=>import('./PlaceScene'));
const caches=import.meta.glob<OsrmCache>('./data/routes.osrm.json',{eager:true,import:'default'});
const routes=makeLegs(caches['./data/routes.osrm.json']);
const driveReview=reviewDriveRoutes(routes);
const tour=buildTimeline(routes);
const fullScore=makeCinematicTour(tour);
const harbinPilot=findHarbinPilot(tour);
const len=tour.duration;
const mmss=(v:number)=>{const m=Math.floor(v/60);return String(m).padStart(2,'0')+':'+String(Math.floor(v%60)).padStart(2,'0');};
const ordinal=(i:number)=>String(i+1).padStart(2,'0');
type Mode='overview'|'day'|'guide'|'explore'|'place';
function dayCamera(i:number):Camera{
 const d=days[i],points=d.stops.map(([id])=>byId[id].coord);
 if(d.origin)points.unshift(byId[d.origin].coord);
 return fitCamera(points,12.8);
}
const placeCamera=(p:Place):Camera=>({center:p.coord,zoom:p.pending?11.2:14.1,pitch:48,bearing:24});
const readMapDay=():number|null=>{
 const n=history.state?.atlasDay;
 return typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<days.length?n:null;
};
export function App(){
 const [initial]=useState(()=>resolvePlaceRoute(location.pathname,location.search));
 const [mapEntry]=useState(()=>/^\/map\/?$/.test(location.pathname));
 const [mapOnly,setMapOnly]=useState(()=>mapEntry||(location.pathname==='/'&&new URLSearchParams(location.search).get('view')!=='plan'));
 const [pilot]=useState(()=>new URLSearchParams(location.search).get('demo')==='phase1'?harbinPilot:null);
 const initialPlace=initial.kind==='place'?initial.place:null;
 const [initialDay]=useState(()=>initial.kind==='place'?initial.day:initial.kind==='map'?readMapDay():null);
 const initialTime=initialDay===null?0:tour.dayStarts[initialDay];
 const [time,setTime]=useState(initialTime);
 const [playing,setPlaying]=useState(false);
 const [pilotRun,setPilotRun]=useState(false);
 const [reducedMotion,setReducedMotion]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 const [speed,setSpeed]=useState<number>(1);
 const [lightweight,setLightweight]=useState(false);
 const [mode,setMode]=useState<Mode>(initialPlace?'place':initialDay===null?'overview':'day');
 const [pickedDay,setPickedDay]=useState(initialDay??0);
 const [manual,setManual]=useState<Camera>(()=>initialPlace?placeCamera(initialPlace):initialDay===null?home:dayCamera(initialDay));
 const [selected,setSelected]=useState<Place|null>(initialPlace);
 const [missingPlace,setMissingPlace]=useState(initial.kind==='missing');
 const [reviewed,setReviewed]=useState<Leg|null>(null);
 const [reviewOpen,setReviewOpen]=useState(false);
 const [sceneOpen,setSceneOpen]=useState(false);
 const sceneLocation=useRef<string|null>(null);
 const reviewTrigger=useRef<HTMLButtonElement>(null);
 const layoutButton=useRef<HTMLButtonElement>(null);
 const dayButtons=useRef<Array<HTMLButtonElement|null>>([]);
 const focusOrigin=useRef<HTMLElement|null>(null);
 const timeRef=useRef(initialTime), focusMotion=useRef(0);
 const view=useMemo(()=>modelAt(time,tour,routes),[time]);
 const isGuide=mode==='guide';
 const index=isGuide?view.scene.day:pickedDay;
 const day=days[index];
 const dayNodes=[...new Set(day.stops.map(([id])=>id))].map(id=>byId[id]);
 const simpleMotion=reducedMotion||lightweight;
 const cinematic=isGuide?(pilot?pilotAt(view,pilot,simpleMotion):fullTourAt(view,fullScore,simpleMotion)):null;
 const camera=isGuide?(cinematic?.camera??view.camera):manual;
 const pilotFinished=Boolean(pilot&&pilotRun&&isGuide&&time>=pilot.end);
 const pilotPaused=pilotRun&&isGuide&&!playing&&!pilotFinished;
 const seek=useCallback((n:number)=>{const v=clamp(n,0,len);timeRef.current=v;setTime(v);},[]);
 const cancelFocus=useCallback(()=>window.cancelAnimationFrame(focusMotion.current),[]);
 const applyOverview=useCallback(()=>{
   cancelFocus();setPlaying(false);setPickedDay(0);setMode('overview');setManual(home);setSelected(null);setReviewed(null);seek(0);
 },[cancelFocus,seek]);
 const applyDay=useCallback((i:number)=>{
   cancelFocus();setPlaying(false);setPickedDay(i);setMode('day');setSelected(null);setReviewed(null);
   seek(tour.dayStarts[i]);setManual(dayCamera(i));
 },[cancelFocus,seek]);
 const clearPlaceUrl=(dayIndex:number|null)=>{
   setMissingPlace(false);
   if(isPlacePath(location.pathname)||readMapDay()!==dayIndex){
    const href=placeHref(null,0,location.search);
    history.replaceState({...history.state,atlasDay:dayIndex},'',mapEntry&&href.startsWith('/?')?'/map'+href.slice(1):href);
   }
 };
 const move=(target:Camera)=>{
   cancelFocus();setPlaying(false);setPickedDay(index);setManual(target);
   if(mode==='day'||mode==='place')return;
   setMode('explore');
 };
 const showOverview=()=>{clearPlaceUrl(null);applyOverview();};
 const selectDay=(i:number)=>{clearPlaceUrl(i);applyDay(i);};
 const closePlace=()=>{
   const previous=focusOrigin.current;
   focusOrigin.current=null;
   selectDay(index);
   requestAnimationFrame(()=>{
    if(previous?.isConnected&&previous.getClientRects().length)previous.focus({preventScroll:true});
    else if(mapOnly)layoutButton.current?.focus({preventScroll:true});
    else dayButtons.current[index]?.focus({preventScroll:true});
   });
 };
 const openSophia=()=>{
   if(sceneOpen||selected?.id!=='sophia')return;
   sceneLocation.current=location.pathname+location.search;
   if(history.state?.atlasSophiaScene!==true)history.pushState({...history.state,atlasSophiaScene:true},'',location.href);
   setSceneOpen(true);
 };
 const closeSophia=()=>{
   setSceneOpen(false);
   if(history.state?.atlasSophiaScene===true)history.back();
 };
 const play=()=>{
   cancelFocus();
   if(playing){setPlaying(false);return;}
   clearPlaceUrl(null);
   if(timeRef.current>=len)seek(0);
   setSelected(null);setReviewed(null);setPilotRun(false);setMode('guide');setPlaying(true);
 };
 const playPilot=()=>{
   if(!pilot)return;
   cancelFocus();
   if(playing&&pilotRun){setPlaying(false);return;}
   const resume=pilotRun&&isGuide&&timeRef.current>=pilot.start&&timeRef.current<pilot.end;
   if(!resume)seek(pilot.start);
   clearPlaceUrl(null);
   setMode('guide');setSelected(null);setReviewed(null);setPilotRun(true);setPlaying(true);
 };
 const scrub=(n:number)=>{
   cancelFocus();clearPlaceUrl(null);setSelected(null);setReviewed(null);setMode('guide');seek(n);
   if(pilotRun||n>=len)setPlaying(false);
   if(pilotRun)setPilotRun(false);
 };
 const focus=(p:Place,trigger?:HTMLElement)=>{
   const visit=preferredPlaceDay(p.id,index);
   const href=placeHref(p.id,visit,location.search);
   if(location.pathname+location.search!==href)history.pushState({atlasDay:null},'',href);
   focusOrigin.current=trigger??null;
   setMissingPlace(false);cancelFocus();setPlaying(false);setPickedDay(visit);setMode('place');setSelected(p);setReviewed(null);
   if(visit!==index)seek(tour.dayStarts[visit]);
   const goal=placeCamera(p);
   if(matchMedia('(prefers-reduced-motion: reduce)').matches){setManual(goal);return;}
   const first=performance.now();
   setManual(camera);
   const fly=(stamp:number)=>{
     const prog=clamp((stamp-first)/490,0,1);
     setManual(blendCamera(camera,goal,smooth(prog)));
     if(prog<1)focusMotion.current=requestAnimationFrame(fly);
   };
   focusMotion.current=requestAnimationFrame(fly);
 };
 useEffect(()=>()=>cancelFocus(),[cancelFocus]);
 useEffect(()=>{
   const query=window.matchMedia('(prefers-reduced-motion: reduce)');
   const sync=()=>setReducedMotion(query.matches);
   sync();query.addEventListener('change',sync);
   return ()=>query.removeEventListener('change',sync);
 },[]);
 useEffect(()=>{
   const sync=()=>{
    if(sceneLocation.current===location.pathname+location.search){
     setSceneOpen(history.state?.atlasSophiaScene===true);return;
    }
    sceneLocation.current=null;setSceneOpen(false);
    const route=resolvePlaceRoute(location.pathname,location.search);
    setMissingPlace(route.kind==='missing');setReviewOpen(false);focusOrigin.current=null;
    if(route.kind==='place'){
     cancelFocus();setPlaying(false);setReviewed(null);setSelected(route.place);
     setPickedDay(route.day);setMode('place');setManual(placeCamera(route.place));seek(tour.dayStarts[route.day]);
    }else{
     const dayIndex=route.kind==='map'?readMapDay():null;
     if(dayIndex!==null)applyDay(dayIndex);else applyOverview();
    }
   };
   window.addEventListener('popstate',sync);
   return ()=>window.removeEventListener('popstate',sync);
 },[applyDay,applyOverview,cancelFocus,seek]);
 useEffect(()=>{
   if(!playing)return;
   const samplePlaying=Boolean(pilotRun&&pilot);
   const limit=samplePlaying&&pilot?pilot.end:len;
   let id=0, previous=performance.now(),lastDraw=0;
   const resetClock=()=>{previous=performance.now();};
   document.addEventListener('visibilitychange',resetClock);
   function tick(stamp:number){
     if(stamp-lastDraw>=14){
       const elapsed=Math.max(0,(stamp-previous)/1000);
       // Real elapsed time keeps the score steady on slower devices; background tabs are paused.
       const dt=document.hidden?0:elapsed;
       const next=Math.min(limit,timeRef.current+dt*speed);
       if(dt>0)seek(next);
       previous=stamp;lastDraw=stamp;
       if(next>=limit){setPlaying(false);return;}
     }
     id=requestAnimationFrame(tick);
   }
   id=requestAnimationFrame(tick);
   return ()=>{cancelAnimationFrame(id);document.removeEventListener('visibilitychange',resetClock);};
 },[playing,speed,seek,pilot,pilotRun]);
 useEffect(()=>{
   const listener=(e:KeyboardEvent)=>{
     if(e.defaultPrevented||reviewOpen||sceneOpen||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
     if(selected&&e.key==='Escape'){e.preventDefault();closePlace();return;}
     if(e.target instanceof Element&&e.target.closest('button,input,textarea,select,a,[contenteditable],.place-sheet'))return;
     if(e.key===' '){e.preventDefault();play();}
     else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
       e.preventDefault();
       const n=modelAt(timeRef.current,tour,routes).sceneIndex+(e.key==='ArrowRight'?1:-1);
       scrub(tour.frames[clamp(n,0,tour.frames.length-1)].start);
     }
   };
   window.addEventListener('keydown',listener);
   return ()=>window.removeEventListener('keydown',listener);
 });
 const openReview=()=>{cancelFocus();setPlaying(false);setReviewOpen(true);};
 const closeReview=()=>{setReviewOpen(false);requestAnimationFrame(()=>reviewTrigger.current?.focus({preventScroll:true}));};
 const pickLeg=(leg:Leg)=>{
   selectDay(leg.day);setReviewed(leg);
   setManual(fitCamera([...leg.arc.path,byId[leg.from].coord,byId[leg.to].coord],14));
   closeReview();
 };
 const speedNext=()=>setSpeed(V.speed[(V.speed.indexOf(speed as typeof V.speed[number])+1)%V.speed.length]);
 const toggleExplore=()=>{
   if(mode==='explore'){showOverview();return;}
   clearPlaceUrl(null);cancelFocus();setPlaying(false);setPickedDay(index);
   setMode('explore');setManual(camera);setSelected(null);setReviewed(null);
 };
 const arrival=selected?routes.find(leg=>leg.day===index&&leg.to===selected.id):undefined;
 const openDayFromPlace=(i:number)=>{
   selectDay(i);
   requestAnimationFrame(()=>dayButtons.current[i]?.focus());
 };
 return <div className={'shell'+(mapOnly?' map-only':'')}>
   <header className="app-header">
    <a className="brand" href="/" aria-label="返回地图"><span className="brand-sigil"><Snowflake size={22} strokeWidth={1.5}/></span>
     <div><strong>白境</strong><span>WHITE ATLAS</span></div>
    </a>
    <div className="header-trip"><span>冬日旅行图册</span><i/><span>东北 / 2026</span></div>
    <div className="header-meta"><CalendarDays size={15} aria-hidden="true"/><span>12.03 <b>—</b> 12.13</span><small>本地预览</small></div>
   </header>
   {missingPlace&&<p className="place-route-notice" role="status">找不到这个地点，已显示全程地图。</p>}
   <main className="workspace" data-surface="map">
    <div className="map-column">
     <div className="map-layout-switcher">
      {mapOnly&&<a key="map" href="/" aria-label="返回地图"><ArrowLeft size={16} aria-hidden="true"/><span>地图</span></a>}
      <button key="layout" ref={layoutButton} type="button" aria-expanded={!mapOnly} aria-controls="atlas-itinerary atlas-transport"
       aria-label={mapOnly?'显示行程面板':'全屏地图'} onClick={()=>setMapOnly(v=>!v)}>
       {mapOnly?<PanelTopOpen size={16} aria-hidden="true"/>:<Maximize size={15} aria-hidden="true"/>}
       {mapOnly?'显示面板':'全屏'}
      </button>
      {mapOnly&&!pilot&&<button className="map-play-toggle" type="button" onClick={play}
       aria-label={playing?'暂停播放':'播放行程'} title={playing?'暂停播放':'播放行程'}>
       {playing?<Pause size={17} fill="currentColor" aria-hidden="true"/>:<Play size={17} fill="currentColor" aria-hidden="true"/>}
      </button>}
     </div>
     {pilot&&<button type="button" className="pilot-launch" onClick={playPilot}
      aria-label={playing&&pilotRun?'暂停 12.04 样段':pilotFinished?'重播 12.04 样段':pilotPaused?'继续 12.04 样段':'播放 12.04 样段'}>
      {playing&&pilotRun?<Pause size={15} aria-hidden="true"/>:pilotFinished?<RotateCcw size={15} aria-hidden="true"/>:<Play size={15} aria-hidden="true"/>}
      {playing&&pilotRun?'暂停样段':pilotFinished?'重播 12.04':pilotPaused?'继续样段':'试播 12.04'}
     </button>}
     <MapStage camera={camera} view={view} routes={routes} isOverview={mode==='overview'} guided={isGuide} exploring={mode==='explore'} dayScoped={mode==='day'||mode==='place'} mapOnly={mapOnly} selected={selected} reviewed={reviewed} lightweight={lightweight} day={index} onSelect={focus} onOpenSophia={openSophia} onMove={move} cinematic={cinematic}/>
     <section id="atlas-transport" className="transport" aria-label="行程播放控制">
      <div className="player-top">
       <button className="play primary" aria-label={playing?'暂停播放':'播放行程'} onClick={play}>{playing?<Pause size={20} fill="currentColor"/>:<Play size={19} fill="currentColor"/>}</button>
       <div className="player-caption"><div>DAY {ordinal(index)} <i/> {day.date}</div><strong>{day.title}</strong></div>
       <div className="player-options">
        <button className="muted-button" onClick={showOverview} title="全程总览" aria-label="全程总览"><LocateFixed size={17}/><span>全程总览</span></button>
        <button className="muted-button explore" aria-pressed={mode==='explore'} onClick={toggleExplore} title={mode==='explore'?'退出自由探索':'开始自由探索'} aria-label={mode==='explore'?'退出自由探索':'开始自由探索'}><Compass size={17}/><span>{mode==='explore'?'探索中':'自由探索'}</span></button>
        <button type="button" className="muted-button" aria-label="轻量模式" aria-pressed={lightweight} title={lightweight?'关闭轻量模式':'开启轻量模式：保留地图和路线，简化方块及转场'} onClick={()=>setLightweight(v=>!v)}><Gauge size={17}/><span>轻量</span></button>
        <button className="speed" aria-label={'当前倍速 '+speed+'×'} onClick={speedNext}>{speed}×</button>
       </div>
      </div>
      <div className="scrub">
       <input type="range" aria-label="行程进度" aria-valuetext={mmss(time)+' / '+mmss(len)} min={0} max={len} step={0.05} value={time} onChange={e=>scrub(Number(e.target.value))}
        style={{'--progress':(time/len*100)+'%'} as CSSProperties}/>
       <span className="time-code">{mmss(time)} / {mmss(len)}</span>
      </div>
      <div className="day-ticks" aria-label="按天跳转">
       {days.map((d,i)=><button key={d.date} type="button" aria-label={'跳至 '+d.date} aria-current={index===i?'date':undefined} style={{'--day':d.color} as CSSProperties} onClick={()=>selectDay(i)}><i/>{d.date}</button>)}
      </div>
     </section>
    </div>
    <aside id="atlas-itinerary" className="itinerary" aria-labelledby="index-title">
     <div className="aside-header">
      <div className="aside-eyebrow"><span>01</span> 路线 / ITINERARY</div>
      <div className="aside-title"><h2 id="index-title">行程索引</h2><div className="aside-actions">
       <span className="aside-count">{days.length} 天</span>
       <button ref={reviewTrigger} type="button" className="review-trigger" aria-haspopup="dialog" onClick={openReview}><Route size={15} aria-hidden="true"/>路段核对</button>
      </div></div>
      <p>从哈尔滨的晨市，到长白山的雪线。</p>
     </div>
     <div className="day-list" tabIndex={0} aria-label="十一天行程列表">
      {days.map((d,i)=><button key={d.date} ref={el=>{dayButtons.current[i]=el;}} className={'day-row'+(i===index?' active':'')} type="button" aria-current={i===index?'date':undefined}
       aria-label={ordinal(i)+' '+d.date+' '+d.title} onClick={()=>selectDay(i)} style={{'--day':d.color} as CSSProperties}>
        <span className="row-no">{ordinal(i)}</span>
        <span className="row-copy"><strong>{d.title}</strong><small>{d.subtitle}</small></span>
        <span className="row-date">{d.date}</span>
        <ChevronRight size={14} className="row-arrow" aria-hidden="true"/>
      </button>)}
     </div>
     {selected&&!mapOnly?<PlaceDetails key={selected.id+':'+index} place={selected} day={index} arrival={arrival}
       link={location.origin+placeHref(selected.id,index,location.search)} onClose={closePlace} onDay={openDayFromPlace}/>:
     <section className="aside-context" aria-label={reviewed?'当前核对路段':'当天路线'}>
      {reviewed?<><div className="context-overline"><Route size={13}/> {day.date} · 当前核对
        <button type="button" className="icon-button" aria-label="退出路段核对" onClick={()=>selectDay(index)}><X size={16}/></button></div>
        <h3>{byId[reviewed.from].name} → {byId[reviewed.to].name}</h3>
        <p>{roadMatched(reviewed)?'沿路规划，不代表当天通行。':'仅示意：暂时没有可用的道路匹配。'}{reviewed.provisional?' 起点或终点待确认。':''}</p></>:
       <><div className="context-overline"><ArrowDownRight size={14}/> {day.area}</div><h3>{day.title}</h3>
       {day.note&&<p>{day.note}</p>}
       {dayNodes.length>0&&<div className="stop-list" aria-label="当天地点">{dayNodes.map(p=><button key={p.id} onClick={e=>focus(p,e.currentTarget)} aria-label={'聚焦 '+p.name}>{p.name}<ArrowRight size={10}/></button>)}</div>}</>}
     </section>}
    </aside>
   </main>
   {sceneOpen&&selected?.id==='sophia'&&<Suspense fallback={null}><PlaceScene day={index} onClose={closeSophia}/></Suspense>}
   {reviewOpen&&<DriveReview review={driveReview} onClose={closeReview} onPick={pickLeg}/>}
   <footer className="app-footer"><span><Snowflake size={12}/> 白境 / WHITE ATLAS · 2026</span><span>路线与点位可能为示意，不用于导航。</span><span>{places.length} 个行程节点 <i/> 11 天</span></footer>
 </div>;
}
