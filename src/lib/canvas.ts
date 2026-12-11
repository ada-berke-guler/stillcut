import { measure, type FrameMetrics } from './analysis';
import { MIME, type Format } from './types';

export type AnyCanvas = OffscreenCanvas | HTMLCanvasElement;

export function makeCanvas(w: number, h: number): AnyCanvas {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** Tuvali olduğu gibi (ölçeklemeden) kodlar. PNG kayıpsız; JPEG varsayılan olarak en yüksek kalite. */
export function encodeCanvas(c: AnyCanvas, format: Format, quality?: number): Promise<Blob> {
  const type = MIME[format];
  const q = format === 'jpeg' ? (quality ?? 1) : undefined;
  if ('convertToBlob' in c) return c.convertToBlob({ type, quality: q });
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('err.encode'))), type, q),
  );
}

export const THUMB_WIDTH = 400;

export interface Thumb extends FrameMetrics {
  blob: Blob;
}

/** Galeri için küçük önizleme (JPEG) ve ayıklama ölçümleri (netlik, parmak izi). */
export async function makeThumb(source: CanvasImageSource, width: number, height: number): Promise<Thumb> {
  const tw = Math.min(THUMB_WIDTH, width);
  const th = Math.max(1, Math.round((height * tw) / width));
  const c = makeCanvas(tw, th);
  const ctx = c.getContext('2d', { alpha: false, willReadFrequently: true }) as CanvasRenderingContext2D | null;
  if (!ctx) throw new Error('err.canvas');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, tw, th);
  const metrics = measure(ctx.getImageData(0, 0, tw, th).data, tw, th);
  return { blob: await encodeCanvas(c, 'jpeg', 0.82), ...metrics };
}
