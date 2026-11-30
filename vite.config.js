import {defineConfig} from 'vite';
import path from 'node:path';

export default defineConfig({
  publicDir:'asset',
  plugins:[{name:'amost-page-routes',configureServer(server){server.middlewares.use((req,res,next)=>{const route=req.url?.split('?')[0];if(['/','/index.html','/qa-library'].includes(route))req.url='/html/index.html';if(['/library','/library/'].includes(route))req.url='/html/library.html';next();});}}],
  build:{rolldownOptions:{input:{home:path.resolve('html/index.html'),library:path.resolve('html/library.html')},output:{entryFileNames:'js/[name]-[hash].js',chunkFileNames:'js/[name]-[hash].js',assetFileNames:asset=>asset.name?.endsWith('.css')?'css/[name]-[hash][extname]':'asset/[name]-[hash][extname]'}}},
});
