// One bounded check of the production verifier, using an ephemeral test key only.
import {generateKeyPairSync,sign,constants} from 'node:crypto';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import{join}from'node:path';import{spawnSync}from'node:child_process';
const program=process.argv[2];if(!program)throw Error('Pass the native wwatcher-update-check executable');
const dir=mkdtempSync(join(tmpdir(),'wwatcher-update-check-'));
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:3072});
const payload=Buffer.from('wwatcher-update-v1\ntag=v0.3.0-rc.2\ncode=17\nlinux_size=1024\nlinux_sha256='+'a'.repeat(64)+'\nwindows_size=1024\nwindows_sha256='+'b'.repeat(64)+'\nandroid_size=1024\nandroid_sha256='+'c'.repeat(64)+'\n');
const signed=Buffer.concat([Buffer.from(sign('sha256',payload,{key:privateKey,padding:constants.RSA_PKCS1_PADDING}).toString('base64')+'\n'),payload]);
try{
 const key=join(dir,'test-public.pem');writeFileSync(key,publicKey.export({type:'spki',format:'pem'}),{mode:0o600});
 const wrong=join(dir,'wrong-public.pem');writeFileSync(wrong,generateKeyPairSync('rsa',{modulusLength:2048}).publicKey.export({type:'spki',format:'pem'}),{mode:0o600});
 const check=(name,bytes,pub,expected)=>{const file=join(dir,name);writeFileSync(file,bytes,{mode:0o600});const result=spawnSync(program,[file,pub,process.platform==='win32'?'windows':'linux'],{encoding:'utf8',timeout:10000});if(result.status!==expected)throw Error(name+': unexpected verifier result '+result.status+' '+result.stderr);};
 check('valid',signed,key,0);const corrupted=Buffer.from(signed);corrupted[corrupted.length-4]^=1;
 check('corrupted',corrupted,key,1);check('unsigned',payload,key,1);check('wrong-key',signed,wrong,1);check('oversize',Buffer.alloc(16385,65),key,1);
 console.log('PASS: valid RSA manifest accepted; corrupted, unsigned, wrong-key and oversized data rejected.');
}finally{rmSync(dir,{recursive:true,force:true});}
