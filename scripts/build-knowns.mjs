import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = fileURLToPath(new URL("..", import.meta.url));
await import("./build-native-copy.mjs");
await import("./native-room-schema.mjs");
await import("./native-room-assets.mjs");
const webBuild = await build({
  entryPoints: { shell: "ui/app.tsx" },
  absWorkingDir: root,
  bundle: true,
  metafile: true,
  splitting: true,
  chunkNames: "ui-chunks/[name]-[hash]",
  entryNames: "[name]-[hash]",
  minify: true,
  format: "esm",
  jsx: "automatic",
  loader:{".css":"text"},
  legalComments: "inline",
  alias: { "@": "./ui/knowns" },
  outdir: "public",
});
const result = spawnSync(
  "tailwindcss",
  [
    "-i",
    "ui/knowns/tailwind.css",
    "-o",
    "public/knowns-action.css",
    "--minify",
  ],
  { cwd: root, stdio: "inherit" },
);
if (result.status !== 0) process.exit(result.status || 1);

// Immutable assets prevent an already-open page from mixing generations.
// Keep prior hashes while this preview is in use: lazy imports in old tabs still need them.
await mkdir(root+"public/ui-assets",{recursive:true});
const shell=Object.entries(webBuild.metafile.outputs).find(([path,info])=>info.entryPoint==="ui/app.tsx"&&path.endsWith(".js"))?.[0];
if(!shell)throw new Error("Shell output missing");
const assets={};
for(const [name,file] of [["knowns","knowns-action.css"],["app","style.css"]]){
 const bytes=await readFile(root+"public/"+file);
 const hash=createHash("sha256").update(bytes).digest("hex").slice(0,12);
 const path=`/ui-assets/${name}-${hash}.css`;await writeFile(root+"public"+path,bytes);assets[name]=path;
}
await writeFile(root+"public/ui-build.json",JSON.stringify({files:[...Object.keys(webBuild.metafile.outputs).map(path=>"/"+path.replace(/^public\//,"")),assets.knowns,assets.app]},null,2));
let html=await readFile(root+"public/index.html","utf8");
html=html.replace(/href="(?:\/knowns-action\.css[^"]*|\/ui-assets\/knowns-[^"]*)"/,`href="${assets.knowns}"`)
 .replace(/href="(?:\/style\.css[^"]*|\/ui-assets\/app-[^"]*)"/,`href="${assets.app}"`)
 .replace(/src="\/shell[^"]*"/,`src="/${shell.replace(/^public\//,"")}"`);
await writeFile(root+"public/index.html.tmp",html);
const {rename}=await import("node:fs/promises");await rename(root+"public/index.html.tmp",root+"public/index.html");

// Native settings use the same original Knowns primitives, with a desktop navigation layout.
await build({entryPoints:['ui/desktop.tsx'],absWorkingDir:root,bundle:true,minify:true,format:'iife',jsx:'automatic',alias:{'@':'./ui/knowns'},loader:{'.png':'dataurl'},outfile:'native/desktop/setup.js'});
const nativeBaseCSS=(await readFile(root+'public/knowns-action.css','utf8'))+'\n'+(await readFile(root+'public/style.css','utf8'))+'\n'+(await readFile(root+'ui/native-desktop.css','utf8'));
async function embedNativeFonts(css){
 const urls=[...new Set([...css.matchAll(/url\(['"]?(\/fonts\/[^)'"\s]+)['"]?\)/g)].map(m=>m[1]))];
 for(const url of urls){const data=await readFile(root+'public'+url);css=css.replaceAll(url,'data:'+(url.endsWith('.ttf')?'font/ttf':'font/woff2')+';base64,'+data.toString('base64'));}
 return css;
}
await writeFile(root+'native/desktop/setup.css',await embedNativeFonts(nativeBaseCSS));

// Local desktop room is its own client UI, not the remote web shell.
await build({entryPoints:['ui/native/desktop-room.tsx'],absWorkingDir:root,bundle:true,minify:true,format:'iife',jsx:'automatic',alias:{'@':'./ui/knowns'},loader:{'.png':'dataurl','.svg':'dataurl'},outfile:'native/desktop/room.js'});
await writeFile(root+'native/desktop/room.css',await embedNativeFonts(nativeBaseCSS+'\n'+await readFile(root+'ui/native/desktop-room.css','utf8')));
