#!/usr/bin/env node
// Separate TLS sidecar; never edits Caddy, certificates, firewall or application data.
import tls from 'node:tls';
import net from 'node:net';
import {readFile,stat} from 'node:fs/promises';
import {X509Certificate} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export async function createCandidateBridge({certFile,keyFile,serverName,backendPort,port=8443,host='127.0.0.1'}) {
 if(!Number.isInteger(backendPort)||backendPort<1024||backendPort>65535||[8787,port].includes(backendPort))throw Error('Use a separate loopback candidate backend port');
 if(!Number.isInteger(port)||port<0||port>65535||port>0&&port<1024)throw Error('Candidate TLS must not bind privileged production ports');
 if(!serverName||!net.isIP(serverName)&&!(/^[a-z0-9.-]+$/i.test(serverName)))throw Error('Explicit candidate certificate hostname/IP required');
 async function credentials(){
  const mode=await stat(keyFile);
  if(!mode.isFile()||mode.mode&0o077)throw Error('TLS key must remain owner-only');
  const [cert,key]=await Promise.all([readFile(certFile),readFile(keyFile)]);
  const leaf=new X509Certificate(cert);
  if(Date.parse(leaf.validFrom)>Date.now()||Date.parse(leaf.validTo)<=Date.now())throw Error('Certificate is not currently valid');
  if(!(net.isIP(serverName)?leaf.checkIP(serverName):leaf.checkHost(serverName)))throw Error('Certificate does not cover candidate hostname/IP');
  return {cert,key,minVersion:'TLSv1.2',ALPNProtocols:['http/1.1'],handshakeTimeout:10000};
 }
 const sockets=new Set();
 const server=tls.createServer(await credentials(),front=>{
  const back=net.connect({host:'127.0.0.1',port:backendPort});
  sockets.add(front);sockets.add(back);
  const end=()=>{front.destroy();back.destroy();sockets.delete(front);sockets.delete(back);};
  front.on('error',end);back.on('error',end);front.on('close',end);back.on('close',end);
  front.setTimeout(120000,end);back.setTimeout(120000,end);
  // Raw decrypted HTTP/1.1 streams preserve Host, Origin, URLs and WebSocket upgrades.
  front.pipe(back).pipe(front);
 });
 server.maxConnections=64;
 server.on('tlsClientError',(_error,socket)=>socket.destroy());
 await new Promise((done,fail)=>{server.once('error',fail);server.listen(port,host,done);});
 return {server,reload:async()=>server.setSecureContext(await credentials()),close:()=>new Promise(done=>{for(const s of sockets)s.destroy();server.close(done);})};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const bridge=await createCandidateBridge({certFile:process.env.WWATCHER_CANDIDATE_TLS_CERT,keyFile:process.env.WWATCHER_CANDIDATE_TLS_KEY,serverName:process.env.WWATCHER_CANDIDATE_SERVER_NAME,backendPort:Number(process.env.WWATCHER_CANDIDATE_BACKEND_PORT||18787),port:Number(process.env.WWATCHER_CANDIDATE_TLS_PORT||8443),host:process.env.WWATCHER_CANDIDATE_BIND||'127.0.0.1'});
  console.log(JSON.stringify({service:'wwatcher isolated candidate TLS',port:bridge.server.address().port,backend:'loopback only',requestLogging:false}));
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>bridge.close().then(()=>process.exit(0)));
  process.on('SIGHUP',()=>bridge.reload().catch(()=>console.error('Candidate TLS reload failed; previous context retained')));
 }catch(error){console.error('Candidate TLS startup failed: '+error.message);process.exitCode=1;}
}
