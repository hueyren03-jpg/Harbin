import { V,kinds } from '../config';
import { validCachedRoute,type RouteCache } from './driving';
import { validOsrmRoute,type OsrmCache } from './osrm';
export type { RouteCache } from './driving';
import { type Coord, greatCircle, prepareRoute } from '../geo';

export type Kind=keyof typeof kinds;
export type Mode='flight'|'drive'|'walk'|'shuttle';
export type Place={id:string; name:string; coord:Coord; kind:Kind; key?:boolean; pending?:boolean; note?:string; source?:{label:string;url:string}};
type Seed=readonly [id:string,name:string,lon:number,lat:number,kind:Kind,note?:string,flags?:'key'|'pending'];
const data:Seed[]=[
 ['malaysia','马来西亚',101.67,2.74,'airport','城市及出发、返回机场都待确认；示意点不是航班定位。','pending'],
 ['fuzhou-air','福州长乐机场',119.663,25.935,'airport','福州转机；航班时间待确认。'],
 ['harbin-air','哈尔滨太平机场',126.250,45.623,'airport','12/03 傍晚约 17:00 到达；12/12 07:35 起飞。'],
 ['harbin-stay','哈尔滨住宿',126.630,45.755,'stay','酒店待确认，先显示哈尔滨市区。','pending'],
 ['morning','红专街早市',126.615,45.770,'market','哈尔滨早市。'],
 ['tigers','东北虎林园',126.607,45.823,'nature'],
 ['sophia','索菲亚教堂',126.623,45.769,'landmark','哈尔滨老城地标。','key'],
 ['central','中央大街',126.613,45.776,'landmark','步行游览。','key'],
 ['flood','防洪纪念塔',126.608,45.784,'landmark'],
 ['stalin','斯大林公园',126.606,45.783,'nature'],
 ['harbin-bridge','哈尔滨网红桥',126.630,45.790,'landmark','具体桥梁待确认，松花江畔示意。','pending'],
 ['yabuli','亚布力滑雪',128.463,44.782,'activity','12/05 和 12/06 各安排滑雪 3 小时；雪场具体入口待确认。','key'],
 ['sleigh','马拉爬犁',128.476,44.778,'activity','活动点位待确认。','pending'],
 ['reindeer','驯鹿部落',128.481,44.790,'activity','活动点位待确认。','pending'],
 ['yabuli-stay','亚布力住宿',128.473,44.804,'stay','酒店待确认。','pending'],
 ['music-road','音乐公路',128.66,44.636,'landmark','路段位置示意。','pending'],
 ['datu','大秃顶山',128.86,44.478,'activity','雪地摩托，入口待确认。'],
 ['gallery','冰雪画廊',128.959,44.474,'landmark','景区位置示意。','pending'],
 ['snow-play','雪地转转／雪地长龙',128.993,44.461,'activity','活动点位待确认。','pending'],
 ['snow-town','雪乡',128.999,44.461,'landmark','中国雪乡景区；住宿当晚位于雪乡。','key'],
 ['snow-stay','雪乡住宿',129.005,44.458,'stay','酒店待确认。','pending'],
 ['mirror','镜泊湖',128.94,44.049,'nature','计划冬捕；项目是否开放以当地为准。','key'],
 ['fish','镜泊湖冬捕',128.939,44.034,'activity','当季活动和集合点待确认。','pending'],
 ['yanji-stay','延吉住宿',129.509,42.901,'stay','酒店待确认，先显示延吉市区。','pending'],
 ['yanji-bridge','延吉网红桥',129.504,42.904,'landmark','具体桥梁待确认，布尔哈通河附近示意。','pending'],
 ['yanji-market','延吉水上市场',129.518,42.914,'market'],
 ['folk','朝鲜民俗园',129.492,42.872,'market','中国朝鲜族民俗园。'],
 ['tumen','图们口岸',129.855,42.953,'transit'],
 ['endu','恩都里社区',128.139,42.417,'market','行程顺序按原件；具体目的地待确认。','pending'],
 ['hot-stay','温泉酒店',128.132,42.422,'stay','酒店待确认，先显示二道白河镇。','pending'],
 ['rafting','原生态漂流',128.10,42.358,'activity','看当季营业情况；供应商和集合点待确认。','pending'],
 ['north-hub','长白山北景区游客集散中心',128.11121,42.40173,'transit','地图标记是集散中心建筑的中心，不是具体乘车口。这里把城镇驾车和景区接驳分开；班次按景区公告。'],
 ['north-gate','长白山北景区山门',128.135,42.082,'nature','原山门位置示意；不是本行程的自驾终点。','pending'],
 ['tianchi','长白山天池',128.056,42.007,'nature','是否开放以当天景区公告为准。','key'],
 ['forest','地下森林',128.121,42.101,'nature','景区内部线路为示意。'],
 ['falls','长白瀑布',128.071,42.036,'nature','景区内部线路为示意。'],
 ['erdao','二道白河',128.132,42.438,'landmark','长白山北侧城镇。'],
 ['shanghai','上海市区',121.474,31.230,'landmark','12/12 在上海游玩；景点待确认。','pending'],
 ['shanghai-air','上海机场待定',121.68,31.18,'airport','原件到达点写「上海站」，虹桥／浦东待确认；此为示意锚点，不是航站楼。','pending'],
 ['shanghai-stay','上海机场住宿',121.70,31.166,'stay','机场和过夜方式待确认。','pending'],
];
const sources:Record<string,Place['source']>={'north-hub':{label:'OpenStreetMap · 集散中心',url:'https://www.openstreetmap.org/way/1233993575'}};
export const places:Place[]=data.map(([id,name,lon,lat,kind,note,flag])=>({id,name,coord:[lon,lat],kind,note,key:flag==='key',pending:flag==='pending',source:sources[id]}));
export const byId:Record<string,Place>=Object.fromEntries(places.map(p=>[p.id,p]));
type Stop=[id:string,mode?:Mode,travelNote?:string];
type DaySpec={title:string; subtitle:string; area:string; stops:Stop[]; note?:string; start?:string};
const guide:DaySpec[]=[
 {title:'飞向哈尔滨',subtitle:'马来西亚 → 福州 → 哈尔滨',area:'入境 · 黑龙江',stops:[['malaysia'],['fuzhou-air','flight'],['harbin-air','flight'],['harbin-stay','drive','约 40 分钟']],note:'福州转机，约 17:00 抵达哈尔滨。'},
 {title:'哈尔滨老城',subtitle:'从早市走到松花江畔',area:'哈尔滨 · 黑龙江',stops:[['morning','drive'],['tigers','drive'],['sophia','drive'],['central','walk'],['flood','walk'],['stalin','walk'],['harbin-bridge','walk'],['harbin-stay','drive']]},
 {title:'去亚布力滑雪',subtitle:'哈尔滨 → 亚布力',area:'亚布力 · 黑龙江',stops:[['yabuli','drive','约 2.5 小时'],['sleigh','drive'],['reindeer','drive'],['yabuli-stay','drive']]},
 {title:'穿过林海去雪乡',subtitle:'亚布力 → 大秃顶山 → 雪乡',area:'雪乡 · 黑龙江',stops:[['yabuli','drive'],['music-road','drive'],['datu','drive'],['gallery','drive'],['snow-play','drive'],['snow-town','walk'],['snow-stay','walk']],note:'亚布力到大秃顶山约 1 小时，大秃顶山到雪乡约 1 小时。'},
 {title:'镜泊湖与延吉',subtitle:'雪乡 → 镜泊湖 → 延吉',area:'镜泊湖 / 延吉',stops:[['mirror','drive','约 3 小时'],['fish','walk'],['yanji-stay','drive','约 2.5 小时'],['yanji-bridge','walk']],note:'冬捕是否开放，出发前再确认。'},
 {title:'延吉到二道白河',subtitle:'延吉 → 图们 → 二道白河',area:'延边 · 吉林',start:'yanji-stay',stops:[['yanji-market','drive'],['folk','drive'],['tumen','drive','约 1 小时'],['endu','drive','图们至二道白河约 2 小时'],['hot-stay','drive']]},
 {title:'走进长白山',subtitle:'漂流、天池与瀑布',area:'长白山 · 吉林',stops:[
  ['rafting','drive','漂流集合点待确认'],['north-hub','drive'],['north-gate','shuttle'],
  ['tianchi','shuttle'],['forest','shuttle'],['falls','shuttle'],['north-hub','shuttle'],['hot-stay','drive'],
 ],note:'驾车段止于北景区游客集散中心。景区段仅示意接驳与游览顺序，不代表班线、步道或当天开放。'},
 {title:'回到哈尔滨',subtitle:'二道白河 → 哈尔滨',area:'吉林 → 黑龙江',stops:[['erdao','drive'],['harbin-stay','drive','约 5.5 小时']]},
 {title:'哈尔滨自由行',subtitle:'给哈尔滨留一天',area:'哈尔滨 · 黑龙江',stops:[],note:'自由行景点尚未确定，当天不绘制路线。'},
 {title:'在上海停一天',subtitle:'哈尔滨 → 上海',area:'上海',stops:[['harbin-air','drive'],['shanghai-air','flight','07:35 → 10:40'],['shanghai','drive'],['shanghai-stay','drive']],note:'上海到达机场和市内行程尚未确认。'},
 {title:'飞回马来西亚',subtitle:'上海 → 马来西亚',area:'返程',stops:[['shanghai-air','walk'],['malaysia','flight','09:20 起飞 · 约 5 小时 20 分']],note:'返抵机场待确认。'},
];
export type Day=DaySpec & {index:number;date:string;color:string;origin?:string;end?:string};
let end:string|undefined;
export const days:Day[]=guide.map((d,index)=>{
  const origin=d.start??end;
  end=d.stops.at(-1)?.[0]??end;
  return {...d,origin,end,index,date:'12.'+String(index+3).padStart(2,'0'),color:V.dayColors[index]};
});
export type Leg={id:string; day:number; from:string; to:string; mode:Mode; note?:string; source:'approx'|'amap'|'osrm'|'arc';provisional:boolean; arc:ReturnType<typeof prepareRoute>};
export const makeLegs=(cache:OsrmCache|RouteCache={}):Leg[]=>days.flatMap(d=>{
 let from=d.origin;
 return d.stops.flatMap(([id,mode,note])=>{
   const old=from; from=id;
   if(!old||old===id||!mode)return [];
   const a=byId[old].coord,b=byId[id].coord;
   const key='d'+(d.index+1)+'-'+old+'-'+id;
   const found=mode==='drive'?cache[key]:undefined;
   const osrm=validOsrmRoute(found,a,b);
   const compatible=osrm||validCachedRoute(found,a,b);
   const arc=prepareRoute(mode==='flight'?greatCircle(a,b):compatible?found.path:[a,b]);
   return [{id:key,day:d.index,from:old,to:id,mode,note,source:mode==='flight'?'arc':osrm?'osrm':compatible?'amap':'approx',provisional:Boolean(byId[old].pending||byId[id].pending),arc}];
 });
});
export const legs=makeLegs();
