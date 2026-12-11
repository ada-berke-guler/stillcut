export interface SaveItem {
  name: string;
  size: number;
  getBlob: () => Promise<Blob>;
}

type Progress = (done: number, total: number) => void;

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

type DirPicker = (opts?: { id?: string; mode?: 'read' | 'readwrite' }) => Promise<FileSystemDirectoryHandle>;

export const canPickFolder = typeof window !== 'undefined' && 'showDirectoryPicker' in window;

/** Kullanıcının seçtiği konumda "<klasör>" oluşturup kareleri doğrudan içine yazar (Chrome/Edge). */
export async function saveToFolder(folder: string, items: SaveItem[], onProgress: Progress): Promise<string> {
  const picker = (window as unknown as { showDirectoryPicker: DirPicker }).showDirectoryPicker;
  const root = await picker({ id: 'stillcut', mode: 'readwrite' });
  const dir = await root.getDirectoryHandle(folder, { create: true });
  for (let i = 0; i < items.length; i++) {
    const fh = await dir.getFileHandle(items[i].name, { create: true });
    const w = await fh.createWritable();
    await w.write(await items[i].getBlob());
    await w.close();
    onProgress(i + 1, items.length);
  }
  return `${root.name}/${folder}`;
}

/** ZIP biçimi 4 GB'ı aşamadığı için büyük seçimler parçalara bölünür. */
const PART_LIMIT = 1.8 * 1024 ** 3;

async function buildZip(folder: string, items: SaveItem[], tick: () => void): Promise<Blob> {
  // ZIP kütüphanesi yalnızca gerektiğinde yüklenir.
  const { Zip, ZipPassThrough } = await import('fflate');
  const parts: Uint8Array[] = [];
  let resolveDone!: () => void;
  let rejectDone!: (e: unknown) => void;
  const done = new Promise<void>((res, rej) => {
    resolveDone = res;
    rejectDone = rej;
  });
  const zip = new Zip((err, data, final) => {
    if (err) return rejectDone(err);
    parts.push(data);
    if (final) resolveDone();
  });
  for (const it of items) {
    // Görüntüler zaten sıkıştırılmış: yeniden sıkıştırmadan (store) ekle.
    const entry = new ZipPassThrough(`${folder}/${it.name}`);
    zip.add(entry);
    entry.push(new Uint8Array(await (await it.getBlob()).arrayBuffer()), true);
    tick();
  }
  zip.end();
  await done;
  return new Blob(parts as BlobPart[], { type: 'application/zip' });
}

export async function downloadZip(folder: string, items: SaveItem[], onProgress: Progress) {
  const groups: SaveItem[][] = [[]];
  let size = 0;
  for (const it of items) {
    if (size + it.size > PART_LIMIT && groups[groups.length - 1].length) {
      groups.push([]);
      size = 0;
    }
    groups[groups.length - 1].push(it);
    size += it.size;
  }
  let done = 0;
  for (let g = 0; g < groups.length; g++) {
    const blob = await buildZip(folder, groups[g], () => onProgress(++done, items.length));
    const name = groups.length > 1 ? `${folder}_parca${g + 1}.zip` : `${folder}.zip`;
    downloadBlob(blob, name);
  }
}
