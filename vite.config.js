import { defineConfig, loadEnv } from 'vite';
import { resolve } from 'path';
import { repairAfterRelease } from './demo/repairAfterRelease.js';

export default defineConfig(({ mode }) => {
  const release = `release ${new Date().toISOString()}`;
  const env = { ...loadEnv(mode, __dirname, 'VITE_REVIEW_'), ...process.env };
  const key = env.VITE_REVIEW_SUPABASE_PUBLISHABLE_KEY || '';
  let privileged = key.startsWith('sb_secret_');
  if (key.split('.').length === 3) {
    try {
      privileged ||= JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString()).role !== 'anon';
    } catch {
      throw new Error('The reviewer key is not a valid publishable or anonymous key.');
    }
  }
  if (privileged) throw new Error('An owner secret must never be included in the reviewer build. Use the publishable key.');
  return {
  base: './',
  root: 'demo',
  envDir: resolve(__dirname),
  // Chimera's AudioWorklet is an ES module (see demo/vocal/chimera).
  worker: { format: 'es' },
  plugins: [{
    name: 'repair-after-release',
    apply: 'build',
    // For a page from before the scripts' names had a hash. Not needed ten minutes after their first release.
    generateBundle(_, bundle) {
      for (const { isEntry, name, fileName } of Object.values(bundle)) {
        if (isEntry && name !== 'worker') this.emitFile({ type: 'asset', fileName: `${name}.js`, source: `import './${fileName}';` });
      }
    },
    transformIndexHtml: html => html.replace('<script', first => `<script>(${repairAfterRelease})('${release}')</script>\n${first}`),
  }],
  server: {
    allowedHosts: ['unglish.exe.xyz'],
  },
  build: {
    outDir: '../dist-demo',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'demo/index.html'),
        review: resolve(__dirname, 'demo/review.html'),
        vocal: resolve(__dirname, 'demo/vocal.html'),
        worker: resolve(__dirname, 'src/worker-entry.js')
      },
      output: {
        entryFileNames: (chunkInfo) => {
          if (chunkInfo.name === 'worker') {
            return 'unglish-worker.js';
          }
          return 'assets/[name]-[hash].js';
        }
      }
    }
  }
  };
});
