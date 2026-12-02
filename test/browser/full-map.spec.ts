import {devices,expect,test,type Page} from '@playwright/test';

async function expectMapFillsScreen(page:Page){
 const map=page.getByRole('region',{name:'互动行程地图'});
 await expect(map).toBeVisible();
 await expect.poll(()=>map.evaluate(el=>{
  const r=el.getBoundingClientRect();
  return [r.left,r.top,r.right===window.innerWidth,r.bottom===window.innerHeight];
 })).toEqual([0,0,true,true]);
 await expect(page.getByRole('complementary',{name:'行程索引'})).toBeHidden();
 await expect(page.getByRole('region',{name:'行程播放控制'})).toBeHidden();
 await expect(page.locator('.map-heading,.map-legend,.map-stamp')).toHaveCount(3);
 for(const selector of ['.map-heading','.map-legend','.map-stamp'])await expect(page.locator(selector)).toBeHidden();
 await expect(page.locator('.map-credits')).toBeVisible();
 return map;
}

test('home opens the original map with names and collapsible panels',async({page})=>{
 await page.setViewportSize({width:1366,height:900});
 await page.goto('/?atlas=offline');
 const map=await expectMapFillsScreen(page);
 await expect(map.locator('.pin-text').filter({hasText:'哈尔滨'}).first()).toBeVisible();
 await expect(map.locator('.map-region').filter({hasText:'黑龙江'}).first()).toBeVisible();
 await expect(page.locator('input[type=file], .place-scene, .journal')).toHaveCount(0);
 const zoom=map.getByRole('button',{name:'放大地图'});
 const path=map.locator('.route-trail').first();
 const initial=await path.getAttribute('d');
 await zoom.click();
 await expect(path).not.toHaveAttribute('d',initial!);
 await page.getByRole('button',{name:'显示行程面板'}).click();
 await expect(page.getByRole('complementary',{name:'行程索引'})).toBeVisible();
 await expect(page.getByRole('region',{name:'行程播放控制'})).toBeVisible();
 await page.getByRole('button',{name:'全屏地图',exact:true}).click();
 await expectMapFillsScreen(page);
});

test('Android keeps map labels and no new viewer while panels are collapsed',async({browser,baseURL})=>{
 const context=await browser.newContext({...devices['Pixel 5'],viewport:{width:360,height:780},baseURL});
 try{
  const page=await context.newPage();
  await page.goto('/map?atlas=offline');
  const map=await expectMapFillsScreen(page);
  await expect(map.locator('.pin-text').filter({hasText:'哈尔滨'}).first()).toBeVisible();
  await map.getByRole('button',{name:'查看：哈尔滨住宿',exact:true}).tap();
  await expect(page.getByRole('region',{name:'地点信息'})).toBeHidden();
  await expect(map.locator('[data-pin=harbin-stay] .pin-text')).toHaveText('哈尔滨住宿');
  await expect(page.locator('input[type=file], .place-scene, .journal')).toHaveCount(0);
  await expectMapFillsScreen(page);
  await page.getByRole('button',{name:'显示行程面板'}).tap();
  await expect(page.getByRole('heading',{name:'哈尔滨住宿',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'关闭地点信息'}).tap();
  await page.getByRole('button',{name:'全屏地图',exact:true}).tap();
  await page.getByRole('link',{name:'返回地图',exact:true}).tap();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button',{name:'显示行程面板'})).toBeVisible();
 }finally{await context.close();}
});
