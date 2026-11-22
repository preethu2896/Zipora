import {test,expect} from '@playwright/test';
import{readFile}from'node:fs/promises';
test('self-hosted media core produces probe metadata and playable MP4',async({page})=>{test.setTimeout(120000);await page.goto('/video-converter/');const bytes=Array.from(await readFile('tests/fixtures/utilities/clip.mp4'));
 const result=await page.evaluate(async bytes=>{
   const path='/ffmpeg/index.js';const{FFmpeg}=await import(/* webpackIgnore:true */path);const ff=new FFmpeg(),logs:string[]=[];ff.on('log',({message}:{message:string})=>logs.push(message));
   const manifest=await(await fetch('/ffmpeg/core-manifest.json')).json();const pieces=await Promise.all(manifest.pieces.map(async(p:string)=>(await fetch('/ffmpeg/'+p)).arrayBuffer()));const wasmURL=URL.createObjectURL(new Blob(pieces,{type:'application/wasm'}));
   await ff.load({classWorkerURL:location.origin+'/ffmpeg/worker.js',coreURL:location.origin+'/ffmpeg/ffmpeg-core.js',wasmURL});await ff.writeFile('input.mp4',new Uint8Array(bytes));
   const status=await ff.ffprobe(['-v','error','-show_entries','stream=codec_type,width,height:format=duration','-of','json','input.mp4','-o','probe.json']);const probe=new TextDecoder().decode(await ff.readFile('probe.json'));const execStatus=await ff.exec(['-i','input.mp4','-an','-c:v','libx264','-preset','ultrafast','output.mp4']);const output=await ff.readFile('output.mp4');const files=await ff.listDir('/');ff.terminate();URL.revokeObjectURL(wasmURL);return{status,probe,execStatus,outputBytes:output.length,logs,files};
 },bytes);expect(JSON.parse(result.probe).streams.some((s:{codec_type:string})=>s.codec_type==='video')).toBeTruthy();expect(result.execStatus).toBe(0);expect(result.outputBytes).toBeGreaterThan(1000);});
