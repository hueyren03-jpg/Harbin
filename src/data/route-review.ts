import type { Leg } from './trip';
export type DriveFilter='unmatched'|'pending'|'all';
export const roadMatched=(leg:Leg)=>leg.mode==='drive'&&(leg.source==='osrm'||leg.source==='amap');
export function reviewDriveRoutes(routes:readonly Leg[]){
 const segments=routes.filter(leg=>leg.mode==='drive');
 const matched=segments.filter(roadMatched).length;
 return {segments,total:segments.length,matched,unmatched:segments.length-matched,pending:segments.filter(leg=>leg.provisional).length};
}
export const filterDriveRoutes=(segments:readonly Leg[],filter:DriveFilter)=>segments.filter(leg=>leg.mode==='drive'&&
 (filter==='all'||(filter==='pending'?leg.provisional:!roadMatched(leg))));
