import{readFileSync as R,writeFileSync,readdirSync}from'node:fs';import{createHash}from'node:crypto';
const files=['index.html','style.css','theme.js','local.js','store.js','brand.js','drive.js','app.js','install.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png',...readdirSync('fonts').filter(f=>f.endsWith('.woff2')).sort().map(f=>'fonts/'+f)];
const h=createHash('sha256');for(const f of[...files,'sw.src.js'])h.update(R(f));
const v=h.digest('hex').slice(0,10);
writeFileSync('sw.js',R('sw.src.js','utf8').split('\n').slice(1).join('\n').replace('__V__',v).replace('__FILES__',JSON.stringify(['./',...files.slice(1)])));console.log('sw.js',v);
