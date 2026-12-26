import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// 1つの index.html にまとめるので、どんな静的ホスティングでもそのまま動く
export default defineConfig({
  base: './',
  // GitHub Pages が配信するフォルダ
  build: { outDir: 'docs' },
  plugins: [viteSingleFile()],
});
