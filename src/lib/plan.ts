import { parseInterval, parseTime } from './time';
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
  intervalOk: boolean;
}

/** Sona tam denk gelen kareyi atla: videonun bittiği an görüntü yoktur. */
const END_EPS = 0.001;

function rangeTimes(start: number, end: number, step: number, duration: number): number[] {
  const out: number[] = [];
  const last = Math.min(end, duration - END_EPS);
  for (let k = 0; ; k++) {
    const t = start + k * step;
    if (t > last + 1e-9) break;
    out.push(Math.round(t * 1000) / 1000);
  }
  return out;
}

/** Ayarlardan çekilecek zaman damgalarını (sıralı, tekrarsız) hesaplar. */
export function buildPlan(settings: Settings, duration: number): Plan {
  const globalStep = parseInterval(settings.interval);
  const all = new Set<number>();
  const rows: RangeCheck[] = [];

  if (settings.mode === 'all') {
    if (globalStep) rangeTimes(0, duration, globalStep, duration).forEach((t) => all.add(t));
  } else {
    for (const r of settings.ranges) rows.push(checkRow(r, globalStep, duration, all));
  }
  return {
    times: [...all].sort((a, b) => a - b),
    rows,
    intervalOk: globalStep !== null,
  };
}

function checkRow(r: RangeRow, globalStep: number | null, duration: number, all: Set<number>): RangeCheck {
  const start = parseTime(r.start);
  const end = parseTime(r.end);
  const step = r.interval.trim() ? parseInterval(r.interval) : globalStep;
  const fail = (error: string): RangeCheck => ({ id: r.id, ok: false, error, count: 0 });
  if (start === null) return fail('range.badStart');
  if (end === null) return fail('range.badEnd');
  if (step === null) return fail('range.badInterval');
  if (end < start) return fail('range.endBeforeStart');
  if (start >= duration) return fail('range.startOutside');
  const ts = rangeTimes(start, Math.min(end, duration), step, duration);
  ts.forEach((t) => all.add(t));
  return { id: r.id, ok: true, count: ts.length };
}

/** Bu sayının üstündeki işler için kullanıcıdan onay istenir. */
export const LARGE_JOB = 2000;
