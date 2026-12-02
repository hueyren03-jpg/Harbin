import test from 'node:test';
import assert from 'node:assert/strict';
import { days, byId, places, legs } from '../src/data/trip';
import { greatCircle, cutRoute, prepareRoute, shortestTurn, toGcj, fromGcj } from '../src/geo';
import { duration, frames, dayStarts, modelAt } from '../src/timeline';

test('includes all eleven sequential days and does not invent the free day', () => {
  assert.deepEqual(days.map(d => d.date), Array.from({length:11}, (_,i) => '12.' + String(i+3).padStart(2,'0')));
  assert.equal(days[8].stops.length,0);
  assert.ok(byId['shanghai-air'].pending);
  assert.ok(byId['harbin-stay'].pending);
  assert.equal(new Set(places.map(p => p.id)).size, places.length);
});
test('trip legs preserve order, flight mode and excluded unconfirmed locations', () => {
  assert.equal(legs.filter(l => l.mode === 'flight').length,4);
  assert.ok(legs.every(l => l.from !== l.to && byId[l.from] && byId[l.to]));
  assert.equal(legs.find(l => l.from === 'fuzhou-air' && l.to === 'harbin-air')?.mode,'flight');
  assert.ok(legs.every(l => l.mode !== 'drive' || l.source !== 'amap'));
});
test('flight arcs keep exact endpoints and properly cross the dateline', () => {
  const arc = greatCircle([179,20],[-179,25],8);
  assert.deepEqual(arc[0],[179,20]);
  assert.deepEqual(arc.at(-1),[-179,25]);
  assert.ok(arc.slice(1,-1).every(([x]) => Math.abs(x)>170));
});
test('route clipping is based on traveled distance, not vertex count', () => {
  const route=prepareRoute([[0,0],[1,0],[4,0]]);
  const half=cutRoute(route,0.5);
  assert.ok(Math.abs(half.point[0]-2)<1e-6);
  assert.deepEqual(cutRoute(route,0).point,[0,0]);
  assert.deepEqual(cutRoute(route,1).point,[4,0]);
  assert.equal(shortestTurn(359,1),2);
});
test('coordinate transform round-trips mainland and preserves Malaysia', () => {
  const p=[126.63,45.76] as const;
  const q=toGcj(p);
  assert.notDeepEqual(q,p);
  assert.ok(Math.hypot(...fromGcj(q).map((v,i)=>v-p[i]))<1e-7);
  assert.deepEqual(toGcj([101.7,2.75]),[101.7,2.75]);
});
test('timeline clamps, preserves boundaries and can seek straight to any day', () => {
  assert.equal(modelAt(-9).scene.kind,'intro');
  assert.equal(modelAt(Infinity).time,0);
  assert.equal(modelAt(duration+9).scene.kind,'outro');
  assert.equal(dayStarts.length,11);
  for(let i=0;i<11;i++){
    assert.equal(modelAt(dayStarts[i]).scene.kind,'day');
    assert.equal(modelAt(dayStarts[i]).scene.day,i);
  }
  assert.equal(frames.filter(f=>f.kind==='travel').length,legs.length);
  const move=frames.find(f=>f.kind==='travel')!;
  const sample=modelAt(move.start+move.length/2);
  assert.ok(sample.avatar && sample.activePath && sample.activePath.length>1);
  assert.equal(modelAt(duration).finished.length,legs.length);
});

test('all playback scenes have finite cameras and contain the promised presets',()=>{
 assert.deepEqual(new Set(frames.map(f=>f.preset)),new Set(['dive-in','fit-bounds','push-in','fly-arc','follow','orbit']));
 for(const frame of frames){
   const sample=modelAt(frame.start+frame.length*0.55);
   assert.equal(sample.scene,frame);
   assert.ok([...sample.camera.center,sample.camera.zoom,sample.camera.pitch,sample.camera.bearing].every(Number.isFinite));
   if(frame.kind==='travel') assert.ok(sample.avatar&&sample.activePath?.length);
 }
});
