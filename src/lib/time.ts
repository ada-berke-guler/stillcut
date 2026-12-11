/** "83.5", "1:23.5", "1:02:03", "0,5" gibi girdileri saniyeye çevirir. Geçersizse null. */
export function parseTime(input: string): number | null {
  const s = input.trim().replace(',', '.');
  if (!s) return null;
  const parts = s.split(':');
  if (parts.length > 3) return null;
  let total = 0;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    const isLast = i === parts.length - 1;
    if (!(isLast ? /^\d+(\.\d+)?$/ : /^\d+$/).test(p)) return null;
    total = total * 60 + Number(p);
  }
  return total;
}

/** Pozitif bir sayı (saniye cinsinden aralık) ayrıştırır. */
export function parseInterval(input: string): number | null {
  const s = input.trim().replace(',', '.');
  if (!/^\d*\.?\d+$/.test(s)) return null;
  const n = Number(s);
  return n > 0 ? n : null;
}

/** En büyük kare sayısı: bunun üstü yazım hatası sayılır. */
export const MAX_COUNT = 100_000;

/** Pozitif tam sayı (kare sayısı) ayrıştırır. Boşluk ve binlik ayırıcıları yoksayar. */
export function parseCount(input: string): number | null {
  const s = input.trim().replace(/[\s.,]/g, '');
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  return n >= 1 && n <= MAX_COUNT ? n : null;
}

/** Saniyeyi "1:23.5" / "1:02:03" biçiminde yazar. */
export function formatTime(sec: number): string {
  const totalMs = Math.max(0, Math.round(sec * 1000));
  const ms = totalMs % 1000;
  const totalS = Math.floor(totalMs / 1000);
  const h = Math.floor(totalS / 3600);
  const m = Math.floor((totalS % 3600) / 60);
  const s = totalS % 60;
  const frac = ms ? '.' + String(ms).padStart(3, '0').replace(/0+$/, '') : '';
  const ss = String(s).padStart(2, '0') + frac;
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

export function formatBytes(n: number, lang: 'tr' | 'en' = 'tr'): string {
  const unitsTr = ['bayt', 'KB', 'MB', 'GB'];
  const unitsEn = ['bytes', 'KB', 'MB', 'GB'];
  const units = lang === 'tr' ? unitsTr : unitsEn;
  let v = n;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  const digits = i === 0 || v >= 10 ? 0 : 1;
  const str = new Intl.NumberFormat(lang === 'tr' ? 'tr-TR' : 'en-US', { maximumFractionDigits: digits }).format(v);
  return `${str} ${units[i]}`;
}

export function formatDuration(ms: number, lang: 'tr' | 'en' = 'tr'): string {
  const s = Math.round(ms / 1000);
  const [sec, min] = lang === 'tr' ? ['sn', 'dk'] : ['s', 'min'];
  if (s < 60) return `${s} ${sec}`;
  return `${Math.floor(s / 60)} ${min} ${s % 60} ${sec}`;
}
