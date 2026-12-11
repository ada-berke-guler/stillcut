import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import { formatBytes, formatTime } from '../lib/time';
import type { Frame } from '../lib/types';
import { GreaseLoop } from './GreaseLoop';
import { IconCheck, IconClose, IconDownload, IconLeft, IconRight, IconTrash } from './Icons';

interface Props {
  frames: Frame[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
  onToggle: (f: Frame) => void;
  onDownload: (f: Frame) => void;
  onDelete?: (f: Frame) => void;
  getBlob: (f: Frame) => Promise<Blob>;
}

/** Işıklı masadaki büyüteç: tam çözünürlüklü kare, altında kâğıt şerit. */
export default function Lightbox({ frames, index, onIndex, onClose, onToggle, onDownload, onDelete, getBlob }: Props) {
  const { t, lang } = useI18n();
  const f = frames[index];
  const [url, setUrl] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<Element | null>(null);

  useEffect(() => {
    returnFocus.current = document.activeElement;
    dialogRef.current?.focus();
    return () => (returnFocus.current as HTMLElement | null)?.focus?.();
  }, []);

  // Tam çözünürlüklü görüntüyü yükle; yüklenene kadar küçük önizleme gösterilir.
  useEffect(() => {
    let u: string | null = null;
    let live = true;
    setUrl(null);
    getBlob(f).then((b) => {
      if (!live) return;
      u = URL.createObjectURL(b);
      setUrl(u);
    });
    return () => {
      live = false;
      if (u) URL.revokeObjectURL(u);
    };
  }, [f, getBlob]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft' && index > 0) onIndex(index - 1);
      else if (e.key === 'ArrowRight' && index < frames.length - 1) onIndex(index + 1);
      else if (e.key === ' ' && (e.target === dialogRef.current || !(e.target instanceof HTMLButtonElement))) {
        e.preventDefault();
        onToggle(f);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, frames.length, f, onClose, onIndex, onToggle]);

  return (
    <div ref={dialogRef} tabIndex={-1} className="loupe" role="dialog" aria-modal="true" aria-label={f.fileName} onClick={onClose}>
      <div className="loupe-stage" onClick={(e) => e.stopPropagation()}>
        <div className="loupe-img">
          <img src={url ?? f.thumbUrl} alt={t('gal.frameAlt', { n: f.index, time: formatTime(f.time) })} />
          <div className="loupe-edge num" aria-hidden="true">
            <span className="loupe-num">
              {f.index}
              {f.selected && <GreaseLoop seed={f.index} />}
            </span>
            <span>{formatTime(f.time)}</span>
          </div>
        </div>
      </div>
      <div className="loupe-bar" onClick={(e) => e.stopPropagation()}>
        <button className="btn btn-icon" disabled={index === 0} onClick={() => onIndex(index - 1)} aria-label={t('lb.prev')} title={t('lb.prev')}>
          <IconLeft />
        </button>
        <button className="btn btn-icon" disabled={index === frames.length - 1} onClick={() => onIndex(index + 1)} aria-label={t('lb.next')} title={t('lb.next')}>
          <IconRight />
        </button>
        <div className="loupe-info">
          <strong>{f.fileName}</strong>
          <span className="num">
            {formatTime(f.time)} · {f.width}×{f.height} · {formatBytes(f.size, lang)}
          </span>
        </div>
        <button className={`btn ${f.selected ? 'btn-mark' : ''}`} aria-pressed={f.selected} onClick={() => onToggle(f)}>
          <IconCheck size={16} /> {f.selected ? t('lb.selected') : t('lb.select')}
        </button>
        <button className="btn" onClick={() => onDownload(f)}>
          <IconDownload size={16} /> {t('lb.download')}
        </button>
        {onDelete && (
          <button className="btn btn-danger" onClick={() => onDelete(f)}>
            <IconTrash size={16} /> {t('lb.delete')}
          </button>
        )}
        <button className="btn btn-icon" onClick={onClose} aria-label={t('lb.close')} title={t('lb.close')}>
          <IconClose />
        </button>
      </div>
    </div>
  );
}
