/**
 * <video> öğesi yalnızca önizleme (oynatma, konum seçme) için kullanılır.
 * Kare çıkarma için güvenilir değildir: konuma atlarken bazen eski kareyi gösterir.
 */
export function canPreview(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const v = document.createElement('video');
    v.muted = true;
    v.preload = 'metadata';
    const done = (ok: boolean) => {
      clearTimeout(timer);
      v.removeAttribute('src');
      v.load();
      resolve(ok);
    };
    const timer = setTimeout(() => done(false), 15000);
    v.addEventListener('loadeddata', () => done(v.videoWidth > 0), { once: true });
    v.addEventListener('error', () => done(false), { once: true });
    v.src = url;
  });
}
