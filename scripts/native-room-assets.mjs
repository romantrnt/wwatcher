import {mkdir,copyFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
for(const [name,source] of [['dark','devault-tiles'],['light','devault-light']])for(const[extension,suffix]of[['mp4',''],['webp','-poster']]){
 const from=new URL(`public/art/${source}${suffix}.${extension}`,root);
 for(const folder of ['native/android/app/src/main/assets/ambient','native/desktop/setup-assets']){
  const target=new URL(folder+'/',root);await mkdir(target,{recursive:true});await copyFile(from,new URL(`${name}.${extension}`,target));
 }
}
