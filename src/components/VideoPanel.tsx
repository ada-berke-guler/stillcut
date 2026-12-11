import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useI18n } from '../i18n';
import { buildPlan, LARGE_JOB } from '../lib/plan';
import { formatBytes, formatDuration, formatTime } from '../lib/time';
import type { RangeRow, Settings, VideoItem } from '../lib/types';
import { IconClose, IconGrab, IconLeft, IconPlayhead, IconPlus, IconRight } from './Icons';

const PRESETS = [0.25, 0.5, 1, 2, 5, 10, 30];
const COUNT_PRESETS = [10, 25, 50, 100, 250, 500];

interface Props {
  video: VideoItem;
  busyElsewhere: boolean;
  onSettings: (fn: (s: Settings) => Settings) => void;
  onStart: () => void;
  onStop: () => void;
  /** Önizlemede durulan anı tek kare olarak galeriye ekler. */
  onGrab: (time: number) => Promise<void>;
}

/** Çok kaba bir dosya boyutu tahmini (bayt/piksel). */
const BYTES_PER_PX = { png: 1.6, jpeg: 0.5 };

export default function VideoPanel({ video, busyElsewhere, onSettings, onStart, onStop, onGrab }: Props) {
  const { t, num, lang } = useI18n();
  const player = useRef<HTMLVideoElement>(null);
  const s = video.settings;
  const plan = useMemo(() => buildPlan(s, video.duration), [s, video.duration]);
  const rowCheck = new Map(plan.rows.map((r) => [r.id, r]));
  const ready = video.status === 'ready';
  const job = video.job;
  const engineFF = s.engine === 'ffmpeg' || !video.nativeOk;
  const count = plan.times.length;

  const set = <K extends keyof Settings>(k: K, val: Settings[K]) => onSettings((p) => ({ ...p, [k]: val }));
  const setRow = (id: string, patch: Partial<RangeRow>) =>
    onSettings((p) => ({ ...p, ranges: p.ranges.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
  const now = () => formatTime(player.current?.currentTime ?? 0);
  const byCount = s.spacing === 'count';
  const [grabbing, setGrabbing] = useState(false);

  /** Önizlemeyi bir kare ileri/geri al: oynatmayı durdurup sonraki karenin ortasına gider. */
  const step = (dir: 1 | -1) => {
    const v = player.current;
    if (!v) return;
    v.pause();
    const fps = video.fps || 30;
    const n = Math.floor(v.currentTime * fps + 0.01) + dir;
    v.currentTime = Math.max(0, Math.min(video.duration - 0.001, (n + 0.5) / fps));
  };
  const grab = async () => {
    const v = player.current;
    if (!v || grabbing) return;
    v.pause();
    setGrabbing(true);
    try {
      await onGrab(v.currentTime);
    } finally {
      setGrabbing(false);
    }
  };
  const onPreviewKey = (e: KeyboardEvent) => {
    if (e.key === ',' || e.key === '.') {
      e.preventDefault();
      step(e.key === ',' ? -1 : 1);
    }
  };
  const addRow = () =>
    onSettings((p) => {
      const at = player.current?.currentTime ?? 0;
      return {
        ...p,
        ranges: [...p.ranges, { id: crypto.randomUUID(), start: formatTime(at), end: formatTime(Math.min(video.duration, at + 10)), interval: '', count: '' }],
      };
    });

  const estimate = count * video.width * video.height * BYTES_PER_PX[s.format];
  const elapsed = job ? Date.now() - job.startedAt : 0;
  const eta = job && job.done > 2 ? (elapsed / job.done) * (job.total - job.done) : null;
  const intervalValue = Number((byCount ? s.count : s.interval).replace(',', '.'));
  const presets = byCount ? COUNT_PRESETS : PRESETS;

  return (
    <aside className="panel">
      <div className="panel-scroll">
        <div className="preview" onKeyDown={onPreviewKey}>
          {video.url ? (
            <video ref={player} src={video.url} controls playsInline preload="metadata" aria-label={t('video.preview')} />
          ) : video.poster ? (
            <img src={video.poster} alt={t('video.preview')} />
          ) : (
            <div className="preview-wait" aria-hidden="true">
              {video.status === 'loading' && <span className="spinner" />}
            </div>
          )}
        </div>
        {video.url && ready && (
          <div className="frame-nav">
            <button type="button" className="btn btn-icon" onClick={() => step(-1)} aria-label={t('video.prevFrame')} title={t('video.prevFrame')}>
              <IconLeft size={16} />
            </button>
            <button type="button" className="btn btn-icon" onClick={() => step(1)} aria-label={t('video.nextFrame')} title={t('video.nextFrame')}>
              <IconRight size={16} />
            </button>
            <button type="button" className="btn grab" onClick={grab} disabled={!!job || grabbing} title={t('video.grabTitle')}>
              <IconGrab size={16} /> {t(grabbing ? 'video.grabbing' : 'video.grab')}
            </button>
          </div>
        )}
        <p className="meta num">
          {ready && (
            <>
              {video.width}×{video.height} · {formatTime(video.duration)} ·{' '}
            </>
          )}
          {formatBytes(video.file.size, lang)}
        </p>
        {video.statusText && (
          <p className={video.status === 'error' ? 'msg msg-error' : 'msg'} role={video.status === 'error' ? 'alert' : 'status'}>
            {t(video.statusText, { msg: video.lastError ?? '' })}
          </p>
        )}
        {ready && !video.url && <p className="msg">{t('video.noPreview')}</p>}
        {ready && !video.nativeOk && <p className="msg">{t('video.ffmpegNote')}</p>}

        <fieldset className="fields" disabled={!ready || !!job}>
          <div className="field">
            <span className="label" id="spacing-label">
              {t('set.interval')}
            </span>
            <div className="seg seg-small" role="radiogroup" aria-labelledby="spacing-label">
              {(['interval', 'count'] as const).map((m) => (
                <button key={m} type="button" role="radio" aria-checked={s.spacing === m} className={s.spacing === m ? 'is-on' : ''} onClick={() => set('spacing', m)}>
                  {t(m === 'interval' ? 'set.byInterval' : 'set.byCount')}
                </button>
              ))}
            </div>
            <div className="interval">
              <div className="suffix">
                <input
                  id="interval"
                  className={`num ${plan.intervalOk ? '' : 'is-invalid'}`}
                  inputMode={byCount ? 'numeric' : 'decimal'}
                  value={byCount ? s.count : s.interval}
                  onChange={(e) => set(byCount ? 'count' : 'interval', e.target.value)}
                  aria-invalid={!plan.intervalOk}
                  aria-labelledby="spacing-label"
                />
                <span>{t(byCount ? 'set.frames' : 'set.sec')}</span>
              </div>
              <div className="chips">
                {presets.map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`chip num ${intervalValue === p ? 'is-on' : ''}`}
                    aria-pressed={intervalValue === p}
                    onClick={() => (byCount ? set('count', String(p)) : set('interval', lang === 'tr' ? String(p).replace('.', ',') : String(p)))}
                  >
                    {num(p)}
                  </button>
                ))}
              </div>
            </div>
            {byCount && s.mode === 'all' && <p className="hint">{t('set.countHint')}</p>}
          </div>

          <div className="field">
            <span className="label" id="scope-label">
              {t('set.scope')}
            </span>
            <div className="seg" role="radiogroup" aria-labelledby="scope-label">
              {(['all', 'ranges'] as const).map((m) => (
                <button key={m} type="button" role="radio" aria-checked={s.mode === m} className={s.mode === m ? 'is-on' : ''} onClick={() => set('mode', m)}>
                  {t(m === 'all' ? 'set.whole' : 'set.ranges')}
                </button>
              ))}
            </div>

            {s.mode === 'ranges' && (
              <div className="ranges">
                <div className="range range-head" aria-hidden="true">
                  <span>{t('set.start')}</span>
                  <span>{t('set.end')}</span>
                  <span>{t(byCount ? 'set.everyCount' : 'set.every')}</span>
                  <span />
                </div>
                {s.ranges.map((r) => {
                  const c = rowCheck.get(r.id);
                  return (
                    <div key={r.id} className="range-block">
                      <div className="range">
                        <div className="time">
                          <input className="num" value={r.start} onChange={(e) => setRow(r.id, { start: e.target.value })} placeholder="0:00" aria-label={t('set.start')} />
                          {video.url && (
                            <button type="button" className="now" title={t('set.nowTitle')} onClick={() => setRow(r.id, { start: now() })}>
                              <IconPlayhead size={14} />
                              <span>{t('set.now')}</span>
                            </button>
                          )}
                        </div>
                        <div className="time">
                          <input className="num" value={r.end} onChange={(e) => setRow(r.id, { end: e.target.value })} placeholder="1:00" aria-label={t('set.end')} />
                          {video.url && (
                            <button type="button" className="now" title={t('set.nowTitle')} onClick={() => setRow(r.id, { end: now() })}>
                              <IconPlayhead size={14} />
                              <span>{t('set.now')}</span>
                            </button>
                          )}
                        </div>
                        <input
                          className="num"
                          value={byCount ? r.count : r.interval}
                          onChange={(e) => setRow(r.id, byCount ? { count: e.target.value } : { interval: e.target.value })}
                          placeholder={t('set.everyGlobal', { v: (byCount ? s.count : s.interval) || '?' })}
                          inputMode={byCount ? 'numeric' : 'decimal'}
                          aria-label={t(byCount ? 'set.everyCount' : 'set.every')}
                        />
                        <button type="button" className="icon-btn" title={t('set.removeRange')} aria-label={t('set.removeRange')} disabled={s.ranges.length === 1} onClick={() => onSettings((p) => ({ ...p, ranges: p.ranges.filter((x) => x.id !== r.id) }))}>
                          <IconClose size={16} />
                        </button>
                      </div>
                      {c && <p className={`range-info num ${c.ok ? '' : 'is-error'}`}>{c.ok ? t('set.rangeCount', { n: c.count }) : t(c.error!)}</p>}
                    </div>
                  );
                })}
                <button type="button" className="add-range" onClick={addRow}>
                  <IconPlus size={14} /> {t('set.addRange')}
                </button>
                <p className="hint">{t(byCount ? 'set.rangeHintCount' : 'set.rangeHint')}</p>
              </div>
            )}
          </div>

          <div className="field">
            <span className="label" id="format-label">
              {t('set.format')}
            </span>
            <div className="seg seg-tall" role="radiogroup" aria-labelledby="format-label">
              {(['png', 'jpeg'] as const).map((f) => (
                <button key={f} type="button" role="radio" aria-checked={s.format === f} className={s.format === f ? 'is-on' : ''} onClick={() => set('format', f)}>
                  {t(f === 'png' ? 'set.png' : 'set.jpeg')}
                  <small>{t(f === 'png' ? 'set.pngSub' : 'set.jpegSub')}</small>
                </button>
              ))}
            </div>
          </div>

          <details className="advanced">
            <summary>{t('set.advanced')}</summary>
            <label className="label" htmlFor="engine">
              {t('set.engine')}
            </label>
            <select id="engine" value={s.engine} onChange={(e) => set('engine', e.target.value as Settings['engine'])}>
              <option value="auto">{t('set.engineAuto')}</option>
              <option value="native" disabled={!video.nativeOk}>
                {t('set.engineNative')}
              </option>
              <option value="ffmpeg">{t('set.engineFF')}</option>
            </select>
          </details>
        </fieldset>
      </div>

      <div className="panel-foot">
        {job ? (
          <>
            <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={job.total} aria-valuenow={job.done} aria-label={t('set.progress', { done: job.done, total: job.total })}>
              <div style={{ width: `${(job.done / job.total) * 100}%` }} />
            </div>
            <div className="run-row">
              <span className="num" aria-live="polite">
                {job.message ? t(job.message) : t('set.progress', { done: job.done, total: job.total })}
                {eta !== null && <span className="muted"> · {t('set.eta', { t: formatDuration(eta, lang) })}</span>}
              </span>
              <button className="btn" onClick={onStop}>
                {t('set.stop')}
              </button>
            </div>
          </>
        ) : (
          <>
            {ready && (
              <p className="summary num">
                {count > 0 ? (
                  <>
                    {t('set.summary', { res: `${video.width}×${video.height}`, fmt: s.format.toUpperCase(), size: formatBytes(estimate, lang) })}
                    {engineFF && <> · {t('set.summaryFF')}</>}
                    {count > LARGE_JOB && <span className="warn"> · {t('set.large')}</span>}
                  </>
                ) : (
                  t('set.nothing')
                )}
              </p>
            )}
            <button className="btn-extract num" disabled={!ready || !count || busyElsewhere} onClick={onStart}>
              {t(video.frames.length ? 'set.reextract' : 'set.extract', { n: count })}
            </button>
            {busyElsewhere && <p className="muted small">{t('set.busy')}</p>}
          </>
        )}
        {video.lastError && video.status !== 'error' && (
          <p className="msg msg-error" role="alert">
            {t('set.failed', { msg: video.lastError })}
          </p>
        )}
      </div>
    </aside>
  );
}
