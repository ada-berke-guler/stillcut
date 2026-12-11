import { parseCount, parseInterval, parseTime } from './time';
import type { RangeRow, Settings } from './types';

export interface RangeCheck {
  id: string;
  ok: boolean;
  error?: string;
  count: number;
}

export interface Plan {
  times: number[];
  rows: RangeCheck[];
  /** Genel sıklık değeri (saniye aralığı ya da kare sayısı) geçerli mi? */
  intervalOk: boolean;
}

/** Sona tam denk gelen kareyi atla: videonun bittiği an görüntü yoktur. */
const END_EPS = 0.001;

/** start'tan itibaren step aralıklarla, last'ı geçmeyen zamanlar (ms'ye yuvarlı). */
function stepTimes(start: number, end: number, step: number, duration: number, max = Infinity): number[] {
  const out: number[] = [];
  const last = Math.min(end, duration - END_EPS);
  for (let k = 0; k < max; k++) {
    const t = start + k * step;
    if (t > last + 1e-9) break;
    out.push(Math.round(t * 1000) / 1000);
  }
  return out;
}

/**
 * [start, end) içinden eşit aralıklı n kare. Adım milisaniyeye aşağı yuvarlanır: böylece
 * kareler tam olarak eşit aralıklı olur (FFmpeg motoru bunları tek seferde çıkarabilir)
 * ve son kare aralığın içinde kalır.
 */
function countTimes(start: number, end: number, n: number, duration: number): number[] {
  const len = Math.min(end, duration) - start;
  if (n === 1 || len <= 0) return stepTimes(start, start, 1, duration);
  const step = Math.max(0.001, Math.floor((len * 1000) / n) / 1000);
  return stepTimes(start, end, step, duration, n);
}

/** Ayarlardan çekilecek zaman damgalarını (sıralı, tekrarsız) hesaplar. */
export function buildPlan(settings: Settings, duration: number): Plan {
  const byCount = settings.spacing === 'count';
  const globalStep = byCount ? null : parseInterval(settings.interval);
  const globalCount = byCount ? parseCount(settings.count) : null;
  const all = new Set<number>();
  const rows: RangeCheck[] = [];

  if (settings.mode === 'all') {
    if (globalStep) stepTimes(0, duration, globalStep, duration).forEach((t) => all.add(t));
    if (globalCount) countTimes(0, duration, globalCount, duration).forEach((t) => all.add(t));
  } else {
    for (const r of settings.ranges) rows.push(checkRow(r, byCount, globalStep, globalCount, duration, all));
  }
  return {
    times: [...all].sort((a, b) => a - b),
    rows,
    intervalOk: byCount ? globalCount !== null : globalStep !== null,
  };
}

function checkRow(
  r: RangeRow,
  byCount: boolean,
  globalStep: number | null,
  globalCount: number | null,
  duration: number,
  all: Set<number>,
): RangeCheck {
  const start = parseTime(r.start);
  const end = parseTime(r.end);
  const own = byCount ? r.count : r.interval;
  const value = own.trim() ? (byCount ? parseCount(own) : parseInterval(own)) : byCount ? globalCount : globalStep;
  const fail = (error: string): RangeCheck => ({ id: r.id, ok: false, error, count: 0 });
  if (start === null) return fail('range.badStart');
  if (end === null) return fail('range.badEnd');
  if (value === null) return fail(byCount ? 'range.badCount' : 'range.badInterval');
  if (end < start) return fail('range.endBeforeStart');
  if (start >= duration) return fail('range.startOutside');
  const ts = byCount ? countTimes(start, end, value, duration) : stepTimes(start, Math.min(end, duration), value, duration);
  ts.forEach((t) => all.add(t));
  return { id: r.id, ok: true, count: ts.length };
}

/** Bu sayının üstündeki işler için kullanıcıdan onay istenir. */
export const LARGE_JOB = 2000;
