import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import { REPO_URL } from './config';
import { errorText, useI18n } from './i18n';
import { buildPlan, LARGE_JOB } from './lib/plan';
import { canPreview } from './lib/preview';
import { getStore, type FrameStore } from './lib/store';
import { formatBytes, formatTime } from './lib/time';
import { EXT, type ExtractedFrame, type Frame, type FrameSink, type Settings, type VideoItem } from './lib/types';
import DropZone, { AddVideoButton, videoFilesFrom } from './components/DropZone';
import Gallery from './components/Gallery';
import { IconClose, IconInstall, IconShield } from './components/Icons';
import VideoPanel from './components/VideoPanel';
import { useInstallPrompt } from './pwa';

const uid = () => crypto.randomUUID();

interface LaunchQueue {
  setConsumer(fn: (params: { files?: FileSystemFileHandle[] }) => void): void;
}

// Çözücüler (Mediabunny, FFmpeg) ilk açılışta yüklenmez: sayfa daha hızlı açılır.
// Tarayıcı boşta kalınca arka planda önceden indirilir, video bırakıldığında hazırdır.
const loadWC = () => import('./lib/webcodecs');
const loadFF = () => import('./lib/ffmpeg');

function frameFrom(v: VideoItem, f: ExtractedFrame, index: number, storeKey: string): Frame {
  const ext = EXT[v.settings.format];
  return {
    id: uid(),
    index,
    time: f.time,
    fileName: `${v.folder}_${index}.${ext}`,
    storeKey,
    thumbUrl: URL.createObjectURL(f.thumb),
    size: f.blob.size,
    width: f.width,
    height: f.height,
    selected: false,
    sharpness: f.sharpness,
    sig: f.sig,
  };
}

function baseName(fileName: string) {
  const noExt = fileName.replace(/\.[^.]+$/, '') || 'video';
  return noExt.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').replace(/\s+/g, ' ').trim().slice(0, 80) || 'video';
}

function defaultSettings(duration: number): Settings {
  return {
    spacing: 'interval',
    interval: '1',
    count: '50',
    mode: 'all',
    ranges: [{ id: uid(), start: '0:00', end: formatTime(Math.min(duration, 10)), interval: '', count: '' }],
    format: 'png',
    engine: 'auto',
  };
}

export default function App() {
  const { t, lang, setLang } = useI18n();
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [store, setStore] = useState<FrameStore | null>(null);
  const [dragging, setDragging] = useState(false);
  const videosRef = useRef(videos);
  videosRef.current = videos;
  const aborts = useRef(new Map<string, AbortController>());
  const install = useInstallPrompt();

  useEffect(() => {
    getStore().then(setStore);
    const prefetch = () => void loadWC().catch(() => {});
    if ('requestIdleCallback' in window) {
      const h = requestIdleCallback(prefetch, { timeout: 4000 });
      return () => cancelIdleCallback(h);
    }
    const h = setTimeout(prefetch, 1500);
    return () => clearTimeout(h);
  }, []);

  const hasFrames = videos.some((v) => v.frames.length > 0);
  useEffect(() => {
    if (!hasFrames) return;
    const onLeave = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', onLeave);
    return () => window.removeEventListener('beforeunload', onLeave);
  }, [hasFrames]);

  const update = useCallback((id: string, fn: (v: VideoItem) => VideoItem) => {
    setVideos((vs) => vs.map((v) => (v.id === id ? fn(v) : v)));
  }, []);

  const addFiles = useCallback(
    (files: File[]) => {
      const used = new Set(videosRef.current.map((v) => v.folder));
      const items: VideoItem[] = files.map((file) => {
        const base = baseName(file.name);
        let folder = `${base}_fotograflar`;
        for (let n = 2; used.has(folder); n++) folder = `${base}_${n}_fotograflar`;
        used.add(folder);
        return {
          id: uid(),
          file,
          folder,
          url: URL.createObjectURL(file),
          poster: null,
          status: 'loading',
          statusText: 'video.reading',
          duration: 0,
          width: 0,
          height: 0,
          fps: 30,
          nativeOk: false,
          settings: defaultSettings(0),
          cull: { blurry: false, similar: false },
          frames: [],
          job: null,
        };
      });
      if (!items.length) return;
      setVideos((vs) => [...vs, ...items]);
      setActiveId(items[0].id);

      for (const item of items) {
        (async () => {
          const engine = await loadWC().catch(() => null);
          const [playable, wc] = await Promise.all([canPreview(item.url!), engine ? engine.probeWebCodecs(item.file) : null]);
          if (!playable) {
            URL.revokeObjectURL(item.url!);
            update(item.id, (v) => ({ ...v, url: null }));
          }
          if (wc) {
            update(item.id, (v) => ({
              ...v,
              duration: wc.duration,
              width: wc.width,
              height: wc.height,
              fps: wc.fps,
              nativeOk: true,
              status: 'ready',
              statusText: undefined,
              settings: defaultSettings(wc.duration),
            }));
            if (!playable) {
              const poster = await engine!.posterWebCodecs(item.file, Math.min(1, wc.duration / 2)).catch(() => null);
              if (poster) update(item.id, (v) => ({ ...v, poster: URL.createObjectURL(poster) }));
            }
            return;
          }
          update(item.id, (v) => ({ ...v, statusText: 'video.ffmpegLoading' }));
          try {
            const ff = await loadFF();
            const info = await ff.probeFFmpeg(item.file);
            update(item.id, (v) => ({
              ...v,
              duration: info.duration,
              width: info.width,
              height: info.height,
              fps: info.fps,
              status: 'ready',
              statusText: undefined,
              settings: { ...defaultSettings(info.duration), engine: 'ffmpeg' },
            }));
            if (playable) return;
            const poster = await ff.posterFFmpeg(item.file, Math.min(1, info.duration / 2)).catch(() => null);
            if (poster) update(item.id, (v) => ({ ...v, poster: URL.createObjectURL(poster) }));
          } catch (e) {
            update(item.id, (v) => ({ ...v, status: 'error', statusText: 'video.readError', lastError: (e as Error).message }));
          }
        })();
      }
    },
    [update],
  );

  // Kurulu uygulamada "Birlikte aç → Stillcut" ile gelen videolar.
  useEffect(() => {
    const lq = (window as unknown as { launchQueue?: LaunchQueue }).launchQueue;
    lq?.setConsumer(async (params) => {
      const files = await Promise.all((params.files ?? []).map((h) => h.getFile()));
      const videos = videoFilesFrom(files);
      if (videos.length) addFiles(videos);
    });
  }, [addFiles]);

  const dropFrames = useCallback(
    async (frames: Frame[]) => {
      for (const f of frames) {
        URL.revokeObjectURL(f.thumbUrl);
        await store?.remove(f.storeKey);
      }
    },
    [store],
  );

  const removeVideo = useCallback(
    (id: string) => {
      const v = videosRef.current.find((x) => x.id === id);
      if (!v) return;
      if (v.frames.length && !confirm(t('confirm.remove', { name: v.file.name, n: v.frames.length }))) return;
      aborts.current.get(id)?.abort();
      dropFrames(v.frames);
      if (v.url) URL.revokeObjectURL(v.url);
      if (v.poster) URL.revokeObjectURL(v.poster);
      const rest = videosRef.current.filter((x) => x.id !== id);
      setVideos(rest);
      setActiveId((cur) => (cur === id ? (rest[0]?.id ?? null) : cur));
    },
    [dropFrames, t],
  );

  const startJob = useCallback(
    async (id: string) => {
      const v = videosRef.current.find((x) => x.id === id);
      if (!v || !store) return;
      const plan = buildPlan(v.settings, v.duration);
      if (!plan.times.length) return;
      if (plan.times.length > LARGE_JOB && !confirm(t('confirm.large', { n: plan.times.length }))) return;
      if (v.frames.length && !confirm(t('confirm.replace', { n: v.frames.length }))) return;

      await dropFrames(v.frames);
      const useFF = v.settings.engine === 'ffmpeg' || !v.nativeOk;
      const ac = new AbortController();
      aborts.current.set(id, ac);
      const jobKey = uid().slice(0, 8);
      const fmt = v.settings.format;
      update(id, (x) => ({
        ...x,
        frames: [],
        lastError: undefined,
        job: { done: 0, total: plan.times.length, startedAt: Date.now(), message: useFF ? 'set.preparing' : undefined },
      }));

      const sink: FrameSink = async (f, i) => {
        if (ac.signal.aborted) return;
        const index = i + 1;
        const storeKey = `${id}_${jobKey}_${index}.${EXT[fmt]}`;
        await store.put(storeKey, f.blob);
        const frame = frameFrom(v, f, index, storeKey);
        update(id, (x) => ({
          ...x,
          frames: [...x.frames, frame],
          job: x.job && { ...x.job, done: x.job.done + 1, message: undefined },
        }));
      };

      try {
        if (useFF) await (await loadFF()).extractFFmpeg(v.file, plan.times, fmt, sink, ac.signal);
        else await (await loadWC()).extractWebCodecs(v.file, plan.times, fmt, sink, ac.signal);
      } catch (e) {
        if (!ac.signal.aborted) {
          console.error(e);
          update(id, (x) => ({ ...x, lastError: errorText(t, e) }));
        }
      } finally {
        aborts.current.delete(id);
        update(id, (x) => ({ ...x, job: null }));
      }
    },
    [store, update, dropFrames, t],
  );

  const stopJob = useCallback((id: string) => aborts.current.get(id)?.abort(), []);

  /** Önizlemede durulan anı tek kare olarak, tam kalitede galeriye ekler. */
  const grabFrame = useCallback(
    async (id: string, time: number) => {
      const v = videosRef.current.find((x) => x.id === id);
      if (!v || !store || v.job) return;
      const at = Math.round(Math.min(Math.max(0, time), Math.max(0, v.duration - 0.001)) * 1000) / 1000;
      if (v.frames.some((f) => Math.abs(f.time - at) < 0.0005)) return;
      const useFF = v.settings.engine === 'ffmpeg' || !v.nativeOk;
      let got = null as ExtractedFrame | null;
      const sink: FrameSink = async (f) => {
        got = f;
      };
      try {
        const signal = new AbortController().signal;
        if (useFF) await (await loadFF()).extractFFmpeg(v.file, [at], v.settings.format, sink, signal);
        else await (await loadWC()).extractWebCodecs(v.file, [at], v.settings.format, sink, signal);
      } catch (e) {
        console.error(e);
        update(id, (x) => ({ ...x, lastError: errorText(t, e) }));
        return;
      }
      if (!got) return;
      const cur = videosRef.current.find((x) => x.id === id);
      if (!cur) return;
      // Numara, mevcut karelerin en büyüğünün bir fazlası: numaralar karelere bağlı kalır.
      const index = cur.frames.reduce((m, f) => Math.max(m, f.index), 0) + 1;
      const storeKey = `${id}_grab_${uid().slice(0, 8)}.${EXT[cur.settings.format]}`;
      await store.put(storeKey, got.blob);
      const frame = frameFrom(cur, got, index, storeKey);
      update(id, (x) => ({ ...x, lastError: undefined, frames: [...x.frames, frame].sort((a, b) => a.time - b.time) }));
    },
    [store, update, t],
  );

  // Videolar sayfanın herhangi bir yerine bırakılabilir.
  const onDragOver = (e: DragEvent) => {
    if (![...e.dataTransfer.types].includes('Files')) return;
    e.preventDefault();
    setDragging(true);
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = videoFilesFrom(e.dataTransfer.files);
    if (files.length) addFiles(files);
  };

  const active = videos.find((v) => v.id === activeId) ?? null;
  const busy = videos.some((v) => v.job);
  const storedBytes = videos.reduce((a, v) => a + v.frames.reduce((b, f) => b + f.size, 0), 0);

  return (
    <div
      className={`app ${dragging ? 'is-dragging' : ''}`}
      onDragOver={onDragOver}
      onDragLeave={(e) => e.currentTarget === e.target && setDragging(false)}
      onDrop={onDrop}
    >
      <header className="top">
        <div className="wordmark" aria-label="Stillcut">
          Still<span>cut</span>
        </div>

        {videos.length > 0 && (
          <nav className="tabs" aria-label="Videos">
            {videos.map((v) => (
              <div key={v.id} className={`tab ${v.id === activeId ? 'is-active' : ''}`}>
                <button className="tab-main" onClick={() => setActiveId(v.id)} aria-current={v.id === activeId ? 'page' : undefined} title={v.file.name}>
                  <span className="tab-name">{v.file.name}</span>
                  <span className="tab-meta num">
                    {v.status === 'loading'
                      ? t('tabs.loading')
                      : v.status === 'error'
                        ? t('tabs.error')
                        : v.job
                          ? `${v.job.done}/${v.job.total}`
                          : t('tabs.frames', { n: v.frames.length })}
                  </span>
                </button>
                <button className="tab-close" onClick={() => removeVideo(v.id)} aria-label={t('tabs.remove', { name: v.file.name })}>
                  <IconClose size={14} />
                </button>
              </div>
            ))}
            <AddVideoButton onFiles={addFiles} />
          </nav>
        )}

        <div className="proof" title={t('privacy.title')}>
          <IconShield size={16} />
          <span>
            <b className="num">{t('privacy.uploaded', { bytes: formatBytes(0, lang) })}</b>
            {storedBytes > 0 && (
              <>
                {' · '}
                {t('privacy.stored')} <span className="num">({formatBytes(storedBytes, lang)})</span>
              </>
            )}
          </span>
        </div>

        {install && (
          <button className="tab-add install" onClick={install} title={t('app.installTitle')}>
            <IconInstall size={16} /> {t('app.install')}
          </button>
        )}

        <div className="lang" role="group" aria-label={t('lang.switch')}>
          {(['tr', 'en'] as const).map((l) => (
            <button key={l} className={lang === l ? 'is-on' : ''} aria-pressed={lang === l} onClick={() => setLang(l)}>
              {l.toUpperCase()}
            </button>
          ))}
        </div>
      </header>

      {!active ? (
        <DropZone onFiles={addFiles} />
      ) : (
        <div className="work">
          <VideoPanel
            key={active.id}
            video={active}
            busyElsewhere={busy && !active.job}
            onSettings={(fn) => update(active.id, (v) => ({ ...v, settings: fn(v.settings) }))}
            onStart={() => startJob(active.id)}
            onStop={() => stopJob(active.id)}
            onGrab={(time) => grabFrame(active.id, time)}
          />
          {store && (
            <Gallery
              key={`g-${active.id}`}
              video={active}
              store={store}
              onFrames={(fn) => update(active.id, (v) => ({ ...v, frames: fn(v.frames) }))}
              onCull={(cull) => update(active.id, (v) => ({ ...v, cull }))}
              onDropFrames={dropFrames}
            />
          )}
        </div>
      )}

      <footer className="foot">
        <span>{t('foot.text')}</span>
        {store?.kind === 'memory' && <span>{t('foot.memory')}</span>}
        {REPO_URL && (
          <a href={REPO_URL} target="_blank" rel="noreferrer">
            {t('foot.source')}
          </a>
        )}
      </footer>
    </div>
  );
}
