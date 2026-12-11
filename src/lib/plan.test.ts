import { describe, expect, it } from 'vitest';
import { buildPlan } from './plan';
import type { RangeRow, Settings } from './types';

function settings(patch: Partial<Settings> = {}): Settings {
  return { spacing: 'interval', interval: '1', count: '10', mode: 'all', ranges: [], format: 'png', engine: 'auto', ...patch };
}
function row(start: string, end: string, extra: Partial<RangeRow> = {}): RangeRow {
  return { id: `${start}-${end}`, start, end, interval: '', count: '', ...extra };
}

describe('buildPlan: saniye aralığı', () => {
  it('videonun tamamında her N saniyede bir kare alır, sondaki boş anı atlar', () => {
    expect(buildPlan(settings({ interval: '1' }), 5).times).toEqual([0, 1, 2, 3, 4]);
    expect(buildPlan(settings({ interval: '2' }), 5).times).toEqual([0, 2, 4]);
  });
  it('kesirli aralıkları milisaniyeye yuvarlar', () => {
    expect(buildPlan(settings({ interval: '0,25' }), 1).times).toEqual([0, 0.25, 0.5, 0.75]);
    expect(buildPlan(settings({ interval: '0.1' }), 0.35).times).toEqual([0, 0.1, 0.2, 0.3]);
  });
  it('geçersiz aralıkta kare üretmez ve bunu bildirir', () => {
    const p = buildPlan(settings({ interval: 'abc' }), 10);
    expect(p.times).toEqual([]);
    expect(p.intervalOk).toBe(false);
  });
});

describe('buildPlan: aralıklar', () => {
  it('her aralığın kendi sıklığını kullanır, çakışan zamanları tekrarlamaz', () => {
    const p = buildPlan(
      settings({ mode: 'ranges', interval: '1', ranges: [row('0', '2'), row('1', '1.5', { interval: '0.5' })] }),
      10,
    );
    expect(p.times).toEqual([0, 1, 1.5, 2]);
    expect(p.rows.map((r) => r.count)).toEqual([3, 2]);
  });
  it('hatalı satırları açıklayıcı bir hatayla işaretler', () => {
    const p = buildPlan(
      settings({ mode: 'ranges', ranges: [row('x', '2'), row('0', 'y'), row('5', '2'), row('20', '30')] }),
      10,
    );
    expect(p.rows.map((r) => r.error)).toEqual(['range.badStart', 'range.badEnd', 'range.endBeforeStart', 'range.startOutside']);
    expect(p.times).toEqual([]);
  });
  it('video sonunu aşan aralığı videonun sonunda keser', () => {
    expect(buildPlan(settings({ mode: 'ranges', ranges: [row('8', '20')] }), 10).times).toEqual([8, 9]);
  });
});

describe('buildPlan: toplam kare sayısı', () => {
  it('videonun tamamına tam olarak N kareyi eşit aralıklarla dağıtır', () => {
    const p = buildPlan(settings({ spacing: 'count', count: '4' }), 10);
    expect(p.times).toEqual([0, 2.5, 5, 7.5]);
  });
  it('kareler milisaniye düzeyinde tam eşit aralıklıdır', () => {
    const p = buildPlan(settings({ spacing: 'count', count: '7' }), 10);
    expect(p.times).toHaveLength(7);
    const steps = p.times.slice(1).map((t, i) => Math.round((t - p.times[i]) * 1000));
    expect(new Set(steps).size).toBe(1);
    expect(p.times[6]).toBeLessThan(10);
  });
  it('1 kare istendiğinde başlangıcı verir', () => {
    expect(buildPlan(settings({ spacing: 'count', count: '1' }), 10).times).toEqual([0]);
  });
  it('aralık başına sayı kullanır, boşsa genel sayıyı', () => {
    const p = buildPlan(
      settings({ spacing: 'count', count: '2', mode: 'ranges', ranges: [row('0', '4'), row('6', '9', { count: '3' })] }),
      10,
    );
    expect(p.times).toEqual([0, 2, 6, 7, 8]);
    expect(p.rows.map((r) => r.count)).toEqual([2, 3]);
  });
  it('geçersiz sayıyı bildirir', () => {
    const all = buildPlan(settings({ spacing: 'count', count: '0' }), 10);
    expect(all.intervalOk).toBe(false);
    expect(all.times).toEqual([]);
    const ranges = buildPlan(settings({ spacing: 'count', mode: 'ranges', ranges: [row('0', '4', { count: 'x' })] }), 10);
    expect(ranges.rows[0].error).toBe('range.badCount');
  });
  it('saniye aralığı modundaki ayarları yoksayar (ve tersi)', () => {
    expect(buildPlan(settings({ spacing: 'count', count: '2', interval: 'bozuk' }), 10).intervalOk).toBe(true);
    expect(buildPlan(settings({ spacing: 'interval', count: 'bozuk', interval: '5' }), 10).times).toEqual([0, 5]);
  });
});
