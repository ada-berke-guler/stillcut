import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export type Lang = 'tr' | 'en';

type Dict = Record<string, string>;

const tr: Dict = {
  'app.tagline': 'Videolardan istediğiniz aralıklarla, orijinal kalitede kare çıkarın.',
  'privacy.uploaded': '{bytes} yüklendi',
  'privacy.stored': 'kareler bu tarayıcıda',
  'privacy.title': 'Stillcut tamamen tarayıcınızda çalışır. Videolar ve kareler hiçbir sunucuya gönderilmez.',
  'lang.switch': 'Dil',
  'app.install': 'Uygulamayı yükle',
  'app.installTitle': 'Stillcut\'u bilgisayarınıza uygulama olarak kurun. İnternet olmadan da açılır.',
  'tabs.add': 'Video ekle',
  'tabs.loading': 'okunuyor',
  'tabs.error': 'hata',
  'tabs.frames': '{n} kare',
  'tabs.remove': '{name} kaldır',

  'drop.title': 'Videoyu buraya bırakın',
  'drop.or': 'ya da',
  'drop.pick': 'bilgisayardan seçin',
  'drop.formats': 'MP4, MOV, WebM, MKV, AVI ve daha fazlası. Birden çok video ekleyebilirsiniz.',
  'drop.private': 'Videonuz bilgisayarınızdan çıkmaz; her şey bu sekmede işlenir.',

  'video.preview': 'Video önizlemesi',
  'video.reading': 'Video okunuyor…',
  'video.ffmpegLoading': 'Tarayıcının çözücüsü bu formatı açamadı. FFmpeg motoru hazırlanıyor (ilk seferde ~30 MB indirilir)…',
  'video.readError': 'Bu dosya okunamadı: {msg}',
  'video.noPreview': 'Bu format tarayıcıda oynatılamıyor; önizleme yerine tek kare gösteriliyor.',
  'video.ffmpegNote': 'Tarayıcının çözücüsü bu videoyu açamıyor. Kareler FFmpeg motoruyla çıkarılacak: daha yavaş ama aynı kalitede.',
  'video.prevFrame': 'Önceki kare (,)',
  'video.nextFrame': 'Sonraki kare (.)',
  'video.grab': 'Bu kareyi al',
  'video.grabbing': 'Alınıyor…',
  'video.grabTitle': 'Videoda durduğunuz kareyi tam kalitede galeriye ekler. Virgül ve nokta tuşlarıyla kare kare ilerleyebilirsiniz.',

  'set.interval': 'Sıklık',
  'set.byInterval': 'Saniye aralığı',
  'set.byCount': 'Toplam kare',
  'set.sec': 'sn',
  'set.frames': 'kare',
  'set.countHint': 'Kareler videoya eşit aralıklarla dağıtılır.',
  'set.scope': 'Hangi kısım',
  'set.whole': 'Tamamı',
  'set.ranges': 'Aralıklar',
  'set.start': 'Başlangıç',
  'set.end': 'Bitiş',
  'set.every': 'Her … sn',
  'set.everyCount': 'Kare sayısı',
  'set.everyGlobal': '{v} (genel)',
  'set.now': 'şu an',
  'set.nowTitle': 'Videodaki şu anki konumu kullan',
  'set.removeRange': 'Aralığı sil',
  'set.addRange': 'Aralık ekle',
  'set.rangeHint': 'Zamanı 1:30, 90 ya da 1:02:03 gibi yazın. "Her … sn" boşsa genel değer kullanılır.',
  'set.rangeHintCount': 'Zamanı 1:30, 90 ya da 1:02:03 gibi yazın. Her aralığa o kadar kare eşit dağıtılır. "Kare sayısı" boşsa genel değer kullanılır.',
  'set.rangeCount': '{n} kare',
  'set.format': 'Biçim',
  'set.png': 'PNG',
  'set.pngSub': 'kayıpsız',
  'set.jpeg': 'JPEG',
  'set.jpegSub': '%100 kalite',
  'set.advanced': 'Gelişmiş',
  'set.engine': 'Çıkarma motoru',
  'set.engineAuto': 'Otomatik (önerilen)',
  'set.engineNative': 'Tarayıcı (WebCodecs): hızlı',
  'set.engineFF': 'FFmpeg (WASM): her format, yavaş',
  'set.summary': '{res} {fmt} · yaklaşık {size}',
  'set.summaryFF': 'FFmpeg motoru',
  'set.nothing': 'Bu ayarlarla çekilecek kare yok.',
  'set.large': 'Çok sayıda kare: işlem uzun sürebilir.',
  'set.extract': '{n} kare çıkar',
  'set.reextract': '{n} kareyi yeniden çıkar',
  'set.busy': 'Başka bir videonun işlemi sürüyor.',
  'set.preparing': 'FFmpeg motoru hazırlanıyor…',
  'set.progress': '{done} / {total} kare',
  'set.eta': 'kalan ~{t}',
  'set.stop': 'Durdur',
  'set.failed': 'İşlem yarıda kaldı: {msg}',

  'range.badStart': 'Başlangıç okunamadı',
  'range.badEnd': 'Bitiş okunamadı',
  'range.badInterval': 'Aralık geçersiz',
  'range.badCount': 'Kare sayısı geçersiz',
  'range.endBeforeStart': 'Bitiş, başlangıçtan önce',
  'range.startOutside': 'Başlangıç videonun dışında',

  'gal.empty': 'Kareler burada kontakt baskı gibi dizilecek. Soldan aralığı seçip çıkarın.',
  'gal.count': '{n} kare · {size}',
  'gal.selected': '{n} seçili',
  'gal.hint': 'Seçmek için karelere tıklayın; Shift ile aralık seçin.',
  'gal.selectAll': 'Tümünü seç',
  'gal.clear': 'Seçimi kaldır',
  'gal.delete': 'Seçilenleri sil',
  'gal.saveFolder': 'Klasöre kaydet',
  'gal.saveFolderTitle': 'Seçeceğiniz konumda "{folder}" klasörü oluşturulur',
  'gal.zip': 'ZIP indir',
  'gal.scopeSel': 'Seçilen {n} kare kaydedilecek',
  'gal.scopeAll': 'Seçim yok: {n} karenin tümü kaydedilecek',
  'gal.scopeVisible': 'Seçim yok: görünen {n} karenin tümü kaydedilecek',
  'gal.cull': 'Ayıkla',
  'gal.hideBlurry': 'Bulanıkları gizle',
  'gal.hideBlurryTitle': 'Bu videonun diğer karelerine göre belirgin biçimde bulanık olan kareleri gizler.',
  'gal.hideSimilar': 'Benzerleri gizle',
  'gal.hideSimilarTitle': 'Bir önceki kareyle neredeyse aynı olan kareleri gizler. Durağan sahnelerde tek kare kalır.',
  'gal.hidden': '{n} kare gizli. Gizli kareler kaydedilmez.',
  'gal.sheet': 'Kontak baskı',
  'gal.sheetTitle': 'Kareleri numaraları ve zamanlarıyla tek bir JPEG görselde birleştirip indirir',
  'gal.sheeting': 'Kontak baskı hazırlanıyor… {d}/{t}',
  'gal.sheetDone': '{n} karelik kontak baskı indirildi.',
  'gal.sheetDonePages': '{n} karelik kontak baskı {p} sayfa olarak indirildi.',
  'gal.saving': 'Kaydediliyor… {d}/{t}',
  'gal.zipping': 'ZIP hazırlanıyor… {d}/{t}',
  'gal.savedFolder': '{n} kare "{where}" klasörüne kaydedildi.',
  'gal.savedZip': '{n} kare ZIP olarak indirildi.',
  'gal.saveError': 'Kaydedilemedi: {msg}',
  'gal.open': 'Büyüt',
  'gal.download': 'Bu kareyi indir',
  'gal.frameAlt': 'Kare {n}, {time}',

  'lb.prev': 'Önceki',
  'lb.next': 'Sonraki',
  'lb.select': 'Seç',
  'lb.selected': 'Seçildi',
  'lb.download': 'İndir',
  'lb.delete': 'Sil',
  'lb.close': 'Kapat',

  'confirm.remove': '"{name}" ve çıkarılan {n} kare kaldırılsın mı?',
  'confirm.large': '{n} kare çıkarılacak. Bu uzun sürebilir ve çok disk alanı kaplayabilir. Devam edilsin mi?',
  'confirm.replace': 'Bu videodan daha önce çıkarılan {n} kare silinip yeniden çıkarılacak. Devam edilsin mi?',

  'foot.text': 'Stillcut açık kaynaklıdır ve tamamen tarayıcıda çalışır. Sayfayı kapattığınızda geçici kareler silinir.',
  'foot.memory': 'Bu tarayıcı geçici dosya depolamayı desteklemediği için kareler bellekte tutuluyor.',
  'foot.source': 'Kaynak kodu',

  'err.noVideo': 'Bu dosyada okunabilir bir video bulunamadı.',
  'err.decode': 'Bu video tarayıcıda çözülemedi.',
  'err.encode': 'Görüntü kodlanamadı.',
  'err.canvas': 'Tarayıcı görüntü işleyemiyor.',
  'err.missing': 'Kare bulunamadı.',
};

const en: Dict = {
  'app.tagline': 'Pull full-quality frames from your videos at any interval you choose.',
  'privacy.uploaded': '{bytes} uploaded',
  'privacy.stored': 'frames in this browser',
  'privacy.title': 'Stillcut runs entirely in your browser. Videos and frames are never sent to any server.',
  'lang.switch': 'Language',
  'app.install': 'Install app',
  'app.installTitle': 'Install Stillcut on your computer as an app. It opens without an internet connection too.',
  'tabs.add': 'Add video',
  'tabs.loading': 'reading',
  'tabs.error': 'error',
  'tabs.frames': '{n} frames',
  'tabs.frames_one': '1 frame',
  'tabs.remove': 'Remove {name}',

  'drop.title': 'Drop a video here',
  'drop.or': 'or',
  'drop.pick': 'choose from your computer',
  'drop.formats': 'MP4, MOV, WebM, MKV, AVI and more. You can add several videos.',
  'drop.private': 'Your video never leaves your computer; everything happens in this tab.',

  'video.preview': 'Video preview',
  'video.reading': 'Reading video…',
  'video.ffmpegLoading': 'The browser decoder cannot open this format. Preparing the FFmpeg engine (about 30 MB, downloaded once)…',
  'video.readError': 'Could not read this file: {msg}',
  'video.noPreview': 'This format cannot play in the browser; showing a single frame instead.',
  'video.ffmpegNote': 'The browser decoder cannot open this video. Frames will be extracted with the FFmpeg engine: slower, same quality.',
  'video.prevFrame': 'Previous frame (,)',
  'video.nextFrame': 'Next frame (.)',
  'video.grab': 'Take this frame',
  'video.grabbing': 'Taking…',
  'video.grabTitle': 'Adds the frame you paused on to the gallery at full quality. Step frame by frame with the comma and period keys.',

  'set.interval': 'Spacing',
  'set.byInterval': 'Every N seconds',
  'set.byCount': 'Total frames',
  'set.sec': 's',
  'set.frames': 'frames',
  'set.countHint': 'Frames are spread evenly across the video.',
  'set.scope': 'Which part',
  'set.whole': 'Whole video',
  'set.ranges': 'Ranges',
  'set.start': 'Start',
  'set.end': 'End',
  'set.every': 'Every … s',
  'set.everyCount': 'Frames',
  'set.everyGlobal': '{v} (default)',
  'set.now': 'now',
  'set.nowTitle': 'Use the current position in the video',
  'set.removeRange': 'Remove range',
  'set.addRange': 'Add range',
  'set.rangeHint': 'Type times like 1:30, 90 or 1:02:03. Leave "Every … s" empty to use the default.',
  'set.rangeHintCount': 'Type times like 1:30, 90 or 1:02:03. That many frames are spread evenly across each range. Leave "Frames" empty to use the default.',
  'set.rangeCount': '{n} frames',
  'set.rangeCount_one': '1 frame',
  'set.format': 'Format',
  'set.png': 'PNG',
  'set.pngSub': 'lossless',
  'set.jpeg': 'JPEG',
  'set.jpegSub': '100% quality',
  'set.advanced': 'Advanced',
  'set.engine': 'Extraction engine',
  'set.engineAuto': 'Automatic (recommended)',
  'set.engineNative': 'Browser (WebCodecs): fast',
  'set.engineFF': 'FFmpeg (WASM): any format, slow',
  'set.summary': '{res} {fmt} · about {size}',
  'set.summaryFF': 'FFmpeg engine',
  'set.nothing': 'No frames to extract with these settings.',
  'set.large': 'That is a lot of frames: this may take a while.',
  'set.extract': 'Extract {n} frames',
  'set.extract_one': 'Extract 1 frame',
  'set.reextract': 'Re-extract {n} frames',
  'set.reextract_one': 'Re-extract 1 frame',
  'set.busy': 'Another video is being processed.',
  'set.preparing': 'Preparing the FFmpeg engine…',
  'set.progress': '{done} / {total} frames',
  'set.eta': '~{t} left',
  'set.stop': 'Stop',
  'set.failed': 'Stopped early: {msg}',

  'range.badStart': 'Start time not understood',
  'range.badEnd': 'End time not understood',
  'range.badInterval': 'Invalid interval',
  'range.badCount': 'Invalid frame count',
  'range.endBeforeStart': 'End is before start',
  'range.startOutside': 'Start is past the end of the video',

  'gal.empty': 'Frames will be laid out here like a contact sheet. Pick an interval on the left and extract.',
  'gal.count': '{n} frames · {size}',
  'gal.selected': '{n} selected',
  'gal.hint': 'Click frames to select them; Shift-click selects a run.',
  'gal.selectAll': 'Select all',
  'gal.clear': 'Clear selection',
  'gal.delete': 'Delete selected',
  'gal.saveFolder': 'Save to folder',
  'gal.saveFolderTitle': 'Creates a "{folder}" folder where you choose',
  'gal.zip': 'Download ZIP',
  'gal.scopeSel': 'The {n} selected frames will be saved',
  'gal.scopeAll': 'Nothing selected: all {n} frames will be saved',
  'gal.scopeVisible': 'Nothing selected: all {n} visible frames will be saved',
  'gal.cull': 'Cull',
  'gal.hideBlurry': 'Hide blurry',
  'gal.hideBlurryTitle': 'Hides frames that are clearly blurrier than the rest of this video.',
  'gal.hideSimilar': 'Hide near-duplicates',
  'gal.hideSimilarTitle': 'Hides frames that look almost the same as the frame before. A still scene keeps one frame.',
  'gal.hidden': '{n} frames hidden. Hidden frames are not saved.',
  'gal.hidden_one': '1 frame hidden. Hidden frames are not saved.',
  'gal.sheet': 'Contact sheet',
  'gal.sheetTitle': 'Combines the frames, with their numbers and times, into one JPEG image and downloads it',
  'gal.sheeting': 'Building contact sheet… {d}/{t}',
  'gal.sheetDone': 'Downloaded a contact sheet of {n} frames.',
  'gal.sheetDonePages': 'Downloaded a contact sheet of {n} frames as {p} pages.',
  'gal.saving': 'Saving… {d}/{t}',
  'gal.zipping': 'Building ZIP… {d}/{t}',
  'gal.savedFolder': 'Saved {n} frames to "{where}".',
  'gal.savedZip': 'Downloaded {n} frames as a ZIP.',
  'gal.saveError': 'Could not save: {msg}',
  'gal.open': 'Enlarge',
  'gal.download': 'Download this frame',
  'gal.frameAlt': 'Frame {n}, {time}',

  'lb.prev': 'Previous',
  'lb.next': 'Next',
  'lb.select': 'Select',
  'lb.selected': 'Selected',
  'lb.download': 'Download',
  'lb.delete': 'Delete',
  'lb.close': 'Close',

  'confirm.remove': 'Remove "{name}" and its {n} extracted frames?',
  'confirm.large': '{n} frames will be extracted. This may take a while and use a lot of disk space. Continue?',
  'confirm.replace': 'The {n} frames already extracted from this video will be deleted and extracted again. Continue?',

  'foot.text': 'Stillcut is open source and runs entirely in your browser. Temporary frames are deleted when you close the page.',
  'foot.memory': 'This browser does not support temporary file storage, so frames are kept in memory.',
  'foot.source': 'Source code',

  'err.noVideo': 'No readable video found in this file.',
  'err.decode': 'This video could not be decoded in the browser.',
  'err.encode': 'The image could not be encoded.',
  'err.canvas': 'The browser cannot process images.',
  'err.missing': 'Frame not found.',
};

const DICTS: Record<Lang, Dict> = { tr, en };
const STORAGE_KEY = 'stillcut-lang';

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'tr' || saved === 'en') return saved;
  } catch {
    /* yoksay */
  }
  return navigator.language?.toLowerCase().startsWith('tr') ? 'tr' : 'en';
}

export type T = (key: string, vars?: Record<string, string | number>) => string;

interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: T;
  /** Yerel sayı biçimi (TR: 0,5 · EN: 0.5). */
  num: (n: number, digits?: number) => string;
}

const I18n = createContext<Ctx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    document.documentElement.lang = l;
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      /* yoksay */
    }
  }, []);

  const value = useMemo<Ctx>(() => {
    document.documentElement.lang = lang;
    const dict = DICTS[lang];
    const t: T = (key, vars) => {
      const one = vars && vars.n === 1 ? dict[`${key}_one`] : undefined;
      let s = one ?? dict[key] ?? tr[key] ?? key;
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
      return s;
    };
    const fmt = new Intl.NumberFormat(lang === 'tr' ? 'tr-TR' : 'en-US', { maximumFractionDigits: 2 });
    const num = (n: number, digits?: number) =>
      digits === undefined ? fmt.format(n) : new Intl.NumberFormat(lang === 'tr' ? 'tr-TR' : 'en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
    return { lang, setLang, t, num };
  }, [lang, setLang]);

  return <I18n.Provider value={value}>{children}</I18n.Provider>;
}

export function useI18n(): Ctx {
  const c = useContext(I18n);
  if (!c) throw new Error('I18nProvider missing');
  return c;
}

/** Hata mesajı bir çeviri anahtarıysa çevirir, değilse olduğu gibi döndürür. */
export function errorText(t: T, e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  return msg.startsWith('err.') ? t(msg) : msg;
}
