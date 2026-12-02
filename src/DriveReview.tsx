import { useEffect,useRef,useState } from 'react';
import { ArrowUpRight,Route,X } from 'lucide-react';
import { byId,days,type Leg } from './data/trip';
import { filterDriveRoutes,roadMatched,type DriveFilter,type reviewDriveRoutes } from './data/route-review';

type Review=ReturnType<typeof reviewDriveRoutes>;
export function DriveReview({review,onClose,onPick}:{review:Review;onClose:()=>void;onPick:(leg:Leg)=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 const [filter,setFilter]=useState<DriveFilter>('unmatched');
 const entries=filterDriveRoutes(review.segments,filter);
 const filters=[
  ['unmatched','未匹配道路',review.unmatched],
  ['pending','含待确认点位',review.pending],
  ['all','全部驾车',review.total],
 ] as const;
 useEffect(()=>{const dialog=ref.current;if(dialog&&!dialog.open)dialog.showModal();},[]);
 return <dialog ref={ref} aria-labelledby="review-title" className="drive-review" onClose={onClose}>
  <div className="review-shell">
   <header className="review-head">
    <div className="review-kicker"><Route size={14} aria-hidden="true"/> PHASE 01 / 路线状态</div>
    <button type="button" className="review-close icon-button" aria-label="关闭路段核对" onClick={()=>ref.current?.close()}><X size={19}/></button>
    <h2 id="review-title">路段核对</h2>
    <p><strong>{review.matched} / {review.total}</strong> 段已有沿路规划 · {review.unmatched} 段仍为虚线</p>
   </header>
   <div className="review-filters" aria-label="筛选驾车路段">
    {filters.map(([key,label,count])=><button type="button" key={key} aria-pressed={filter===key} onClick={()=>setFilter(key)}>{label} <span>{count}</span></button>)}
   </div>
   <div className="review-list" aria-label="驾车路段列表">
    {entries.length>0?<ul>{entries.map(leg=><li key={leg.id}>
     <button type="button" className="review-row" onClick={()=>onPick(leg)}>
      <span className="review-date">{days[leg.day].date}</span>
      <span className="review-leg"><strong>{byId[leg.from].name} → {byId[leg.to].name}</strong>
       <span><i className={roadMatched(leg)?'road-ok':'road-approx'}/>{roadMatched(leg)?'沿路规划':'仅示意'}{leg.provisional?' · 含待确认点位':''}</span>
      </span>
      <ArrowUpRight size={17} aria-hidden="true"/>
     </button>
    </li>)}</ul>:<p className="review-empty">这个筛选下没有路段。</p>}
   </div>
   <footer>点选路段可在地图上高亮。沿路规划不代表点位已确认，也不用于导航。</footer>
  </div>
 </dialog>;
}
