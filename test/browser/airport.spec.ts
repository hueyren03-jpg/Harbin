import { test,expect } from '@playwright/test';
test('airport marker uses a miniature runway and remains distinct from nearby transit',async({page})=>{
 await page.goto('/?atlas=offline&view=plan');
 const pin=page.getByRole('button',{name:'查看：哈尔滨太平机场',exact:true});
 await expect(pin).toHaveAttribute('data-shape','airport');
 await expect(pin.locator('.pin-dot svg')).toBeVisible();
 await page.getByRole('button',{name:'聚焦 哈尔滨太平机场',exact:true}).click();
 await expect(pin.locator('.model-wrap .airport-emblem')).toBeAttached();
 await expect(pin.locator('.mini-model')).toHaveAttribute('data-shape','airport');
});
test('airport has a legible fallback if WebGL is unavailable',async({browser})=>{
 const context=await browser.newContext({viewport:{width:390,height:844}});
 try{
  await context.addInitScript(()=>{
    const proto=HTMLCanvasElement.prototype;
    const get=proto.getContext;
    Object.defineProperty(proto,'getContext',{configurable:true,value:function(this:HTMLCanvasElement,type:string,...args:unknown[]){
      if(type.startsWith('webgl'))return null;
      return Reflect.apply(get,this,[type,...args]);
    }});
  });
  const p=await context.newPage();
  await p.goto('/?atlas=offline&view=plan');
  await p.getByRole('button',{name:'聚焦 哈尔滨太平机场',exact:true}).click();
  const pin=p.getByRole('button',{name:'查看：哈尔滨太平机场',exact:true});
  await expect(pin.locator('.mini-model')).toHaveAttribute('data-ready','false');
  await expect(pin.locator('.model-wrap .airport-emblem')).toBeVisible();
  await p.getByRole('button',{name:/10 12.12 在上海停一天/}).click();
  await p.getByRole('button',{name:'聚焦 上海机场待定',exact:true}).click();
  await expect(p.getByRole('region',{name:'地点信息'})).toContainText('待确认 · 示意点');
  await expect(p.getByRole('button',{name:'查看：上海机场待定',exact:true})).toHaveAttribute('data-shape','airport');
 }finally{await context.close();}
});

test('lightweight mode keeps the runway without initializing a second WebGL renderer',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/?atlas=offline&view=plan');
 const lite=page.getByRole('button',{name:'轻量模式',exact:true});
 await expect(lite).toBeVisible({timeout:3000});
 await lite.click();
 await expect(lite).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'聚焦 哈尔滨太平机场',exact:true}).click();
 const pin=page.getByRole('button',{name:'查看：哈尔滨太平机场',exact:true});
 await expect(pin.locator('.model-wrap .airport-emblem')).toBeVisible();
 await expect(pin.locator('.mini-model')).toHaveCount(0);
 await lite.click();
 await expect(lite).toHaveAttribute('aria-pressed','false');
 await expect(pin.locator('.mini-model')).toHaveAttribute('data-shape','airport');
});
