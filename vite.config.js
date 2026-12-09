import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
    plugins: [vue()],
    base: './',
    build: {
        outDir: 'build',
        emptyOutDir: true
    },
    server: {
        port: 5190,
        strictPort: true
    }
});
