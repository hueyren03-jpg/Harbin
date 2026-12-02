import { readFile,writeFile } from 'node:fs/promises';
import { byId,legs } from '../src/data/trip';
import { parseOsrmDrivingResult,validOsrmRoute,type OsrmCache } from '../src/data/osrm';
const cacheFile=new URL('../src/data/routes.osrm.json',import.meta.url);
const dry=process.argv.includes('--dry-run');
const onlyConfirmed=process.argv.includes('--only-confirmed');
const drive=legs.filter(l=>l.mode==='drive');
const chosen=process.argv.filter(arg=>arg.startsWith('--leg=')).map(arg=>arg.slice(6));
if(chosen.some(id=>!drive.some(l=>l.id===id)))throw new Error('指定的驾车路段不存在。');
const candidates=drive.filter(l=>(!chosen.length||chosen.includes(l.id))&&(!onlyConfirmed||!byId[l.from].pending&&!byId[l.to].pending));
let cache:OsrmCache={};
try{cache=JSON.parse(await readFile(cacheFile,'utf8'));}catch(e){
 if(!(e&&typeof e==='object'&&'code' in e&&e.code==='ENOENT'))throw new Error('现有路网缓存无法读取，未改写。');
}
if(!cache||typeof cache!=='object'||Array.isArray(cache))throw new Error('现有路网缓存格式异常。');
const ready=(l:typeof drive[number])=>validOsrmRoute(cache[l.id],byId[l.from].coord,byId[l.to].coord);
const missing=candidates.filter(l=>!ready(l));
if(dry){
 console.log('驾车 '+drive.length+' 段；已有有效路网 '+drive.filter(ready).length+' 段；此模式还可请求 '+missing.length+' 段。本次未发送请求。');
}else{
 let added=0,attempted=0;
 for(const leg of missing){
  const a=byId[leg.from],b=byId[leg.to];
  if(attempted)await new Promise(resolve=>setTimeout(resolve,1250));
  attempted++;
  const url='https://routing.openstreetmap.de/routed-car/route/v1/driving/'+a.coord.join(',')+';'+b.coord.join(',')+'?geometries=geojson&overview=full&steps=false&generate_hints=false';
  try{
   const r=await fetch(url,{headers:{'User-Agent':'WhiteAtlas-Local-TripMap/0.2'},signal:AbortSignal.timeout(12_000),redirect:'error'});
   if(r.status===429){console.warn('服务限流，停止本次请求；余段继续显示示意。');break;}
   if(!r.ok)throw Error('HTTP '+r.status);
   cache[leg.id]=parseOsrmDrivingResult(await r.json(),a.coord,b.coord);
   added++;
   console.log(a.name+' → '+b.name+(a.pending||b.pending?' · 临时点位':'')+' · 已取得规划路网');
  }catch(error){console.warn(a.name+' → '+b.name+' · 保留示意：'+(error instanceof Error?error.message:'请求未成功'));}
 }
 if(added)await writeFile(cacheFile,JSON.stringify(cache)+'\n');
 console.log('驾车 '+drive.length+' 段；本次新增 '+added+' 段；已有有效规划 '+drive.filter(ready).length+' 段；示意 '+drive.filter(l=>!ready(l)).length+' 段。');
}
