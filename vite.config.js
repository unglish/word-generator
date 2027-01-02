import { defineConfig, loadEnv, transformWithEsbuild } from 'vite';
import { resolve } from 'path';
import { repairPage } from './demo/repairPage.js';
import { untilConnected } from './demo/untilConnected.js';

export default defineConfig(({ mode }) => {
  const release = `release ${new Date().toISOString()}`;
  const env = { ...loadEnv(mode, __dirname, 'VITE_REVIEW_'), ...process.env };
  const key = env.VITE_REVIEW_SUPABASE_PUBLISHABLE_KEY || '';
  const isAnonymousToken = /"role":\s*"anon"/.test(Buffer.from(key.split('.')[1] ?? '', 'base64url').toString());
  if (key && !key.startsWith('sb_publishable_') && !isAnonymousToken) {
    throw new Error('Only a publishable or anonymous key may be in the reviewer build, and never an owner secret.');
  }
  return {
  base: './',
  root: 'demo',
  envDir: resolve(__dirname),
  // Chimera's AudioWorklet is an ES module (see demo/vocal/chimera).
  worker: { format: 'es' },
  plugins: [{
    name: 'repair-page',
    apply: 'build',
    async transformIndexHtml(html) {
      // Minified, because every visitor downloads it and hardly anybody needs it.
      const { code } = await transformWithEsbuild(`(${repairPage})(${untilConnected}, '${release}')`, 'repairPage.js', { minify: true });
      return html.replace('<script', first => `<script>${code}</script>\n${first}`);
    },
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
        yule: resolve(__dirname, 'demo/yule.html'),
        nye: resolve(__dirname, 'demo/nye.html'),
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
