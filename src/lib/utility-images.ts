import { archive, blob, canvas, cover, image, num, textResult, type Settings, type UtilityResult } from './utility-shared';
import { pngDensity } from './png-density';

export async function processImages(op: string, files: File[], o: Settings, progress: (n: number) => void): Promise<UtilityResult> {
  const text = String(o.text ?? ''), color = String(o.color ?? '#ffffff'), bg = String(o.background ?? '#111827');
  if (op === 'svg-optimiser') {
    const source = await files[0].text();
    if (source.length > 5_000_000) throw new Error('Use an SVG under 5 MB.');
    if (/<!DOCTYPE|<!ENTITY/i.test(source)) throw new Error('Remove XML document type and entity declarations before optimizing this SVG.');
    const doc = new DOMParser().parseFromString(source, 'image/svg+xml');
    if (doc.querySelector('parsererror') || doc.documentElement.localName !== 'svg') throw new Error('Choose valid SVG markup.');
    doc.querySelectorAll('script,foreignObject').forEach(e => e.remove());
    doc.querySelectorAll('*').forEach(e => [...e.attributes].forEach(a => { if (/^on/i.test(a.name) || /javascript:/i.test(a.value)) e.removeAttribute(a.name); }));
    const { optimize } = await import('svgo/browser');
    return textResult(optimize(new XMLSerializer().serializeToString(doc), { multipass: true }).data, 'zipora-optimized.svg', 'image/svg+xml');
  }
  if (['exif-viewer', 'photo-gps-extractor'].includes(op)) {
    const exifr = await import('exifr'); const bytes = await files[0].arrayBuffer();
    const metadata = op === 'photo-gps-extractor' ? await exifr.gps(bytes) : await exifr.parse(bytes, true);
    if (!metadata || !Object.keys(metadata).length) throw new Error(op === 'photo-gps-extractor' ? 'This photo has no readable GPS coordinates.' : 'No supported EXIF metadata was found.');
    return textResult(JSON.stringify(metadata, null, 2), 'zipora-metadata.json', 'application/json');
  }
  if (op === 'image-to-base64') {
    const data = await new Promise<string>((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = reject; r.readAsDataURL(files[0]); });
    return textResult(data, 'zipora-data-uri.txt');
  }
  if (['photo-collage', 'sprite-sheet-generator', 'photo-signature-joiner'].includes(op)) {
    if (files.length < 2) throw new Error('Choose at least two images.');
    const columns = op === 'photo-signature-joiner' ? 1 : Math.round(num(o, 'columns', 2, 1, 10));
    const w = num(o, 'width', 600, 1), h = num(o, 'height', 400, 1), gap = num(o, 'padding', 12, 0, 300);
    const rows = Math.ceil(files.length / columns), { c, ctx } = canvas(columns * w + (columns + 1) * gap, rows * h + (rows + 1) * gap);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height);
    let css = `.sprite { background-image: url('sheet.png'); display:inline-block; }\n`;
    for (let i = 0; i < files.length; i++) {
      const im = await image(files[i]), x = gap + i % columns * (w + gap), y = gap + Math.floor(i / columns) * (h + gap);
      try { cover(ctx, im, x, y, w, h); } finally { im.close(); }
      css += `.sprite-${i + 1} { width:${w}px; height:${h}px; background-position:-${x}px -${y}px; }\n`; progress((i + 1) / files.length * 95);
    }
    const result = { blob: await blob(c), name: op === 'sprite-sheet-generator' ? 'sheet.png' : 'zipora-collage.png' };
    return op === 'sprite-sheet-generator' ? archive([result, textResult(css, 'sprites.css')]) : result;
  }
  if (op === 'og-image-generator' && !files.length) {
    const { c, ctx } = canvas(1200, 630); ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height); ctx.fillStyle = color;
    ctx.font = 'bold 64px system-ui'; ctx.textAlign = 'center'; ctx.fillText(text || 'Your next idea', 600, 330, 1080);
    return { blob: await blob(c), name: 'zipora-og.png' };
  }
  const results: UtilityResult[] = [];
  for (let index = 0; index < files.length; index++) {
    const file = files[index];
    if (op === 'heic-to-png') {
      const { convertHeic } = await import('./heic-conversion');
      const converted = await convertHeic(file, 1, 'image/png'); results.push({ blob: converted.blob, name: `${index + 1}-converted.png` }); continue;
    }
    let im:ImageBitmap;
    if(op==='bmp-tiff-converter'&&/\.tiff?$|tiff/i.test(file.name+' '+file.type)){
      const UTIF=await import('utif'),buffer=await file.arrayBuffer(),pages=UTIF.decode(buffer),page=pages[0];
      if(!page)throw new Error('This TIFF has no readable image.');
      const w=Number(page.t256?.[0]),h=Number(page.t257?.[0]);canvas(w,h);
      UTIF.decodeImage(buffer,page);im=await createImageBitmap(new ImageData(new Uint8ClampedArray(UTIF.toRGBA8(page)),w,h));
    }else im=await image(file);
    try {
      if (op === 'image-size-checker') {
        results.push(textResult(JSON.stringify({ file: file.name, bytes: file.size, type: file.type, width: im.width, height: im.height, megapixels: im.width * im.height / 1e6 }, null, 2), `${index + 1}-image-info.json`, 'application/json')); continue;
      }
      if (op === 'social-media-resizer' || op === 'app-icon-generator') {
        const sizes = op === 'social-media-resizer' ? [[1080, 1080], [1080, 1920], [1200, 630], [1280, 720], [1584, 396]] : [20,29,40,48,58,60,72,76,80,87,96,120,144,152,167,180,192,512,1024].map(n => [n, n]);
        for (const [w, h] of sizes) { const { c, ctx } = canvas(w, h); cover(ctx, im, 0, 0, w, h); results.push({ name: `${w}x${h}.png`, blob: await blob(c) }); } continue;
      }
      let w = im.width, h = im.height;
      if (['signature-resizer','exam-photo-resizer','portal-presets','thumb-impression-maker','resize-to-cm-mm'].includes(op)) { w = num(o, 'width', 300, 1); h = num(o, 'height', 400, 1); }
      if (op === 'resize-to-cm-mm') { const dpi = num(o, 'dpi', 300, 36, 1200), divisor = o.unit === 'mm' ? 25.4 : 2.54; w = num(o, 'width', 3.5, .1) / divisor * dpi; h = num(o, 'height', 4.5, .1) / divisor * dpi; }
      if (op === 'bulk-crop') { w = num(o, 'width', 300, 1); h = num(o, 'height', 300, 1); }
      if (op === 'circle-crop') w = h = Math.min(im.width, im.height);
      const padding = ['add-border','screenshot-beautifier'].includes(op) ? num(o, 'padding', 48, 0, 500) : 0;
      if (op === 'og-image-generator') { w = 1200; h = 630; }
      const { c, ctx } = canvas(w + padding * 2, h + padding * 2);
      if(['compress-jpg','avif-to-jpg','signature-resizer','thumb-impression-maker'].includes(op)||(op==='bmp-tiff-converter'&&o.format==='jpg')){ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);}
      if (padding && o.transparent !== true) { ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height); }
      if (op === 'circle-crop') { ctx.beginPath(); ctx.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2); ctx.clip(); }
      if (op === 'screenshot-beautifier') { ctx.shadowColor = '#0007'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 12; }
      if (op === 'photo-filters') ctx.filter = ({grayscale:'grayscale(1)',sepia:'sepia(1)',contrast:'contrast(1.5)',saturate:'saturate(1.7)',fade:'contrast(.85) brightness(1.1)'} as Record<string,string>)[String(o.filter)] ?? 'none';
      if (op === 'bulk-crop') {
        const x = num(o, 'x', 0), y = num(o, 'y', 0);
        if (x + w > im.width || y + h > im.height) throw new Error(`${file.name}: the crop extends beyond the image.`);
        ctx.drawImage(im, x, y, w, h, 0, 0, w, h);
      } else if (['circle-crop','og-image-generator'].includes(op)) cover(ctx, im, 0, 0, w, h);
      else ctx.drawImage(im, padding, padding, w, h);
      ctx.filter = 'none'; ctx.shadowColor = 'transparent';
      if (['blur-face','redact-image'].includes(op)) {
        const x = num(o, 'x', 0), y = num(o, 'y', 0), rw = num(o, 'width', 100, 1), rh = num(o, 'height', 100, 1);
        if (x + rw > w || y + rh > h) throw new Error('The selected rectangle extends beyond the image.');
        if (op === 'redact-image') { ctx.fillStyle = '#000'; ctx.fillRect(x, y, rw, rh); }
        else { const area = canvas(rw, rh); area.ctx.drawImage(c, x, y, rw, rh, 0, 0, rw, rh); ctx.save(); ctx.beginPath(); ctx.rect(x,y,rw,rh); ctx.clip(); ctx.filter = `blur(${num(o,'blur',16,4,80)}px)`; ctx.drawImage(area.c,x,y,rw,rh); ctx.restore(); }
      }
      if (['text-on-image','add-watermark','bulk-watermark','meme-generator','og-image-generator'].includes(op)) {
        ctx.globalAlpha = num(o, 'opacity', 100, 1, 100) / 100; ctx.fillStyle = color;
        const size = num(o, 'fontSize', Math.max(20, Math.round(w / 14)), 8, 500);
        ctx.font = `bold ${size}px system-ui`; ctx.textAlign = 'center';
        if (op === 'meme-generator') { ctx.strokeStyle = '#000'; ctx.lineWidth = size / 12; ctx.strokeText(text.toUpperCase(), w / 2, size + 10, w - 20); ctx.fillText(text.toUpperCase(), w / 2, size + 10, w - 20); const bottom = String(o.bottom ?? ''); ctx.strokeText(bottom.toUpperCase(), w / 2, h - 20, w - 20); ctx.fillText(bottom.toUpperCase(), w / 2, h - 20, w - 20); }
        else { if (!text.trim()) throw new Error('Enter the text to place on the image.'); ctx.fillText(text, w / 2, h - size, w - 24); }
        ctx.globalAlpha = 1;
      }
      if (op === 'colour-palette-extractor') {
        const small = canvas(100,100); small.ctx.drawImage(im,0,0,100,100); const pixels = small.ctx.getImageData(0,0,100,100).data, counts = new Map<string,number>();
        for(let i=0;i<pixels.length;i+=4){if(pixels[i+3]<128)continue;const hex='#'+[pixels[i],pixels[i+1],pixels[i+2]].map(n=>(Math.min(255,Math.round(n/32)*32)).toString(16).padStart(2,'0').slice(-2)).join('');counts.set(hex,(counts.get(hex)??0)+1);}
        results.push(textResult(JSON.stringify([...counts].sort((a,b)=>b[1]-a[1]).slice(0,8).map(([hex,count])=>({hex,count})),null,2),'palette.json','application/json')); continue;
      }
      if (op === 'colour-picker') {
        const x = Math.round(num(o,'x',0,0,w-1)), y = Math.round(num(o,'y',0,0,h-1)), data = ctx.getImageData(x,y,1,1).data;
        results.push(textResult(JSON.stringify({x,y,hex:'#'+[...data.slice(0,3)].map(n=>n.toString(16).padStart(2,'0')).join(''),rgba:[...data]},null,2),'colour.json','application/json'));continue;
      }
      if (op === 'placeholder-generator') { const small = canvas(32,32); small.ctx.drawImage(im,0,0,32,32); const { encode } = await import('blurhash'); const hash = encode(small.ctx.getImageData(0,0,32,32).data,32,32,4,3); results.push(textResult(hash,'blurhash.txt'),{blob:await blob(small.c),name:'placeholder.png'});continue; }
      if (op === 'passport-photo-sheet') {
        const sheet = canvas(1200,1800); sheet.ctx.fillStyle='#fff'; sheet.ctx.fillRect(0,0,1200,1800);
        const pw=Math.round(num(o,'photoWidthMM',35,10,100)/25.4*300),ph=Math.round(num(o,'photoHeightMM',45,10,100)/25.4*300),columns=Math.floor(1140/(pw+12)),rows=Math.floor(1740/(ph+12));
        if(!columns||!rows)throw new Error('The selected portrait dimensions do not fit on a 4 × 6 inch sheet.');
        for(let row=0;row<rows;row++)for(let col=0;col<columns;col++)cover(sheet.ctx,im,(1200-columns*(pw+12)+12)/2+col*(pw+12),(1800-rows*(ph+12)+12)/2+row*(ph+12),pw,ph);
        results.push({blob:await pngDensity(await blob(sheet.c),300),name:'4x6-sheet-300dpi.png',note:`${columns*rows} portraits. 1200 × 1800 pixels with 300 DPI metadata. Print at 4 × 6 inches; disable fit-to-page.`});continue;
      }
      if (['compress-to-exact-kb','exam-photo-resizer','portal-presets'].includes(op)) {
        const { imageToTarget } = await import('./image-processing');
        const input = new File([await blob(c)],'resized.png',{type:'image/png'});
        const decoded = await image(input); let result; try { result = await imageToTarget(decoded, num(o,'targetKB',50,1,10240)*1024); } finally { decoded.close(); }
        results.push({blob:result.blob,name:'zipora-target.jpg',note:result.blob.size<=Number(o.targetKB??50)*1024?'Target reached.':'Target not reached; this is the smallest result.'});continue;
      }
      let type = ['compress-jpg','avif-to-jpg','signature-resizer','thumb-impression-maker'].includes(op)||(op==='bmp-tiff-converter'&&o.format==='jpg') ? 'image/jpeg' : ['compress-webp','image-to-webp'].includes(op) ? 'image/webp' : 'image/png';
      let output: Blob;
      if(op==='compress-png') { const { quantize, applyPalette } = await import('gifenc'); const pixels=ctx.getImageData(0,0,w,h), palette=quantize(pixels.data,Math.round(num(o,'colors',64,2,256)),{format:'rgba4444'}), indices=applyPalette(pixels.data,palette,'rgba4444'); for(let i=0;i<indices.length;i++){const entry=palette[indices[i]]; pixels.data.set([entry[0],entry[1],entry[2],entry[3]??255],i*4);}ctx.putImageData(pixels,0,0); }
      if(op==='image-to-avif') { const modulePath='/avif/encode.js'; const codec=await import(/* webpackIgnore: true */ modulePath); await codec.init({locateFile:(path:string)=>'/avif/'+path}); const encode=codec.default; output=new Blob([await encode(ctx.getImageData(0,0,w,h),{quality:num(o,'quality',75,1,100)})],{type:'image/avif'});type='image/avif'; }
      else output=await blob(c,type,num(o,'quality',80,1,100)/100);
      if(op==='resize-to-cm-mm')output=await pngDensity(output,num(o,'dpi',300,36,1200));
      const ext = type==='image/jpeg'?'jpg':type.split('/')[1];
      results.push({blob:output,name:`${index+1}-${file.name.replace(/\.[^.]+$/,'')}.${ext}`,note:`${file.size.toLocaleString()} → ${output.size.toLocaleString()} bytes. ${output.size>=file.size?'This output is not smaller than the original.':''} ${op==='remove-metadata'?'Original EXIF, GPS and animation are not retained.':''}`});
    } finally { im.close(); }
    progress((index + 1) / files.length * 100);
  }
  return archive(results);
}
