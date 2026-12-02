import test from 'node:test';
import assert from 'node:assert/strict';
import {parseOsrmDrivingResult,validOsrmRoute} from '../src/data/osrm';
import type {Coord} from '../src/geo';
const a:Coord=[126.623,45.769], b:Coord=[126.633,45.771];
const start:Coord=[126.6231,45.769], end:Coord=[126.6329,45.771];
const mid:Coord=[126.6264,45.774];
const sample=(coords:unknown[]=[start,mid,end],distance=1900)=>({
 code:'Ok',routes:[{distance,duration:450,geometry:{type:'LineString',coordinates:coords}}],
});
test('OSRM preserves WGS84 route geometry without fabricating connectors',()=>{
 const route=parseOsrmDrivingResult(sample(),a,b);
 assert.deepEqual(route.path,[start,mid,end]);
 assert.equal(route.distanceM,1900);
 assert.equal(route.durationS,450);
 assert.equal(route.provider,'osrm');
 assert.equal(validOsrmRoute(route,a,b),true);
 assert.equal(validOsrmRoute(route,[126.624,45.769],b),false);
});
test('insufficient, too distant, malformed or extreme road paths stay unavailable',()=>{
 assert.throws(()=>parseOsrmDrivingResult({code:'NoRoute'},a,b),/NoRoute/);
 assert.throws(()=>parseOsrmDrivingResult(sample([[129,40],mid,end]),a,b),/吸附/);
 assert.throws(()=>parseOsrmDrivingResult(sample([[NaN,1],mid,end]),a,b),/坐标/);
 assert.throws(()=>parseOsrmDrivingResult(sample([start,mid,end],30_000),a,b),/绕行/);
 assert.equal(validOsrmRoute({provider:'osrm',origin:a,destination:b,path:[start,end],distanceM:0},a,b),false);
});
