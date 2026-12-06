import {defineConfig} from 'vite';
import {resolve} from 'node:path';
export default defineConfig({build:{rollupOptions:{input:{index:resolve('index.html'),app:resolve('app.html')},output:{entryFileNames:'assets/[name]-[hash].js',chunkFileNames:'assets/shared-[hash].js'}}}});
