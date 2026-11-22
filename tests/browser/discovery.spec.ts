import {test,expect} from '@playwright/test';
import {blogPaths} from '../../src/lib/blog';
import {publicPaths,siteTools} from '../../src/lib/site-content';
test('folders are compact, searchable and preserve canonical tool links',async({page})=>{
 await page.goto('/');const folders=page.locator('.tool-folder');await expect(folders).toHaveCount(3);
 await expect(page.locator('.tool-folder[open]')).toHaveCount(0);await expect(page.locator('.tool-folder a.tool-link')).toHaveCount(siteTools.length);
 await folders.first().locator('summary').click();await expect(page.locator('#pdf-tools')).toHaveAttribute('open','');await expect(page.locator('#pdf-tools a').first()).toBeVisible();
 const search=page.locator('.home-directory-search input');await search.fill('AVIF');await expect(page.locator('.tool-folder[open]')).toHaveCount(1);await expect(page.locator('#tools a.tool-link')).toHaveCount(2);
 await search.fill('');await expect(page.locator('.tool-folder[open]')).toHaveCount(0);
 for(const width of [390,1440]){await page.setViewportSize({width,height:1000});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await page.locator('#tools').screenshot({path:`test-results/folders-${width}.png`});}
});
test('all public pages retain canonical SEO, social metadata and parseable schema',async({request})=>{
 test.setTimeout(180000);for(const path of new Set([...publicPaths,...blogPaths])){const r=await request.get(path);expect(r.status(),path).toBe(200);const html=await r.text();expect(html,path).toMatch(/<title>[^<]+<\/title>/);expect(html,path).toContain('name="description"');expect(html,path).toContain('rel="canonical"');expect(html,path).toContain('property="og:title"');expect(html,path).toContain('name="twitter:card"');const blocks=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];expect(blocks.length,path).toBeGreaterThan(0);for(const b of blocks)expect(()=>JSON.parse(b[1]),path).not.toThrow();}
 const sitemap=await(await request.get('/sitemap.xml')).text();for(const t of siteTools)expect(sitemap).toContain(`/${t.slug}/`);
 const robots=await(await request.get('/robots.txt')).text();for(const bot of ['OAI-SearchBot','Claude-SearchBot','PerplexityBot'])expect(robots).toContain(bot);
 const llms=await(await request.get('/llms.txt')).text();for(const t of siteTools)expect(llms).toContain(`/${t.slug}/`);
});
