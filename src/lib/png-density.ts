// PNG pHYs stores pixels per metre. Canvas otherwise commonly records 96 DPI.
export async function pngDensity(blob:Blob,dpi:number){
  const bytes=new Uint8Array(await blob.arrayBuffer()),view=new DataView(bytes.buffer);
  if(bytes.length<33||view.getUint32(0)!==0x89504e47)throw new Error('Expected a PNG image.');
  const payload=new Uint8Array(13),data=new DataView(payload.buffer);payload.set([112,72,89,115]);
  const ppm=Math.round(dpi/.0254);data.setUint32(4,ppm);data.setUint32(8,ppm);payload[12]=1;
  let crc=0xffffffff;for(const value of payload){crc^=value;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
  const chunk=new Uint8Array(21),header=new DataView(chunk.buffer);header.setUint32(0,9);chunk.set(payload,4);header.setUint32(17,(crc^0xffffffff)>>>0);
  const parts:Uint8Array<ArrayBuffer>[]=[bytes.slice(0,8)];let inserted=false;
  for(let offset=8;offset+12<=bytes.length;){const size=view.getUint32(offset),end=offset+12+size;if(end>bytes.length)throw new Error('Invalid PNG chunk.');const type=String.fromCharCode(...bytes.slice(offset+4,offset+8));if(type!=='pHYs')parts.push(bytes.slice(offset,end));if(type==='IHDR'&&!inserted){parts.push(chunk);inserted=true;}offset=end;}
  return new Blob(parts,{type:'image/png'});
}
