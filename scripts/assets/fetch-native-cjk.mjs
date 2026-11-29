// Manual asset refresh only. Production builds remain entirely offline.
import{readFile,readdir,writeFile}from'node:fs/promises';import{execFileSync}from'node:child_process';import{createHash}from'node:crypto';
const files=['public/settings.js','ui/native-copy.json',...(await readdir('ui')).filter(n=>n.endsWith('.tsx')).map(n=>'ui/'+n)];
const source=(await Promise.all(files.map(f=>readFile(f,'utf8')))).join('\n');const text=[...new Set(source.match(/[\u2e80-\u9fff\uff00-\uffef]/g)||[])].sort().join('');
const url='https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400&display=swap&text='+encodeURIComponent(text);
let css=execFileSync('curl',['-L','--fail','--max-time','30','-sS','-A','Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',url],{encoding:'utf8'});
for(const remote of new Set([...css.matchAll(/url\((https:\/\/[^)]+)\)/g)].map(m=>m[1]))){const bytes=execFileSync('curl',['-L','--fail','--max-time','30','-sS',remote]);const name='noto-sans-sc-'+createHash('sha256').update(bytes).digest('hex').slice(0,10)+'.woff2';await writeFile('public/fonts/'+name,bytes);css=css.replaceAll(remote,'/fonts/'+name);}
let style=await readFile('public/style.css','utf8');style=style.replace(/@font-face\s*\{\s*font-family: 'Noto Sans SC';.*?\}/s,css.trim());await writeFile('public/style.css',style);console.log('Noto Sans SC updated:',text.length,'interface glyphs');
