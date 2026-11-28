#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const root = path.resolve(__dirname, '../dist/native');
const files = fs.readdirSync(root).filter(n=>/^wwatcher-.*\.(AppImage|exe|apk)$/.test(n)).sort();
if(!files.length) throw Error('No wwatcher native artifacts found');
(async()=>{
 const records=[];
 for(const name of files){
  const hash=createHash('sha256');
  for await(const chunk of fs.createReadStream(path.join(root,name))) hash.update(chunk);
  records.push({file:name,bytes:fs.statSync(path.join(root,name)).size,sha256:hash.digest('hex')});
 }
 fs.writeFileSync(path.join(root,'SHA256SUMS'), records.map(r=>`${r.sha256}  ${r.file}\n`).join(''));
 fs.writeFileSync(path.join(root,'artifacts.json'),JSON.stringify({product:'wwatcher',artifacts:records},null,2)+'\n');
 console.log(`Recorded SHA256 for ${records.length} native artifact(s).`);
})().catch(e=>{console.error(e);process.exitCode=1;});
