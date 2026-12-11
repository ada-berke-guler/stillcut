import { encodeCanvas, makeCanvas } from './canvas';
import { formatTime } from './time';

/**
 * Kontak baskı: seçilen kareleri, uygulamadaki gibi film şeritleri üzerinde,
 * her karenin altında numarası ve zamanıyla tek bir görselde birleştirir.
 * Çok kare varsa birden çok sayfaya bölünür (tarayıcıların tuval boyutu sınırlıdır).
 */

export interface SheetLayout {
  cols: number;
  cellW: number;
  imgH: number;
  /** Bir film şeridinin (bir satırın) toplam yüksekliği. */
  stripH: number;
  rowsPerPage: number;
  pages: number;
  width: number;
  header: number;
}

/** Sayfa yüksekliği sınırı: tarayıcıların tuval sınırının (16384 px) epey altında. */
export const MAX_PAGE_H = 9000;
const CELL_W = 480;
const GAP = 20;
const PAD_X = 24;
const STRIP_TOP = 40;
const EDGE_H = 36;
const STRIP_BOTTOM = 28;
const ROW_GAP = 24;
const MARGIN = 40;
const HEADER = 96;

export function layoutSheet(n: number, aspect: number): SheetLayout {
  const maxCols = aspect >= 1 ? 5 : 8;
  const cols = Math.max(1, Math.min(n, maxCols));
  const imgH = Math.round(CELL_W / (aspect > 0 ? aspect : 16 / 9));
  const stripH = STRIP_TOP + imgH + EDGE_H + STRIP_BOTTOM;
  const width = MARGIN * 2 + PAD_X * 2 + cols * CELL_W + (cols - 1) * GAP;
  const rowsTotal = Math.ceil(n / cols);
  const rowsFit = Math.max(1, Math.floor((MAX_PAGE_H - HEADER - MARGIN + ROW_GAP) / (stripH + ROW_GAP)));
  const rowsPerPage = Math.min(rowsTotal, rowsFit);
  return {
    cols,
    cellW: CELL_W,
    imgH,
    stripH,
    rowsPerPage,
    pages: Math.max(1, Math.ceil(rowsTotal / rowsPerPage)),
    width,
    header: HEADER,
  };
}

export function pageHeight(l: SheetLayout, rows: number): number {
  return l.header + rows * l.stripH + (rows - 1) * ROW_GAP + MARGIN;
}

export interface SheetFrame {
  index: number;
  time: number;
  getBlob: () => Promise<Blob>;
}

export interface SheetMeta {
  title: string;
  subtitle: string;
  aspect: number;
}

const C = {
  paper: '#f7f7f4',
  ink: '#111111',
  muted: '#5d605c',
  film: '#111111',
  amber: '#e8a13a',
};

function sprockets(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  ctx.fillStyle = C.paper;
  ctx.globalAlpha = 0.92;
  for (let sx = x; sx + 18 <= x + w; sx += 44) ctx.fillRect(sx, y, 18, 12);
  ctx.globalAlpha = 1;
}

/** Kontak baskı sayfalarını JPEG olarak üretir. */
export async function renderContactSheets(
  frames: SheetFrame[],
  meta: SheetMeta,
  onProgress: (done: number, total: number) => void,
): Promise<Blob[]> {
  const l = layoutSheet(frames.length, meta.aspect);
  await Promise.all([
    document.fonts?.load('700 30px Archivo'),
    document.fonts?.load('400 18px Archivo'),
    document.fonts?.load('600 22px "Archivo Narrow"'),
  ]).catch(() => {});

  const perPage = l.rowsPerPage * l.cols;
  const out: Blob[] = [];
  let done = 0;
  for (let p = 0; p < l.pages; p++) {
    const pageFrames = frames.slice(p * perPage, (p + 1) * perPage);
    const rows = Math.ceil(pageFrames.length / l.cols);
    const canvas = makeCanvas(l.width, pageHeight(l, rows));
    const ctx = canvas.getContext('2d', { alpha: false }) as CanvasRenderingContext2D | null;
    if (!ctx) throw new Error('err.canvas');
    ctx.imageSmoothingQuality = 'high';

    ctx.fillStyle = C.paper;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = C.ink;
    ctx.font = '700 30px Archivo, sans-serif';
    ctx.fillText(meta.title, MARGIN, 52);
    ctx.fillStyle = C.muted;
    ctx.font = '400 18px Archivo, sans-serif';
    const pageNote = l.pages > 1 ? ` · ${p + 1}/${l.pages}` : '';
    ctx.fillText(meta.subtitle + pageNote, MARGIN, 80);

    const stripW = l.width - MARGIN * 2;
    for (let r = 0; r < rows; r++) {
      const y = l.header + r * (l.stripH + ROW_GAP);
      ctx.fillStyle = C.film;
      ctx.fillRect(MARGIN, y, stripW, l.stripH);
      sprockets(ctx, MARGIN + PAD_X, y + 14, stripW - PAD_X * 2);
      sprockets(ctx, MARGIN + PAD_X, y + l.stripH - 10 - 12, stripW - PAD_X * 2);

      for (let c = 0; c < l.cols; c++) {
        const f = pageFrames[r * l.cols + c];
        const x = MARGIN + PAD_X + c * (l.cellW + GAP);
        const iy = y + STRIP_TOP;
        if (!f) {
          ctx.fillStyle = '#1c1c1c';
          ctx.fillRect(x, iy, l.cellW, l.imgH);
          continue;
        }
        const bmp = await createImageBitmap(await f.getBlob(), { resizeWidth: l.cellW, resizeQuality: 'high' });
        try {
          // Kareyi hücreye sığdır (oran farklıysa ortala).
          const s = Math.min(l.cellW / bmp.width, l.imgH / bmp.height);
          const w = bmp.width * s;
          const h = bmp.height * s;
          ctx.fillStyle = '#000';
          ctx.fillRect(x, iy, l.cellW, l.imgH);
          ctx.drawImage(bmp, x + (l.cellW - w) / 2, iy + (l.imgH - h) / 2, w, h);
        } finally {
          bmp.close();
        }
        ctx.fillStyle = C.amber;
        ctx.font = '600 22px "Archivo Narrow", "Arial Narrow", sans-serif';
        const ty = iy + l.imgH + 27;
        ctx.textAlign = 'left';
        ctx.fillText(String(f.index), x, ty);
        ctx.textAlign = 'right';
        ctx.fillText(formatTime(f.time), x + l.cellW, ty);
        ctx.textAlign = 'left';
        onProgress(++done, frames.length);
      }
    }
    out.push(await encodeCanvas(canvas, 'jpeg', 0.9));
  }
  return out;
}
