import {devices,expect,test} from '@playwright/test';
import {days,legs} from '../../src/data/trip';
import {buildTimeline} from '../../src/timeline';

const tour=buildTimeline(legs);

test('the full-map icon starts and pauses the full tour without opening panels on a phone',async({browser,baseURL})=>{
 const context=await browser.newContext({...devices['Pixel 5'],viewport:{width:360,height:780},baseURL});
 try{
  const page=await context.newPage();await page.goto('/?atlas=offline');
  const stage=page.getByRole('region',{name:'互动行程地图'});
  const play=page.getByRole('button',{name:'播放行程',exact:true});
  expect((await play.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await play.tap();
  await expect(stage).toHaveAttribute('data-cinematic','opening');
  await expect(page.getByRole('region',{name:'行程播放控制'})).toBeHidden();
  await page.getByRole('button',{name:'暂停播放',exact:true}).tap();
  await expect(play).toBeVisible();
  await expect(page.locator('input[type=file],.place-scene,.journal')).toHaveCount(0);
  const picture=await stage.boundingBox();
  expect(picture?.width).toBe(360);
  expect(picture?.height).toBe(780);
 }finally{await context.close();}
});

test('standard playback covers all dates, transport looks, arrivals and the full-route ending',async({page})=>{
 await page.goto('/?atlas=offline&view=plan');
 const seek=page.getByRole('slider',{name:'行程进度'});
 const stage=page.getByRole('region',{name:'互动行程地图'});
 const move=(t:number)=>seek.fill(t.toFixed(2));
 for(const day of days){
  await move(tour.dayStarts[day.index]+.7);
  await expect(stage).toHaveAttribute('data-cinematic','day');
  await expect(stage.locator('.cine-title-card')).toContainText(day.date);
  await expect(stage.locator('.cine-route')).toHaveCount(0);
  if(day.index===8)await expect(stage.locator('.cine-title-card')).toContainText('尚未确定');
 }
 for(const mode of ['flight','drive','shuttle','walk']){
  const shot=tour.frames.find(s=>s.leg?.mode===mode)!;
  await move(shot.start+shot.length*.53);
  await expect(stage).toHaveAttribute('data-cinematic',mode);
  await expect(stage.locator(`.cine-actor[data-actor=${mode}]`)).toBeVisible();
  const light=stage.locator(`.cine-route[data-completed=false][data-route-kind=${mode}]`);
  await expect(light.locator('.cine-light-settled')).toBeVisible();
  if(mode==='flight')await expect(light.locator('.cine-light-settled')).toHaveAttribute('stroke-dasharray','7 6');
  await expect(stage.locator('.route-trail,.cine-track,.cine-tip')).toHaveCount(0);
  await move(shot.start+shot.length+.67);
  await expect(stage.locator('.cine-stop-label')).toBeVisible();
  await expect(stage.locator(`.cine-route[data-completed=true][data-route-kind=${mode}]`).last()).toBeVisible();
 }
 const overlap=tour.frames.find(s=>s.leg?.from==='tigers'&&s.leg.to==='sophia')!;
 await move(overlap.start+overlap.length*.55);
 await expect(stage.locator('.cine-history mask path')).toBeAttached();
 const history=stage.locator('.cine-history > g[mask] .cine-route').first();
 await expect(history).toBeVisible();
 await expect(history).toHaveCSS('opacity','0.46');
 await expect(stage.locator('.cine-route[data-completed=false]')).not.toHaveAttribute('mask',/.+/);
 await move(overlap.start+overlap.length+.55);
 expect((await stage.locator('.map-pin.active .model-wrap').boundingBox())!.width).toBeLessThan(160);
 await move(tour.duration-.7);
 await page.getByRole('button',{name:'播放行程'}).click();
 await expect(page.getByRole('button',{name:'播放行程'})).toBeVisible({timeout:4500});
 await expect(stage.locator('.cine-finale')).toContainText('11 天');
 await expect(stage.locator('.map-legend')).toBeHidden();
 await expect(stage.locator('.cine-route[data-summary=true]')).toHaveCount(legs.length);
 await page.getByRole('button',{name:'播放行程'}).click();
 await expect(stage).toHaveAttribute('data-cinematic','opening');
});

test('the normal night guide respects reduced motion while keeping route light and markers',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('https://tiles.openfreemap.org/**',r=>r.abort());
 await page.goto('/?atlas=dark&view=plan');
 const shot=tour.frames.find(s=>s.leg?.mode==='walk')!;
 await page.getByRole('slider',{name:'行程进度'}).fill((shot.start+.17).toFixed(2));
 await expect(page.locator('.map-stage')).toHaveAttribute('data-theme','dark');
 await expect(page.locator('.cine-transition')).toHaveCount(0);
 await expect(page.locator('.cine-actor')).toHaveAttribute('data-step','0');
 await expect(page.locator('.cine-route[data-completed=false] .cine-light-wake').first()).toBeVisible();
 await expect(page.locator('.cine-route[data-completed=false]')).toHaveCSS('filter','none');
});
