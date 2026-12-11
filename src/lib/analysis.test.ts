import { describe, expect, it } from 'vitest';
import { findBlurry, findSimilar, laplacianVariance, measure, SIG_H, SIG_W, sigDistance, signature, SIMILAR_DIFF, toGray } from './analysis';

const W = 64;
const H = 48;

/** Keskin kenarlı bir desen: 8 piksellik dama tahtası. */
function checker(w = W, h = H, cell = 8, shift = 0): Float32Array {
  const g = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g[y * w + x] = (Math.floor((x + shift) / cell) + Math.floor(y / cell)) % 2 ? 230 : 20;
  return g;
}

/** Basit kutu bulanıklığı (yarıçap r), birkaç kez uygulanır. */
function blur(src: Float32Array, w: number, h: number, r: number, passes = 3): Float32Array {
  let cur = src;
  for (let p = 0; p < passes; p++) {
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let s = 0;
        let n = 0;
        for (let dy = -r; dy <= r; dy++)
          for (let dx = -r; dx <= r; dx++) {
            const xx = Math.min(w - 1, Math.max(0, x + dx));
            const yy = Math.min(h - 1, Math.max(0, y + dy));
            s += cur[yy * w + xx];
            n++;
          }
        out[y * w + x] = s / n;
      }
    cur = out;
  }
  return cur;
}

/** Yatay bir parlaklık geçişi: soldan sağa koyulaşır (dHash'i belirgin kılar). */
function gradient(w = W, h = H, reverse = false): Float32Array {
  const g = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g[y * w + x] = reverse ? (x / w) * 255 : 255 - (x / w) * 255;
  return g;
}

describe('toGray', () => {
  it('RGBA pikselleri BT.601 ağırlıklarıyla griye çevirir', () => {
    const g = toGray(new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255, 255, 0, 0, 255]), 3, 1);
    expect(g[0]).toBeCloseTo(255, 3);
    expect(g[1]).toBe(0);
    expect(g[2]).toBeCloseTo(76.245, 3);
  });
});

describe('laplacianVariance', () => {
  it('keskin görüntüde bulanık halinden çok daha yüksektir', () => {
    const sharp = checker();
    const soft = blur(sharp, W, H, 2);
    expect(laplacianVariance(sharp, W, H)).toBeGreaterThan(laplacianVariance(soft, W, H) * 10);
  });
  it('düz bir görüntüde sıfırdır', () => {
    expect(laplacianVariance(new Float32Array(W * H).fill(128), W, H)).toBe(0);
  });
});

/** Basit sözde-rastgele sayı üreteci (testler tekrarlanabilir olsun). */
function rng(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

/** Bir görüntüye her pikselde bağımsız gürültü ekler (kamera gürültüsü gibi). */
function noisy(g: Float32Array, amount: number, seed: number): Float32Array {
  const r = rng(seed);
  return g.map((v) => Math.min(255, Math.max(0, v + (r() * 2 - 1) * amount)));
}

/** Gradyan üzerinde, verilen konumda küçük parlak bir kare (hareket eden küçük nesne). */
function withSquare(x: number, w = 320, h = 180): Float32Array {
  const g = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) g[y * w + xx] = 60 + (xx / w) * 80;
  for (let y = 70; y < 110; y++) for (let xx = x; xx < x + 40; xx++) g[y * w + xx] = 250;
  return g;
}

describe('signature ve sigDistance', () => {
  it('32×18 boyutunda imza üretir', () => {
    expect(signature(gradient(), W, H)).toHaveLength(SIG_W * SIG_H);
  });
  it('aynı görüntüde fark sıfırdır', () => {
    expect(sigDistance(signature(gradient(), W, H), signature(gradient(), W, H))).toBe(0);
  });
  it('kamera gürültüsü olan durağan sahne benzer sayılır', () => {
    const base = withSquare(100);
    const d = sigDistance(signature(noisy(base, 12, 1), 320, 180), signature(noisy(base, 12, 2), 320, 180));
    expect(d).toBeLessThan(SIMILAR_DIFF);
  });
  it('küçük bir nesne hareket edince benzer sayılmaz', () => {
    const d = sigDistance(signature(withSquare(60), 320, 180), signature(withSquare(160), 320, 180));
    expect(d).toBeGreaterThan(SIMILAR_DIFF);
  });
  it('tamamen farklı görüntülerde fark büyüktür', () => {
    expect(sigDistance(signature(gradient(), W, H), signature(gradient(W, H, true), W, H))).toBeGreaterThan(50);
  });
});

describe('measure', () => {
  it('RGBA girdiden netlik ve parmak izi üretir', () => {
    const gray = checker();
    const rgba = new Uint8ClampedArray(W * H * 4);
    gray.forEach((v, i) => rgba.set([v, v, v, 255], i * 4));
    const m = measure(rgba, W, H);
    expect(m.sharpness).toBeGreaterThan(0);
    expect(m.sig).toHaveLength(SIG_W * SIG_H);
  });
});

describe('findBlurry', () => {
  const f = (id: string, sharpness: number) => ({ id, sharpness, sig: new Uint8Array(4) });
  it('videonun ortancasına göre belirgin biçimde düşük olanları bulur', () => {
    const out = findBlurry([f('a', 100), f('b', 110), f('c', 20), f('d', 95), f('e', 30)]);
    expect([...out].sort()).toEqual(['c', 'e']);
  });
  it('hepsi aynı derecede yumuşaksa hiçbirini bulanık saymaz', () => {
    expect(findBlurry([f('a', 5), f('b', 5.5), f('c', 4.8)]).size).toBe(0);
  });
  it('3 kareden azında karar vermez', () => {
    expect(findBlurry([f('a', 100), f('b', 1)]).size).toBe(0);
  });
});

describe('findSimilar', () => {
  const sig = (v: number) => new Uint8Array(16).fill(v);
  const f = (id: string, s: Uint8Array) => ({ id, sharpness: 1, sig: s });
  it('bir önceki tutulan kareye çok benzeyenleri bulur', () => {
    const out = findSimilar([f('1', sig(100)), f('2', sig(100)), f('3', sig(100)), f('4', sig(140)), f('5', sig(140))]);
    expect([...out]).toEqual(['2', '3', '5']);
  });
  it('yavaşça değişen sahnede karşılaştırmayı tutulan kareye göre yapar', () => {
    // Her kare bir öncekinden 3 pikselde +2 farklı: ardışık fark 0,375 (eşiğin altında).
    // Tutulan ilk kareye göre fark birikir: 0,375 → 0,75 → 1,125. Üçüncü kare yeniden tutulur.
    const frames = [0, 1, 2, 3].map((k) => {
      const s = sig(100);
      for (let i = 0; i < k * 3; i++) s[i] = 102;
      return f(String(k), s);
    });
    expect([...findSimilar(frames)]).toEqual(['1', '2']);
  });
  it('hiç benzer kare yoksa boş döner', () => {
    expect(findSimilar([f('a', sig(10)), f('b', sig(50)), f('c', sig(90))]).size).toBe(0);
  });
});

describe('gerçekçi senaryo', () => {
  it('kaydırılmış aynı desen benzer, bulanık hali bulanık sayılır', () => {
    const frames = [0, 1, 2, 3].map((s) => checker(W, H, 8, s * 16));
    const soft = blur(frames[0], W, H, 2);
    const items = [...frames, soft].map((g, i) => ({ id: String(i), sharpness: laplacianVariance(g, W, H), sig: signature(g, W, H) }));
    expect([...findBlurry(items)]).toEqual(['4']);
  });
});
