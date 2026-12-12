import {createRequire} from 'node:module';
const {build}=createRequire(import.meta.url)('esbuild');
await build({entryPoints:['adventure-gallery.js'],outfile:'adventure-gallery-stride.bundle.js',bundle:true,minify:true,format:'esm',target:'safari15',charset:'utf8'});
