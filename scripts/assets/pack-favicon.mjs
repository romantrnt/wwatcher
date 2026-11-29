// Pack lossless PNG payloads into ICO. The approved, cleaned monogram pixels live in public/brand/favicon.
import {execFileSync} from 'node:child_process';
import {writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const sizes=[16,24,32,48,64,128,256];
for(const [ink,file]of [['black','favicon.ico'],['white','favicon-dark.ico']]){
 const images=sizes.map(size=>execFileSync('magick',[`public/brand/favicon/ww-${ink}.png`,'-resize',`${size}x${size}`,'png:-']));
 const header=Buffer.alloc(6+16*sizes.length);header.writeUInt16LE(1,2);header.writeUInt16LE(sizes.length,4);
 let offset=header.length;
 images.forEach((bytes,index)=>{const size=sizes[index],at=6+index*16;header[at]=size===256?0:size;header[at+1]=size===256?0:size;header.writeUInt16LE(1,at+4);header.writeUInt16LE(32,at+6);header.writeUInt32LE(bytes.length,at+8);header.writeUInt32LE(offset,at+12);offset+=bytes.length;});
 await writeFile('public/'+file,Buffer.concat([header,...images]));
}
const path='docs/assets/brand/favicon.json',manifest=JSON.parse(await readFile(path,'utf8'));
for(const file of Object.keys(manifest.files)){const bytes=await readFile(file);manifest.files[file]={sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length};}
manifest.icoSizes=sizes;manifest.icoEncoding='Lossless PNG payloads, original transparent monogram proportions';
await writeFile(path,JSON.stringify(manifest,null,2)+'\n');
