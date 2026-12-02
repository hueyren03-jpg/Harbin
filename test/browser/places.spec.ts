import { test,expect,devices } from '@playwright/test';
test('opens place detail, records the local URL and handles browser back and forward',async({page})=>{
 await page.goto('/?atlas=offline&view=plan');
 await page.getByRole('button',{name:'跳至 12.04',exact:true}).click();
 await page.getByRole('button',{name:'聚焦 索菲亚教堂',exact:true}).click();
 const info=page.getByRole('region',{name:'地点信息'});
 await expect(info.getByRole('heading',{name:'索菲亚教堂',exact:true})).toBeFocused();
 await page.keyboard.press('Tab');
 await expect(info.getByRole('button',{name:'关闭地点信息',exact:true})).toBeFocused();
 await expect(info.getByText('哈尔滨老城地标。')).toBeVisible();
 await expect(page).toHaveURL(/\/place\/sophia\?atlas=offline&view=plan&day=12\.04$/);
 await page.goBack();
 await expect(info).not.toBeVisible();
 await expect(page.getByRole('button',{name:'跳至 12.04',exact:true})).toHaveAttribute('aria-current','date');
 await page.goForward();
 await expect(info).toBeVisible();
 await page.reload();
 await expect(info).toContainText('12.04');
 await page.keyboard.press('Escape');
 await expect(info).not.toBeVisible();
 await expect(page).toHaveURL(/\/\?atlas=offline&view=plan$/);
});
test('Android detail is a bottom drawer and link can be copied manually',async({browser,baseURL})=>{
 const context=await browser.newContext({...devices['Pixel 5'],viewport:{width:360,height:780},baseURL});
 try{
  await context.addInitScript(()=>Object.defineProperty(Navigator.prototype,'clipboard',{configurable:true,get:()=>undefined}));
  const page=await context.newPage();
  await page.goto('/place/shanghai-air?atlas=offline&view=plan&day=12.12');
  const sheet=page.getByRole('region',{name:'地点信息'});
  await expect(sheet.getByRole('heading',{name:'上海机场待定',exact:true})).toBeVisible();
  await expect(sheet.getByText('待确认 · 示意点',{exact:true})).toBeVisible();
  expect(await sheet.evaluate(e=>getComputedStyle(e).position)).toBe('fixed');
  const copy=sheet.getByRole('button',{name:'复制地点链接',exact:true});
  const labelFits=await copy.evaluate(button=>{
   const label=document.createRange();
   label.selectNodeContents(button);
   const text=label.getBoundingClientRect(), target=button.getBoundingClientRect();
   return text.left>=target.left&&text.right<=target.right;
  });
  expect(labelFits).toBe(true);
  await copy.tap();
  await expect(sheet.getByRole('textbox',{name:'地点链接'})).toHaveValue(/\/place\/shanghai-air\?atlas=offline&view=plan&day=12\.12$/);
  await sheet.getByRole('button',{name:'查看 12.13 的当天路线',exact:true}).tap();
  await expect(sheet).not.toBeVisible();
  await expect(page.getByRole('button',{name:'跳至 12.13',exact:true})).toHaveAttribute('aria-current','date');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
 }finally{await context.close();}
});
test('day view remains scoped when zooming; invalid place falls back to overview',async({page})=>{
 await page.goto('/place/not-a-stop?atlas=offline&view=plan');
 await expect(page.getByText('找不到这个地点，已显示全程地图。')).toBeVisible();
 await page.getByRole('button',{name:'跳至 12.09',exact:true}).click();
 const map=page.getByRole('region',{name:'互动行程地图'});
 await expect(map).toHaveAttribute('data-scope','day');
 await expect(map.getByRole('button',{name:'查看：哈尔滨太平机场',exact:true})).toHaveCount(0);
 await map.getByRole('button',{name:'放大地图'}).click();
 await expect(map).toHaveAttribute('data-scope','day');
 await page.getByRole('button',{name:'全程总览',exact:true}).click();
 await expect(map).toHaveAttribute('data-scope','trip');
});

test('map markers open the detail and closing returns focus to a map control',async({page})=>{
 await page.goto('/?atlas=offline&view=plan');
 const map=page.getByRole('region',{name:'互动行程地图'});
 const pin=map.getByRole('button',{name:'查看：哈尔滨住宿',exact:true});
 await pin.click();
 const sheet=page.getByRole('region',{name:'地点信息'});
 await expect(sheet.getByText('驾车 · 从哈尔滨太平机场出发')).toBeVisible();
 await expect(sheet.getByText('行程备注：约 40 分钟')).toBeVisible();
 await expect(pin).toHaveAttribute('aria-expanded','true');
 await sheet.getByRole('button',{name:'关闭地点信息',exact:true}).click();
 await expect(sheet).not.toBeVisible();
 await expect(pin).toBeFocused();
 await expect(map).toHaveAttribute('data-scope','day');
});
