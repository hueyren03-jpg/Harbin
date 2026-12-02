import {devices,expect,test} from '@playwright/test';
test('Android-sized Chrome can tap larger playback, date and map controls',async({browser,baseURL})=>{
 const context=await browser.newContext({...devices['Pixel 5'],viewport:{width:360,height:780},baseURL});
 try{
  const page=await context.newPage();
  await page.goto('/?atlas=offline&view=plan');
  expect(await page.evaluate(()=>matchMedia('(pointer: coarse)').matches)).toBe(true);
  const play=page.getByRole('button',{name:'播放行程'});
  const slider=page.getByRole('slider',{name:'行程进度'});
  const zoom=page.getByRole('button',{name:'放大地图'});
  expect((await play.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  expect((await slider.boundingBox())!.height).toBeGreaterThanOrEqual(40);
  expect((await zoom.boundingBox())!.height).toBeGreaterThanOrEqual(42);
  await page.getByRole('button',{name:'跳至 12.09',exact:true}).tap();
  await expect(page.getByRole('button',{name:'跳至 12.09',exact:true})).toHaveAttribute('aria-current','date');
  await play.tap();
  await expect(page.getByRole('button',{name:'暂停播放'})).toBeVisible();
  await page.getByRole('button',{name:'暂停播放'}).tap();
  const previous=await slider.inputValue();
  const track=(await slider.boundingBox())!;
  await slider.tap({position:{x:track.width*0.28,y:track.height/2}});
  await expect.poll(()=>slider.inputValue()).not.toBe(previous);
  const light=page.getByRole('button',{name:'轻量模式',exact:true});
  await light.tap();
  await expect(light).toHaveAttribute('aria-pressed','true');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
 }finally{await context.close();}
});
