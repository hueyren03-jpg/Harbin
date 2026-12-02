import {useRef,useState} from 'react';
import {ArrowDown,ArrowRight,Map,Snowflake} from 'lucide-react';
import {byId,days} from '../data/trip';
import {CheckIn} from './CheckIn';
import {SnowScene} from './SnowScene';
import './journal.css';

const spotsFor=(day:number)=>{
 const chapter=days[day];
 const ids=[...new Set(chapter.stops.map(([id])=>id))];
 return ids.length?ids.map(id=>({id,name:byId[id].name})):[{id:'free-day',name:chapter.title}];
};

export function Journal(){
 const [day,setDay]=useState(1),[id,setId]=useState('sophia');
 const records=useRef<HTMLElement>(null);
 const heading=useRef<HTMLHeadingElement>(null);
 const spots=spotsFor(day),place=spots.find(p=>p.id===id)??spots[0];
 const chooseDay=(next:number)=>{
  setDay(next);setId(spotsFor(next)[0].id);
 };
 const sophia=()=>{
  setDay(1);setId('sophia');
  records.current?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  heading.current?.focus({preventScroll:true});
 };
 return <main className="journal" data-surface="journal">
  <header className="journal-header journal-frame">
   <a href="/" className="journal-brand"><Snowflake size={23} strokeWidth={1.45} aria-hidden="true"/><span>白境 <small lang="en">WHITE ATLAS</small></span></a>
   <span className="journal-mastdate">东北 · 2026.12.03 — 12.13</span>
   <a className="journal-map-link" href="/map"><Map size={16} strokeWidth={1.6} aria-hidden="true"/> 行程地图</a>
  </header>
  <section className="journal-hero journal-frame" aria-labelledby="journal-title">
   <div className="journal-intro">
    <h1 id="journal-title">把旅途，<br/><span>留在雪里。</span></h1>
    <p>一本自己的东北旅行日记。给走过的地方留张照片，想念的时候，再走进去看看。</p>
    <a className="journal-primary" href="#records"><ArrowDown size={17} aria-hidden="true"/> 照片打卡</a>
   </div>
   <SnowScene onReplayEnd={sophia}/>
  </section>
  <div className="journal-caption journal-frame"><span>中国东北 · 冬日旅行日记</span><span>2026 / 十二月</span></div>
  <div className="journal-paper">
   <section className="journal-records journal-frame" id="records" ref={records} aria-labelledby="journal-records-title">
    <div className="journal-recordhead"><h2 id="journal-records-title" ref={heading} tabIndex={-1}>旅途手记</h2><p>先选日期和地点，再把照片放进去。</p></div>
    <div className="journal-dates" role="group" aria-label="旅行日期">
     {days.map(d=><button key={d.date} type="button" aria-label={'记录 '+d.date} aria-pressed={day===d.index} onClick={()=>chooseDay(d.index)}>{d.date}</button>)}
    </div>
    <div className="journal-recordgrid">
     <div className="journal-spots">
      <h3>{days[day].title}</h3>
      <div role="group" aria-label="行程地点">{spots.map((p,i)=><button key={p.id} type="button" aria-label={p.name} aria-pressed={place.id===p.id} onClick={()=>setId(p.id)}>
       <span aria-hidden="true">{String(i+1).padStart(2,'0')}</span>{p.name}<ArrowRight size={17} strokeWidth={1.55} aria-hidden="true"/>
      </button>)}</div>
     </div>
     <CheckIn key={days[day].date+':'+place.id} visit={days[day].date+':'+place.id} name={place.name}/>
    </div>
   </section>
  </div>
  <footer className="journal-footer journal-frame"><span>白境 · 私人旅行日记</span><span>照片未上传至网络</span></footer>
 </main>;
}
