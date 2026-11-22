declare module 'gifenc' {
  export function quantize(data:Uint8Array|Uint8ClampedArray,colors:number,options?:{format?:string}):number[][];
  export function applyPalette(data:Uint8Array|Uint8ClampedArray,palette:number[][],format?:string):Uint8Array;
}
