import { test, expect } from '@playwright/test';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import JSZip from 'jszip';
import { readFile } from 'node:fs/promises';
import { utilityTools } from '../../src/lib/utility-catalog';
import { utilityFields } from '../../src/lib/utility-fields';

let pdf:Buffer;
test.beforeAll(async()=>{const d=await PDFDocument.create(),font=await d.embedFont(StandardFonts.Helvetica);const p=d.addPage([600,800]);p.drawText('Zipora selectable text',{x:40,y:740,size:18,font});p.drawImage(await d.embedPng(await readFile('tests/fixtures/red.png')),{x:40,y:500,width:80,height:40});d.addPage([600,800]);d.getForm().createTextField('Name').addToPage(p,{x:40,y:600,width:150,height:25});const choice=d.getForm().createDropdown('Country');choice.addOptions(['India','Other']);choice.addToPage(p,{x:220,y:600,width:150,height:25});pdf=Buffer.from(await d.save());});
const uploadPdf=()=>({name:'sample.pdf',mimeType:'application/pdf',buffer:pdf});
async function downloadResult(page:import('@playwright/test').Page){await page.getByRole('button',{name:'Generate result',exact:true}).click();await page.locator('.utility-result, .utility-error').first().waitFor({state:'visible',timeout:120000});const failures=await page.locator('.utility-error').count();expect(failures,failures?await page.locator('.utility-error').innerText():'Processing error').toBe(0);await expect(page.getByRole('heading',{name:'Your result is ready'})).toBeVisible();const pending=page.waitForEvent('download');await page.getByRole('link',{name:'Download result',exact:true}).click();const download=await pending;expect(await download.failure()).toBeNull();return readFile((await download.path())!);}

test('all new static routes have metadata and schema; no processing runtime loads before use',async({page,request})=>{
  test.setTimeout(180000);
  for(const t of utilityTools){const response=await request.get(`/${t.slug}/`);expect(response.status(),t.slug).toBe(200);const html=await response.text();expect(html,t.slug).toContain(t.name.replace(/&/g,'&amp;'));expect(html,t.slug).toContain('SoftwareApplication');expect(html,t.slug).toContain(`https://www.zipora.online/${t.slug}/`);}
  const runtime:string[]=[];page.on('request',r=>{if(/\.(wasm|bin)(?:\?|$)|\/pptx\//.test(r.url()))runtime.push(r.url());});await page.goto('/video-converter/');await expect(page.locator('h1')).toHaveText('Video Converter Online Free');expect(runtime).toEqual([]);
});

for(const config of utilityTools.filter(t=>t.family==='image'))test(`image output: ${config.slug}`,async({page})=>{
  test.setTimeout(120000);await page.goto(`/${config.slug}/`);const op=config.operation;
  const input=page.getByLabel('Choose input files');
  if(op==='svg-optimiser')await input.setInputFiles({name:'shape.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50"><script>alert(1)</script><rect width="50" height="50" fill="red"/></svg>')});
  else if(op==='heic-to-png')await input.setInputFiles('tests/fixtures/heic-color-bars.heic');
  else if(op==='bmp-tiff-converter')await input.setInputFiles('tests/fixtures/utilities/image.tiff');
  else if(op==='exif-viewer'||op==='photo-gps-extractor')await input.setInputFiles('tests/fixtures/utilities/exif.jpg');
  else if(op==='avif-to-jpg'){
    await page.goto('/image-to-avif/');await page.getByLabel('Choose input files').setInputFiles('tests/fixtures/red.png');const avif=await downloadResult(page);expect(avif.toString('ascii',4,8)).toBe('ftyp');await page.goto('/avif-to-jpg/');await page.getByLabel('Choose input files').setInputFiles({name:'sample.avif',mimeType:'image/avif',buffer:avif});
  }else await input.setInputFiles(['bulk-crop','bulk-watermark','photo-collage','sprite-sheet-generator','photo-signature-joiner'].includes(op)?['tests/fixtures/red.png','tests/fixtures/blue.png']:'tests/fixtures/red.png');
  for(const key of ['width','height']){const field=utilityFields(op).find(f=>f.key===key);if(field&&op!=='resize-to-cm-mm')await page.getByLabel(field.label,{exact:true}).fill('10');}
  const caption=page.getByLabel('Text / caption',{exact:true});if(await caption.count())await caption.fill('Zipora test');
  if(op==='photo-gps-extractor'){await page.getByRole('button',{name:'Generate result',exact:true}).click();await expect(page.locator('.utility-error')).toContainText('no readable GPS');return;}
  const data=await downloadResult(page);expect(data.length).toBeGreaterThan(15);
  if(op==='svg-optimiser'){expect(data.toString()).not.toContain('<script');expect(data.toString()).toContain('<svg');}
  if(op==='exif-viewer')expect(data.toString()).toContain('Zipora synthetic');
  if(data[0]===0x50&&data[1]===0x4b){const archive=await JSZip.loadAsync(data);expect(Object.keys(archive.files).length).toBeGreaterThan(1);}
});

for(const config of utilityTools.filter(t=>t.family==='pdf'))test(`PDF output: ${config.slug}`,async({page})=>{
  test.setTimeout(120000);await page.goto(`/${config.slug}/`);const op=config.operation;
  if(op==='text-to-handwriting')await page.getByLabel('Your text',{exact:true}).fill('Local handwriting-style text.');
  else if(op==='scan-to-pdf')await page.getByLabel('Choose input files').setInputFiles(['tests/fixtures/red.png','tests/fixtures/blue.png']);
  else if(['alternate-mix-pdf','compare-pdf'].includes(op))await page.getByLabel('Choose input files').setInputFiles([uploadPdf(),{...uploadPdf(),name:'second.pdf'}]);
  else if(op==='sign-pdf')await page.getByLabel('Choose input files').setInputFiles([uploadPdf(),{name:'signature.png',mimeType:'image/png',buffer:await readFile('tests/fixtures/red.png')}]);
  else await page.getByLabel('Choose input files').setInputFiles(uploadPdf());
  if(op==='organize-pdf')await page.getByLabel('Output page order, e.g. 3,1,2,5-7').fill('2,1,2');
  if(op==='fill-pdf-form')await page.getByLabel('Name',{exact:true}).fill('Zipora filled');
  const text=page.getByLabel('Text / caption',{exact:true});if(await text.count())await text.fill('Zipora');
  const result=await downloadResult(page);
  if(result.subarray(0,4).toString()==='%PDF'){const output=await PDFDocument.load(result);expect(output.getPageCount()).toBeGreaterThan(0);if(op==='organize-pdf')expect(output.getPageCount()).toBe(3);if(op==='fill-pdf-form')expect(output.getForm().getTextField('Name').getText()).toBe('Zipora filled');if(op==='flatten-pdf')expect(output.getForm().getFields()).toHaveLength(0);if(op==='remove-blank-pages')expect(output.getPageCount()).toBe(1);}
  if(op==='pdf-to-powerpoint'){const zip=await JSZip.loadAsync(result);expect(zip.file('ppt/slides/slide1.xml')).not.toBeNull();}
  if(op==='extract-text-from-pdf')expect(result.toString()).toContain('Zipora selectable text');
});

for(const config of utilityTools.filter(t=>t.family==='media'))test(`media output: ${config.slug}`,async({page})=>{
  test.setTimeout(180000);await page.goto(`/${config.slug}/`);const op=config.operation;
  const clip='tests/fixtures/utilities/clip.mp4',tone='tests/fixtures/utilities/tone.wav',gif='tests/fixtures/utilities/animation.gif',picture='tests/fixtures/red.png';
  let inputs:string[]|{name:string;mimeType:string;buffer:Buffer}[]=[clip];
  if(op==='gif-maker')inputs=[picture,'tests/fixtures/blue.png'];
  else if(['gif-to-frames','compress-gif','resize-gif','gif-to-mp4'].includes(op))inputs=[gif];
  else if(['merge-videos','split-screen-video'].includes(op))inputs=[clip,clip];
  else if(op==='watermark-video')inputs=[clip,picture];
  else if(op==='add-music-to-video')inputs=[clip,tone];
  else if(op==='mp3-to-mp4')inputs=[tone,picture];
  else if(['audio-converter','cut-audio','change-volume'].includes(op))inputs=[tone];
  else if(op==='add-subtitles-to-video')inputs=[{name:'clip.mp4',mimeType:'video/mp4',buffer:await readFile(clip)},{name:'captions.srt',mimeType:'text/plain',buffer:Buffer.from('1\n00:00:00,000 --> 00:00:00,900\nZipora test\n')}];
  await page.getByLabel('Choose input files').setInputFiles(inputs);
  const end=page.getByLabel('End time (seconds)',{exact:true});if(await end.count())await end.fill('0.8');
  for(const field of utilityFields(op).filter(f=>f.key==='width'||f.key==='height'))await page.getByLabel(field.label,{exact:true}).fill(op==='crop-video'||op==='blur-video'?'32':'64');
  const data=await downloadResult(page);expect(data.length).toBeGreaterThan(50);
  if(data.subarray(0,2).toString()==='PK')expect(Object.keys((await JSZip.loadAsync(data)).files).length).toBeGreaterThan(0);
});

test('mobile tools fit the viewport and region selection works',async({page})=>{
  await page.setViewportSize({width:390,height:844});for(const slug of ['redact-image','fill-pdf-form','video-converter']){await page.goto(`/${slug}/`);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();}
  await page.goto('/redact-image/');await page.getByLabel('Choose input files').setInputFiles('tests/fixtures/red.png');await page.getByLabel('Region width (PDF: points)').fill('10');await page.getByLabel('Region height (PDF: points)').fill('10');await downloadResult(page);await page.screenshot({path:'test-results/new-image-mobile.png',fullPage:true});
});
