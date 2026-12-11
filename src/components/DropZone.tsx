import { useRef } from 'react';
import { useI18n } from '../i18n';
import { IconPlus, IconShield } from './Icons';

const VIDEO_EXT = /\.(mp4|m4v|mov|webm|mkv|avi|wmv|flv|mpg|mpeg|ts|mts|m2ts|3gp|ogv|mxf|hevc|h264)$/i;
const ACCEPT = 'video/*,.mkv,.avi,.mov,.wmv,.flv,.ts,.mts,.m2ts,.mxf';

export function videoFilesFrom(list: FileList | File[] | null): File[] {
  return [...(list ?? [])].filter((f) => f.type.startsWith('video/') || VIDEO_EXT.test(f.name));
}

function useFilePicker(onFiles: (f: File[]) => void) {
  const input = useRef<HTMLInputElement>(null);
  const el = (
    <input
      ref={input}
      type="file"
      accept={ACCEPT}
      multiple
      hidden
      onChange={(e) => {
        const files = videoFilesFrom(e.target.files);
        if (files.length) onFiles(files);
        e.target.value = '';
      }}
    />
  );
  return { open: () => input.current?.click(), el };
}

export function AddVideoButton({ onFiles }: { onFiles: (f: File[]) => void }) {
  const { t } = useI18n();
  const picker = useFilePicker(onFiles);
  return (
    <>
      {picker.el}
      <button className="tab-add" onClick={picker.open}>
        <IconPlus size={14} /> {t('tabs.add')}
      </button>
    </>
  );
}

/** Videosuz açılış: boş bir kontakt baskı şeridi ve bırakma alanı. Bırakma işini App üstlenir. */
export default function DropZone({ onFiles }: { onFiles: (f: File[]) => void }) {
  const { t } = useI18n();
  const picker = useFilePicker(onFiles);
  return (
    <section className="empty">
      {picker.el}
      <p className="empty-tagline">{t('app.tagline')}</p>
      <button className="empty-sheet" onClick={picker.open} aria-label={`${t('drop.title')}, ${t('drop.pick')}`}>
        <span className="strip strip-blank" aria-hidden="true">
          {Array.from({ length: 5 }, (_, i) => (
            <span key={i} className="blank-frame">
              <span className="edge num">{i + 1}</span>
            </span>
          ))}
        </span>
        <span className="empty-title">{t('drop.title')}</span>
        <span className="empty-sub">
          {t('drop.or')} <span className="empty-link">{t('drop.pick')}</span>
        </span>
      </button>
      <p className="empty-formats">{t('drop.formats')}</p>
      <p className="empty-private">
        <IconShield size={16} /> {t('drop.private')}
      </p>
    </section>
  );
}
