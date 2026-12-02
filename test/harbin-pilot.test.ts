import assert from 'node:assert/strict';
import test from 'node:test';
import {buildTimeline,home,modelAt} from '../src/timeline';
import {byId,legs,makeLegs} from '../src/data/trip';
import {findHarbinPilot,pilotAt} from '../src/motion/harbin-pilot';
import {shortestTurn} from '../src/geo';
import cache from '../src/data/routes.osrm.json';

const tour=buildTimeline(legs);

test('pilot only covers the existing drive, walk and two landmark arrivals',()=>{
 const pilot=findHarbinPilot(tour)!;
 assert.ok(pilot);
 assert.deepEqual(pilot.shots.map(s=>[s.kind,s.leg?.from,s.leg?.to??s.place?.id]),[
  ['travel','tigers','sophia'],['arrive',undefined,'sophia'],
  ['travel','sophia','central'],['arrive',undefined,'central'],
 ]);
 assert.equal(pilotAt(modelAt(pilot.start-.01,tour),pilot,false),null);
 assert.equal(pilotAt(modelAt(pilot.end+.01,tour),pilot,false),null);
 const final=pilotAt(modelAt(pilot.end,tour),pilot,false)!;
 assert.equal(final.phase,'arrival');
 assert.equal(final.place.id,'central');
 assert.deepEqual(final.camera.center,byId.central.coord);
});

test('route pace, separation of travel and cut, label rise, and reduced motion are seekable',()=>{
 const pilot=findHarbinPilot(tour)!;
 const walk=pilot.shots[2],at=(t:number,reduced=false)=>pilotAt(modelAt(t,tour),pilot,reduced)!;
 assert.equal(at(pilot.start).phase,'opening');
 assert.deepEqual(at(pilot.start).camera,home);
 assert.ok(at(pilot.start+.85).camera.zoom>home.zoom);
 const cut=at(walk.start+.16);
 const route=at(walk.start+walk.length*.55);
 assert.equal(route.phase,'walk');
 assert.ok(cut.blur>0);
 assert.equal(route.blur,0);
 assert.ok(route.camera.zoom<walk.from.zoom);
 assert.ok(at(walk.start+.39).step!==at(walk.start+.49).step);
 const arrival=pilot.shots[3];
 assert.ok(at(arrival.start+.5).label>at(arrival.start+.04).label);
 assert.equal(at(walk.start+.16,true).blur,0);
 assert.equal(at(walk.start+.16,true).step,0);
 assert.equal(at(arrival.start+.04,true).label,1);
 const a=at(arrival.start-.001),b=at(arrival.start);
 assert.ok(Math.abs(a.camera.zoom-b.camera.zoom)<.02);
 assert.ok(Math.abs(a.camera.bearing-b.camera.bearing)<.1);
});

test('camera bearing changes gradually on the saved road routes, including across the ±180° seam',()=>{
 const routes=makeLegs(cache as unknown as Parameters<typeof makeLegs>[0]);
 const mapTour=buildTimeline(routes),pilot=findHarbinPilot(mapTour)!;
 const largest={tour:0,pilot:0};
 for(const shot of mapTour.frames){
  if(shot.leg?.mode!=='drive')continue;
  const camera=(t:number)=>modelAt(t,mapTour,routes);
  let last=camera(shot.start);
  for(let dt=1/60;dt<shot.length;dt+=1/60){
   const next=camera(shot.start+dt);
   largest.tour=Math.max(largest.tour,Math.abs(shortestTurn(last.camera.bearing,next.camera.bearing)));
   const a=pilotAt(last,pilot,false),b=pilotAt(next,pilot,false);
   if(a&&b)largest.pilot=Math.max(largest.pilot,Math.abs(shortestTurn(a.camera.bearing,b.camera.bearing)));
   last=next;
  }
 }
 assert.ok(largest.pilot<4,'pilot max change per frame: '+largest.pilot);
 assert.ok(largest.tour<6,'full tour max change per frame: '+largest.tour);
});
