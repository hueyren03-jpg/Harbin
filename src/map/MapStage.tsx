import { Fragment,lazy,Suspense,useCallback,useEffect,useId,useLayoutEffect,useRef,useState,type CSSProperties,type PointerEvent } from 'react';
import { BusFront,CarFront,ChevronDown,ChevronRight,Compass,Footprints,Layers3,Minus,MountainSnow,Plane,Plus,Snowflake } from 'lucide-react';
import { V,kinds } from '../config';
import { byId,days,places,type Leg,type Place } from '../data/trip';
import { clamp,pointOnRoute,remainingRoute,smooth,type Coord } from '../geo';
import { roadMatched } from '../data/route-review';
import type { Camera,FrameView } from '../timeline';
import { AtlasBase } from './AtlasBase';
import {Emblem} from './MapEmblem';
import { connectMapLibre,satelliteCredit } from './maplibre';
import type { MapAdapter,MapTheme,OnlineTheme } from './MapAdapter';
import { atlasProjection,screenPath,type Size } from './projection';
import type {CinematicFrame} from '../motion/full-tour';
import {PilotActor,PilotArrival,PilotAtmosphere,PilotCaption,PilotRoute} from '../motion/PilotEffects';
const MiniModel=lazy(()=>import('./MiniModel'));
const noStatus=()=>{};
const themes=[['light','浅色'],['dark','夜景'],['satellite','卫星'],['offline','离线']] as const;
type OnlineState={theme:OnlineTheme;adapter?:MapAdapter;failed?:boolean};
const overview:Record<string,[string,string]>={'harbin-stay':['哈尔滨','left'],yabuli:['亚布力','top'], 'snow-town':['雪乡','bottom'],mirror:['镜泊湖','right'],'yanji-stay':['延吉','right'],erdao:['二道白河','left'],tianchi:['长白山','bottom'],tumen:['图们','top']};
const finalePins=new Set(['harbin-stay','fuzhou-air','shanghai-air','malaysia']);
function Icon({kind,size=16}:{kind:Leg['mode'];size?:number}){
 const Glyph=kind==='flight'?Plane:kind==='drive'?CarFront:kind==='shuttle'?BusFront:Footprints;return <Glyph aria-hidden="true" size={size}/>;
}
type Props={
 camera:Camera;view:FrameView;routes:Leg[];isOverview:boolean;guided:boolean;exploring:boolean;dayScoped:boolean;mapOnly:boolean;
 selected:Place|null;reviewed:Leg|null;lightweight:boolean;day:number;onSelect:(p:Place,trigger:HTMLElement)=>void;onOpenSophia:()=>void;onMove:(c:Camera)=>void;cinematic:CinematicFrame|null;
};
export function MapStage({camera,view,routes,isOverview,guided,exploring,dayScoped,mapOnly,selected,reviewed,lightweight,day,onSelect,onOpenSophia,onMove,cinematic}:Props){
 const host=useRef<HTMLElement>(null),provider=useRef<HTMLDivElement>(null);
 const historyMask=useId();
 const [size,setSize]=useState<Size>({width:940,height:610});
 const [theme,setTheme]=useState<MapTheme>(()=>{
   const value=new URLSearchParams(location.search).get('atlas');
   return themes.find(([id])=>id===value)?.[0]??'light';
 });
 const [online,setOnline]=useState<OnlineState|null>(null);
 const active=online?.theme===theme?online:null;
 const adapter=active?.adapter??null;
 const latest=useRef({camera,size});
 latest.current={camera,size};
 const selectTheme=(next:MapTheme)=>{
   if(next===theme&&!active?.failed)return;
   if(next===theme){setRetry(n=>n+1);}
   setOnline(null);setTheme(next);
 };
 const [retry,setRetry]=useState(0);
 const [,refresh]=useState(0);
 const drag=useRef<{x:number;y:number;camera:Camera;id:number}|null>(null);
 const [dragging,setDragging]=useState(false);
 useLayoutEffect(()=>{
   const element=host.current;if(!element)return;
   const observe=new ResizeObserver(([entry])=>{
     const {width,height}=entry.contentRect;if(width>0&&height>0)setSize({width,height});
   });observe.observe(element);
   return ()=>observe.disconnect();
 },[]);
 useEffect(()=>{
   const node=provider.current;if(!node||theme==='offline')return;
   const controller=new AbortController();
   let instance:MapAdapter|null=null;
   const failed=()=>{
     if(controller.signal.aborted)return;
     instance?.destroy();setOnline({theme,failed:true});
   };
   const start=latest.current;
   connectMapLibre(node,theme,start.camera,start.size,controller.signal,failed).then(result=>{
     if(controller.signal.aborted){result.destroy();return;}
     instance=result;setOnline({theme,adapter:result});
   }).catch(failed);
   return ()=>{controller.abort();instance?.destroy();};
 },[theme,retry]);
 useLayoutEffect(()=>{
   if(!adapter)return;
   adapter.setCamera(camera,size);
   refresh(n=>n+1);
 },[adapter,camera,size]);
 const local=atlasProjection(camera,size);
 const project=adapter?.project??local.project;
 const colors=days.map(d=>d.color);
 const mode=adapter?(theme==='satellite'?'satellite':'street'):'local';
 const usesRoads=routes.some(r=>r.source==='osrm');
 const mapStatus=mode==='satellite'?'卫星影像 · 2025':mode==='street'?'街道底图':active?.failed?'底图加载失败 · 示意底图':theme==='offline'?'示意底图':'底图加载中 · 示意底图';
 const highlighted=selected??(guided?view.scene.place:null);
 const dayIds=new Set(days[day].stops.map(s=>s[0]));
 const origin=days[day].origin;
 if(origin)dayIds.add(origin);
 const activeLeg=view.scene.leg;
 const lines=cinematic?[]:guided?view.finished:dayScoped?routes.filter(r=>r.day===day):routes;
 const {width,height}=size;
 const routeTip=cinematic&&view.avatar?project(view.avatar.coord):null;
 const finale=cinematic?.phase==='outro';
 const remaining=cinematic?.scope==='tour'&&cinematic.completed.length>0&&activeLeg?
  screenPath(remainingRoute(activeLeg.arc,smooth(view.progress)),project):null;
 const markerList=places.filter(p=>{
   if(p.id===highlighted?.id)return true;
   if(finale)return finalePins.has(p.id);
   if(dayScoped)return dayIds.has(p.id);
   if(exploring&&camera.zoom>=8.8)return true;
   if(isOverview||camera.zoom<8.8)return p.id in overview||((p.kind==='transit'||p.kind==='airport')&&dayIds.has(p.id));
   return dayIds.has(p.id)||p.id in overview;
 }).map(p=>({p,point:project(p.coord)})).filter(({point:[x,y]})=>x>-40&&x<width+40&&y>-28&&y<height+48);
 const shown=markerList.map(({p,point})=>{
   const [x,y]=point;const active=p.id===highlighted?.id;const anchored=overview[p.id];
   const wide=isOverview||camera.zoom<8.8;
   const emblem=!active&&cinematic?.scope!=='tour'&&wide&&width>=600&&(p.id==='harbin-stay'||p.id==='snow-town'||p.id==='tianchi');
   const label=cinematic?(finale||active||(cinematic.phase!=='arrival'&&p.id===cinematic.place?.id&&(!routeTip||Math.hypot(x-routeTip[0],y-routeTip[1])>54))):
    active||emblem||Boolean(anchored&&wide&&!(width<600&&(p.id==='tumen'||p.id==='erdao')))||(camera.zoom>11.9&&dayIds.has(p.id)&&!p.pending);
   return {p,x,y,active,emblem,label,dir:anchored?.[1]??'right',display:wide&&!active&&anchored?anchored[0]:p.name};
 });
 // Pointer gestures belong to the shared camera, including when AMap is present.
 const start=(ev:PointerEvent<HTMLElement>)=>{
   if(ev.button!==0||ev.target instanceof Element&&ev.target.closest('button,[data-no-pan]'))return;
   drag.current={x:ev.clientX,y:ev.clientY,camera,id:ev.pointerId};ev.currentTarget.setPointerCapture(ev.pointerId);
 };
 const move=(ev:PointerEvent<HTMLElement>)=>{
   const item=drag.current;if(!item||item.id!==ev.pointerId)return;
   const dx=ev.clientX-item.x,dy=ev.clientY-item.y;if(Math.hypot(dx,dy)<3)return;
   setDragging(true);
   onMove({...item.camera,center:atlasProjection(item.camera,size).pan(dx,dy)});
 };
 const stop=()=>{drag.current=null;setDragging(false);};
 const zoomBy=(n:number)=>onMove({...camera,zoom:clamp(camera.zoom+n,V.zoom[0],V.zoom[1])});
 const showModel=Boolean(highlighted&&camera.zoom>=9.4);
 const animatedLeg=guided?activeLeg:undefined;
 const avatar=guided?view.avatar:undefined;
 const indicator=avatar?project(avatar.coord):null;
 const arriving=cinematic?.phase==='arrival'?cinematic:null;
 const endingAt=arriving?.place?project(arriving.place.coord):null;
 const narrow=width<620;
 const tourScale=narrow?.86:arriving?.place?.key?1.12:1;
 const modelScale=arriving?.scope==='pilot'?(narrow?1.42:1.84):arriving?tourScale:1;
 const heading=useCallback((a:Coord,b:Coord)=>{
   const p=project(a),q=project(b);return Math.atan2(q[1]-p[1],q[0]-p[0])*180/Math.PI;
 },[project]);
 let orient=0;
 if(avatar&&activeLeg){
  const progress=smooth(view.progress),span=avatar.mode==='flight'?.02:.008;
  const a=pointOnRoute(activeLeg.arc,clamp(progress-span,0,1)),b=pointOnRoute(activeLeg.arc,clamp(progress+span,0,1));
  orient=heading(a,b)+90;
 }
 return <section ref={host} aria-label="互动行程地图" className={'map-stage'+(dragging?' dragging':'')} data-theme={theme} data-mode={mode} data-scope={guided?'guide':dayScoped?'day':'trip'} data-quality={lightweight?'lite':'standard'} data-explore={exploring} data-cinematic={cinematic?.phase} data-cine-simple={cinematic?.simple||undefined}
   onPointerDown={start} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}>
   <div ref={provider} className={'provider-layer'+(adapter?' visible':'')} aria-hidden="true"/>
   {!adapter&&<AtlasBase size={size} matrix={local.matrix} project={project} zoom={camera.zoom}/>}
   <svg className={'route-layer'+(reviewed?' reviewing':'')} width={width} height={height} aria-hidden="true">
     {lines.map(leg=><path key={leg.id} d={screenPath(leg.arc.path,project)} stroke={colors[leg.day]} className={'route-trail '+leg.source+' '+leg.mode+(leg.day===day?' day-route':'')}/>)}
     {reviewed&&<g className="route-review-mark" data-reviewed-leg={reviewed.id} fill="none">
      <path d={screenPath(reviewed.arc.path,project)} stroke="#fff6d8" strokeWidth="9" strokeDasharray={roadMatched(reviewed)?undefined:'6 5'}/>
      <path d={screenPath(reviewed.arc.path,project)} stroke="#bc582c" strokeWidth="4" strokeDasharray={roadMatched(reviewed)?undefined:'6 5'}/>
     </g>}
     {cinematic&&cinematic.completed.length>0&&<g className="cine-history">
      {remaining&&<mask id={historyMask} maskUnits="userSpaceOnUse" x={0} y={0} width={width} height={height}>
       <rect x={0} y={0} width={width} height={height} fill="white"/>
       <path d={remaining} stroke="black" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
      </mask>}
      <g mask={remaining?`url(#${historyMask})`:undefined}>
       {cinematic.completed.map(trace=><PilotRoute key={trace.leg.id} {...trace} project={project} tint={finale?colors[trace.leg.day]:undefined}/>)}
      </g>
     </g>}
     {cinematic&&animatedLeg&&view.activePath&&<PilotRoute key={animatedLeg.id} leg={animatedLeg} elapsed={cinematic.elapsed} duration={view.scene.length} project={project}/>}
     {!cinematic&&animatedLeg&&view.activePath&&<g fill="none" className={'current-route '+animatedLeg.mode+' '+animatedLeg.source}>
      <path stroke={colors[animatedLeg.day]} strokeWidth="12" opacity=".25" d={screenPath(view.activePath,project)}/>
      <path stroke={colors[animatedLeg.day]} strokeWidth="4" d={screenPath(view.activePath,project)}/>
     </g>}
     {arriving&&endingAt&&<PilotArrival at={endingAt} amount={arriving.arrival}/>}
   </svg>
   {cinematic&&<PilotAtmosphere frame={cinematic}/>}
   {shown.map(({p,x,y,active,emblem,label,dir,display})=><Fragment key={p.id}><button type="button" data-pin={p.id} data-shape={p.kind} aria-label={'查看：'+p.name} aria-expanded={mapOnly?undefined:selected?.id===p.id}
    className={'map-pin '+dir+(active?' active':'')+(emblem?' has-emblem':'')+(p.pending?' pending':'')}
    style={{left:x,top:y,'--pin':kinds[p.kind].color} as CSSProperties} onClick={e=>onSelect(p,e.currentTarget)}>
     <span className="pin-dot" aria-hidden="true">{p.kind==='airport'&&<Plane size={12} strokeWidth={2.4}/>}</span>
     {emblem&&<Emblem p={p}/>}
     {active&&showModel&&<span className={'model-wrap'+(arriving?' cine-model':'')} style={{
      '--rise':selected?1:arriving?.model??view.reveal,'--cine-model-scale':modelScale,
     } as CSSProperties}>
      <>{p.id==="sophia"?<img className="sophia-map-render" src="/models/sophia/map-preview.png" alt=""/>:<Emblem p={p}/>}</>{p.id!=="sophia"&&!lightweight&&<Suspense fallback={null}><MiniModel kind={p.kind} reveal={selected?1:arriving?.model??view.reveal} bearing={camera.bearing} onStatus={noStatus} displayScale={modelScale}/></Suspense>}
     </span>}
     {label&&(arriving&&active?<span className="pin-text cine-stop-label" style={{
      '--cine-lift':((1-arriving.label)*11).toFixed(2)+'px',
      '--cine-label-scale':(.83+arriving.label*.17).toFixed(3),
      '--cine-label-opacity':Math.min(1,arriving.label*1.45).toFixed(3),
     } as CSSProperties}>{display}</span>:<span className="pin-text">{display}</span>)}
   </button>
   {showModel&&selected?.id==='sophia'&&p.id==='sophia'&&<button className="map-model-entry" aria-label="进入索菲亚教堂" aria-haspopup="dialog" type="button"
    style={{left:x,top:y}} onClick={onOpenSophia}><span>进入<ChevronRight size={14} aria-hidden="true"/></span></button>}
   </Fragment>)}
   {cinematic&&indicator&&<PilotActor frame={cinematic} at={indicator} heading={orient-90}/>}
   {arriving&&endingAt&&arriving.arrival>0&&<PilotActor frame={arriving} at={endingAt} heading={0} arrived/>}
   {!cinematic&&avatar&&indicator&&<div data-testid="route-avatar" className={'avatar '+avatar.mode} style={{left:indicator[0],top:indicator[1],transform:'translate(-50%,-50%) rotate('+orient+'deg)'}}><Icon kind={avatar.mode} size={17}/></div>}
   <div className="map-heading" data-no-pan>
    <div className="map-kicker"><span className="tiny-cross">+</span> 东亚行记 / 第 01 册</div>
    <h1>循雪而行</h1><p>沿着冰雪与松林<br/>走过十一天的东北。</p>
   </div>
   <div className="map-mode" data-no-pan>
    <Layers3 size={15} aria-hidden="true"/>
    {themes.map(([id,label])=><button key={id} aria-pressed={theme===id} onClick={()=>selectTheme(id)}>{label}</button>)}
   </div>
   <div className="map-controls" data-no-pan>
    <button data-panel-control aria-label="旋转地图" title="旋转地图" onClick={()=>onMove({...camera,bearing:camera.bearing+25})}><Compass size={18} style={{transform:'rotate('+camera.bearing+'deg)'}}/></button>
    <button data-panel-control aria-label="切换地图俯仰" aria-pressed={camera.pitch>=35} title="切换地图俯仰" onClick={()=>onMove({...camera,pitch:camera.pitch>=35?0:52})}><MountainSnow size={18}/></button>
    <span data-panel-control/>
    <button aria-label="放大地图" title="放大地图" onClick={()=>zoomBy(0.75)}><Plus size={18}/></button>
    <button aria-label="缩小地图" title="缩小地图" onClick={()=>zoomBy(-0.75)}><Minus size={18}/></button>
   </div>
   <div className="map-legend" data-no-pan>
    {routes.some(r=>r.mode==='drive'&&r.source==='approx')&&<span><i className="legend-line"/> 驾车示意</span>}
    {usesRoads&&<span><i className="legend-line solid"/> 道路规划</span>}
    <span><i className="legend-flight"/> 大圆航线</span>
   </div>
   <div className="map-stamp" data-no-pan>
    {adapter?<Layers3 size={12}/>:<Snowflake size={12}/>} <span role="status">{mapStatus}</span>
   </div>
   <div className="map-credits" data-no-pan>
    {mode==='street'&&<span><a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">© OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a></span>}
    {mode==='satellite'&&<span><a href="https://cloudless.eox.at/" target="_blank" rel="noreferrer">EOxCloudless</a> {satelliteCredit} · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noreferrer">CC BY-NC-SA 4.0</a></span>}
    {mode==='local'&&<span>Natural Earth</span>}
    {usesRoads&&<span>路线：<a href="https://routing.openstreetmap.de/about.html" target="_blank" rel="noreferrer">OSRM</a> / <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OSM 贡献者</a> · <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noreferrer">纠正地图</a></span>}
   </div>
   {!cinematic&&guided&&view.scene.kind==='day'&&<div className="day-card" style={{'--transition':V.time.transition+'s'} as CSSProperties}>
      <span>DAY {String(day+1).padStart(2,'0')} <i/> {days[day].date}</span><strong>{days[day].title}</strong><small>{days[day].subtitle}</small>
   </div>}
   {!cinematic&&guided&&view.scene.kind==='outro'&&<div className="day-card"><span>DECEMBER JOURNAL</span><strong>一路向北，终有归期</strong><small>十一天 · {places.length} 个行程节点</small></div>}
   {cinematic&&<PilotCaption frame={cinematic} leg={animatedLeg}/>}
   {!cinematic&&guided&&animatedLeg&&<div className="route-chip"><Icon kind={animatedLeg.mode}/>{byId[animatedLeg.to].name}<span>{[(animatedLeg.source==='osrm'?'道路规划':animatedLeg.source==='arc'?'航线示意':animatedLeg.mode==='shuttle'?'景区接驳示意':'路线示意'),animatedLeg.provisional?'点位待确认':undefined,animatedLeg.note].filter(Boolean).join(' · ')}</span></div>}
   {selected&&<div className="map-focus-indicator"><ChevronDown size={13}/> 已聚焦</div>}
  </section>;
}
