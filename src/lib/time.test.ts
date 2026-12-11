import { describe, expect, it } from 'vitest';
import { formatBytes, formatTime, parseCount, parseInterval, parseTime } from './time';

describe('parseTime', () => {
  it('saniye, dakika:saniye ve saat:dakika:saniye okur', () => {
    expect(parseTime('90')).toBe(90);
    expect(parseTime('1:30')).toBe(90);
    expect(parseTime('1:02:03')).toBe(3723);
    expect(parseTime('0:01.5')).toBe(1.5);
  });
  it('ondalık virgülü kabul eder', () => {
    expect(parseTime('1,25')).toBe(1.25);
  });
  it('geçersiz girdide null döner', () => {
    expect(parseTime('')).toBeNull();
    expect(parseTime('abc')).toBeNull();
    expect(parseTime('1:2:3:4')).toBeNull();
    expect(parseTime('1.5:30')).toBeNull();
  });
});

describe('parseInterval', () => {
  it('pozitif ondalık sayıları okur', () => {
    expect(parseInterval('0.5')).toBe(0.5);
    expect(parseInterval('0,25')).toBe(0.25);
    expect(parseInterval('.5')).toBe(0.5);
    expect(parseInterval('10')).toBe(10);
  });
  it('sıfır, negatif ve metni reddeder', () => {
    expect(parseInterval('0')).toBeNull();
    expect(parseInterval('-1')).toBeNull();
    expect(parseInterval('x')).toBeNull();
  });
});

describe('parseCount', () => {
  it('pozitif tam sayıları okur, binlik ayırıcıyı yoksayar', () => {
    expect(parseCount('50')).toBe(50);
    expect(parseCount(' 1.000 ')).toBe(1000);
    expect(parseCount('1,000')).toBe(1000);
  });
  it('sıfırı, metni ve çok büyük sayıları reddeder', () => {
    expect(parseCount('0')).toBeNull();
    expect(parseCount('abc')).toBeNull();
    expect(parseCount('')).toBeNull();
    expect(parseCount('1000001')).toBeNull();
  });
});

describe('formatTime', () => {
  it('dakika:saniye ve gerekirse saat yazar', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(90)).toBe('1:30');
    expect(formatTime(3723)).toBe('1:02:03');
  });
  it('milisaniyeyi gereksiz sıfırlar olmadan yazar', () => {
    expect(formatTime(1.5)).toBe('0:01.5');
    expect(formatTime(1.25)).toBe('0:01.25');
    expect(formatTime(1.001)).toBe('0:01.001');
  });
  it('parseTime ile gidiş-dönüş tutarlıdır', () => {
    for (const s of [0, 0.5, 59.999, 61.25, 3599.5, 7322.125]) expect(parseTime(formatTime(s))).toBe(s);
  });
});

describe('formatBytes', () => {
  it('birimleri dile göre yazar', () => {
    expect(formatBytes(0, 'tr')).toBe('0 bayt');
    expect(formatBytes(0, 'en')).toBe('0 bytes');
    expect(formatBytes(1536, 'en')).toBe('1.5 KB');
    expect(formatBytes(1536, 'tr')).toBe('1,5 KB');
    expect(formatBytes(5 * 1024 ** 3, 'en')).toBe('5.0 GB'.replace('.0', ''));
  });
});
