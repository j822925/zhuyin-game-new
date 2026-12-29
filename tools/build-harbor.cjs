'use strict';
const {build}=require('esbuild'),path=require('node:path'),fs=require('node:fs');
const dir=path.resolve(__dirname,'..');
const out=path.join(dir,'harbor-play.bundle.js');
build({absWorkingDir:dir,entryPoints:['harbor-ui.js'],bundle:true,format:'esm',target:'safari15',write:false,charset:'utf8',legalComments:'none',minify:true,metafile:true}).then(r=>{
 const b=Buffer.from(r.outputFiles[0].contents);
 if(process.argv.includes('--apply'))fs.writeFileSync(out,b);
 else if(!fs.existsSync(out)||fs.readFileSync(out,'utf8').replaceAll('\r\n','\n')!==b.toString())throw Error('Harbor build differs. Verify sources and use --apply.');
 console.log('Harbor verified',Object.keys(r.metafile.inputs).length,'modules',b.length,'bytes',require('node:zlib').gzipSync(b).length,'gzip');
});