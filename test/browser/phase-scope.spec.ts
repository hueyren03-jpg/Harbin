import {expect,test} from '@playwright/test';

test('an existing location link keeps the map and text detail, not the deferred viewer',async({page})=>{
 await page.goto('/place/sophia?atlas=offline&day=12.04');
 const map=page.getByRole('region',{name:'互动行程地图'});
 await expect(map).toBeVisible();
 const details=page.getByRole('region',{name:'地点信息'});
 await expect(details.getByRole('heading',{name:'索菲亚教堂',exact:true})).toBeVisible();
 await expect(page.locator('.place-scene,[data-viewer-model],input[type=file],.journal')).toHaveCount(0);
 await details.getByRole('button',{name:'关闭地点信息'}).click();
 await expect(details).toBeHidden();
 await expect(map).toBeVisible();
});
