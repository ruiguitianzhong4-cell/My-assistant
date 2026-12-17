import { defineConfig } from 'vitest/config';

export default defineConfig({
  // 相対パスで出力する（GitHub Pages のサブフォルダや Capacitor の www/ でもそのまま動くように）
  base: './',
  build: { outDir: 'dist', target: 'es2020' },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.ts'],
  },
});
