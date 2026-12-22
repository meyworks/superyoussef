import {defineConfig} from 'vite';
import {pwaPlugin} from './scripts/pwa-plugin.js';
import {readFileSync} from 'node:fs';
const {version}=JSON.parse(readFileSync(new URL('./package.json',import.meta.url),'utf8'));
export default defineConfig(({mode})=>({base:mode==='github-pages'?'/superyoussef/':'./',define:{__APP_VERSION__:JSON.stringify(version)},plugins:[pwaPlugin(version)],server:{watch:{ignored:['**/dist/**','**/dist-pages/**','**/deploy/**','**/qa/**','**/recovery/**']},host:'0.0.0.0',port:5173,strictPort:true,fs:{deny:['.env','.env.*','*.{crt,pem,key,pfx}','**/.git/**','**/references/**','**/art/source/**','**/snapshots/**','**/qa/**','**/deploy/**','**/recovery/**','**/art/audio-sources/**']}},preview:{host:'0.0.0.0',port:4174,strictPort:true},build:{outDir:mode==='github-pages'?'dist-pages':'dist',chunkSizeWarningLimit:1600,rollupOptions:{output:{manualChunks:{phaser:['phaser']}}}}}));
