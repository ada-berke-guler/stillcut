/**
 * Çıkarılan tam çözünürlüklü kareler için geçici depo.
 * Mümkünse tarayıcının özel dosya sistemi (OPFS) kullanılır: binlerce 4K kare
 * RAM'i doldurmaz. Desteklenmiyorsa bellekte tutulur.
 * Hiçbir şey cihazdan dışarı çıkmaz; sekme kapanınca bir sonraki açılışta silinir.
 */
export interface FrameStore {
  kind: 'opfs' | 'memory';
  put(key: string, blob: Blob): Promise<void>;
  get(key: string): Promise<Blob>;
  remove(key: string): Promise<void>;
}

const ROOT = 'stillcut-temp';
const LOCK_PREFIX = 'stillcut-session-';

class MemoryStore implements FrameStore {
  kind = 'memory' as const;
  private map = new Map<string, Blob>();
  async put(key: string, blob: Blob) {
    this.map.set(key, blob);
  }
  async get(key: string) {
    const b = this.map.get(key);
    if (!b) throw new Error('err.missing');
    return b;
  }
  async remove(key: string) {
    this.map.delete(key);
  }
}

class OpfsStore implements FrameStore {
  kind = 'opfs' as const;
  constructor(private dir: FileSystemDirectoryHandle) {}
  async put(key: string, blob: Blob) {
    const fh = await this.dir.getFileHandle(key, { create: true });
    const w = await fh.createWritable();
    await w.write(blob);
    await w.close();
  }
  async get(key: string) {
    const fh = await this.dir.getFileHandle(key);
    return fh.getFile();
  }
  async remove(key: string) {
    try {
      await this.dir.removeEntry(key);
    } catch {
      /* zaten yok */
    }
  }
}

async function openOpfs(): Promise<FrameStore> {
  const root = await navigator.storage.getDirectory();
  const base = await root.getDirectoryHandle(ROOT, { create: true });
  const session = crypto.randomUUID();

  // Bu oturumun klasörünü sekme açık kaldıkça kilitli tut.
  const locks = navigator.locks;
  if (locks) {
    await new Promise<void>((resolve) => {
      locks.request(LOCK_PREFIX + session, () => {
        resolve();
        return new Promise<void>(() => {});
      });
    });
    // Kapanmış eski oturumlardan kalan kareleri temizle (açık sekmelere dokunma).
    const held = new Set(((await locks.query()).held ?? []).map((l) => l.name));
    const iter = (base as unknown as { keys(): AsyncIterable<string> }).keys();
    for await (const name of iter) {
      if (!held.has(LOCK_PREFIX + name)) {
        await base.removeEntry(name, { recursive: true }).catch(() => {});
      }
    }
  }

  const dir = await base.getDirectoryHandle(session, { create: true });
  const store = new OpfsStore(dir);
  // createWritable desteğini sına (bazı eski tarayıcılarda yok).
  await store.put('__test', new Blob(['ok']));
  await store.remove('__test');
  return store;
}

let storePromise: Promise<FrameStore> | null = null;

export function getStore(): Promise<FrameStore> {
  if (!storePromise) {
    storePromise = openOpfs().catch((e) => {
      console.warn('OPFS kullanılamıyor, kareler bellekte tutulacak.', e);
      return new MemoryStore();
    });
  }
  return storePromise;
}
