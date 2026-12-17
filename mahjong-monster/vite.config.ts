import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' にしておくと、できあがったファイルをどのフォルダに置いても動く
export default defineConfig({
  base: './',
  plugins: [react()],
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
