import {useCallback,useEffect,useRef,useState,type ChangeEvent} from 'react';
import {Camera,Check,Download,ImagePlus,Trash2,TriangleAlert,Undo2,X} from 'lucide-react';
import {formats,loadPhotos,preparePhoto,removePhoto,savePhoto,type Photo} from './photos';

function usePhotoUrl(image:Blob){
 const [url,setUrl]=useState('');
 useEffect(()=>{const next=URL.createObjectURL(image);setUrl(next);return ()=>URL.revokeObjectURL(next);},[image]);
 return url||undefined;
}
function AlbumTile({photo,index,onOpen}:{photo:Photo;index:number;onOpen:()=>void}){
 const url=usePhotoUrl(photo.image);
 return <button type="button" className="journal-photo" aria-label={'查看照片 '+(index+1)} onClick={onOpen}>
  <img src={url} alt="" decoding="async" loading="lazy"/><span>{String(index+1).padStart(2,'0')}</span>
 </button>;
}
function Viewer({photo,onClose,onRemove,minimal}:{photo:Photo;onClose:()=>void;onRemove:()=>Promise<void>;minimal:boolean}){
 const box=useRef<HTMLDialogElement>(null),url=usePhotoUrl(photo.image);
 const [confirm,setConfirm]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(false);
 useEffect(()=>{box.current?.showModal();},[]);
 const submit=async()=>{
  setBusy(true);setError(false);
  try {await onRemove();} catch {setError(true);setBusy(false);}
 };
 return <dialog ref={box} className="journal-viewer" aria-label="打卡照片" onClose={onClose}>
  <div className="viewer-head">{!minimal&&<span>打卡照片</span>}<button type="button" aria-label="关闭照片" onClick={()=>box.current?.close()}><X size={21} aria-hidden="true"/></button></div>
  <img src={url} alt="选中的打卡照片"/>
  <div className="viewer-foot">
   <a href={url} download={'white-atlas-'+photo.id+'.jpg'} aria-label="保存副本"><Download size={16} aria-hidden="true"/>{!minimal&&'保存副本'}</a>
   <button type="button" aria-label={confirm?'确认移除':'移除'} disabled={busy} onClick={()=>confirm?void submit():setConfirm(true)}>{minimal?(confirm?<Check size={17}/>:<Trash2 size={17}/>):confirm?'确认移除':'移除'}</button>
   {confirm&&<button type="button" aria-label="取消" disabled={busy} onClick={()=>setConfirm(false)}>{minimal?<Undo2 size={17}/>:'取消'}</button>}
  </div>
  {error&&<p role="alert">没能移除，请重试。</p>}
 </dialog>;
}

export function CheckIn({visit,name,relatedVisits,minimal=false}:{visit:string;name:string;relatedVisits?:readonly string[];minimal?:boolean}){
 const [photos,setPhotos]=useState<Photo[]>();
 const [busy,setBusy]=useState(false),[problem,setProblem]=useState(''),[status,setStatus]=useState('');
 const [open,setOpen]=useState<Photo>();
 const [shown,setShown]=useState(24);
 const albumHeading=useRef<HTMLHeadingElement>(null);
 const picker=useRef<HTMLInputElement>(null);
 const read=useCallback(async()=>{
  const rows=await Promise.all((relatedVisits??[visit]).map(loadPhotos));
  return rows.flat().sort((a,b)=>a.id-b.id);
 },[relatedVisits,visit]);
 useEffect(()=>{
  let current=true;
  read().then(rows=>{if(current)setPhotos(rows);},()=>{if(current)setProblem('没能打开照片库，请确认浏览器允许保存站点数据。');});
  return ()=>{current=false;};
 },[read]);
 const add=async(e:ChangeEvent<HTMLInputElement>)=>{
  const list=Array.from(e.currentTarget.files??[]);
  e.currentTarget.value='';
  if(!list.length||busy)return;
  setBusy(true);setStatus('');setProblem('');
  let failed=0,saved=0;
  for(const file of list){
   try {await savePhoto(visit,await preparePhoto(file));saved++;} catch {failed++;}
  }
  try {setPhotos(await read());}
  catch {setProblem('没能重新打开照片库，请刷新后检查记录。');setBusy(false);return;}
  if(saved)setStatus('已在此浏览器保存 '+saved+' 张照片。');
  if(failed)setProblem('有 '+failed+' 张没能保存。请检查存储空间，使用 JPG、PNG 或 WebP（每张最多 20 MB）。');
  setBusy(false);
 };
 return <section className={'journal-checkin'+(minimal?' scene-album':'')} aria-label="地点相册" aria-busy={busy}>
  <div className="journal-checkhead">
   <div className={minimal?'scene-sr':undefined}><h3 ref={albumHeading} tabIndex={-1}>{name}</h3><p className="journal-checkstate" aria-live="polite">{!photos?(problem?'相册无法读取':'正在读取相册…'):photos.length?'已打卡 · '+photos.length+' 张照片':'还未打卡'}</p></div>
   <label className="journal-add" data-disabled={!photos||busy} title={minimal?'上传照片':undefined}>
    <ImagePlus size={minimal?25:18} aria-hidden="true"/>{!minimal&&(busy?'正在保存…':'添加打卡照片')}
    <input ref={picker} type="file" aria-label={minimal?'上传照片':'添加打卡照片'} accept={formats} multiple disabled={!photos||busy} onChange={e=>void add(e)}/>
   </label>
  </div>
  {photos?.length?<div className="journal-photo-grid">{photos.slice(0,shown).map((p,i)=><AlbumTile key={p.id} photo={p} index={i} onOpen={()=>setOpen(p)}/>)}</div>:
   !minimal&&<div className="journal-photo-empty"><Camera size={24} strokeWidth={1.5} aria-hidden="true"/><p>给这里留一张照片。</p></div>}
  {(photos?.length??0)>shown&&<button type="button" className="scene-button journal-more" onClick={()=>setShown(n=>n+24)}>显示更多照片</button>}
  {problem&&<p className="journal-error" role="alert" title={minimal?problem:undefined}>{minimal?<><TriangleAlert aria-hidden="true" size={19}/><span className="scene-sr">{problem}</span></>:problem}</p>}
  {status&&<p className={minimal?'scene-sr':'journal-status'} role="status">{status}</p>}
  <p className={minimal?'scene-sr':'journal-storage'}>照片仅保存在此浏览器，不上传到服务器。</p>
  {open&&<Viewer minimal={minimal} photo={open} onClose={()=>setOpen(undefined)} onRemove={async()=>{
   await removePhoto(open.id);
   setPhotos(rows=>rows?.filter(p=>p.id!==open.id));setOpen(undefined);setStatus('已移除此处的照片副本。');
   requestAnimationFrame(()=>minimal?picker.current?.focus():albumHeading.current?.focus());
  }}/>}
 </section>;
}
