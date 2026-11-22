import {test,expect} from '@playwright/test';
import {utilityTools} from '../../src/lib/utility-catalog';
test('new tool layouts fit phone and desktop; capture representative screens',async({page})=>{
 test.setTimeout(180000);
 for(const width of [390,1440]){
  await page.setViewportSize({width,height:1000});
  for(const slug of ['','redact-image','fill-pdf-form','video-converter']){
   await page.goto('/'+(slug?slug+'/':''));
   await expect(page.locator('h1')).toHaveCount(1);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),slug+' '+width).toBeTruthy();
   await page.screenshot({path:`test-results/utility-${slug||'home'}-${width}.png`,fullPage:slug!==''});
  }
 }
 await page.setViewportSize({width:390,height:844});
 for(const tool of utilityTools){await page.goto('/'+tool.slug+'/');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),tool.slug).toBeTruthy();}
});
