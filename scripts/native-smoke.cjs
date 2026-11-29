#!/usr/bin/env node
// Exercise the shipped Linux entry point with a disposable loopback fixture.
const {spawn} = require('node:child_process');
const {createServer} = require('node:http');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const delay = ms => new Promise(r => setTimeout(r, ms));
const artifact = process.argv[2];
if (!artifact) throw Error('Usage: node scripts/native-smoke.cjs /absolute/path/to/wwatcher.AppImage [evidence-dir]');
const output = path.resolve(process.argv[3] || 'dist/native/verification');
async function until(fn) {
  const deadline = Date.now() + (process.env.WWATCHER_SMOKE_WINE==='1'?90000:30000);
  while (Date.now() < deadline) { try { const value = await fn(); if(value) return value; } catch {} await delay(200); }
  throw Error('Timed out waiting for native client');
}
(async () => {
  await fs.mkdir(output, {recursive:true});
  const profile = await fs.mkdtemp(path.join(os.tmpdir(),'wwatcher-smoke-'));
  const smokeTitle = `wwatcher smoke room ${Date.now()}`;
  let fixtureUserAgent;
  const server = createServer((req,res) => { fixtureUserAgent=req.headers['user-agent']; res.setHeader('Content-Type','text/html'); res.end(`<!doctype html><title>${smokeTitle}</title><h1>Connected to the test room</h1>`); });
  await new Promise(r => server.listen(0,'127.0.0.1',r));
  const live = process.env.WWATCHER_SMOKE_URL;
  const url = live || `http://127.0.0.1:${server.address().port}/room/native-smoke`;
  const wine=process.env.WWATCHER_SMOKE_WINE==='1';
  const platform=wine?'windows-wine':'linux';
  const profileArg=wine?'Z:'+profile.replaceAll('/','\\'):profile;
  let debugPort=0;
  if(wine){
    const probe=createServer();
    await new Promise((resolve,reject)=>{probe.once('error',reject);probe.listen(0,'127.0.0.1',resolve);});
    debugPort=probe.address().port;
    await new Promise(resolve=>probe.close(resolve));
  }
  const launchArgs=[...(wine?[path.resolve(artifact),'--disable-gpu']:['--appimage-extract-and-run']),`--user-data-dir=${profileArg}`,`--remote-debugging-port=${debugPort}`];
  const child = spawn(wine?'wine':path.resolve(artifact), launchArgs, {env:{...process.env, WWATCHER_URL:'http://127.0.0.1:1/'},detached:true,stdio:['ignore','pipe','pipe']});
  let log = '';
  for(const stream of [child.stdout,child.stderr]) stream.on('data',chunk=>{log+=chunk;});
  let ws;
  try {
    const port = debugPort || await until(() => /DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/.exec(log)?.[1]);
    const target = await until(async()=> (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t=>t.type==='page'));
    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
    let id=0;const pending=new Map();
    ws.onmessage=e=>{const r=JSON.parse(e.data);if(r.id){const p=pending.get(r.id);pending.delete(r.id);clearTimeout(p.timer);r.error?p.reject(Error(JSON.stringify(r.error))):p.resolve(r.result);}};
    const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;const timer=setTimeout(()=>{pending.delete(n);reject(Error(`CDP timeout: ${method}`));},5000);pending.set(n,{resolve,reject,timer});ws.send(JSON.stringify({id:n,method,params}));});
    const evaluate=async expression=>(await call('Runtime.evaluate',{expression,returnByValue:true})).result.value;
    await until(()=>evaluate("!!document.querySelector('#connection:not([hidden])') && !!document.querySelector('form')"));
    if(process.env.WWATCHER_SMOKE_TAG) assert.equal(await evaluate("new URL(location.href).searchParams.get('version')"),process.env.WWATCHER_SMOKE_TAG);
    assert.equal(await evaluate("typeof require + '/' + typeof process"),'undefined/undefined');
    const screenshot=await call('Page.captureScreenshot',{format:'png'});
    await fs.writeFile(path.join(output,`${platform}-setup.png`),Buffer.from(screenshot.data,'base64'));
    await evaluate("document.querySelector('input').value='http://example.com'; document.querySelector('form').requestSubmit()");
    await until(()=>evaluate("document.querySelector('#error')?.textContent.includes('HTTPS')"));
    await evaluate(`document.querySelector('input').value=${JSON.stringify(url)}; document.querySelector('form').requestSubmit()`);
    await until(()=>evaluate(live ? `location.href === ${JSON.stringify(url)} && !document.querySelector('#connection')` : `document.title === ${JSON.stringify(smokeTitle)}`));
    assert.equal(await evaluate('location.href'),url);
    if(process.env.WWATCHER_SMOKE_CLIENT){
      const marker='wwatcher/'+process.env.WWATCHER_SMOKE_CLIENT;
      assert.ok((await evaluate('navigator.userAgent')).endsWith(marker));
      if(!live) assert.ok(fixtureUserAgent.endsWith(marker));
    }
    assert.equal(await evaluate("typeof require + '/' + typeof process"),'undefined/undefined');
    assert.equal(JSON.parse(await fs.readFile(path.join(profile,'server.json'),'utf8')).url,url);
    const roomShot=await call('Page.captureScreenshot',{format:'png'});
    await fs.writeFile(path.join(output,`${platform}-room.png`),Buffer.from(roomShot.data,'base64'));
    await fs.writeFile(path.join(output,`${platform}-smoke.json`),JSON.stringify({artifact:path.basename(artifact),clientHint:process.env.WWATCHER_SMOKE_CLIENT||null,userAgent:await evaluate('navigator.userAgent'),time:new Date().toISOString(),checks:[wine?'Portable EXE entry point launches under Wine':'AppImage entry point launches with sandbox','setup screen renders','public HTTP URL rejected','loopback room form submission navigates','URL saved in disposable profile','remote page has no Node globals'],limits:[live ? 'local running backend only; no public HTTPS, playback or microphone test' : 'loopback fixture only; no public backend, playback or microphone test',wine?'Wine only; not physical Windows or Android verification':'not Android or Windows runtime verification','native keyboard shortcut not verified by this CDP smoke']},null,2)+'\n');
    console.log(`PASS: ${platform} launch, setup, validation, room navigation, persistence, Node isolation.`);
  } finally {
    ws?.close(); try{process.kill(-child.pid,'SIGTERM');}catch{} server.close(); server.closeAllConnections();
    await fs.writeFile(path.join(output,`${platform}-launch.log`),log);
    await fs.rm(profile,{recursive:true,force:true});
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
