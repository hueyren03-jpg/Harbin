import assert from 'node:assert/strict';
import test from 'node:test';
import {days,makeLegs} from '../src/data/trip';
import cache from '../src/data/routes.osrm.json';
import {distance,shortestTurn} from '../src/geo';
import {buildTimeline,modelAt} from '../src/timeline';
import {fullTourAt,makeCinematicTour} from '../src/motion/full-tour';

const routes=makeLegs(cache as unknown as Parameters<typeof makeLegs>[0]);
const tour=buildTimeline(routes),score=makeCinematicTour(tour);
const at=(time:number,reduced=false)=>fullTourAt(modelAt(time,tour,routes),score,reduced);

test('all eleven dates, four transport modes and the ending use one deterministic score',()=>{
 assert.equal(at(1).phase,'opening');
 for(const [i,start] of tour.dayStarts.entries()){
  const title=at(start+.6);
  assert.equal(title.phase,'day');
  assert.match(title.card!.kicker,new RegExp(days[i].date.replace('.','\\.')));
  assert.equal(title.completed.length,0);
 }
 const modes=new Set<string>();
 for(const shot of tour.frames.filter(f=>f.leg)){
  const mid=at(shot.start+shot.length*.5);
  assert.equal(mid.phase,shot.leg!.mode);
  modes.add(mid.phase);
  assert.equal(mid.place!.id,shot.leg!.to);
  assert.ok(mid.completed.every(t=>t.leg.day===shot.day&&t.elapsed>=t.duration&&t.leg.id!==shot.leg!.id));
  const arrived=at(shot.start+shot.length+.1);
  assert.equal(arrived.phase,'arrival');
  assert.ok(arrived.completed.some(t=>t.leg.id===shot.leg!.id&&Math.abs(t.elapsed-t.duration-.1)<.001));
 }
 assert.deepEqual([...modes].sort(),['drive','flight','shuttle','walk']);
 const final=at(tour.duration);
 assert.equal(final.phase,'outro');
 assert.deepEqual(final.completed.map(t=>t.leg.id),routes.map(r=>r.id));
 assert.match(final.card!.detail,/11 天/);
 const free=at(tour.dayStarts[8]+1);
 assert.equal(free.completed.length,0);
 assert.match(free.card!.detail,/尚未確定|尚未确定/);
});

test('shots join without camera jumps and cached-road turn changes remain bounded',()=>{
 for(const shot of tour.frames.slice(1)){
  const a=at(shot.start-.001).camera,b=at(shot.start).camera;
  assert.ok(distance(a.center,b.center)<.08,`${shot.kind} center at ${shot.start}`);
  assert.ok(Math.abs(a.zoom-b.zoom)<.02,`${shot.kind} zoom at ${shot.start}`);
  assert.ok(Math.abs(a.pitch-b.pitch)<.1,`${shot.kind} pitch at ${shot.start}`);
  assert.ok(Math.abs(shortestTurn(a.bearing,b.bearing))<.2,`${shot.kind} bearing at ${shot.start}`);
 }
 for(const shot of tour.frames.filter(f=>f.leg?.mode==='drive')){
  let last=at(shot.start).camera.bearing;
  for(let dt=1/60;dt<shot.length;dt+=1/60){
   const next=at(shot.start+dt).camera.bearing;
   assert.ok(Math.abs(shortestTurn(last,next))<4,`${shot.leg!.id}: ${last} -> ${next}`);
   last=next;
  }
 }
});

test('reduced motion removes blur, gait and model bounce without removing route/light timing',()=>{
 for(const shot of tour.frames){
  const time=shot.start+.19,regular=at(time),reduced=at(time,true);
  assert.equal(reduced.blur,0);
  assert.equal(reduced.step,0);
  assert.equal(reduced.label,1);
  assert.equal(reduced.model,1);
  assert.equal(reduced.arrival,0);
  assert.deepEqual(reduced.completed,regular.completed);
 }
});
