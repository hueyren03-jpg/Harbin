import { test,expect } from '@playwright/test';
test('local atlas opens and supports itinerary, themes, confirmed versus provisional markers',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/?atlas=offline&view=plan');
  await expect(page.getByRole('heading',{name:'循雪而行'})).toBeVisible();
  await expect(page.getByText('示意底图',{exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'离线',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(page.getByRole('button',{name:'卫星',exact:true})).toBeEnabled();
  await page.getByRole('button',{name:/09 12.11 哈尔滨自由行/}).click();
  await expect(page.getByText('自由行景点尚未确定，当天不绘制路线。',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'全程总览'}).click();
  await page.getByRole('button',{name:'查看：哈尔滨住宿',exact:true}).click();
  await expect(page.getByRole('heading',{name:'哈尔滨住宿',exact:true})).toBeVisible();
  await expect(page.getByText('酒店待确认，先显示哈尔滨市区。',{exact:true})).toBeVisible();
  expect(errors).toEqual([]);
});
test('starts, pauses, changes speed and scrubs the timeline',async({page})=>{
  await page.goto('/?atlas=offline&view=plan');
  await page.getByRole('button',{name:'播放行程'}).click();
  await expect(page.getByRole('button',{name:'暂停播放'})).toBeVisible();
  await expect.poll(async()=>Number(await page.getByRole('slider',{name:'行程进度'}).inputValue())).toBeGreaterThan(0);
  await page.getByRole('button',{name:'暂停播放'}).click();
  await page.getByRole('button',{name:'当前倍速 1×'}).click();
  await expect(page.getByRole('button',{name:'当前倍速 2×'})).toBeVisible();
  await page.getByRole('slider',{name:'行程进度'}).focus();
  await page.keyboard.press('End');
  await expect(page.getByText('一路向北，终有归期')).toBeVisible();
  await page.getByRole('button',{name:'开始自由探索'}).click();
  await expect(page.getByRole('button',{name:'退出自由探索'})).toBeVisible();
});
test('works on a phone viewport without horizontal scrolling',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/?atlas=offline&view=plan');
  await expect(page.getByRole('region',{name:'互动行程地图'})).toBeVisible();
  await expect(page.getByRole('button',{name:'播放行程'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'行程索引'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('route avatar, keyboard scene navigation and marker model work together',async({page})=>{
  await page.goto('/?atlas=offline&view=plan');
  await expect(page.getByRole('region',{name:'互动行程地图'})).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByText('DAY 01',{exact:false}).first()).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('route-avatar')).toBeVisible();
  await expect(page.locator('.cine-moving')).toContainText('航线示意');
  await page.getByRole('button',{name:'全程总览'}).click();
  await page.getByRole('button',{name:'查看：哈尔滨住宿',exact:true}).click();
  await expect(page.locator('.model-wrap')).toBeVisible();
  await expect(page.locator('.model-wrap canvas:visible, .model-wrap .emblem:visible').first()).toBeVisible();
});
test('switches from a keyless street style to satellite and then offline without losing roads',async({page})=>{
  const cors={'access-control-allow-origin':'*'};
  await page.route('https://tiles.openfreemap.org/styles/**',r=>r.fulfill({
    headers:cors,json:{version:8,sources:{},layers:[{id:'backdrop',type:'background',paint:{'background-color':'#ddd'}}]},
  }));
  const seen:string[]=[];
  await page.goto('/map?view=plan');
  await page.getByRole('button',{name:'显示行程面板'}).click();
  await expect(page.getByText('街道底图',{exact:true})).toBeVisible({timeout:13000});
  const png=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=c.height=256;
    const context=c.getContext('2d')!;context.fillStyle='#647b42';context.fillRect(0,0,256,256);
    return c.toDataURL().split(',')[1];
  });
  await page.route('https://tiles.maps.eox.at/**',r=>{
    seen.push(r.request().url());
    return r.fulfill({contentType:'image/png',headers:cors,body:Buffer.from(png,'base64')});
  });
  await page.getByRole('button',{name:'卫星',exact:true}).click();
  await expect(page.getByText('卫星影像 · 2025',{exact:true})).toBeVisible({timeout:13000});
  await expect(page.getByRole('link',{name:'EOxCloudless',exact:true})).toBeVisible();
  expect(seen.some(url=>url.includes('s2cloudless-2025_3857'))).toBe(true);
  await expect(page.locator('path.osrm').first()).toBeAttached();
  await page.getByRole('button',{name:'夜景',exact:true}).click();
  await expect(page.getByText('街道底图',{exact:true})).toBeVisible({timeout:13000});
  await page.getByRole('button',{name:'离线',exact:true}).click();
  await expect(page.getByText('示意底图',{exact:true})).toBeVisible();
  await expect(page.locator('path.osrm').first()).toBeAttached();
});
test('street and satellite failures keep the atlas and guide usable',async({page})=>{
  await page.route('https://tiles.openfreemap.org/**',r=>r.abort());
  await page.route('https://tiles.maps.eox.at/**',r=>r.abort());
  await page.goto('/map?view=plan');
  await page.getByRole('button',{name:'显示行程面板'}).click();
  await expect(page.getByText('底图加载失败 · 示意底图',{exact:true})).toBeVisible({timeout:13000});
  await page.getByRole('button',{name:'卫星',exact:true}).click();
  await expect(page.getByText('底图加载失败 · 示意底图',{exact:true})).toBeVisible({timeout:13000});
  await expect(page.getByRole('button',{name:'播放行程'})).toBeEnabled();
});
