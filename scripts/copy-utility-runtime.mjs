import { cp, copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';
await mkdir('public/ffmpeg',{recursive:true});
for(const file of await readdir('node_modules/@ffmpeg/ffmpeg/dist/esm'))if(file.endsWith('.js'))await copyFile(`node_modules/@ffmpeg/ffmpeg/dist/esm/${file}`,`public/ffmpeg/${file}`);
await copyFile('node_modules/geist/dist/fonts/geist-sans/Geist-Regular.ttf','public/ffmpeg/Geist-Regular.ttf');
await copyFile('node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.js','public/ffmpeg/ffmpeg-core.js');
const wasm=await readFile('node_modules/@ffmpeg/core/dist/umd/ffmpeg-core.wasm');
const pieces=[];
for(let start=0;start<wasm.length;start+=10*1024*1024){const name=`core-${pieces.length}.bin`;await writeFile(`public/ffmpeg/${name}`,wasm.subarray(start,start+10*1024*1024));pieces.push(name);}
await writeFile('public/ffmpeg/core-manifest.json',JSON.stringify({pieces,bytes:wasm.length}));
await copyFile('node_modules/@ffmpeg/core/package.json','public/ffmpeg/core-package.json');
await mkdir('public/avif',{recursive:true});
await build({entryPoints:['node_modules/@jsquash/avif/encode.js'],outfile:'public/avif/encode.js',bundle:true,format:'esm',platform:'browser',minify:true});
for(const file of await readdir('node_modules/@jsquash/avif/codec/enc'))if(file.endsWith('.wasm')||file.endsWith('.worker.js'))await copyFile(`node_modules/@jsquash/avif/codec/enc/${file}`,`public/avif/${file}`);
await cp('node_modules/@jsquash/avif/LICENSE','public/avif/LICENSE');
await mkdir('public/pptx',{recursive:true});
await copyFile('node_modules/pptxgenjs/dist/pptxgen.bundle.js','public/pptx/pptxgen.bundle.js');

await copyFile('node_modules/pptxgenjs/LICENSE','public/pptx/LICENSE');
await copyFile('node_modules/geist/LICENSE.txt','public/ffmpeg/Geist-LICENSE.txt');
