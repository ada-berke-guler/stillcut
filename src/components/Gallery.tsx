import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { errorText, useI18n } from '../i18n';
import { findBlurry, findSimilar } from '../lib/analysis';
import { canPickFolder, downloadBlob, downloadZip, saveToFolder, type SaveItem } from '../lib/download';
import type { FrameStore } from '../lib/store';
import { formatBytes, formatTime } from '../lib/time';
import type { Cull, Frame, VideoItem } from '../lib/types';
import { GreaseLoop } from './GreaseLoop';
import { IconDownload, IconExpand, IconFolder, IconSheet, IconTrash, IconZip } from './Icons';
import Lightbox from './Lightbox';

interface Props {
  video: VideoItem;
  store: FrameStore;
  onFrames: (fn: (f: Frame[]) => Frame[]) => void;
  onDropFrames: (f: Frame[]) => Promise<void>;
  onCull: (c: Cull) => void;
}

/** Bir şeritteki kare sayısı: alanın genişliğine göre (en dar kare ~200px). */
function usePerStrip(ref: React.RefObject<HTMLElement | null>) {
  const [n, setN] = useState(5);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const w = entry.contentRect.width - 24;
      setN(Math.max(2, Math.min(8, Math.floor((w + 10) / 200))));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return n;
}

type Status = { text: string; kind: 'progress' | 'ok' | 'error' } | null;

export default function Gallery({ video, store, onFrames, onDropFrames, onCull }: Props) {
  const { t, lang } = useI18n();
  const all = video.frames;
  const cull = video.cull;

  // Ayıklama: bulanık kareler videonun kendi ortancasına göre, benzerler bir önceki
  // tutulan kareye göre bulunur. Gizlenen kareler görünmez, seçilemez ve kaydedilmez.
  const blurry = useMemo(() => findBlurry(all), [all]);
  const similar = useMemo(() => findSimilar(cull.blurry ? all.filter((f) => !blurry.has(f.id)) : all), [all, blurry, cull.blurry]);
  const frames = useMemo(
    () => (cull.blurry || cull.similar ? all.filter((f) => !(cull.blurry && blurry.has(f.id)) && !(cull.similar && similar.has(f.id))) : all),
    [all, blurry, similar, cull.blurry, cull.similar],
  );
  const hiddenCount = all.length - frames.length;
  const visibleRef = useRef(frames);
  visibleRef.current = frames;

  const selected = frames.filter((f) => f.selected);
  const target = selected.length ? selected : frames;
  const [status, setStatus] = useState<Status>(null);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const lastClicked = useRef<number | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const perStrip = usePerStrip(sheetRef);
  const totalSize = all.reduce((a, f) => a + f.size, 0);

  // Shift ile aralık seçimi görünen kareler üzerinden yapılır (gizliler atlanır).
  const toggle = useCallback(
    (id: string, shift: boolean) => {
      const visible = visibleRef.current;
      const i = visible.findIndex((f) => f.id === id);
      if (i < 0) return;
      const on = !visible[i].selected;
      let ids = new Set([id]);
      if (shift && lastClicked.current !== null) {
        const [a, b] = [Math.min(lastClicked.current, i), Math.max(lastClicked.current, i)];
        ids = new Set(visible.slice(a, b + 1).map((f) => f.id));
      }
      lastClicked.current = i;
      onFrames((fs) => fs.map((f) => (ids.has(f.id) ? { ...f, selected: on } : f)));
    },
    [onFrames],
  );

  const getBlob = useCallback((f: Frame) => store.get(f.storeKey), [store]);
  const downloadOne = useCallback(async (f: Frame) => downloadBlob(await getBlob(f), f.fileName), [getBlob]);
  const openFrame = useCallback((i: number) => setOpen(i), []);

  const remove = useCallback(
    (ids: Set<string>) => {
      const gone = frames.filter((f) => ids.has(f.id));
      onFrames((fs) => fs.filter((f) => !ids.has(f.id)));
      onDropFrames(gone);
      setOpen(null);
    },
    [frames, onFrames, onDropFrames],
  );

  const run = async (kind: 'folder' | 'zip' | 'sheet') => {
    const items: SaveItem[] = target.map((f) => ({ name: f.fileName, size: f.size, getBlob: () => getBlob(f) }));
    const progressKey = { folder: 'gal.saving', zip: 'gal.zipping', sheet: 'gal.sheeting' }[kind];
    const progress = (d: number, total: number) => setStatus({ kind: 'progress', text: t(progressKey, { d, t: total }) });
    setSaving(true);
    progress(0, items.length);
    try {
      if (kind === 'sheet') {
        const { renderContactSheets } = await import('../lib/contactSheet');
        const pages = await renderContactSheets(
          target.map((f) => ({ index: f.index, time: f.time, getBlob: () => getBlob(f) })),
          {
            title: video.folder,
            subtitle: `${video.file.name} · ${video.width}×${video.height} · ${t('tabs.frames', { n: target.length })}`,
            aspect: video.width && video.height ? video.width / video.height : 16 / 9,
          },
          progress,
        );
        pages.forEach((b, i) => downloadBlob(b, pages.length > 1 ? `${video.folder}_kontak_${i + 1}.jpg` : `${video.folder}_kontak.jpg`));
        setStatus({
          kind: 'ok',
          text: pages.length > 1 ? t('gal.sheetDonePages', { n: target.length, p: pages.length }) : t('gal.sheetDone', { n: target.length }),
        });
      } else if (kind === 'folder') {
        const where = await saveToFolder(video.folder, items, progress);
        setStatus({ kind: 'ok', text: t('gal.savedFolder', { n: items.length, where }) });
      } else {
        await downloadZip(video.folder, items, progress);
        setStatus({ kind: 'ok', text: t('gal.savedZip', { n: items.length }) });
      }
    } catch (e) {
      setStatus((e as Error).name === 'AbortError' ? null : { kind: 'error', text: t('gal.saveError', { msg: errorText(t, e) }) });
    } finally {
      setSaving(false);
    }
  };

  // Kareleri şeritlere böl; çıkarma sürerken son şeridi boş karelerle tamamla.
  const pending = video.job ? video.job.total - video.job.done : 0;
  const fill = pending ? Math.min(pending, perStrip - (frames.length % perStrip) || perStrip) : 0;
  const cells: (Frame | null | 'blank')[] = [...frames, ...Array<null>(fill).fill(null)];
  // Son şerit yarım kalırsa kalan yerler pozlanmamış kare olarak görünür.
  const rest = cells.length % perStrip;
  if (rest) cells.push(...Array<'blank'>(perStrip - rest).fill('blank'));
  const strips: (Frame | null | 'blank')[][] = [];
  for (let i = 0; i < cells.length; i += perStrip) strips.push(cells.slice(i, i + perStrip));

  const busy = saving || !!video.job;

  return (
    <main className="sheet-area" ref={sheetRef}>
      <div className="sheet-bar">
        <div className="sheet-title">
          <h1>
            <IconFolder size={20} />
            <span>{video.folder}</span>
          </h1>
          <p className="num">
            {t('gal.count', { n: all.length, size: formatBytes(totalSize, lang) })}
            {selected.length > 0 && <strong className="sel-count"> · {t('gal.selected', { n: selected.length })}</strong>}
          </p>
        </div>
        {all.length > 0 && (
          <div className="sheet-actions">
            <button
              className="btn"
              onClick={() => {
                const ids = new Set(frames.map((f) => f.id));
                onFrames((fs) => fs.map((f) => (ids.has(f.id) ? { ...f, selected: true } : f)));
              }}
              disabled={selected.length === frames.length}
            >
              {t('gal.selectAll')}
            </button>
            {selected.length > 0 && (
              <>
                <button className="btn" onClick={() => onFrames((fs) => fs.map((f) => ({ ...f, selected: false })))}>
                  {t('gal.clear')}
                </button>
                <button className="btn btn-danger" disabled={!!video.job} onClick={() => remove(new Set(selected.map((f) => f.id)))}>
                  <IconTrash size={16} /> {t('gal.delete')}
                </button>
              </>
            )}
            <span className="sep" aria-hidden="true" />
            {canPickFolder && (
              <button className="btn btn-ink" disabled={busy || !frames.length} onClick={() => run('folder')} title={t('gal.saveFolderTitle', { folder: video.folder })}>
                <IconFolder size={16} /> {t('gal.saveFolder')}
              </button>
            )}
            <button className={`btn ${canPickFolder ? '' : 'btn-ink'}`} disabled={busy || !frames.length} onClick={() => run('zip')}>
              <IconZip size={16} /> {t('gal.zip')}
            </button>
            <button className="btn" disabled={busy || !frames.length} onClick={() => run('sheet')} title={t('gal.sheetTitle')}>
              <IconSheet size={16} /> {t('gal.sheet')}
            </button>
          </div>
        )}
      </div>

      {all.length > 0 && (
        <div className="cull" role="group" aria-labelledby="cull-label">
          <span className="label" id="cull-label">
            {t('gal.cull')}
          </span>
          <button
            type="button"
            className={`chip ${cull.blurry ? 'is-on' : ''}`}
            aria-pressed={cull.blurry}
            title={t('gal.hideBlurryTitle')}
            onClick={() => onCull({ ...cull, blurry: !cull.blurry })}
          >
            {t('gal.hideBlurry')} <span className="num">· {blurry.size}</span>
          </button>
          <button
            type="button"
            className={`chip ${cull.similar ? 'is-on' : ''}`}
            aria-pressed={cull.similar}
            title={t('gal.hideSimilarTitle')}
            onClick={() => onCull({ ...cull, similar: !cull.similar })}
          >
            {t('gal.hideSimilar')} <span className="num">· {similar.size}</span>
          </button>
          {hiddenCount > 0 && <span className="cull-note num">{t('gal.hidden', { n: hiddenCount })}</span>}
        </div>
      )}

      {all.length > 0 && (
        <p className={`sheet-status ${status?.kind === 'error' ? 'is-error' : status?.kind === 'ok' ? 'is-ok' : ''}`} aria-live="polite">
          {status?.text ??
            (selected.length
              ? t('gal.scopeSel', { n: selected.length })
              : `${t(hiddenCount ? 'gal.scopeVisible' : 'gal.scopeAll', { n: frames.length })} ${t('gal.hint')}`)}
        </p>
      )}

      {strips.length > 0 ? (
        <div className="sheet" style={{ ['--per' as string]: perStrip }}>
          {strips.map((strip, si) => (
            <div className="strip" key={si}>
              {strip.map((f, k) =>
                f === 'blank' ? (
                  <div key={`b${k}`} className="frame frame-blank" aria-hidden="true" style={{ aspectRatio: `${video.width || 16} / ${video.height || 9}` }} />
                ) : f ? (
                  <FrameCell key={f.id} frame={f} position={si * perStrip + k} onToggle={toggle} onOpen={openFrame} onDownload={downloadOne} />
                ) : (
                  <div key={`p${k}`} className="frame frame-pending" aria-hidden="true" style={{ aspectRatio: `${video.width || 16} / ${video.height || 9}` }} />
                ),
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="sheet sheet-empty">
          <div className="strip strip-blank" aria-hidden="true">
            {Array.from({ length: perStrip }, (_, i) => (
              <span key={i} className="blank-frame">
                <span className="edge num">{i + 1}</span>
              </span>
            ))}
          </div>
          <p>{all.length ? t('gal.hidden', { n: hiddenCount }) : t('gal.empty')}</p>
        </div>
      )}

      {open !== null && frames[open] && (
        <Lightbox
          frames={frames}
          index={open}
          onIndex={setOpen}
          onClose={() => setOpen(null)}
          onToggle={(f) => toggle(f.id, false)}
          onDownload={downloadOne}
          onDelete={video.job ? undefined : (f) => remove(new Set([f.id]))}
          getBlob={getBlob}
        />
      )}
    </main>
  );
}

const FrameCell = memo(function FrameCell({
  frame,
  position,
  onToggle,
  onOpen,
  onDownload,
}: {
  frame: Frame;
  position: number;
  onToggle: (id: string, shift: boolean) => void;
  onOpen: (i: number) => void;
  onDownload: (f: Frame) => void;
}) {
  const { t } = useI18n();
  const time = formatTime(frame.time);
  return (
    <div className={`frame ${frame.selected ? 'is-selected' : ''}`}>
      <button
        className="frame-hit"
        onClick={(e) => onToggle(frame.id, e.shiftKey)}
        aria-pressed={frame.selected}
        aria-label={`${t('gal.frameAlt', { n: frame.index, time })} · ${frame.fileName}`}
      >
        <img src={frame.thumbUrl} alt="" loading="lazy" draggable={false} style={{ aspectRatio: `${frame.width} / ${frame.height}` }} />
      </button>
      {frame.selected && <GreaseLoop seed={frame.index} />}
      <div className="frame-tools">
        <button title={t('gal.open')} aria-label={`${t('gal.open')}: ${frame.fileName}`} onClick={() => onOpen(position)}>
          <IconExpand size={16} />
        </button>
        <button title={t('gal.download')} aria-label={`${t('gal.download')}: ${frame.fileName}`} onClick={() => onDownload(frame)}>
          <IconDownload size={16} />
        </button>
      </div>
      <div className="edge num" aria-hidden="true">
        <span>{frame.index}</span>
        <span>{time}</span>
      </div>
    </div>
  );
});
