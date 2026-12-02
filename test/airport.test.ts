import test from 'node:test';
import assert from 'node:assert/strict';
import { byId,legs } from '../src/data/trip';
test('airport markers are distinct from other transit and do not imply confirmed endpoints',()=>{
 const flights=legs.filter(l=>l.mode==='flight');
 const flightStops=new Set(flights.flatMap(l=>[l.from,l.to]));
 assert.deepEqual([...flightStops].sort(),['fuzhou-air','harbin-air','malaysia','shanghai-air']);
 for(const id of flightStops)assert.equal(byId[id].kind,'airport');
 assert.equal(byId['north-hub'].kind,'transit');
 assert.equal(byId.tumen.kind,'transit');
 assert.equal(byId['shanghai-air'].pending,true);
 assert.equal(byId.malaysia.pending,true);
});
