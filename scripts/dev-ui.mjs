import {watch} from 'node:fs';
import {spawn} from 'node:child_process';
let timer,busy=false,dirty=false;
function build(){if(busy){dirty=true;return;}busy=true;const child=spawn(process.execPath,['scripts/build-knowns.mjs'],{stdio:'inherit'});child.on('exit',code=>{busy=false;console.log(code?'UI build failed; keeping the previous preview.':'UI preview rebuilt.');if(dirty){dirty=false;build();}});}
const queue=()=>{clearTimeout(timer);timer=setTimeout(build,160);};
watch('ui',{recursive:true},queue);
watch('public',(_,name)=>{if(['style.css','app.js','settings.js','source-picker.js','ambient-ascii.js'].includes(name))queue();});
console.log('Watching web UI sources. Preview: http://127.0.0.1:19832/');build();
