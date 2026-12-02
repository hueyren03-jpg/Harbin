import test from 'node:test';
import assert from 'node:assert/strict';
import {placeVisits,preferredPlaceDay,resolvePlaceRoute,placeHref} from '../src/data/place-details';

test('visits come from scheduled stops, with repeated stops grouped by day',()=>{
 assert.deepEqual(placeVisits('yabuli').map(day=>day.date),['12.05','12.06']);
 assert.deepEqual(placeVisits('north-hub').map(day=>day.date),['12.09']);
 assert.equal(preferredPlaceDay('yabuli',3),3);
 assert.equal(preferredPlaceDay('yabuli',10),2);
});
test('deep links prefer scheduled dates and fall back on mismatched dates',()=>{
 const linked=resolvePlaceRoute('/place/sophia','?atlas=offline&day=12.04');
 assert.equal(linked.kind,'place');
 if(linked.kind==='place'){assert.equal(linked.place.id,'sophia');assert.equal(linked.day,1);}
 const wrongDate=resolvePlaceRoute('/place/yabuli','?day=12.13');
 assert.equal(wrongDate.kind,'place');
 if(wrongDate.kind==='place')assert.equal(wrongDate.day,2);
 assert.equal(resolvePlaceRoute('/place/shanghai-air','?day=12.13').kind,'place');
});
test('unknown or malformed routes do not resolve inherited properties or escape app paths',()=>{
 for(const path of ['/place/bogus','/place/__proto__','/place/constructor','/place/%2F','/place/','/place/yabuli/extra']){
  assert.equal(resolvePlaceRoute(path,'').kind,'missing');
 }
 assert.equal(resolvePlaceRoute('/some-other-page','').kind,'map');
 assert.throws(()=>placeHref('//not-local',0,''),/unknown place/i);
 assert.equal(placeHref('yabuli',3,'?atlas=offline&day=12.13'),'/place/yabuli?atlas=offline&day=12.06');
 assert.equal(placeHref(null,0,'?atlas=offline&day=12.13'),'/?atlas=offline');
});
