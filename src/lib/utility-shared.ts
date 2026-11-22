export type Settings = Record<string, string | number | boolean>;
export type UtilityResult = { blob: Blob; name: string; note?: string };
export const num = (o: Settings, key: string, fallback: number, min = 0, max = 8192) => {
  const n = Number(o[key] ?? fallback);
  if (!Number.isFinite(n) || n < min || n > max) throw new Error(`${key}: choose a value from ${min} to ${max}.`);
  return n;
};
export function canvas(width: number, height: number) {
  width = Math.round(width); height = Math.round(height);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1 || width > 16384 || height > 16384 || width * height > 24_000_000) throw new Error('Keep output under 24 megapixels and 16384 pixels per side.');
  const c = document.createElement('canvas'); c.width = width; c.height = height;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas is unavailable in this browser.');
  return { c, ctx };
}
export function blob(c: HTMLCanvasElement, type = 'image/png', quality = .85) {
  return new Promise<Blob>((resolve, reject) => c.toBlob(b => b && b.type === type ? resolve(b) : reject(new Error(`This browser cannot export ${type}.`)), type, quality));
}
export async function image(file: File): Promise<ImageBitmap> {
  if (!file || !file.size || file.size > 50 * 1024 * 1024) throw new Error('Choose a non-empty image under 50 MB.');
  const im = await createImageBitmap(file).catch(() => { throw new Error(`Could not decode ${file.name}. Use a supported still image.`); });
  if (im.width * im.height > 40_000_000) { im.close(); throw new Error('Use an image under 40 megapixels.'); }
  return im;
}
export async function archive(results: UtilityResult[], name = 'zipora-results.zip'): Promise<UtilityResult> {
  if (!results.length) throw new Error('No output was produced.');
  if (results.length > 250 || results.reduce((n, r) => n + r.blob.size, 0) > 200 * 1024 * 1024) throw new Error('Output exceeds 250 files or 200 MB. Use a smaller batch.');
  if (results.length === 1) return results[0];
  const JSZip = (await import('jszip')).default; const z = new JSZip();
  results.forEach((r, i) => z.file(`${String(i + 1).padStart(2, '0')}-${r.name.replace(/[/\\]/g, '-')}`, r.blob));
  return { name, blob: await z.generateAsync({ type: 'blob' }), note: `${results.length} files in this ZIP.` };
}
export const textResult = (text: string, name: string, type = 'text/plain'): UtilityResult => ({ blob: new Blob([text], { type }), name });
export function cover(ctx: CanvasRenderingContext2D, im: ImageBitmap, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / im.width, h / im.height), sw = w / scale, sh = h / scale;
  ctx.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, w, h);
}
