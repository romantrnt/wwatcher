import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root = fileURLToPath(new URL('..', import.meta.url));
await build({entryPoints:['ui/knowns/entry.tsx'],absWorkingDir:root,bundle:true,minify:true,format:'esm',jsx:'automatic',legalComments:'inline',alias:{'@':'./ui/knowns'},outdir:'public',entryNames:'knowns-action'});
const result=spawnSync('tailwindcss',['-i','ui/knowns/tailwind.css','-o','public/knowns-action.css','--minify'],{cwd:root,stdio:'inherit'});
if(result.status!==0) process.exit(result.status||1);
