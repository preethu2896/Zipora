import test from 'node:test';
import assert from 'node:assert/strict';
import { pageList } from '../src/lib/utility-pdf';
import { utilityTools } from '../src/lib/utility-catalog';
import { siteTools } from '../src/lib/site-content';
import { siteTools as summaries } from '../src/lib/tool-summaries';
test('page order parser preserves repeats and descending ranges, rejects invalid input',()=>{
  assert.deepEqual(pageList('3,1,4-2,3',4),[2,0,3,2,1,2]);
  for(const value of ['0','5','1.5','2-','1,,2'])assert.throws(()=>pageList(value,4));
});
test('all added tools have discoverable, unique routes and navigation agrees with metadata',()=>{
  assert.equal(utilityTools.length,new Set(utilityTools.map(t=>t.slug)).size);
  assert.equal(siteTools.length,new Set(siteTools.map(t=>t.slug)).size);
  assert.deepEqual(summaries.map(t=>[t.slug,t.group]),siteTools.map(t=>[t.slug,t.group]));
  for(const t of utilityTools){const info=siteTools.find(s=>s.slug===t.slug)!;assert.ok(info);assert.ok(info.description);assert.ok(info.faqs.length);for(const related of info.related)assert.ok(siteTools.some(s=>s.slug===related));}
});


test('print PNG density metadata is 300 DPI and replaces the old chunk',async()=>{
 const {pngDensity}=await import('../src/lib/png-density');
 const {readFile}=await import('node:fs/promises');
 const png=new Blob([await readFile('tests/fixtures/red.png')],{type:'image/png'});
 const first=await pngDensity(png,96),result=new Uint8Array(await(await pngDensity(first,300)).arrayBuffer());
 const view=new DataView(result.buffer);let count=0;
 for(let at=8;at+12<=result.length;){const size=view.getUint32(at),type=String.fromCharCode(...result.slice(at+4,at+8));if(type==='pHYs'){count++;assert.equal(view.getUint32(at+8),11811);assert.equal(view.getUint32(at+12),11811);assert.equal(result[at+16],1);}at+=size+12;}
 assert.equal(count,1);
});
