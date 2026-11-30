import {defineConfig} from 'vite';
import path from 'node:path';

export default defineConfig({
  publicDir:'asset',
  plugins:[{name:'amost-page-routes',configureServer(server){server.middlewares.use((req,res,next)=>{const route=req.url?.split('?')[0];if(route==='/qa-library')req.url='/index.html';if(['/library','/library/'].includes(route))req.url='/library.html';next();});}}],
  build:{rolldownOptions:{input:{home:path.resolve('index.html'),library:path.resolve('library.html')},output:{entryFileNames:'[name]-[hash].js',chunkFileNames:'chunk-[name]-[hash].js',assetFileNames:'[name]-[hash][extname]'}}},
});
