import test from 'node:test';
import assert from 'node:assert/strict';
import { byId,days,legs,type Leg } from '../src/data/trip';
import { reviewDriveRoutes,filterDriveRoutes } from '../src/data/route-review';
test('keeps road matching and itinerary point certainty separate',()=>{
 const template=legs.find(l=>l.mode==='drive')!;
 const values:Leg[]=[
  {...template,id:'matched',source:'osrm',provisional:false},
  {...template,id:'matched-pending',source:'osrm',provisional:true},
  {...template,id:'missing-pending',source:'approx',provisional:true},
  {...template,id:'flight',mode:'flight',source:'arc',provisional:false},
 ];
 const review=reviewDriveRoutes(values);
 assert.deepEqual([review.total,review.matched,review.unmatched,review.pending],[3,2,1,2]);
 assert.deepEqual(filterDriveRoutes(review.segments,'unmatched').map(l=>l.id),['missing-pending']);
 assert.deepEqual(filterDriveRoutes(review.segments,'pending').map(l=>l.id),['matched-pending','missing-pending']);
 assert.deepEqual(filterDriveRoutes(review.segments,'all').map(l=>l.id),['matched','matched-pending','missing-pending']);
});
test('Changbai drive ends at the public hub, scenic transit stays schematic, drive home starts from the hub',()=>{
 const d=days[6];
 const segments=legs.filter(l=>l.day===6);
 assert.equal(byId['north-hub'].name,'长白山北景区游客集散中心');
 assert.equal(byId['north-hub'].source?.url,'https://www.openstreetmap.org/way/1233993575');
 assert.ok(d.stops.some(([id])=>id==='tianchi'));
 assert.ok(segments.some(l=>l.from==='rafting'&&l.to==='north-hub'&&l.mode==='drive'));
 assert.ok(segments.some(l=>l.from==='north-hub'&&l.to==='hot-stay'&&l.mode==='drive'));
 assert.ok(segments.some(l=>l.from==='falls'&&l.to==='north-hub'&&l.mode==='shuttle'&&l.source==='approx'));
 assert.ok(segments.every(l=>l.mode!=='drive'||!['north-gate','falls','tianchi','forest'].some(id=>id===l.from||id===l.to)));
 assert.equal(legs.filter(l=>l.mode==='drive').length,29);
});
