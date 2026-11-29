// Actual packaged client, ordinary locale controls, normal window close and persistent profile.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {createReadStream} from 'node:fs';
import {createHash} from 'node:crypto';
import {mkdtemp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRoomServer} from '../server/index.mjs';
const [artifactArg,outArg]=process.argv.slice(2);assert(artifactArg&&outArg,'Usage: native-locale-smoke.mjs <AppImage-or-EXE> <evidence-dir>');
const artifact=resolve(artifactArg),out=resolve(outArg);await mkdir(out,{recursive:true});const profile=await mkdtemp(join(out,'profile-'));
const wine=process.env.WWATCHER_SMOKE_WINE==='1',platform=wine?'windows-wine':'linux';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE||'/usr/lib/chatgpt/resources/cua_node/lib/node_modules/playwright/index.mjs').href);
const app=createRoomServer();await new Promise(r=>app.server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${app.server.address().port}`;
const hash=createHash('sha256');for await(const chunk of createReadStream(artifact))hash.update(chunk);
const result={artifactSHA256:hash.digest('hex'),sourceSHA:process.env.WWATCHER_CANDIDATE_SHA,artifact,platform,physicalWindows:false,localLoopback:true,checks:[],errors:[]};let child,browser,page,log='';
async function until(fn,timeout=90000){const end=Date.now()+timeout;while(Date.now()<end){try{const v=await fn();if(v)return v;}catch{}await new Promise(r=>setTimeout(r,100));}throw Error('Native locale wait timed out');}
async function stop(){
 if(page&&!page.isClosed())await page.close().catch(()=>{});page=null;
 await browser?.close().catch(()=>{});browser=null;
 if(child&&child.exitCode===null){await Promise.race([once(child,'exit'),new Promise(r=>setTimeout(r,5000))]);if(child.exitCode===null)try{process.kill(-child.pid,'SIGTERM');}catch{}}
 child=null;
}
async function launch(){
 const probe=createServer();await new Promise(r=>probe.listen(0,'127.0.0.1',r));const port=probe.address().port;await new Promise(r=>probe.close(r));
 const profileArg=wine?'Z:'+profile.replaceAll('/','\\'):profile;
 child=spawn(wine?'wine':artifact,[...(wine?[artifact,'--disable-gpu']:['--appimage-extract-and-run']),`--user-data-dir=${profileArg}`,`--remote-debugging-port=${port}`],{env:{...process.env,WWATCHER_URL:'http://127.0.0.1:1/'},detached:true,stdio:['ignore','pipe','pipe']});
 for(const stream of [child.stdout,child.stderr])stream.on('data',c=>log+=c);
 await until(async()=>{const r=await fetch(`http://127.0.0.1:${port}/json/version`);return r.ok;});browser=await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
 page=await until(()=>browser.contexts()[0].pages().find(p=>p.url().startsWith('file:')));page.setDefaultTimeout(20000);page.on('pageerror',e=>result.errors.push(e.message));await page.locator('#nativeLanguage').waitFor();
 assert.equal(await page.evaluate(()=>typeof require+'/'+typeof process),'undefined/undefined');
}
try{
 await launch();
 for(const language of ['ru','en','zh']){
  await page.locator('#nativeLanguage').click();await page.getByRole('option',{name:{ru:'Русский',en:'English',zh:'中文'}[language],exact:true}).click({noWaitAfter:true});
  await page.waitForFunction(code=>document.documentElement.lang===code,language);
  assert.equal((await page.locator('#nativeLanguage').innerText()).trim(),{ru:'RU',en:'EN',zh:'中文'}[language]);
  assert.equal((await page.locator('#server').innerText()).trim(),{ru:'Подключение',en:'Connection',zh:'连接'}[language]);
  await until(async()=>JSON.parse(await readFile(join(profile,'ui-language.json'),'utf8')).language===language,5000);
  await page.screenshot({path:join(out,`${platform}-native-${language}.png`)});
  await stop();await launch();await page.waitForFunction(code=>document.documentElement.lang===code,language);
  if(language==='zh'){await page.locator('#nativeLanguage').click();await page.screenshot({path:join(out,`${platform}-native-options-zh.png`)});await page.keyboard.press('Escape');}
  result.checks.push({language,nativeSettingsTranslated:true,nativeCommandPersisted:true,normalWindowCloseAndProcessRestart:true});
 }
 await page.locator('#custom > summary').click();await page.locator('#address').fill(origin);await page.locator('form button[type=submit]').click();
 await page.waitForURL(origin+'/');await page.locator('#language .locale-trigger').waitFor();
 assert.equal(await page.evaluate(()=>typeof require+'/'+typeof process),'undefined/undefined');
 await page.waitForFunction(()=>document.documentElement.lang==='zh');
 result.connectedRendererLanguage=await page.locator('html').getAttribute('lang');
 assert.equal(result.connectedRendererLanguage,'zh','Native language choice must survive first connection to the room renderer');
 if(process.env.WWATCHER_NATIVE_ROOM_CAPTURE==='1'){
  await page.getByRole('button',{name:/^(Начать просмотр|Start watching|开始观看)$/i}).click();await page.locator('#hostChoice').click();await page.waitForURL(/\/r\//);await page.locator('#room').waitFor();
  assert.equal(await page.locator('#sourceDialog').evaluate(el=>el.open),false,'Empty room must not force a source sheet');
  if(await page.locator('html').getAttribute('data-theme')!=='light')await page.locator('#theme button').click();
  await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');await page.evaluate(()=>document.fonts.ready);
  await page.waitForFunction(()=>{const v=document.getElementById('ambientAscii');return !v||v.readyState>=2;});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.screenshot({path:join(out,`${platform}-room-light-zh.png`)});result.checks.push({emptyRoomNoAutomaticModal:true,roomLightCapture:true});
 }
 assert.deepEqual(result.errors,[]);result.status='passed';
}catch(error){result.status='failed';result.failure=String(error.stack);process.exitCode=1;}
finally{await stop();await app.close();await writeFile(join(out,'locale-result.json'),JSON.stringify(result,null,2)+'\n');await writeFile(join(out,'launch.log'),log);console.log(JSON.stringify(result));}
