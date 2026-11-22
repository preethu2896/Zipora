type Field = { key: string; label: string; value: string | number | boolean; type?: 'text'|'number'|'color'|'checkbox'|'textarea'|'select'; options?: [string,string][]; min?: number; max?: number; step?: number };
const includes = (value:string, list:string) => list.split(' ').includes(value);
export function utilityFields(op:string):Field[]{
  const fields:Field[]=[];
  const number=(key:string,label:string,value:number,min=0,max=8192,step=1)=>fields.push({key,label,value,type:'number',min,max,step});
  const text=(key:string,label:string,value='')=>fields.push({key,label,value,type:'text'});
  const select=(key:string,label:string,value:string,options:[string,string][])=>fields.push({key,label,value,type:'select',options});
  if(includes(op,'bulk-crop signature-resizer exam-photo-resizer portal-presets thumb-impression-maker resize-to-cm-mm photo-collage sprite-sheet-generator photo-signature-joiner crop-video resize-video split-screen-video mp3-to-mp4 crop-resize-pdf')){
    const physical=op==='resize-to-cm-mm',video=includes(op,'resize-video split-screen-video mp3-to-mp4');
    number('width',physical?'Print width':'Width (pixels; PDF uses points)',physical?3.5:video?1280:op==='crop-resize-pdf'?400:300,physical?.1:1,8192,physical?.1:1);
    number('height',physical?'Print height':'Height (pixels; PDF uses points)',physical?4.5:video?720:op==='crop-resize-pdf'?600:400,physical?.1:1,8192,physical?.1:1);
  }
  if(includes(op,'bulk-crop blur-face redact-image colour-picker crop-video blur-video crop-resize-pdf redact-pdf edit-pdf sign-pdf make-pdf-fillable')){number('x','X from left (PDF: points)',0);number('y','Y from top (PDF: points)',0);}
  if(includes(op,'blur-face redact-image blur-video redact-pdf make-pdf-fillable')){number('width','Region width (PDF: points)',100,1);number('height','Region height (PDF: points)',100,1);}
  if(op==='blur-face')number('blur','Blur radius',16,4,80);
  if(op==='resize-to-cm-mm'){select('unit','Unit','cm',[['cm','Centimetres'],['mm','Millimetres']]);number('dpi','DPI',300,36,1200);}
  if(op==='passport-photo-sheet'){number('photoWidthMM','Portrait width (mm)',35,10,100);number('photoHeightMM','Portrait height (mm)',45,10,100);}
  if(includes(op,'compress-jpg compress-webp image-to-webp image-to-avif'))number('quality','Quality (%)',80,1,100);
  if(includes(op,'compress-png compress-gif gif-maker video-to-gif resize-gif'))number('colors','Maximum colours',128,4,256);
  if(includes(op,'compress-to-exact-kb exam-photo-resizer portal-presets'))number('targetKB','Maximum file size (KB)',50,1,10240);
  if(includes(op,'photo-collage sprite-sheet-generator'))number('columns','Columns',2,1,10);
  if(includes(op,'add-border screenshot-beautifier photo-collage sprite-sheet-generator photo-signature-joiner'))number('padding','Padding / gap (pixels)',32,0,500);
  if(op==='add-border')fields.push({key:'transparent',label:'Transparent padding',value:false,type:'checkbox'});
  if(includes(op,'add-border screenshot-beautifier photo-collage sprite-sheet-generator photo-signature-joiner og-image-generator'))fields.push({key:'background',label:'Background colour',value:'#111827',type:'color'});
  if(includes(op,'text-on-image add-watermark bulk-watermark meme-generator og-image-generator headers-footers edit-pdf text-to-handwriting')){fields.push({key:'text',label:op==='text-to-handwriting'?'Your text':'Text / caption',value:'',type:op==='text-to-handwriting'?'textarea':'text'});}
  if(includes(op,'meme-generator headers-footers'))text('bottom','Bottom caption / footer');
  if(includes(op,'text-on-image add-watermark bulk-watermark meme-generator og-image-generator edit-pdf'))number('fontSize','Font size',40,8,300);
  if(includes(op,'text-on-image add-watermark bulk-watermark meme-generator og-image-generator'))fields.push({key:'color',label:'Text colour',value:'#ffffff',type:'color'});
  if(includes(op,'add-watermark bulk-watermark'))number('opacity','Opacity (%)',70,1,100);
  if(op==='photo-filters')select('filter','Filter','grayscale',[['grayscale','Grayscale'],['sepia','Sepia'],['contrast','Contrast'],['saturate','Saturation'],['fade','Fade']]);
  if(op==='bmp-tiff-converter')select('format','Output format','png',[['png','PNG'],['jpg','JPEG']]);
  if(includes(op,'gif-maker compress-gif resize-gif gif-to-frames video-to-gif'))number('fps',op==='gif-to-frames'?'Sample frames per second':'Frames per second',10,1,30);
  if(includes(op,'gif-maker compress-gif resize-gif video-to-gif'))number('width','Output width (pixels)',640,16,1280);
  if(op==='video-to-jpg')number('interval','Seconds between frames',1,.1,300,.1);
  if(includes(op,'trim-video video-to-gif cut-audio')){number('start','Start time (seconds)',0,0,300,.1);number('end','End time (seconds)',10,.1,300,.1);}
  if(op==='change-video-speed')number('speed','Speed multiplier',1.5,.25,4,.25);
  if(op==='change-volume')number('volume','Volume (%)',100,0,400);
  if(op==='watermark-video')number('logoWidth','Logo width (pixels)',120,16,600);
  if(op==='video-converter')select('format','Output format','mp4',[['mp4','MP4'],['webm','WebM']]);
  if(includes(op,'audio-converter cut-audio change-volume'))select('format','Output format','wav',[['wav','WAV'],['mp3','MP3'],['m4a','AAC (.m4a)'],['ogg','Ogg Vorbis']]);
  if(op==='rotate-video')select('rotation','Rotation','cw',[['cw','90° clockwise'],['ccw','90° counterclockwise'],['180','180°']]);
  if(includes(op,'organize-pdf redact-pdf edit-pdf headers-footers'))text('pages',op==='organize-pdf'?'Output page order, e.g. 3,1,2,5-7':'Apply to pages (blank = all)');
  if(includes(op,'sign-pdf make-pdf-fillable'))number('page','Page number',1,1,250);
  if(op==='sign-pdf')number('width','Signature width (points)',150,1);
  if(op==='make-pdf-fillable')text('fieldName','Unique field name','Zipora text');
  if(op==='pages-per-sheet')select('perSheet','Pages per sheet','4',[['2','2'],['4','4'],['9','9']]);
  if(op==='crop-resize-pdf')select('pdfSizeMode','Operation','crop',[['crop','Change crop box'],['resize','Fit pages to new paper size']]);
  if(op==='edit-pdf-metadata')for(const key of ['title','author','subject','keywords'])text(key,key[0].toUpperCase()+key.slice(1));
  if(op==='fill-pdf-form')fields.push({key:'fields',label:'Field names and values (JSON object)',value:'{}',type:'textarea'});
  if(op==='scan-to-pdf')fields.push({key:'grayscale',label:'Grayscale document scan',value:false,type:'checkbox'});
  if(op==='remove-blank-pages')number('blankThreshold','Maximum ink fraction for a blank page',.00005,0,.01,.00001);
  return fields;
}
