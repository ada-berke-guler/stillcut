import { describe, expect, it } from 'vitest';
import { layoutSheet, MAX_PAGE_H, pageHeight } from './contactSheet';

describe('layoutSheet', () => {
  it('az karede sütun sayısı kare sayısı kadardır', () => {
    expect(layoutSheet(3, 16 / 9).cols).toBe(3);
    expect(layoutSheet(1, 16 / 9).cols).toBe(1);
  });
  it('yatay videoda en fazla 5, dikey videoda en fazla 8 sütun kullanır', () => {
    expect(layoutSheet(40, 16 / 9).cols).toBe(5);
    expect(layoutSheet(40, 9 / 16).cols).toBe(8);
  });
  it('kare yüksekliği videonun en-boy oranını korur', () => {
    const l = layoutSheet(10, 16 / 9);
    expect(l.imgH).toBe(270);
    expect(layoutSheet(10, 1).imgH).toBe(l.cellW);
  });
  it('çok karede sayfalara böler ve hiçbir sayfa sınırı aşmaz', () => {
    const l = layoutSheet(2000, 16 / 9);
    expect(l.pages).toBeGreaterThan(1);
    expect(pageHeight(l, l.rowsPerPage)).toBeLessThanOrEqual(MAX_PAGE_H);
    expect(l.pages * l.rowsPerPage * l.cols).toBeGreaterThanOrEqual(2000);
    expect((l.pages - 1) * l.rowsPerPage * l.cols).toBeLessThan(2000);
  });
  it('tek sayfaya sığanı bölmez', () => {
    expect(layoutSheet(12, 16 / 9).pages).toBe(1);
  });
  it('dikey ve çok uzun karelerde de en az bir satır sığdırır', () => {
    const l = layoutSheet(5, 1 / 20);
    expect(l.rowsPerPage).toBeGreaterThanOrEqual(1);
  });
});
