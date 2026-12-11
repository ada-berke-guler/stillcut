export type Format = 'png' | 'jpeg';
export type EngineChoice = 'auto' | 'native' | 'ffmpeg';
export type Engine = 'native' | 'ffmpeg';

export interface RangeRow {
  id: string;
  start: string;
  end: string;
  /** Boşsa genel aralık kullanılır. */
  interval: string;
  /** "Kare sayısı" modunda bu aralıktan alınacak kare sayısı. Boşsa genel değer. */
  count: string;
}

/** Karelerin nasıl aralıklanacağı: her N saniyede bir ya da toplam N kare. */
export type Spacing = 'interval' | 'count';

export interface Settings {
  spacing: Spacing;
  interval: string;
  count: string;
  mode: 'all' | 'ranges';
  ranges: RangeRow[];
  format: Format;
  engine: EngineChoice;
}

export interface Frame {
  id: string;
  /** 1'den başlayan kare numarası (dosya adındaki sayı). */
  index: number;
  time: number;
  fileName: string;
  storeKey: string;
  thumbUrl: string;
  size: number;
  width: number;
  height: number;
  selected: boolean;
  /** Netlik ölçüsü (Laplace varyansı). Bulanık kareleri ayıklamak için. */
  sharpness: number;
  /** 32×18 gri imza. Benzer kareleri ayıklamak için. */
  sig: Uint8Array;
}

export interface Cull {
  blurry: boolean;
  similar: boolean;
}

export interface Job {
  done: number;
  total: number;
  startedAt: number;
  message?: string;
}

export interface VideoItem {
  id: string;
  file: File;
  /** Klasör adı, ör. "tatil_fotograflar". */
  folder: string;
  /** Oynatılamayan videolar için önizleme görseli. */
  poster: string | null;
  /** Tarayıcıda oynatılabiliyorsa önizleme için object URL. */
  url: string | null;
  status: 'loading' | 'ready' | 'error';
  statusText?: string;
  duration: number;
  width: number;
  height: number;
  /** Saniyedeki kare sayısı (önizlemede kare kare ilerlemek için). */
  fps: number;
  /** Tarayıcının WebCodecs çözücüsü bu videoyu çözebiliyor mu? */
  nativeOk: boolean;
  settings: Settings;
  /** Galerideki ayıklama seçenekleri: bulanık ve benzer kareleri gizle. */
  cull: Cull;
  frames: Frame[];
  job: Job | null;
  lastError?: string;
}

export interface ExtractedFrame {
  time: number;
  blob: Blob;
  thumb: Blob;
  width: number;
  height: number;
  sharpness: number;
  sig: Uint8Array;
}

export type FrameSink = (frame: ExtractedFrame, position: number) => Promise<void>;

export const MIME: Record<Format, string> = { png: 'image/png', jpeg: 'image/jpeg' };
export const EXT: Record<Format, string> = { png: 'png', jpeg: 'jpg' };
