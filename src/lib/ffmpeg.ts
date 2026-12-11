import type { FFmpeg } from '@ffmpeg/ffmpeg';
import coreURL from '@ffmpeg/core?url';
import wasmURL from '@ffmpeg/core/wasm?url';
import { makeThumb } from './canvas';
import { EXT, MIME, type FrameSink, type Format } from './types';

/**
 * Yedek motor: FFmpeg'in WebAssembly sürümü. Tarayıcının açamadığı formatlar
 * (MKV, AVI, ProRes, bazı HEVC dosyaları...) için kullanılır. Yine tamamen cihazda çalışır.
 * Çekirdek (~30 MB) uygulamayla aynı sunucudan, yalnızca gerektiğinde bir kez indirilir.
 */
let instance: Promise<FFmpeg> | null = null;

export function loadFFmpeg(): Promise<FFmpeg> {
  if (!instance) {
    instance = (async () => {
      const { FFmpeg } = await import('@ffmpeg/ffmpeg');
      const ff = new FFmpeg();
      await ff.load({ coreURL, wasmURL });
      return ff;
    })().catch((e) => {
      instance = null;
      throw e;
    });
  }
  return instance;
}

function resetFFmpeg(ff: FFmpeg) {
  try {
    ff.terminate();
  } catch {
    /* yoksay */
  }
  instance = null;
}

// FFmpeg örneği aynı anda tek iş yapabilir.
let lock: Promise<unknown> = Promise.resolve();
function exclusive<T>(fn: () => Promise<T>): Promise<T> {
  const run = lock.then(fn, fn);
  lock = run.catch(() => {});
  return run;
}

async function withInput<T>(ff: FFmpeg, file: File, fn: (path: string) => Promise<T>): Promise<T> {
  const dir = '/in';
  await ff.createDir(dir).catch(() => {});
  // WORKERFS dosyayı kopyalamadan okur: büyük videolar belleğe sığmak zorunda değil.
  await ff.mount('WORKERFS' as Parameters<FFmpeg['mount']>[0], { files: [file] }, dir);
  try {
    return await fn(`${dir}/${file.name}`);
  } finally {
    await ff.unmount(dir).catch(() => {});
  }
}

export interface FFInfo {
  duration: number;
  width: number;
  height: number;
  /** YUV→RGB dönüşümünde kullanılacak renk matrisi (swscale adı). */
  matrix: string;
  /** Kapsayıcının başlangıç zamanı (ör. MPEG-TS'de genelde 0 değildir). */
  start: number;
  fps: number;
}

const MATRIX: Record<string, string> = {
  bt709: 'bt709',
  bt470bg: 'bt601',
  smpte170m: 'bt601',
  bt2020nc: 'bt2020',
  bt2020c: 'bt2020',
  smpte240m: 'smpte240m',
  fcc: 'fcc',
};

async function readInfo(ff: FFmpeg, input: string): Promise<FFInfo> {
  const lines: string[] = [];
  const onLog = ({ message }: { message: string }) => lines.push(message);
  ff.on('log', onLog);
  try {
    // Not: -loglevel önceki çağrılardan kalıcı olarak devralınır, burada açıkça ayarla.
    await ff.exec(['-hide_banner', '-loglevel', 'info', '-i', input]);
  } finally {
    ff.off('log', onLog);
  }
  const log = lines.join('\n');
  const d = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(log);
  const stream = /Stream[^\n]*Video:[^\n]*/.exec(log)?.[0] ?? '';
  const v = /\b(\d{2,5})x(\d{2,5})\b/.exec(stream);
  if (!d || !v) throw new Error('err.noVideo');
  let width = Number(v[1]);
  let height = Number(v[2]);
  const rot = /rotation of (-?\d+(?:\.\d+)?)/.exec(log);
  if (rot && Math.abs(Number(rot[1])) % 180 === 90) [width, height] = [height, width];
  // Etiketsiz videolarda tarayıcılarla aynı kural: HD ve üstü BT.709, altı BT.601.
  const tag = /\b(bt709|bt470bg|smpte170m|bt2020nc|bt2020c|smpte240m|fcc)\b/.exec(stream)?.[1];
  const matrix = tag ? MATRIX[tag] : Math.min(width, height) >= 720 ? 'bt709' : 'bt601';
  const start = Number(/Duration:[^\n]*start:\s*(-?\d+(?:\.\d+)?)/.exec(log)?.[1] ?? 0);
  const fps = Number(/(\d+(?:\.\d+)?) fps/.exec(stream)?.[1] ?? 0) || 30;
  return { duration: Number(d[1]) * 3600 + Number(d[2]) * 60 + Number(d[3]), width, height, matrix, start, fps };
}

export function probeFFmpeg(file: File): Promise<FFInfo> {
  return exclusive(async () => {
    const ff = await loadFFmpeg();
    return withInput(ff, file, (p) => readInfo(ff, p));
  });
}

/**
 * Renk dönüşümünü açıkça ve en hassas ayarlarla yap. (FFmpeg'in varsayılanı etiketsiz
 * HD videolarda BT.601 kullanır ve renkler hafifçe kayar.) JPEG için tam çözünürlüklü
 * renk (4:4:4) ve JPEG standardının beklediği BT.601 tam aralık kullanılır.
 */
function colorFilter(matrix: string, format: Format): string {
  const flags = 'flags=accurate_rnd+full_chroma_int+full_chroma_inp';
  return format === 'png'
    ? `scale=in_color_matrix=${matrix}:${flags},format=rgb24`
    : `scale=in_color_matrix=${matrix}:out_color_matrix=bt601:out_range=pc:${flags},format=yuvj444p`;
}

/** Eşit aralıklı ardışık zaman damgalarını en fazla `max` karelik parçalara böler. */
function chunk(times: number[], max: number): { start: number; step: number; idx: number[] }[] {
  const out: { start: number; step: number; idx: number[] }[] = [];
  let cur: { start: number; step: number; idx: number[] } | null = null;
  times.forEach((t, i) => {
    if (cur && cur.idx.length < max) {
      const prev = times[cur.idx[cur.idx.length - 1]];
      const step = Math.round((t - prev) * 1000);
      if (cur.idx.length === 1) cur.step = step;
      if (step === cur.step && step > 0) {
        cur.idx.push(i);
        return;
      }
    }
    cur = { start: t, step: 0, idx: [i] };
    out.push(cur);
  });
  return out;
}

const CHUNK = 12;

export function extractFFmpeg(
  file: File,
  times: number[],
  format: Format,
  sink: FrameSink,
  signal: AbortSignal,
): Promise<void> {
  return exclusive(async () => {
    const ff = await loadFFmpeg();
    const onAbort = () => resetFFmpeg(ff);
    signal.addEventListener('abort', onAbort);
    try {
      await withInput(ff, file, async (input) => {
        const { matrix, start } = await readInfo(ff, input);
        const color = colorFilter(matrix, format);
        await ff.createDir('/out').catch(() => {});
        for (const c of chunk(times, CHUNK)) {
          if (signal.aborted) return;
          const n = c.idx.length;
          // Tarayıcı motoruyla aynı anlam: her t anında *ekranda görünen* kare.
          // Biraz önceden başlanır, orijinal zaman damgaları korunur (-copyts) ve hassas bir
          // zaman tabanında t=0'a kaydırılır; fps(round=up) her an için t'den önceki son kareyi seçer.
          const preroll = Math.min(0.5, c.start);
          const args = ['-hide_banner', '-loglevel', 'error'];
          if (c.start - preroll > 0) args.push('-ss', (c.start - preroll).toFixed(6));
          args.push('-copyts', '-i', input, '-an', '-sn', '-dn', '-frames:v', String(n));
          const shift = (start + c.start).toFixed(6);
          args.push('-vf', `settb=AVTB,setpts=PTS-(${shift})/TB,fps=1000/${c.step || 1000}:round=up:start_time=0,${color}`);
          if (format === 'jpeg') args.push('-q:v', '1', '-qmin', '1');
          args.push('-start_number', '0', `/out/k_%04d.${EXT[format]}`);
          await ff.exec(args);
          for (let k = 0; k < n; k++) {
            const path = `/out/k_${String(k).padStart(4, '0')}.${EXT[format]}`;
            let data: Uint8Array;
            try {
              data = (await ff.readFile(path)) as Uint8Array;
            } catch {
              break; // video bu noktadan önce bitti
            }
            await ff.deleteFile(path).catch(() => {});
            const blob = new Blob([data as BlobPart], { type: MIME[format] });
            const bitmap = await createImageBitmap(blob);
            try {
              const th = await makeThumb(bitmap, bitmap.width, bitmap.height);
              const i = c.idx[k];
              await sink(
                { time: times[i], blob, thumb: th.blob, sharpness: th.sharpness, sig: th.sig, width: bitmap.width, height: bitmap.height },
                i,
              );
            } finally {
              bitmap.close();
            }
          }
        }
      });
    } catch (e) {
      if (signal.aborted) return;
      throw e;
    } finally {
      signal.removeEventListener('abort', onAbort);
    }
  });
}

/** Tarayıcıda oynatılamayan videolar için bir önizleme karesi. */
export function posterFFmpeg(file: File, at: number): Promise<Blob> {
  return exclusive(async () => {
    const ff = await loadFFmpeg();
    return withInput(ff, file, async (input) => {
      await ff.exec(['-hide_banner', '-loglevel', 'error', '-ss', at.toFixed(3), '-i', input, '-frames:v', '1', '-vf', 'scale=960:-2', '-q:v', '3', '/poster.jpg']);
      const data = (await ff.readFile('/poster.jpg')) as Uint8Array;
      await ff.deleteFile('/poster.jpg').catch(() => {});
      return new Blob([data as BlobPart], { type: 'image/jpeg' });
    });
  });
}
