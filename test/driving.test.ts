import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDrivingResult, validCachedRoute } from '../src/data/driving';
import { toGcj, type Coord } from '../src/geo';
const a=[126.4,45.8] as const,b=[126.48,45.77] as const;
const gp=(p:Coord)=>toGcj(p).map(v=>v.toFixed(6)).join(',');
function fixture(end=gp(b)){
 return {status:'1',route:{paths:[{distance:'11047',cost:{duration:'1058'},steps:[
   {polyline:gp(a)+';'+gp([126.435,45.781])},{polyline:gp([126.435,45.781])+';'+end},
 ]}]}};
}
test('AMap driving payload is extracted, deduplicated and converted to WGS84',()=>{
 const r=parseDrivingResult(fixture(),a,b);
 assert.equal(r.distanceM,11047);
 assert.equal(r.durationS,1058);
 assert.deepEqual(r.path,[a,[126.435,45.781],b]);
 assert.equal(validCachedRoute(r,a,b),true);
 assert.equal(validCachedRoute(r,[126.7,45.8],b),false);
});
test('bad and mismatched route payloads are not accepted as real roads',()=>{
 assert.throws(()=>parseDrivingResult({status:'0',info:'INVALID_USER_KEY'},a,b),/INVALID_USER_KEY/);
 assert.throws(()=>parseDrivingResult(fixture('129,47'),a,b),/起点或终点/);
 assert.throws(()=>parseDrivingResult(fixture('NaN,45'),a,b),/坐标/);
 assert.equal(validCachedRoute({origin:a,destination:b,path:[a,[NaN,3],b],distanceM:7},a,b),false);
});
