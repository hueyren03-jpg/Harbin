import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
 plugins:[react()],
 optimizeDeps:{include:['maplibre-gl','three/addons/loaders/GLTFLoader.js']},
 server:{host:'127.0.0.1'},
 preview:{host:'127.0.0.1'},
 build:{rollupOptions:{output:{manualChunks(id){if(id.endsWith('/src/data/atlas.json'))return 'atlas-geometry';}}}},
});
