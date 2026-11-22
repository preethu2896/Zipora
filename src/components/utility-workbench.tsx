'use client';
import { useEffect, useRef, useState } from 'react';
import { SiteHeader, SiteFooter } from './site-chrome';
import { ToolIntro, ToolSections } from './tool-sections';
import type { Utility } from '@/lib/utility-catalog';
import type { Settings, UtilityResult } from '@/lib/utility-shared';
import './utility-workbench.css';

import { utilityFields } from '@/lib/utility-fields';
const includes=(value:string,list:string)=>list.split(' ').includes(value);
type FormInput={name:string;kind:'text'|'checkbox'|'select';value:string|boolean;options?:string[]};
function instructions(config:Utility){
  const op=config.operation;
  if(op==='sign-pdf')return 'Add the PDF first, then your PNG or JPG signature. This places a visual signature, not a cryptographic certificate.';
  if(op==='mp3-to-mp4')return 'Add audio first, then a still image. The video lasts as long as the audio.';
  if(op==='add-music-to-video')return 'Add the video first, then your audio file. The music replaces the original audio and loops to fit the video.';
  if(op==='watermark-video')return 'Add a video first, then a PNG or JPG logo. The logo appears at the bottom right.';
  if(op==='add-subtitles-to-video')return 'Add the video first, then your SRT subtitles. Subtitle timing comes from your SRT file; no speech recognition is used.';
  if(op==='gif-maker')return 'Add still images in frame order. Use the up and down buttons to reorder them.';
  if(op==='gif-to-frames')return 'Extract up to 200 sampled frames. Set the sampling rate to match your animation when you need every frame.';
  if(op==='photo-signature-joiner')return 'Choose your photo and signature. Both are fitted into cells; check the final image against your form’s requirements.';
  if(op==='redact-pdf')return 'Coordinates are points from the top left. Every page is rasterized, removing the original text layer and interactive content. Review the rectangle before processing.';
  if(op==='crop-resize-pdf')return 'Coordinates and sizes are PDF points (72 points per inch). This changes the crop box; hidden content remains in the file. Use Redact PDF to erase content.';
  if(op==='bulk-crop')return 'The pixel rectangle must fit every selected image. No AI or subject detection is used.';
  if(op==='remove-metadata')return 'Re-encoding strips original EXIF and GPS metadata. Animated inputs become a still image; colour profiles and rendering may change.';
  if(op==='thumb-impression-maker')return 'Upload your own scanned impression. This only resizes the image; it does not generate fingerprints or verify identity.';
  if(op==='passport-photo-sheet')return 'Exports a 1200 × 1800 pixel sheet for 4 × 6 inch printing at 300 DPI. Check portrait crop and official requirements yourself.';
  if(config.family==='media')return 'Choose files up to 100 MB combined and clips up to five minutes. Desktop Chrome or Edge is recommended. Large conversions may take several minutes.';
  return 'Choose files, adjust the settings, then generate and review your download. Processing stays on your device.';
}
export default function UtilityWorkbench({config}:{config:Utility}){
  const fields=utilityFields(config.operation),initial=Object.fromEntries(fields.map(f=>[f.key,f.value]));
  const [options,setOptions]=useState<Settings>(initial),[files,setFiles]=useState<File[]>([]),[busy,setBusy]=useState(false),[progress,setProgress]=useState(0),[error,setError]=useState(''),[result,setResult]=useState<(UtilityResult&{url:string;text?:string})|null>(null),[preview,setPreview]=useState(''),[dimensions,setDimensions]=useState({width:0,height:0}),[formFields,setFormFields]=useState('');
  const [formInputs,setFormInputs]=useState<FormInput[]>([]);
  const input=useRef<HTMLInputElement>(null),urls=useRef(new Set<string>()),revision=useRef(0),running=useRef(false),heading=useRef<HTMLHeadingElement>(null),dragStart=useRef<{x:number;y:number}|null>(null);
  const op=config.operation,isTextOnly=op==='text-to-handwriting',multi=includes(op,'photo-collage sprite-sheet-generator photo-signature-joiner bulk-crop bulk-watermark gif-maker alternate-mix-pdf compare-pdf merge-videos split-screen-video scan-to-pdf sign-pdf watermark-video add-music-to-video add-subtitles-to-video mp3-to-mp4');
  const accept=op==='svg-optimiser'?'.svg,image/svg+xml':op==='heic-to-png'?'.heic,.heif':config.family==='pdf'?(op==='scan-to-pdf'?'image/*':op==='sign-pdf'?'.pdf,image/png,image/jpeg':'.pdf,application/pdf'):config.family==='media'?'video/*,audio/*,image/*,.srt': 'image/*,.heic,.heif,.tif,.tiff';
  useEffect(()=>()=>{if(result){URL.revokeObjectURL(result.url);urls.current.delete(result.url);}},[result]);
  const url=(b:Blob)=>{const value=URL.createObjectURL(b);urls.current.add(value);return value;};
  const discard=()=>{urls.current.forEach(u=>URL.revokeObjectURL(u));urls.current.clear();setPreview('');setResult(null);setDimensions({width:0,height:0});};
  useEffect(()=>()=>{revision.current++;urls.current.forEach(u=>URL.revokeObjectURL(u));if(running.current&&config.family==='media')void import('@/lib/utility-media').then(m=>m.cancelMedia());},[config.family]);
  async function add(selected:File[]){
    if(running.current||!selected.length)return;const ticket=++revision.current;discard();setError('');setFormFields('');setFormInputs([]);
    const next=multi?[...files,...selected]:selected.slice(0,1);
    if(next.length>20||next.reduce((n,f)=>n+f.size,0)>100*1024*1024||next.some(f=>!f.size)){setFiles([]);setError('Choose up to 20 non-empty files, under 100 MB combined.');return;}
    setFiles(next);
    const first=next[0];
    if(first.type.startsWith('image/')&&!/svg|tiff/.test(first.type)){
      try{const im=await createImageBitmap(first);if(ticket!==revision.current){im.close();return;}setDimensions({width:im.width,height:im.height});setPreview(url(first));im.close();}catch{/* Unsupported formats are decoded by the selected converter. */}
    }else if(first.type.startsWith('video/')||first.type.startsWith('audio/'))setPreview(url(first));
    if(op==='fill-pdf-form')try{
      const {PDFDocument,PDFTextField,PDFCheckBox,PDFDropdown,PDFRadioGroup,PDFOptionList}=await import('pdf-lib');const doc=await PDFDocument.load(await first.arrayBuffer());
      const fields=doc.getForm().getFields();if(fields.length>200)throw new Error('This form has more than 200 fields.');
      const supported=fields.filter(f=>!f.isReadOnly()).flatMap<FormInput>(f=>{
        if(f instanceof PDFTextField)return [{name:f.getName(),kind:'text' as const,value:f.getText()??'',options:undefined}];
        if(f instanceof PDFCheckBox)return [{name:f.getName(),kind:'checkbox' as const,value:f.isChecked(),options:undefined}];
        if(f instanceof PDFDropdown||f instanceof PDFRadioGroup||f instanceof PDFOptionList){const selected=f.getSelected();return [{name:f.getName(),kind:'select' as const,value:Array.isArray(selected)?selected[0]??'':selected??'',options:f.getOptions()}];}
        return [];
      });
      if(ticket===revision.current){setFormInputs(supported);setFormFields(supported.length?`${supported.length} editable fields found.`:'No supported editable fields found.');setOptions(current=>({...current,fields:JSON.stringify(Object.fromEntries(supported.map(f=>[f.name,f.value])))}));}
    }catch(e){if(ticket===revision.current)setFormFields(e instanceof Error?e.message:'This PDF could not be read.');}
  }
  function updateForm(name:string,value:string|boolean){const next=formInputs.map(f=>f.name===name?{...f,value}:f);setFormInputs(next);setOptions(current=>({...current,fields:JSON.stringify(Object.fromEntries(next.map(f=>[f.name,f.value])))}));setResult(null);}
  function clear(){revision.current++;discard();setFiles([]);setError('');setFormFields('');setFormInputs([]);setProgress(0);if(input.current)input.current.value='';}
  async function run(){
    if(running.current)return;running.current=true;setBusy(true);setProgress(0);setError('');setResult(null);const ticket=++revision.current;
    try{
      if(!files.length&&!isTextOnly&&op!=='og-image-generator')throw new Error('Choose an input file first.');
      let output:UtilityResult;
      if(config.family==='image')output=await(await import('@/lib/utility-images')).processImages(op,files,options,setProgress);
      else if(config.family==='pdf')output=await(await import('@/lib/utility-pdf')).processPdf(op,files,options,setProgress);
      else output=await(await import('@/lib/utility-media')).processMedia(op,files,options,setProgress);
      if(ticket!==revision.current)return;
      if(!output.blob.size||output.blob.size>200*1024*1024)throw new Error('Output is empty or exceeds 200 MB. Use a smaller input.');
      const previewText=/^(text\/|application\/json)/.test(output.blob.type)?(await output.blob.text()).slice(0,12000):undefined;
      setResult({...output,url:url(output.blob),text:previewText});setProgress(100);setTimeout(()=>heading.current?.focus(),0);
    }catch(e){if(ticket===revision.current)setError(e instanceof Error?e.message:'Processing failed. Try a smaller, valid file.');}
    finally{if(ticket===revision.current){setBusy(false);running.current=false;}}
  }
  function cancel(){revision.current++;running.current=false;setBusy(false);setError('Processing cancelled. Your original files are unchanged.');if(config.family==='media')void import('@/lib/utility-media').then(m=>m.cancelMedia());}
  function point(e:React.PointerEvent<HTMLImageElement>){const rect=e.currentTarget.getBoundingClientRect();return{x:Math.max(0,Math.min(dimensions.width-1,Math.round((e.clientX-rect.left)/rect.width*dimensions.width))),y:Math.max(0,Math.min(dimensions.height-1,Math.round((e.clientY-rect.top)/rect.height*dimensions.height)))};}
  return <><a className="skip-link" href="#main">Skip to tool</a><SiteHeader/><main id="main" className="main-shell"><ToolIntro slug={config.slug}/>
    <section className="utility-workspace" aria-busy={busy} aria-label={config.name} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void add(Array.from(e.dataTransfer.files));}}>
      <div className="utility-upload"><h2>{isTextOnly?'Write your text':'Choose your files'}</h2><p>{instructions(config)}</p>{!isTextOnly&&<><input ref={input} type="file" accept={accept} multiple={multi} disabled={busy} aria-label="Choose input files" onChange={e=>{void add(Array.from(e.target.files??[]));e.target.value='';}}/><p className="utility-hint">Drag files here or use the file picker. {multi?'Selection order is used for processing.':''}</p></>}
      {config.family==='media'&&<p className="utility-hint">The media engine (about 31 MB) loads from Zipora the first time you press Generate. Your files stay on your device.</p>}
      {files.length>0&&<ol className="utility-files">{files.map((f,i)=><li key={`${i}-${f.name}`}><span>{f.name} <small>({Math.ceil(f.size/1024)} KB)</small></span><button disabled={busy||i===0} aria-label={`Move ${f.name} up`} onClick={()=>{const next=[...files];[next[i-1],next[i]]=[next[i],next[i-1]];setFiles(next);setResult(null);}}>↑</button><button disabled={busy||i===files.length-1} aria-label={`Move ${f.name} down`} onClick={()=>{const next=[...files];[next[i],next[i+1]]=[next[i+1],next[i]];setFiles(next);setResult(null);}}>↓</button><button disabled={busy} aria-label={`Remove ${f.name}`} onClick={()=>{setFiles(files.filter((_,n)=>n!==i));setResult(null);}}>Remove</button></li>)}</ol>}
      </div>
      <div className="utility-body"><div className="utility-settings"><fieldset disabled={busy}><legend>Settings</legend><div className="utility-fields">{fields.length?fields.filter(f=>!(op==='fill-pdf-form'&&formInputs.length&&f.key==='fields')).map(f=><label key={f.key} className={f.type==='textarea'?'utility-wide':undefined}><span>{f.label}</span>{f.type==='select'?<select value={String(options[f.key])} onChange={e=>{setOptions({...options,[f.key]:e.target.value});setResult(null);}}>{f.options?.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>:f.type==='textarea'?<textarea rows={6} value={String(options[f.key])} maxLength={50000} onChange={e=>{setOptions({...options,[f.key]:e.target.value});setResult(null);}}/>:<input type={f.type??'text'} value={f.type==='checkbox'?undefined:String(options[f.key])} checked={f.type==='checkbox'?Boolean(options[f.key]):undefined} min={f.min} max={f.max} step={f.step} maxLength={2000} onChange={e=>{setOptions({...options,[f.key]:f.type==='checkbox'?e.target.checked:e.target.value});setResult(null);}}/>}</label>):<p>No extra settings needed.</p>}</div>{formInputs.length>0&&<div className="utility-fields">{formInputs.map(field=><label key={field.name}><span>{field.name}</span>{field.kind==='select'?<select aria-label={field.name} value={String(field.value)} onChange={e=>updateForm(field.name,e.target.value)}><option value="">Choose…</option>{field.options?.map(value=><option key={value} value={value}>{value}</option>)}</select>:<input aria-label={field.name} type={field.kind==='checkbox'?'checkbox':'text'} checked={field.kind==='checkbox'?Boolean(field.value):undefined} value={field.kind==='checkbox'?undefined:String(field.value)} onChange={e=>updateForm(field.name,field.kind==='checkbox'?e.target.checked:e.target.value)}/>}</label>)}</div>}</fieldset>{formFields&&<p className="utility-hint">Available form fields: {formFields}</p>}
      <div className="utility-actions"><button className="primary" onClick={()=>void run()} disabled={busy||(!files.length&&!isTextOnly&&op!=='og-image-generator')}>{busy?'Processing…':'Generate result'}</button>{busy&&config.family==='media'?<button onClick={cancel}>Cancel processing</button>:<button disabled={busy} onClick={clear}>Clear files</button>}</div>
      {busy&&<div role="status" aria-live="polite"><p>{progress<10&&config.family==='media'?'Loading local media engine…':`Processing ${Math.round(progress)}%`}</p><progress max={100} value={progress}/></div>}{error&&<p className="utility-error" role="alert">{error}</p>}
      </div>
      {preview&&<figure className="utility-preview"><figcaption>Original preview {dimensions.width>0&&`· ${dimensions.width} × ${dimensions.height} px`}</figcaption>{files[0]?.type.startsWith('video/')?<video src={preview} controls/>:files[0]?.type.startsWith('audio/')?<audio src={preview} controls/>:<div className="utility-image-region"><img src={preview} alt="Original input" draggable={false} onPointerDown={e=>{if(!includes(op,'blur-face redact-image colour-picker'))return;e.currentTarget.setPointerCapture(e.pointerId);dragStart.current=point(e);}} onPointerUp={e=>{if(!dragStart.current)return;const end=point(e),start=dragStart.current;setOptions(current=>({...current,x:Math.min(start.x,end.x),y:Math.min(start.y,end.y),...(op==='colour-picker'?{}:{width:Math.max(1,Math.abs(end.x-start.x)),height:Math.max(1,Math.abs(end.y-start.y))})}));dragStart.current=null;setResult(null);}}/>{includes(op,'blur-face redact-image')&&<span className="utility-region" style={{left:`${Number(options.x??0)/dimensions.width*100}%`,top:`${Number(options.y??0)/dimensions.height*100}%`,width:`${Number(options.width??100)/dimensions.width*100}%`,height:`${Number(options.height??100)/dimensions.height*100}%`}}/>}</div>}{includes(op,'blur-face redact-image colour-picker')&&<p>Click a pixel, or drag a rectangle to update the coordinates.</p>}</figure>}
      </div>
      {result&&<section className="utility-result" aria-label="Result"><h2 ref={heading} tabIndex={-1}>Your result is ready</h2><p>{result.name} · {(result.blob.size/1024).toFixed(1)} KB</p>{result.note&&<p>{result.note}</p>}{result.text&&<pre>{result.text}</pre>}{/^image\/(png|jpeg|webp|gif|avif)$/.test(result.blob.type)&&<img src={result.url} alt="Processed result"/>}{result.blob.type.startsWith('video/')&&<video src={result.url} controls/>}{result.blob.type.startsWith('audio/')&&<audio src={result.url} controls/>}<a className="primary" href={result.url} download={result.name}>Download result</a></section>}
    </section><ToolSections slug={config.slug}/></main><SiteFooter/></>;
}
