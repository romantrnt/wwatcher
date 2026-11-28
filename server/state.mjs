import { mkdir, open, readFile, rename, unlink } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
const isID=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{24}$/.test(s);

export async function openStateFile(file) {
  const target=resolve(file);
  let saved=[];
  try {
    const snapshot=JSON.parse(await readFile(target,'utf8'));
    if(snapshot.schema!==1||!Array.isArray(snapshot.rooms)||snapshot.rooms.length>1000)throw new Error('unsupported wwatcher room snapshot');
    saved=snapshot.rooms;
  } catch(e){ if(e.code!=='ENOENT')throw e; }
  await mkdir(dirname(target),{recursive:true,mode:0o700});
  return {
    rooms:saved.filter(r=>r&&isID(r.id)&&Number.isFinite(r.lastActivity)&&r.state&&Number.isFinite(r.state.updatedAt)&&Array.isArray(r.members)&&r.members.length<=100&&Array.isArray(r.chat)),
    async write(rooms) {
      const tmp=target+'.'+randomBytes(8).toString('hex')+'.tmp';
      try {
        const fd=await open(tmp,'wx',0o600);
        try {await fd.writeFile(JSON.stringify({schema:1,rooms}));await fd.sync();}
        finally{await fd.close();}
        await rename(tmp,target);
      } finally {await unlink(tmp).catch(e=>{if(e.code!=='ENOENT')throw e;});}
    },
  };
}
