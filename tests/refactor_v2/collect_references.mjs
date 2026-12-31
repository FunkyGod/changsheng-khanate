import fs from 'node:fs';import path from 'node:path';import {ROOT,sha} from './lib/session.mjs';
const data=JSON.parse(fs.readFileSync(path.join(ROOT,'reference_sources.json'),'utf8'));fs.mkdirSync(path.join(ROOT,'references'),{recursive:true});
for(const ref of data.references){ref.file='references/ref_'+ref.id+'.jpg';fs.copyFileSync(ref.hostPath,path.join(ROOT,ref.file));ref.sha256=sha(path.join(ROOT,ref.file));}
fs.writeFileSync(path.join(ROOT,'references/manifest.json'),JSON.stringify(data,null,2));console.log('6 user references copied into tests/refactor_v2/references, with original URI/hash');
