import type { FFmpeg } from '@ffmpeg/ffmpeg';
import { archive, num, type Settings, type UtilityResult } from './utility-shared';

let engine: FFmpeg | undefined;
let busy = false;
let generation = 0;
let downloadController:AbortController|undefined;
export function cancelMedia() { generation++;downloadController?.abort();engine?.terminate(); engine = undefined; busy = false; }
async function getEngine(progress:(n:number)=>void) {
  if(engine?.loaded)return engine;
  progress(1);
  const {FFmpeg}=await import('@ffmpeg/ffmpeg');
  const ff=new FFmpeg();engine=ff;
  const started=generation,controller=new AbortController();downloadController=controller;
  const urls:string[]=[];
  try{
    const manifestResponse=await fetch('/ffmpeg/core-manifest.json',{signal:controller.signal});if(!manifestResponse.ok)throw new Error('Manifest unavailable');
    const manifest=await manifestResponse.json() as {pieces:string[];bytes:number};
    if(!Array.isArray(manifest.pieces)||manifest.pieces.length>8||manifest.pieces.some(p=>!/^core-\d+\.bin$/.test(p)))throw new Error('Invalid media manifest');
    const pieces:ArrayBuffer[]=[];
    for(let i=0;i<manifest.pieces.length;i++){const response=await fetch(`/ffmpeg/${manifest.pieces[i]}`,{signal:controller.signal});if(!response.ok)throw new Error('Media engine unavailable');pieces.push(await response.arrayBuffer());progress(1+(i+1)/manifest.pieces.length*8);}
    if(pieces.reduce((n,p)=>n+p.byteLength,0)!==manifest.bytes)throw new Error('Incomplete media engine');
    const coreURL=new URL('/ffmpeg/ffmpeg-core.js',location.origin).href;
    const wasmURL=URL.createObjectURL(new Blob(pieces,{type:'application/wasm'}));urls.push(wasmURL);
    if(started!==generation)throw new Error('Cancelled');
    await ff.load({classWorkerURL:new URL('/ffmpeg/worker.js',location.origin).href,coreURL,wasmURL});if(started!==generation)throw new Error('Cancelled');progress(10);return ff;
  }catch{ff.terminate();if(engine===ff)engine=undefined;throw new Error('The local media engine could not load. Check your connection and retry in desktop Chrome or Edge.');}
  finally{urls.forEach(url=>URL.revokeObjectURL(url));if(downloadController===controller)downloadController=undefined;}
}
type Probe={streams?:{codec_type:string;width?:number;height?:number}[];format?:{duration?:string}};
export async function processMedia(op:string,files:File[],o:Settings,progress:(n:number)=>void):Promise<UtilityResult>{
  if(busy)throw new Error('Another media conversion is still running.');busy=true;const ticket=++generation;
  let ff:FFmpeg|undefined;const written:string[]=[];const onProgress=({progress:p}:{progress:number})=>progress(Math.max(10,Math.min(98,10+p*88)));
  try{
    ff=await getEngine(progress);if(ticket!==generation)throw new Error('Processing cancelled.');ff.on('progress',onProgress);
    const names=files.map((file,i)=>`input${i}.${(file.name.split('.').pop()??'bin').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,8)||'bin'}`);
    for(let i=0;i<files.length;i++){await ff.writeFile(names[i],new Uint8Array(await files[i].arrayBuffer()));written.push(names[i]);}
    const metadata:Probe[]=[];
    for(let i=0;i<names.length;i++){
      const path=`probe${i}.json`;written.push(path);
      await ff.ffprobe(['-v','error','-show_entries','stream=codec_type,width,height:format=duration','-of','json',names[i],'-o',path]);
      // core 0.12.10 returns -1 even when ffprobe writes valid JSON. Validate the actual artifact.
      try{const parsed=JSON.parse(new TextDecoder().decode(await ff.readFile(path) as Uint8Array)) as Probe;if(!parsed.streams?.length)throw new Error('No streams');metadata.push(parsed);}
      catch{throw new Error(`Could not read ${files[i].name}. Choose a valid supported file.`);}
    }
    const duration=Number(metadata[0]?.format?.duration??0),video=metadata[0]?.streams?.find(s=>s.codec_type==='video'),hasAudio=metadata[0]?.streams?.some(s=>s.codec_type==='audio');
    if(duration>300)throw new Error('Use a clip up to five minutes; split longer clips first.');
    if(op==='reverse-video'&&duration>30)throw new Error('Reverse is limited to 30 seconds because it buffers decoded frames.');
    const start=num(o,'start',0,0,300),end=num(o,'end',10,.1,300),speed=num(o,'speed',1.5,.25,4),width=Math.floor(num(o,'width',1280,16,1920)/2)*2,height=Math.floor(num(o,'height',720,16,1920)/2)*2;
    if(['trim-video','cut-audio','video-to-gif'].includes(op)&&(end<=start||(duration&&start>=duration)))throw new Error('The end time must follow the start time, inside the clip.');
    const fps=Math.round(num(o,'fps',10,1,30)),colors=Math.round(num(o,'colors',128,4,256));
    let ext='mp4',type='video/mp4',args:string[]=['-i',names[0]],filters:string[]=[],audioFilter='';
    const enc=['-c:v','libx264','-preset','ultrafast','-crf','23','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart'];
    if(op==='video-converter'&&o.format==='webm'){ext='webm';type='video/webm';}
    if(['video-to-mp3','audio-converter','cut-audio','change-volume'].includes(op)){
      if(!hasAudio)throw new Error('The input has no readable audio track.');
      ext=op==='video-to-mp3'?'mp3':String(o.format??'wav');if(!['wav','mp3','m4a','ogg'].includes(ext))throw new Error('Choose WAV, MP3, AAC or Ogg.');
      type=({wav:'audio/wav',mp3:'audio/mpeg',m4a:'audio/mp4',ogg:'audio/ogg'} as Record<string,string>)[ext];args.push('-vn');
      if(op==='cut-audio')args.push('-ss',String(start),'-t',String(end-start));
      if(op==='change-volume')args.push('-af',`volume=${num(o,'volume',100,0,400)/100},alimiter=limit=0.95:level=0`);
      args.push('-c:a',({wav:'pcm_s16le',mp3:'libmp3lame',m4a:'aac',ogg:'libvorbis'} as Record<string,string>)[ext]);
    }else if(op==='gif-maker'){
      if(files.length<2)throw new Error('Choose at least two images in frame order.');
      const {image,canvas,blob}=await import('./utility-shared');const size=Math.round(num(o,'width',640,16,1280));let frameHeight=0;
      for(let i=0;i<files.length;i++){const im=await image(files[i]);try{frameHeight ||= Math.round(size*im.height/im.width);const {c,ctx}=canvas(size,frameHeight),s=Math.min(size/im.width,frameHeight/im.height);ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,(size-im.width*s)/2,(frameHeight-im.height*s)/2,im.width*s,im.height*s);const filename=`frame${String(i).padStart(3,'0')}.png`;await ff.writeFile(filename,new Uint8Array(await(await blob(c)).arrayBuffer()));written.push(filename);}finally{im.close();}}
      ext='gif';type='image/gif';args=['-framerate',String(fps),'-i','frame%03d.png','-vf',`scale=${size}:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=${colors}[p];[s1][p]paletteuse`,'-loop','0'];
    }else if(['video-to-gif','compress-gif','resize-gif'].includes(op)){
      ext='gif';type='image/gif';if(op==='video-to-gif'){if(end-start>30)throw new Error('Limit GIF clips to 30 seconds.');args.push('-ss',String(start),'-t',String(end-start));}
      args.push('-vf',`fps=${fps},scale=${Math.round(num(o,'width',640,16,1280))}:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=${colors}[p];[s1][p]paletteuse`,'-loop','0');
    }else if(['gif-to-frames','video-to-jpg'].includes(op)){
      ext=op==='gif-to-frames'?'png':'jpg';type=`image/${ext==='jpg'?'jpeg':'png'}`;
      args.push('-vf',`fps=${op==='gif-to-frames'?fps:1/num(o,'interval',1,.1,300)}`,'-frames:v','200');
      if(ext==='jpg')args.push('-q:v','2');
      args.push('-threads','1',`frame%03d.${ext}`);
      const exit=await ff.exec(args,120000);if(exit!==0)throw new Error('Frame extraction failed or exceeded two minutes. Use a shorter clip.');
      const list=await ff.listDir('/'),outputs:UtilityResult[]=[];
      for(const item of list){if(!new RegExp(`^frame\\d+\\.${ext}$`).test(item.name))continue;written.push(item.name);const bytes=await ff.readFile(item.name) as Uint8Array;outputs.push({blob:new Blob([new Uint8Array(bytes)],{type}),name:item.name});}
      return archive(outputs,'zipora-frames.zip');
    }else if(op==='bmp-tiff-converter'){
      ext=o.format==='jpg'?'jpg':'png';type=ext==='jpg'?'image/jpeg':'image/png';args.push('-frames:v','1');
    }else if(op==='mp3-to-mp4'){
      if(files.length<2)throw new Error('Choose an audio file followed by a still image.');
      args=['-loop','1','-i',names[1],'-i',names[0],'-map','0:v:0','-map','1:a:0','-vf',`scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2`,'-shortest',...enc];
    }else if(op==='merge-videos'){
      if(files.length<2)throw new Error('Choose at least two videos.');
      args=names.flatMap(name=>['-i',name]);const parts:string[]=[];
      for(let i=0;i<names.length;i++){const d=Number(metadata[i].format?.duration??0);if(!d||d>300)throw new Error('Each clip must be readable and under five minutes.');parts.push(`[${i}:v]scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30,setpts=PTS-STARTPTS[v${i}]`);parts.push(metadata[i].streams?.some(s=>s.codec_type==='audio')?`[${i}:a]aresample=44100,aformat=channel_layouts=stereo,asetpts=PTS-STARTPTS[a${i}]`:`anullsrc=r=44100:cl=stereo,atrim=duration=${d},asetpts=PTS-STARTPTS[a${i}]`);}
      parts.push(names.map((_,i)=>`[v${i}][a${i}]`).join('')+`concat=n=${names.length}:v=1:a=1[v][a]`);args.push('-filter_complex',parts.join(';'),'-map','[v]','-map','[a]',...enc);
    }else{
      if(!video)throw new Error('Choose a file with a readable video track.');
      if(op==='trim-video')args.push('-ss',String(start),'-t',String(end-start));
      if(op==='mute-video')args.push('-an');
      if(op==='reverse-video'){filters.push('reverse');if(hasAudio)audioFilter='areverse';}
      if(op==='change-video-speed'){filters.push(`setpts=${1/speed}*PTS`);if(hasAudio){const tempos:number[]=[];let rate=speed;while(rate>2){tempos.push(2);rate/=2;}while(rate<.5){tempos.push(.5);rate/=.5;}tempos.push(rate);audioFilter=tempos.map(t=>`atempo=${t}`).join(',');}}
      if(op==='rotate-video')filters.push(o.rotation==='180'?'hflip,vflip':o.rotation==='ccw'?'transpose=2':'transpose=1');
      if(op==='resize-video')filters.push(`scale=${width}:${height}:flags=lanczos`);
      if(['crop-video','blur-video'].includes(op)){
        const x=Math.floor(num(o,'x',0)),y=Math.floor(num(o,'y',0)),w=Math.floor(num(o,'width',100,2)),h=Math.floor(num(o,'height',100,2));
        if(x+w>(video.width??0)||y+h>(video.height??0))throw new Error('The region exceeds the video frame dimensions.');
        if(op==='crop-video')filters.push(`crop=${w}:${h}:${x}:${y}`);
        else args.push('-filter_complex',`[0:v]split[base][region];[region]crop=${w}:${h}:${x}:${y},gblur=sigma=10[blur];[base][blur]overlay=${x}:${y}[v]`,'-map','[v]','-map','0:a?');
      }
      if(op==='split-screen-video'){
        if(files.length<2)throw new Error('Choose two videos.');args.push('-i',names[1],'-filter_complex',`[0:v]scale=${width/2}:${height}:force_original_aspect_ratio=decrease,pad=${width/2}:${height}:(ow-iw)/2:(oh-ih)/2,setsar=1[a];[1:v]scale=${width/2}:${height}:force_original_aspect_ratio=decrease,pad=${width/2}:${height}:(ow-iw)/2:(oh-ih)/2,setsar=1[b];[a][b]hstack=inputs=2:shortest=1[v]`,'-map','[v]','-map','0:a?');
      }
      if(op==='watermark-video'){
        if(files.length<2)throw new Error('Choose a video followed by a PNG or JPG logo.');args.push('-i',names[1],'-filter_complex',`[1:v]scale=${Math.round(num(o,'logoWidth',120,16,600))}:-1[logo];[0:v][logo]overlay=main_w-overlay_w-20:main_h-overlay_h-20[v]`,'-map','[v]','-map','0:a?');
      }
      if(op==='add-music-to-video'){
        if(files.length<2)throw new Error('Choose a video followed by an audio file.');args.push('-stream_loop','-1','-i',names[1],'-map','0:v:0','-map','1:a:0','-t',String(duration),'-shortest');
      }
      if(op==='add-subtitles-to-video'){
        if(!files[1]||files[1].size>1024*1024)throw new Error('Choose a video followed by an SRT file under 1 MB.');
        const font=await fetch('/ffmpeg/Geist-Regular.ttf');if(!font.ok)throw new Error('Subtitle font could not load.');await ff.writeFile('Geist-Regular.ttf',new Uint8Array(await font.arrayBuffer()));written.push('Geist-Regular.ttf');
        filters.push(`subtitles=${names[1]}:fontsdir=.:force_style='FontName=Geist,FontSize=24'`);
      }
      if(!args.includes('-filter_complex')){filters.push('scale=trunc(iw/2)*2:trunc(ih/2)*2');if(filters.length)args.push('-vf',filters.join(','));}if(audioFilter)args.push('-af',audioFilter);
      args.push(...(ext==='webm'?['-c:v','libvpx','-deadline','realtime','-cpu-used','5','-c:a','libvorbis']:enc));
    }
    const output=`zipora-output.${ext}`;written.push(output);args.push('-threads','1',output);
    const status=await ff.exec(args,180000);if(status!==0)throw new Error('Conversion failed or exceeded three minutes. Try a shorter clip or a supported input format.');
    const data=await ff.readFile(output);if(typeof data==='string'||!data.length)throw new Error('The conversion produced no valid output.');
    progress(100);return{blob:new Blob([new Uint8Array(data)],{type}),name:output,note:['compress-gif','resize-gif','gif-to-frames'].includes(op)?`Uses ${fps} frames per second; compare motion and file size before replacing the original.`:'Processing completed on your device. Play the result before sharing.'};
  }finally{
    ff?.off('progress',onProgress);
    for(const name of written)try{await ff?.deleteFile(name);}catch{/* A cancelled engine has already discarded its filesystem. */}
    if(ticket===generation)busy=false;
  }
}
