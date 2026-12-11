import { ALL_FORMATS, BlobSource, CanvasSink, Input, type InputVideoTrack } from 'mediabunny';
import { encodeCanvas, makeThumb } from './canvas';
import type { ExtractedFrame, FrameSink, Format } from './types';

/**
 * Ana motor: tarayıcının WebCodecs çözücüsü (donanım hızlandırmalı) + Mediabunny ile
 * dosya okuma. Her zaman damgası için tam olarak o anda ekranda görünen kare
 * (başlangıcı t'ye eşit veya t'den önce olan son kare) orijinal çözünürlükte alınır.
 * <video> öğesiyle konuma atlamaktan farklı olarak tahmin yoktur; kareler kesindir.
 */

export interface WCInfo {
  duration: number;
  width: number;
  height: number;
  fps: number;
}

interface Opened {
  input: Input;
  track: InputVideoTrack;
  /** Dosyanın ilk zaman damgası: kullanıcıya gösterilen 0 sn buna karşılık gelir. */
  offset: number;
  firstVideo: number;
}

async function open(file: File): Promise<Opened | null> {
  if (typeof VideoDecoder === 'undefined') return null;
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode())) {
      input.dispose();
      return null;
    }
    const firstVideo = await track.getFirstTimestamp();
    const offset = Math.min(await input.getFirstTimestamp(), firstVideo);
    return { input, track, offset, firstVideo };
  } catch {
    input.dispose();
    return null;
  }
}

/** Bu dosya WebCodecs ile çözülebiliyor mu? Çözülebiliyorsa süre ve boyutlar. */
export async function probeWebCodecs(file: File): Promise<WCInfo | null> {
  const o = await open(file);
  if (!o) return null;
  try {
    const end = await o.input.computeDuration();
    const width = o.track.displayWidth;
    const height = o.track.displayHeight;
    // Bir kareyi gerçekten çözebildiğimizden emin ol.
    const sink = new CanvasSink(o.track, { width: 64 });
    if (!(await sink.getCanvas(o.firstVideo))) return null;
    const stats = await o.track.computePacketStats(120).catch(() => null);
    const fps = stats && stats.averagePacketRate > 0 ? stats.averagePacketRate : 30;
    return { duration: end - o.offset, width, height, fps };
  } catch {
    return null;
  } finally {
    o.input.dispose();
  }
}

/** Oynatılamayan videolar için önizleme görseli. */
export async function posterWebCodecs(file: File, at: number): Promise<Blob | null> {
  const o = await open(file);
  if (!o) return null;
  try {
    const sink = new CanvasSink(o.track, { width: Math.min(960, o.track.displayWidth) });
    const w = await sink.getCanvas(Math.max(o.firstVideo, o.offset + at));
    return w ? encodeCanvas(w.canvas, 'jpeg', 0.85) : null;
  } finally {
    o.input.dispose();
  }
}

/** Aynı anda kodlanan kare sayısı: PNG kodlama, sonraki karelerin çözülmesiyle paralel ilerler. */
const IN_FLIGHT = 3;

export async function extractWebCodecs(
  file: File,
  times: number[],
  format: Format,
  sink: FrameSink,
  signal: AbortSignal,
): Promise<void> {
  const o = await open(file);
  if (!o) throw new Error('err.decode');
  try {
    // Havuz yok: her kare kendi tuvalinde, böylece kodlama sürerken üzerine yazılmaz.
    const canvases = new CanvasSink(o.track, { poolSize: 0 });
    const targets = times.map((t) => Math.max(o.firstVideo, o.offset + t));
    const queue: Promise<void>[] = [];
    let delivered = Promise.resolve();
    let i = 0;

    for await (const wrapped of canvases.canvasesAtTimestamps(targets)) {
      if (signal.aborted) break;
      const index = i++;
      if (!wrapped) continue;
      const c = wrapped.canvas;
      const encoded: Promise<ExtractedFrame> = Promise.all([encodeCanvas(c, format), makeThumb(c, c.width, c.height)]).then(
        ([blob, th]) => ({ time: times[index], blob, thumb: th.blob, sharpness: th.sharpness, sig: th.sig, width: c.width, height: c.height }),
      );
      // Sıra korunarak teslim et.
      delivered = delivered.then(() => encoded).then((f) => (signal.aborted ? undefined : sink(f, index)));
      queue.push(delivered);
      if (queue.length >= IN_FLIGHT) await queue.shift();
    }
    await delivered;
  } finally {
    o.input.dispose();
  }
}
