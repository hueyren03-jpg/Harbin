import {expect,test} from '@playwright/test';
import {buildTimeline} from '../../src/timeline';
import {legs} from '../../src/data/trip';
import {findHarbinPilot} from '../../src/motion/harbin-pilot';

const pilot=()=>findHarbinPilot(buildTimeline(legs))!;

test('pilot stays off the ordinary home and opens a controlled sample from the full map',async({page})=>{
 await page.goto('/?atlas=offline');
 await expect(page.getByRole('region',{name:'互动行程地图'})).toBeVisible();
 await expect(page.locator('.route-trail').first()).toBeVisible();
 await expect(page.getByRole('button',{name:'播放 12.04 样段'})).toHaveCount(0);
 await page.goto('/?atlas=offline&demo=phase1');
 await expect(page.getByRole('region',{name:'行程播放控制'})).toBeHidden();
 await page.getByRole('button',{name:'播放 12.04 样段'}).click();
 const map=page.getByRole('region',{name:'互动行程地图'});
 await expect(map).toHaveAttribute('data-cinematic','opening');
 await expect(map.locator('.cine-caption')).toContainText('12.04');
 await expect(map.locator('.cine-actor[data-actor=drive]')).toBeVisible();
 await page.getByRole('button',{name:'暂停 12.04 样段'}).click();
 await expect(page.getByRole('button',{name:'继续 12.04 样段'})).toBeVisible();
});

test('the road itself lights behind the actor, with no untraveled track or moving light head',async({page})=>{
 await page.goto('/?atlas=offline&demo=phase1&view=plan');
 const seek=page.getByRole('slider',{name:'行程进度'});
 const p=pilot();
 const move=async(t:number)=>seek.fill(t.toFixed(2));
 const active=page.locator('.cine-route[data-completed=false]');
 const readLamps=()=>active.evaluate(group=>{
  const actor=group.closest('.map-stage')!.querySelector<HTMLElement>('.cine-actor')!;
  return Array.from(group.querySelectorAll<SVGPathElement>('path'),path=>{
   const length=path.getTotalLength();
   const start=path.getPointAtLength(0),end=path.getPointAtLength(length);
   const ax=parseFloat(actor.style.left)-start.x,ay=parseFloat(actor.style.top)-start.y;
   return {length,opacity:Number(getComputedStyle(path).opacity),
    fraction:((end.x-start.x)*ax+(end.y-start.y)*ay)/(ax*ax+ay*ay)};
  });
 });
 const drive=p.shots[0];
 await move(drive.start+.03);
 await expect(active.locator('path')).toHaveCount(0);
 await move(drive.start+drive.length*.54);
 await expect(active.locator('.cine-light-settled')).toBeVisible();
 const lamps=await readLamps();
 expect(lamps.length).toBeGreaterThanOrEqual(4);
 expect(lamps.every(lamp=>lamp.fraction<1)).toBe(true);
 for(let i=1;i<lamps.length;i++){
  expect(lamps[i].length).toBeLessThan(lamps[i-1].length);
  expect(lamps[i].opacity).toBeGreaterThan(lamps[i-1].opacity);
 }
 await expect(active).toHaveCSS('filter',/drop-shadow/);
 await expect(page.locator('.route-trail,.cine-track,.cine-lead,.cine-halo,.cine-tip,.cine-tip-core')).toHaveCount(0);
 await expect(page.locator('.cine-actor[data-actor=drive]')).toBeVisible();
 const driveDone=page.locator('.cine-route[data-completed=true][data-route-kind=drive]');
 await move(p.shots[1].start+.1);
 await expect(driveDone.locator('.cine-light-wake').first()).toBeVisible();
 await move(p.shots[1].start+.5);
 await expect(driveDone.locator('path')).toHaveCount(1);
 await move(p.shots[2].start+.17);
 await expect(page.locator('.cine-transition')).toBeVisible();
 await move(p.shots[2].start+.92);
 await expect(page.locator('.cine-actor[data-actor=walk] .cine-leg')).toHaveCount(2);
 await expect(active.locator('.cine-light-settled')).toHaveAttribute('stroke-dasharray','2 5');
 await move(p.shots[3].start+.7);
 await expect(page.locator('.cine-stop-label')).toHaveText('中央大街');
 await expect(page.locator('.cine-route[data-completed=true] .cine-light-settled')).toHaveCount(2);
 await expect.poll(()=>page.locator('.map-pin.active .model-wrap').evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThan(185);
 await move(p.end+.15);
 await expect(page.locator('.cine-caption')).toHaveCount(0);
});

test('reduced motion keeps route guidance without an animated blur or gait',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/?atlas=offline&demo=phase1&view=plan');
 const start=pilot().shots[2].start;
 await page.getByRole('slider',{name:'行程进度'}).fill((start+.18).toFixed(2));
 await expect(page.locator('.cine-route[data-completed=false][data-route-kind=walk] .cine-light-wake').first()).toBeVisible();
 await expect(page.locator('.cine-route[data-completed=true][data-route-kind=drive] .cine-light-settled')).toBeVisible();
 await expect(page.locator('.cine-transition')).toHaveCount(0);
 await expect(page.locator('.cine-actor')).toHaveAttribute('data-step','0');
});

test('the pilot clock does not run in slow motion when frame delivery is delayed',async({page})=>{
 await page.addInitScript(()=>{
  window.requestAnimationFrame=callback=>window.setTimeout(()=>callback(performance.now()),185);
  window.cancelAnimationFrame=id=>window.clearTimeout(id);
 });
 await page.goto('/?atlas=offline&demo=phase1&view=plan');
 await page.getByRole('button',{name:'播放 12.04 样段'}).click();
 const start=pilot().start;
 const advanced=await page.evaluate(async initial=>{
  await new Promise(resolve=>setTimeout(resolve,1450));
  return Number(document.querySelector<HTMLInputElement>('.scrub input')?.value)-initial;
 },start);
 expect(advanced).toBeGreaterThan(.98);
});
