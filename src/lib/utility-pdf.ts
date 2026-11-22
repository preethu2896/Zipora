import { PDFDocument, StandardFonts, rgb, pushGraphicsState, popGraphicsState } from 'pdf-lib';
import { openRenderedPdf } from './conversions';
import { archive, blob, canvas, image, num, textResult, type Settings, type UtilityResult } from './utility-shared';
import type PptxGenJS from 'pptxgenjs';
let pptxLoader: Promise<typeof PptxGenJS> | undefined;
function loadPptx(){
  pptxLoader??=new Promise<typeof PptxGenJS>((resolve,reject)=>{
    const script=document.createElement('script');script.src='/pptx/pptxgen.bundle.js';
    script.onload=()=>{const ctor=(window as unknown as {PptxGenJS?:typeof PptxGenJS}).PptxGenJS;if(ctor)resolve(ctor);else{pptxLoader=undefined;reject(new Error('PowerPoint library could not initialize.'));}};
    script.onerror=()=>{script.remove();pptxLoader=undefined;reject(new Error('PowerPoint library could not load. Please retry.'));};document.head.append(script);
  });return pptxLoader;
}

export function pageList(value: string, count: number) {
  if (!value.trim()) return Array.from({length:count},(_,i)=>i);
  const pages: number[] = [];
  for (const part of value.split(',')) {
    const match=/^\s*(\d+)(?:\s*-\s*(\d+))?\s*$/.exec(part);
    if(!match)throw new Error('Use page numbers or ranges, for example 3,1,5-7.');
    const first=Number(match[1]),last=Number(match[2]??first);
    if(first<1||last<1||first>count||last>count)throw new Error(`Use page numbers from 1 to ${count}.`);
    const step=first<=last?1:-1;
    for(let i=first; ;i+=step){pages.push(i-1);if(i===last)break;if(pages.length>250)throw new Error('Use up to 250 output pages.');}
  }
  return pages;
}
const pdfBlob = async (doc: PDFDocument) => new Blob([new Uint8Array(await doc.save())],{type:'application/pdf'});
async function rendered(file: File) {
  const doc=await openRenderedPdf(file);
  if(doc.numPages>100){await doc.destroy();throw new Error('Use a PDF with up to 100 pages.');}
  return doc;
}
async function pageCanvas(doc: Awaited<ReturnType<typeof rendered>>, n:number, scale=1.5) {
  const page=await doc.getPage(n);const original=page.getViewport({scale});
  const bounded=Math.min(scale,scale*Math.sqrt(16_000_000/(original.width*original.height)),scale*8192/Math.max(original.width,original.height));
  const view=page.getViewport({scale:bounded}),{c,ctx}=canvas(view.width,view.height);
  await page.render({canvas:c,canvasContext:ctx,viewport:view,background:'#ffffff'}).promise;
  return {c,ctx,scale:bounded,page};
}
export async function processPdf(op:string,files:File[],o:Settings,progress:(n:number)=>void):Promise<UtilityResult>{
  if(op==='text-to-handwriting'){
    const text=String(o.text??'');if(!text.trim())throw new Error('Enter some text.');if(text.length>50000)throw new Error('Use up to 50,000 characters.');
    const doc=await PDFDocument.create();let line=0;let surface=canvas(1240,1754);const start=()=>{surface.ctx.fillStyle='#fff';surface.ctx.fillRect(0,0,1240,1754);surface.ctx.fillStyle='#1e3a8a';surface.ctx.font='32px cursive';line=0;};start();
    const add=async()=>{const embedded=await doc.embedPng(new Uint8Array(await(await blob(surface.c)).arrayBuffer()));const p=doc.addPage([595,842]);p.drawImage(embedded,{x:0,y:0,width:595,height:842});};
    for(const paragraph of text.split('\n')){let current='';for(const word of paragraph.split(' ')){if(surface.ctx.measureText(current+word).width>1080&&current){surface.ctx.fillText(current,80,100+line++*48);current='';if(line>=32){await add();start();}}current+=word+' ';}surface.ctx.fillText(current,80,100+line++*48);if(line>=32){await add();start();}}
    if(line)await add();return{blob:await pdfBlob(doc),name:'zipora-handwriting-style.pdf',note:'Uses your browser’s cursive font. This is rendered text, not a handwritten signature.'};
  }
  if(op==='scan-to-pdf'){
    const doc=await PDFDocument.create();
    for(let i=0;i<files.length;i++){const im=await image(files[i]);try{const {c,ctx}=canvas(im.width,im.height);ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.filter=o.grayscale?'grayscale(1) contrast(1.15)':'none';ctx.drawImage(im,0,0);const embedded=await doc.embedJpg(new Uint8Array(await(await blob(c,'image/jpeg',.9)).arrayBuffer()));const p=doc.addPage([595,842]),scale=Math.min(555/im.width,802/im.height);p.drawImage(embedded,{x:(595-im.width*scale)/2,y:(842-im.height*scale)/2,width:im.width*scale,height:im.height*scale});}finally{im.close();}progress((i+1)/files.length*100);}
    return{blob:await pdfBlob(doc),name:'zipora-scans.pdf',note:'Image-only PDF. This tool does not perform OCR.'};
  }
  if(op==='alternate-mix-pdf'){
    if(files.length<2)throw new Error('Choose at least two PDFs.');const inputs=await Promise.all(files.map(async f=>PDFDocument.load(await f.arrayBuffer()))),doc=await PDFDocument.create();
    if(inputs.reduce((n,d)=>n+d.getPageCount(),0)>250)throw new Error('Use up to 250 pages combined.');
    for(let n=0;n<Math.max(...inputs.map(d=>d.getPageCount()));n++)for(const input of inputs)if(n<input.getPageCount()){const [p]=await doc.copyPages(input,[n]);doc.addPage(p);}
    return{blob:await pdfBlob(doc),name:'zipora-interleaved.pdf'};
  }
  if(op==='extract-text-from-pdf'){
    const doc=await rendered(files[0]);try{const text=[];for(let n=1;n<=doc.numPages;n++){const page=await doc.getPage(n),content=await page.getTextContent();text.push(`--- Page ${n} ---\n`+content.items.map(item=>'str'in item?item.str+('hasEOL'in item&&item.hasEOL?'\n':' '):'').join(''));progress(n/doc.numPages*100);}if(text.every(t=>!t.split('---\n')[1]?.trim()))throw new Error('No selectable text was found. Image-only scans need OCR, which this tool does not use.');return textResult(text.join('\n\n'),'zipora-text.txt');}finally{await doc.destroy();}
  }
  if(op==='extract-images-from-pdf'){
    const doc=await rendered(files[0]),results:UtilityResult[]=[];const {OPS}=await import('pdfjs-dist');
    try{for(let n=1;n<=doc.numPages;n++){const page=await doc.getPage(n),ops=await page.getOperatorList();for(let i=0;i<ops.fnArray.length;i++){if(ops.fnArray[i]!==OPS.paintImageXObject)continue;const name=ops.argsArray[i][0];
      const value=await new Promise<{width:number;height:number;data?:Uint8Array;bitmap?:ImageBitmap;kind?:number}>(resolve=>page.objs.get(name,resolve));
      if(!value?.width||!value?.height)continue;const {c,ctx}=canvas(value.width,value.height);
      if(value.bitmap)ctx.drawImage(value.bitmap,0,0);else if(value.data){const pixels=ctx.createImageData(c.width,c.height);if(value.kind===2){for(let p=0;p<c.width*c.height;p++)pixels.data.set([value.data[p*3],value.data[p*3+1],value.data[p*3+2],255],p*4);}else if(value.data.length===pixels.data.length)pixels.data.set(value.data);else continue;ctx.putImageData(pixels,0,0);}else continue;
      results.push({name:`page-${n}-image-${results.length+1}.png`,blob:await blob(c)});if(results.length>200)throw new Error('More than 200 images. Split your PDF first.');}
      progress(n/doc.numPages*100);}if(!results.length)throw new Error('No supported embedded raster images were found. Vector artwork is not an embedded photo.');return archive(results);
    }finally{await doc.destroy();}
  }
  if(['pdf-to-long-image','pdf-to-powerpoint','remove-blank-pages','invert-pdf-colors','grayscale-pdf','redact-pdf','compare-pdf'].includes(op)){
    const input=await rendered(files[0]),second=op==='compare-pdf'?(files[1]?await rendered(files[1]):null):null,doc=await PDFDocument.create(),surfaces:HTMLCanvasElement[]=[],removed:number[]=[];
    const original=op==='remove-blank-pages'?await PDFDocument.load(await files[0].arrayBuffer()):null;
    if(op==='compare-pdf'&&!second){await input.destroy();throw new Error('Choose two PDFs to compare.');}
    try{
      const pages=op==='redact-pdf'?new Set(pageList(String(o.pages??''),input.numPages)):null;const total=Math.max(input.numPages,second?.numPages??0);
      let changed=0;
      for(let n=1;n<=total;n++){
        let item=n<=input.numPages?await pageCanvas(input,n):null;
        if(!item&&second){const other=await pageCanvas(second,n);item={...canvas(other.c.width,other.c.height),page:other.page,scale:other.scale};item.ctx.fillStyle='#fff';item.ctx.fillRect(0,0,item.c.width,item.c.height);}
        if(!item)continue;const {c,ctx,scale,page}=item;
        if(op==='compare-pdf'){
          const other=n<=(second?.numPages??0)?await pageCanvas(second!,n):null;const target=canvas(c.width,c.height);target.ctx.fillStyle='#fff';target.ctx.fillRect(0,0,c.width,c.height);if(other)target.ctx.drawImage(other.c,0,0);
          const a=ctx.getImageData(0,0,c.width,c.height),b=target.ctx.getImageData(0,0,c.width,c.height);let differences=0;
          for(let p=0;p<a.data.length;p+=4){const diff=Math.max(Math.abs(a.data[p]-b.data[p]),Math.abs(a.data[p+1]-b.data[p+1]),Math.abs(a.data[p+2]-b.data[p+2]));if(diff>16){a.data.set([230,60,20,255],p);differences++;}else{const gray=Math.round((a.data[p]+a.data[p+1]+a.data[p+2])/3*.25+191);a.data.set([gray,gray,gray,255],p);}}
          if(differences||n>input.numPages||n>second!.numPages||other?.c.width!==c.width||other?.c.height!==c.height)changed++;ctx.putImageData(a,0,0);
        }
        if(op==='remove-blank-pages'){
          const pixels=ctx.getImageData(0,0,c.width,c.height).data;let ink=0;for(let p=0;p<pixels.length;p+=4)if(Math.min(pixels[p],pixels[p+1],pixels[p+2])<245)ink++;
          if(ink/(c.width*c.height)<num(o,'blankThreshold',.00005,0,.01)){removed.push(n);continue;}
        }
        if(['invert-pdf-colors','grayscale-pdf'].includes(op)){const copy=canvas(c.width,c.height);copy.ctx.filter=op==='invert-pdf-colors'?'invert(1)':'grayscale(1)';copy.ctx.drawImage(c,0,0);ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(copy.c,0,0);}
        if(op==='redact-pdf'&&pages!.has(n-1)){
          const x=num(o,'x',0)*scale,y=num(o,'y',0)*scale,w=num(o,'width',100,1)*scale,h=num(o,'height',100,1)*scale;
          if(x+w>c.width||y+h>c.height)throw new Error(`The redaction rectangle exceeds page ${n}. Coordinates are points from the top left.`);
          ctx.fillStyle='#000';ctx.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h));
        }
        if(original){const [kept]=await doc.copyPages(original,[n-1]);doc.addPage(kept);}
        else if(op==='pdf-to-long-image'||op==='pdf-to-powerpoint'){if(surfaces.reduce((pixels,s)=>pixels+s.width*s.height,0)+c.width*c.height>24_000_000)throw new Error('Combined rendered pages exceed 24 megapixels. Split the PDF into smaller parts first.');surfaces.push(c);}
        else{const embedded=await doc.embedPng(new Uint8Array(await(await blob(c)).arrayBuffer()));const view=page.getViewport({scale:1});const out=doc.addPage([view.width,view.height]);out.drawImage(embedded,{x:0,y:0,width:view.width,height:view.height});}
        progress(n/total*95);
      }
      if(op==='pdf-to-long-image'){
        const width=Math.max(...surfaces.map(c=>c.width)),height=surfaces.reduce((sum,c)=>sum+c.height,0);const out=canvas(width,height);out.ctx.fillStyle='#fff';out.ctx.fillRect(0,0,width,height);let y=0;for(const c of surfaces){out.ctx.drawImage(c,(width-c.width)/2,y);y+=c.height;}return{blob:await blob(out.c),name:'zipora-long-image.png'};
      }
      if(op==='pdf-to-powerpoint'){
        const Pptx=await loadPptx();const pptx=new Pptx();pptx.layout='LAYOUT_WIDE';
        for(const c of surfaces){const slide=pptx.addSlide(),s=Math.min(13.333/c.width,7.5/c.height);slide.addImage({data:c.toDataURL('image/png'),x:(13.333-c.width*s)/2,y:(7.5-c.height*s)/2,w:c.width*s,h:c.height*s});}
        return{blob:await pptx.write({outputType:'blob'}) as Blob,name:'zipora-slides.pptx',note:'Each slide contains a rendered page image. PDF text is not editable as slide text.'};
      }
      if(!doc.getPageCount())throw new Error('Every page was classified as blank. No empty PDF was exported; lower the threshold or keep the original.');
      return{blob:await pdfBlob(doc),name:`zipora-${op}.pdf`,note:op==='remove-blank-pages'?`Removed pages: ${removed.join(', ')||'none'}. Review all pages before using the result.`:op==='compare-pdf'?`${changed} page(s) contain visible differences (orange). Different page sizes and missing pages count as changes.`:'Rendered pages: selectable text, links, forms and digital signatures are not retained.'};
    }finally{await input.destroy();await second?.destroy();}
  }
  const input=await PDFDocument.load(await files[0].arrayBuffer());if(input.getPageCount()>250)throw new Error('Use up to 250 PDF pages.');
  for(const page of input.getPages())if(!page.node.Contents())page.pushOperators(pushGraphicsState(),popGraphicsState());
  if(op==='organize-pdf'){
    const doc=await PDFDocument.create(),selected=pageList(String(o.pages??''),input.getPageCount());for(const p of await doc.copyPages(input,selected))doc.addPage(p);return{blob:await pdfBlob(doc),name:'zipora-organized.pdf'};
  }
  if(op==='edit-pdf-metadata'){input.setTitle(String(o.title??''));input.setAuthor(String(o.author??''));input.setSubject(String(o.subject??''));input.setKeywords(String(o.keywords??'').split(',').map(s=>s.trim()).filter(Boolean));}
  if(op==='fill-pdf-form'){
    let values:Record<string,unknown>;try{values=JSON.parse(String(o.fields??'{}'));}catch{throw new Error('Enter form values as a JSON object, using the exact field names.');}
    if(!values||Array.isArray(values)||typeof values!=='object')throw new Error('Form values must be a JSON object.');
    const form=input.getForm();if(!form.getFields().length)throw new Error('This PDF has no fillable form fields.');
    for(const [name,value]of Object.entries(values)){const field=form.getField(name);if('setText'in field)(field as {setText:(s:string)=>void}).setText(String(value));else if('check'in field){if(value===true)(field as {check:()=>void}).check();else(field as unknown as{uncheck:()=>void}).uncheck();}else if('select'in field){if(value===''){if('clear'in field)(field as unknown as{clear:()=>void}).clear();}else(field as{select:(s:string)=>void}).select(String(value));}else throw new Error(`The field ${name} is not a supported editable field.`);}
  }
  if(op==='flatten-pdf')input.getForm().flatten();
  if(op==='make-pdf-fillable'){
    const field=input.getForm().createTextField(String(o.fieldName??'Zipora text')),page=input.getPage(num(o,'page',1,1,input.getPageCount())-1),h=num(o,'height',30,1);
    field.addToPage(page,{x:num(o,'x',40),y:page.getHeight()-num(o,'y',40)-h,width:num(o,'width',200,1),height:h});
  }
  if(op==='crop-resize-pdf'){
    if(o.pdfSizeMode==='resize'){
      const doc=await PDFDocument.create(),w=num(o,'width',595,20),h=num(o,'height',842,20);
      for(let i=0;i<input.getPageCount();i++){const [embedded]=await doc.embedPdf(input,[i]),out=doc.addPage([w,h]),s=Math.min(w/embedded.width,h/embedded.height);out.drawPage(embedded,{x:(w-embedded.width*s)/2,y:(h-embedded.height*s)/2,width:embedded.width*s,height:embedded.height*s});}
      return{blob:await pdfBlob(doc),name:'zipora-resized-pages.pdf',note:'Pages were fitted inside the selected paper size, preserving their proportions.'};
    }
    for(const page of input.getPages()){const x=num(o,'x',0),y=num(o,'y',0),w=num(o,'width',page.getWidth(),1),h=num(o,'height',page.getHeight(),1);if(x+w>page.getWidth()||y+h>page.getHeight())throw new Error('Crop box exceeds the page.');page.setCropBox(x,page.getHeight()-y-h,w,h);}
  }
  if(op==='pages-per-sheet'){
    const doc=await PDFDocument.create(),perSheet=num(o,'perSheet',4,2,9);if(![2,4,9].includes(perSheet))throw new Error('Choose 2, 4 or 9 pages per sheet.');const columns=perSheet===2?2:Math.sqrt(perSheet),rows=perSheet/columns;let out=doc.addPage([842,595]);
    for(let i=0;i<input.getPageCount();i++){if(i&&i%perSheet===0)out=doc.addPage([842,595]);const [embedded]=await doc.embedPdf(input,[i]),cellW=842/columns,cellH=595/rows,s=Math.min((cellW-20)/embedded.width,(cellH-20)/embedded.height),cell=i%perSheet;out.drawPage(embedded,{x:cell%columns*cellW+(cellW-embedded.width*s)/2,y:595-(Math.floor(cell/columns)+1)*cellH+(cellH-embedded.height*s)/2,width:embedded.width*s,height:embedded.height*s});}
    return{blob:await pdfBlob(doc),name:'zipora-pages-per-sheet.pdf'};
  }
  if(['edit-pdf','headers-footers'].includes(op)){
    const font=await input.embedFont(StandardFonts.Helvetica),selected=new Set(pageList(String(o.pages??''),input.getPageCount()));
    input.getPages().forEach((page,i)=>{if(!selected.has(i))return;const text=String(o.text??'');if(!text.trim())throw new Error('Enter some text.');if(op==='headers-footers'){page.drawText(text,{x:30,y:page.getHeight()-30,size:12,font});if(o.bottom)page.drawText(String(o.bottom),{x:30,y:20,size:12,font});}else page.drawText(text,{x:num(o,'x',40),y:page.getHeight()-num(o,'y',40),size:num(o,'fontSize',18,6,200),font,color:rgb(0,0,0)});});
  }
  if(op==='sign-pdf'){
    if(!files[1])throw new Error('Choose a PDF followed by your PNG or JPG signature.');const im=await image(files[1]);try{const {c,ctx}=canvas(im.width,im.height);ctx.drawImage(im,0,0);const signature=await input.embedPng(new Uint8Array(await(await blob(c)).arrayBuffer())),page=input.getPage(num(o,'page',1,1,input.getPageCount())-1),w=num(o,'width',150,1),h=w*im.height/im.width;page.drawImage(signature,{x:num(o,'x',40),y:page.getHeight()-num(o,'y',40)-h,width:w,height:h});}finally{im.close();}
  }
  return{blob:await pdfBlob(input),name:`zipora-${op}.pdf`,note:op==='crop-resize-pdf'?'Cropping changes the visible page area; it does not securely erase content outside the crop.':op==='sign-pdf'?'Visual signature only. This does not create a cryptographic digital signature.':op==='repair-pdf'?'The PDF was rewritten. Unreadable or heavily damaged files cannot be recovered by this tool.':'Review the downloaded PDF. Existing digital signatures may be invalidated by edits.'};
}
