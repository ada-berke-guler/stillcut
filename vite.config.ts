import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** Bu dosyalar ilk kurulumda indirilmez: yalnızca kullanıldığında önbelleğe girer. */
const LAZY_PATTERN = /\/assets\/ffmpeg-core-/;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

/**
 * Derlemenin sonunda dist/sw.js üretir: src/service-worker.js şablonuna, önbelleğe
 * alınacak dosyaların listesini ve içerikten türetilen bir sürüm kimliğini yazar.
 */
function serviceWorker(): Plugin {
  let root = process.cwd();
  let outDir = 'dist';
  return {
    name: 'stillcut-service-worker',
    apply: 'build',
    configResolved(config) {
      root = config.root;
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const urls = walk(outDir)
        .map((p) => '/' + relative(outDir, p).split(sep).join('/'))
        .filter((u) => u !== '/sw.js' && !u.endsWith('.map'))
        .sort();
      const lazy = urls.filter((u) => LAZY_PATTERN.test(u));
      const precache = urls.filter((u) => !LAZY_PATTERN.test(u)).map((u) => (u === '/index.html' ? '/' : u));
      const hash = createHash('sha256');
      for (const u of urls) hash.update(u).update(readFileSync(join(outDir, u)));
      const sw = readFileSync(resolve(root, 'src/service-worker.js'), 'utf8')
        .replaceAll('__VERSION__', hash.digest('hex').slice(0, 12))
        .replaceAll('__PRECACHE__', JSON.stringify(precache))
        .replaceAll('__LAZY__', JSON.stringify(lazy));
      if (/__[A-Z]+__/.test(sw)) throw new Error('sw.js: doldurulmamış yer tutucu kaldı');
      writeFileSync(join(outDir, 'sw.js'), sw);
    },
  };
}

export default defineConfig({
  plugins: [react(), serviceWorker()],
  // ffmpeg.wasm kendi worker'ını oluşturur; Vite'ın ön-paketlemesi bunu bozar.
  optimizeDeps: { exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util'] },
  worker: { format: 'es' },
  build: { chunkSizeWarningLimit: 1000 },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
