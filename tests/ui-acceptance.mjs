/* Run against a local preview: WWATCHER_BASE=http://127.0.0.1:8805 PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs node tests/ui-acceptance.mjs */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const base=new URL(process.env.WWATCHER_BASE||'http://127.0.0.1:8805');
assert(['localhost','127.0.0.1','[::1]'].includes(base.hostname),'This validation creates rooms; only a local preview is supported.');
const out=resolve(process.env.WWATCHER_UI_SHOTS||'/tmp/wwatcher-ui-acceptance');
await mkdir(out,{recursive:true});
const { chromium }=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--no-proxy-server']});
try{
  for(const [w,h,scheme] of [[320,720,'light'],[390,844,'dark'],[1024,768,'light'],[1440,900,'light']]){
    const options={viewport:{width:w,height:h},colorScheme:scheme,reducedMotion:'reduce'};
    const page=await browser.newPage(options), guest=await browser.newPage(options);
    const errors=[];for(const p of [page,guest])p.on('pageerror',error=>errors.push(error.message));
    const fit=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`horizontal overflow at ${w}px`);
    const shot=name=>page.screenshot({path:join(out,`${w}-${name}.png`)});
    await page.goto(base.href,{waitUntil:'networkidle'});
    await page.evaluate(()=>document.fonts.ready);
    await fit();await shot('start');
    await page.locator('#firstUrl').fill('https://no-such-provider.example/cats');
    await page.locator('#firstUrl').press('Enter');await page.locator('#homeError').waitFor();
    assert.equal(page.url(),base.href);
    await shot('invalid-link');
    let created=0;
    await page.route(u=>u.pathname==='/api/rooms',async route=>{
      created++;
      await new Promise(r=>setTimeout(r,320));
      await route.continue();
    });
    await page.evaluate(()=>{
      const form=document.querySelector('#start'), submitter=document.querySelector('#emptyRoom');
      form.requestSubmit(submitter);form.requestSubmit(submitter);
    });
    await page.waitForURL(/\/(?:r|room)\//);assert.equal(created,1,'double activation created duplicate rooms');
    await fit();await shot('room-waiting');
    await guest.goto(base.href,{waitUntil:'domcontentloaded'});
    await guest.locator('#firstUrl').fill(page.url());await guest.locator('#firstUrl').press('Enter');
    await guest.waitForURL(page.url());
    await page.locator('#showPeople').click();
    await page.waitForFunction(()=>document.querySelectorAll('#peopleList li').length===2);
    await page.locator('#peopleList .peer-mute').waitFor();
    const selectedContrast=await page.locator('#showPeople').evaluate(el=>{
      const lum=value=>{
        const [r,g,b]=value.match(/[0-9.]+/g).slice(0,3).map(v=>{const x=Number(v)/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;});
        return .2126*r+.7152*g+.0722*b;
      };
      const style=getComputedStyle(el), v=[lum(style.color),lum(style.backgroundColor)].sort((a,b)=>b-a);
      return (v[0]+.05)/(v[1]+.05);
    });
    assert(selectedContrast>=4.5,`selected controls contrast ${selectedContrast.toFixed(2)}:1 at ${w}px`);
    await fit();await shot('room-people');
    await page.keyboard.press('Escape');assert(!(await page.locator('#roomDrawer').isVisible()));
    await page.context().grantPermissions(['clipboard-read','clipboard-write'],{origin:base.origin});
    await page.locator('#invite').click();
    await page.locator('#copy').click();
    await page.waitForFunction(()=>document.querySelector('#copy').dataset.copy==='done');
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),page.url());
    assert.equal(await page.locator('#copy').evaluate(x=>x===document.activeElement),true);
    await shot('invite-copied');
    await page.keyboard.press('Escape');
    await page.locator('#chooseVideo').click();
    await page.locator('#sourceDialog').waitFor();
    assert.equal(await page.locator('#sourceUrl').evaluate(x=>x===document.activeElement),true);
    await fit();await shot('sources');
    await page.keyboard.press('Escape');assert(!(await page.locator('#sourceDialog').isVisible()));
    await page.locator('#settingsButton').click();await page.locator('#settings').waitFor();
    await page.locator('#language button[value=en]').click();
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
    await page.locator('#theme button[value=light]').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
    await fit();await shot('settings');
    assert.deepEqual(errors,[]);
    await page.close();await guest.close();
    console.log(`PASS ${w}px: validation, one room per activation, invite, drawers, keyboard, localization, no overflow`);
  }
}finally{await browser.close();}
