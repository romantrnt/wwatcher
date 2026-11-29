// Compare the two ordinary landing entry paths, including press, focus, close and reduced motion.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const base=process.env.WWATCHER_BASE||'http://127.0.0.1:19832';assert(['127.0.0.1','localhost'].includes(new URL(base).hostname));
const out=process.env.WWATCHER_UI_SHOTS||'docs/ui-acceptance/2026-11-29';await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});const checks=[];
try{for(const width of [1440,390,320])for(const reducedMotion of ['no-preference','reduce']){
 const context=await browser.newContext({viewport:{width,height:width===1440?900:844},hasTouch:width<640,isMobile:width<640,reducedMotion});const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(base);await p.locator('#homeChoice[data-revealed=true]').waitFor();
 const result={width,reducedMotion,paths:[]};
 for(const [dialogId,buttonSelector,fieldId] of [['quickStart','.hero-actions>button:first-child','quickUrl'],['guestEntry','#guestChoice','joinUrl']]){
  const button=p.locator(buttonSelector),dialog=p.locator('#'+dialogId);await button.hover();await button.evaluate(e=>Promise.allSettled(e.getAnimations().map(a=>a.finished)));const r=await button.boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();await button.evaluate(e=>Promise.allSettled(e.getAnimations().map(a=>a.finished)));const press=await button.evaluate(e=>{const s=getComputedStyle(e);return{scale:s.scale,duration:s.transitionDuration,easing:s.transitionTimingFunction,property:s.transitionProperty}});assert.equal(press.scale,reducedMotion==='reduce'?'1':'0.97');await p.mouse.up();
  const opened=async()=>{await p.locator('#'+dialogId+':modal').waitFor();assert.deepEqual(await p.locator('dialog:modal').evaluateAll(es=>es.map(e=>e.id)),[dialogId]);assert(await p.locator('#homeChoice').isVisible());assert.equal(await p.evaluate(()=>document.activeElement.id),fieldId);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await dialog.evaluate(e=>Promise.allSettled(e.getAnimations().map(a=>a.finished)));};
  const closed=async()=>{await dialog.waitFor({state:'hidden'});assert(await button.evaluate(e=>e===document.activeElement));assert.equal(await p.locator('dialog:modal').count(),0);};
  await opened();const motion=await dialog.evaluate(e=>{const s=getComputedStyle(e),b=getComputedStyle(e,'::backdrop');return{sheet:e.hasAttribute('data-sheet'),duration:s.transitionDuration,easing:s.transitionTimingFunction,property:s.transitionProperty,backdropDuration:b.transitionDuration}});if(reducedMotion==='reduce')assert(motion.duration.split(',').every(x=>parseFloat(x)===0));
  if(reducedMotion==='reduce'&&width!==320)await p.screenshot({path:`${out}/landing-${width}-${dialogId}.png`});
  if(dialogId==='guestEntry'){await p.locator('#joinUrl').fill('https://example.org/not-a-room');await p.locator('#joinSubmit').click();await p.locator('#joinError:not([hidden])').waitFor();assert.equal(p.url(),new URL(base).href);}
  await p.keyboard.press('Escape');await closed();
  await button.focus();await p.keyboard.press('Enter');await opened();await p.mouse.click(4,4);await closed();
  await button.focus();await p.keyboard.press('Space');await opened();await dialog.getByRole('button',{name:'Закрыть',exact:true}).click();await closed();
  if(width<640){await button.tap();await opened();assert.equal(await p.evaluate(()=>window.wwatcherUI.back()),true);await closed();}
  if(dialogId==='guestEntry'){await button.click();await opened();await p.locator('#guestBack').click();await closed();}
  result.paths.push({dialogId,press,motion,fieldId});
 }
 assert.deepEqual(result.paths[0].press,result.paths[1].press,'same press motion');assert.deepEqual(result.paths[0].motion,result.paths[1].motion,'same panel/backdrop motion');assert.equal(await p.evaluate(()=>window.wwatcherUI.back()),false);assert.deepEqual(errors,[]);checks.push(result);await context.close();console.log(`PASS landing entries ${width}px, ${reducedMotion}: press, pointer/Enter/Space, focus, Escape/backdrop/close, native Back, unchanged invalid invitation`);
 }
 const host=await browser.newPage({reducedMotion:'reduce'}),guest=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 for(const page of[host,guest]){await page.goto(base);await page.locator('#homeChoice[data-revealed=true]').waitFor();}
 await host.locator('.hero-actions>button:first-child').click();await host.locator('#hostChoice').click();await host.waitForURL(/\/r\//);const room=host.url();
 await guest.locator('#guestChoice').tap();await guest.locator('#guestEntry:modal').waitFor();await guest.locator('#joinUrl').fill(room);await guest.locator('#joinUrl').press('Enter');await guest.waitForURL(room);await guest.locator('#enterRoom:not([disabled])').click();await host.waitForFunction(()=>/^2 /.test(document.getElementById('roomOnline').textContent));assert(await guest.locator('#room').isVisible());assert.equal(await guest.locator('dialog:modal').count(),0);
 await writeFile(`${out}/landing-invitation.json`,JSON.stringify({passed:true,scope:'Ordinary Chromium web clicks/tap and Enter',checks:['Start watching → Create without video creates private room','Join a room modal → paste actual invite → Enter preserves navigation','Invitation gate → Join and watch produces two connected participants']},null,2));
 console.log('PASS actual invite: empty create, mobile join modal, Enter submission, invitation gate, two participants');
}finally{await browser.close();}
await writeFile(`${out}/landing-dialogs.json`,JSON.stringify({passed:true,scope:'Actual Chromium web UI clicks/keys/taps; client Back UI contract, not packaged native execution',checks},null,2));
