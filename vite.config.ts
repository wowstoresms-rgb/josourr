import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: '/JOSOUR/',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'copy-unbundled-src-assets-and-project-archive',
        apply: 'build',
        async closeBundle(error?: Error): Promise<void> {
          if (error) {
            return;
          }

          const rootDir = path.resolve(__dirname);
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');

          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          if (!fs.existsSync(distDir)) {
            return;
          }

          const zip = new JSZip();
          const ignoredDirectories = new Set(['node_modules', 'dist', '.git', 'coverage']);
          const ignoredExtensions = new Set(['.zip']);

          const addDirectory = (directory: string, relativeDirectory = ''): void => {
            for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
              if (ignoredDirectories.has(entry.name)) {
                continue;
              }

              const absolutePath = path.join(directory, entry.name);
              const relativePath = relativeDirectory ? `${relativeDirectory}/${entry.name}` : entry.name;

              if (entry.isDirectory()) {
                addDirectory(absolutePath, relativePath);
                continue;
              }

              if (ignoredExtensions.has(path.extname(entry.name).toLowerCase())) {
                continue;
              }

              zip.file(relativePath, fs.readFileSync(absolutePath));
            }
          };

          addDirectory(rootDir);
          const archive = await zip.generateAsync({type: 'nodebuffer', compression: 'DEFLATE'});
          fs.writeFileSync(path.join(distDir, 'josour-github-pages.zip'), archive);
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
