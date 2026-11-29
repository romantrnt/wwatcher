import {readFile,writeFile,mkdir} from 'node:fs/promises';
const schema=await readFile(new URL('../native/room-client-v1.schema.json',import.meta.url));
for(const relative of ['../native/desktop/room-client-v1.schema.json','../native/android/app/src/main/assets/room-client-v1.schema.json']){
 const file=new URL(relative,import.meta.url);await mkdir(new URL('.',file),{recursive:true});await writeFile(file,schema);
}
