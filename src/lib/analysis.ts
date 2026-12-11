/**
 * Kare ayıklama için ölçümler. Hepsi küçük önizleme (en fazla 400 px) üzerinde,
 * cihazda ve kare başına birkaç milisaniyede hesaplanır.
 *
 * - Netlik: gri tonlamalı görüntüde Laplace operatörünün varyansı. Bulanık karelerde
 *   kenarlar yumuşak olduğundan bu değer düşüktür.
 * - İmza: 32×18'e küçültülmüş gri görüntü. İki kare arasındaki ortalama piksel farkı,
 *   karelerin ne kadar benzediğini söyler. (Daha kaba parmak izleri, örneğin 9×8 dHash,
 *   küçük nesneler hareket ederken bile kareleri "aynı" sayıyordu.)
 */

export interface FrameMetrics {
  sharpness: number;
  sig: Uint8Array;
}

export const SIG_W = 32;
export const SIG_H = 18;

/** RGBA piksellerini gri tonlamaya (0–255, BT.601 ağırlıkları) çevirir. */
export function toGray(rgba: Uint8ClampedArray | Uint8Array, width: number, height: number): Float32Array {
  const out = new Float32Array(width * height);
  for (let i = 0, p = 0; i < out.length; i++, p += 4) {
    out[i] = 0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2];
  }
  return out;
}

/** Laplace (4 komşu) yanıtının varyansı: büyük değer = keskin kenarlar. */
export function laplacianVariance(gray: Float32Array, width: number, height: number): number {
  if (width < 3 || height < 3) return 0;
  let sum = 0;
  let sumSq = 0;
  let n = 0;
  for (let y = 1; y < height - 1; y++) {
    const row = y * width;
    for (let x = 1; x < width - 1; x++) {
      const i = row + x;
      const v = gray[i - 1] + gray[i + 1] + gray[i - width] + gray[i + width] - 4 * gray[i];
      sum += v;
      sumSq += v * v;
      n++;
    }
  }
  const mean = sum / n;
  return sumSq / n - mean * mean;
}

/** Görüntüyü kutu ortalamasıyla w×h boyutuna küçültür. */
function boxResize(gray: Float32Array, width: number, height: number, w: number, h: number): Float32Array {
  const out = new Float32Array(w * h);
  for (let ty = 0; ty < h; ty++) {
    const y0 = Math.floor((ty * height) / h);
    const y1 = Math.max(y0 + 1, Math.floor(((ty + 1) * height) / h));
    for (let tx = 0; tx < w; tx++) {
      const x0 = Math.floor((tx * width) / w);
      const x1 = Math.max(x0 + 1, Math.floor(((tx + 1) * width) / w));
      let s = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) s += gray[y * width + x];
      out[ty * w + tx] = s / ((y1 - y0) * (x1 - x0));
    }
  }
  return out;
}

/** Benzerlik imzası: 32×18 gri küçük görüntü (576 bayt). */
export function signature(gray: Float32Array, width: number, height: number): Uint8Array {
  const small = boxResize(gray, width, height, SIG_W, SIG_H);
  return Uint8Array.from(small, (v) => Math.round(v));
}

/** İki imza arasındaki ortalama mutlak piksel farkı (0–255). */
export function sigDistance(a: Uint8Array, b: Uint8Array): number {
  const n = Math.min(a.length, b.length);
  let s = 0;
  for (let i = 0; i < n; i++) s += Math.abs(a[i] - b[i]);
  return n ? s / n : 0;
}

export function measure(rgba: Uint8ClampedArray | Uint8Array, width: number, height: number): FrameMetrics {
  const gray = toGray(rgba, width, height);
  return { sharpness: laplacianVariance(gray, width, height), sig: signature(gray, width, height) };
}

/** Videonun kendi ortanca netliğinin bu oranının altında kalan kareler bulanık sayılır. */
export const BLUR_RATIO = 0.4;
/**
 * Bir önceki tutulan kareyle ortalama farkı bunun altında kalan kare "benzer" sayılır.
 * Ölçümler (32×18, 0–255): donmuş kareler 0, kamera gürültüsü olan durağan sahne ~0,3,
 * küçük bir nesnenin hareket ettiği sahne 2 ve üstü, kaydırma/yakınlaşma 9 ve üstü.
 */
export const SIMILAR_DIFF = 1;

interface Measured {
  id: string;
  sharpness: number;
  sig: Uint8Array;
}

/**
 * Bulanık karelerin kimlikleri. Eşik mutlak değil, videoya görelidir: aynı videonun
 * karelerinin ortanca netliğiyle karşılaştırılır. Az karede (3'ten az) karar verilmez.
 */
export function findBlurry(frames: Measured[]): Set<string> {
  const out = new Set<string>();
  if (frames.length < 3) return out;
  const sorted = frames.map((f) => f.sharpness).sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const limit = median * BLUR_RATIO;
  for (const f of frames) if (f.sharpness < limit) out.add(f.id);
  return out;
}

/**
 * Bir önceki tutulan kareye çok benzeyen karelerin kimlikleri. Kareler sırayla dolaşılır;
 * uzun, durağan bir sahnede ilk kare tutulur, ardından gelen aynıları elenir.
 */
export function findSimilar(frames: Measured[]): Set<string> {
  const out = new Set<string>();
  let kept: Uint8Array | null = null;
  for (const f of frames) {
    if (kept && sigDistance(kept, f.sig) < SIMILAR_DIFF) out.add(f.id);
    else kept = f.sig;
  }
  return out;
}
