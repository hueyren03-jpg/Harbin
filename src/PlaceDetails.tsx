import { useEffect,useRef,useState } from 'react';
import { CalendarDays,Link2,MapPin,X } from 'lucide-react';
import { kinds } from './config';
import { byId,type Leg,type Place } from './data/trip';
import { placeVisits } from './data/place-details';
import { roadMatched } from './data/route-review';
import './place-details.css';

const modeNames={drive:'驾车',walk:'步行',flight:'航班',shuttle:'景区接驳'} as const;
type Props={place:Place;day:number;arrival?:Leg;link:string;onClose:()=>void;onDay:(day:number)=>void};
export function PlaceDetails({place,day,arrival,link,onClose,onDay}:Props){
 const title=useRef<HTMLHeadingElement>(null);
 const input=useRef<HTMLInputElement>(null);
 const [copyState,setCopyState]=useState<'idle'|'copied'|'manual'>('idle');
 const visits=placeVisits(place.id);
 useEffect(()=>{title.current?.focus({preventScroll:true});},[]);
 useEffect(()=>{
  if(copyState!=='manual')return;
  input.current?.focus({preventScroll:true});
  input.current?.select();
 },[copyState]);
 const copy=async()=>{
   if(navigator.clipboard){
    try{await navigator.clipboard.writeText(link);setCopyState('copied');return;}
    catch{/* show a selectable link on blocked or insecure origins */}
   }
   setCopyState('manual');
 };
 const arrivalStatus=arrival?.mode==='drive'?(roadMatched(arrival)?'沿路规划':'示意线'):
   arrival?.mode==='shuttle'?'接驳示意':arrival?.mode==='flight'?'航线示意':undefined;
 return <section className="place-sheet" aria-label="地点信息">
  <div className="place-sheet-head">
   <div className="place-eyebrow"><MapPin size={13} aria-hidden="true"/> 地点详情 <span/> {kinds[place.kind].label}</div>
   <h3 ref={title} tabIndex={-1}>{place.name}</h3>
   <span className={'place-status'+(place.pending?' unresolved':'')}>{place.pending?'待确认 · 示意点':place.source?'有公共地图来源':'点位待核对'}</span>
   <button type="button" className="place-close icon-button" aria-label="关闭地点信息" onClick={onClose}><X size={18}/></button>
  </div>
  <div className="place-sheet-body">
   <p className="place-note">{place.note??'行程原件未附此地点的备注。地图点位仍需核对。'}</p>
   {visits.length>0&&<div className="place-dates" aria-label="行程日期">
    <CalendarDays size={14} aria-hidden="true"/>
    {visits.map(visit=><button key={visit.index} type="button" aria-label={'查看 '+visit.date+' 的当天路线'}
      aria-current={visit.index===day?'date':undefined} onClick={()=>onDay(visit.index)}>{visit.date}</button>)}
   </div>}
   {arrival&&<div className="place-travel">
    <strong>怎么到这里</strong>
    <span>{modeNames[arrival.mode]} · 从{byId[arrival.from].name}出发</span>
    {arrival.note&&<small>行程备注：{arrival.note}</small>}
    {(arrivalStatus||arrival.provisional)&&<small>{arrivalStatus}{arrivalStatus&&arrival.provisional?' · ':''}{arrival.provisional?'含待确认点位':''}</small>}
   </div>}
   {place.source&&<a className="place-source" href={place.source.url} target="_blank" rel="noreferrer">{place.source.label}</a>}
  </div>
  <div className="place-sheet-foot">
   <button type="button" className="muted-button place-link-btn" onClick={()=>void copy()}><Link2 size={15} aria-hidden="true"/>复制地点链接</button>
   {copyState==='idle'&&<small>本地预览链接</small>}
   {copyState==='copied'&&<small role="status">已复制本地链接</small>}
   {copyState==='manual'&&<label className="place-link-fallback"><span>长按或选中后复制</span>
     <input ref={input} aria-label="地点链接" readOnly inputMode="none" value={link}/>
   </label>}
  </div>
 </section>;
}
