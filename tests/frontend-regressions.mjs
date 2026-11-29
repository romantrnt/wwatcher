import {selectLanguage} from './ui-actions.mjs';
/* Guards against mixed builds, competing DOM owners and modal/menu layering. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const base=process.env.WWATCHER_BASE||'http://127.0.0.1:19832';assert(['127.0.0.1','localhost'].includes(new URL(base).hostname));
const out='/tmp/wwatcher-regressions';await mkdir(out,{recursive:true});
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try{
 const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await p.goto(base);await p.locator('#homeChoice[data-revealed=true]').waitFor();
 assert(await p.locator('#settingsButton').isHidden());assert.equal(await p.locator('.hero-actions>button').first().evaluate(e=>e.offsetHeight),48);
 await p.getByRole('button',{name:'Начать просмотр',exact:true}).click();
 const stock=await p.locator('#watchLink').evaluate(e=>Object.fromEntries(['fontFamily','fontSize','fontWeight','height','paddingLeft','paddingRight','borderRadius','backgroundColor','backgroundImage','color','boxShadow','letterSpacing'].map(k=>[k,getComputedStyle(e)[k]])));
 // Measured from the live Knowns Components / Deploy preview, not inferred from our implementation.
 assert(stock.fontFamily.startsWith('Onest'), 'Onest type with original Knowns button geometry and skin');
 for(const [k,v] of Object.entries({fontSize:'13.5px',fontWeight:'500',height:'32px',paddingLeft:'14px',paddingRight:'14px',borderRadius:'9px',backgroundColor:'oklch(0.922 0 0)',backgroundImage:'none',color:'oklch(0.205 0 0)',letterSpacing:'0.0675px'}))assert.equal(stock[k],v,'Knowns '+k);
 assert(stock.boxShadow.includes('rgba(255, 255, 255, 0.6) 0px 1px 0px'));assert(stock.boxShadow.includes('rgba(0, 0, 0, 0.4) 0px 1px 2px'));
 await p.locator('#watchLink').screenshot({path:out+'/knowns-actions.png'});await p.keyboard.press('Escape');
 const open=()=>p.getByRole('button',{name:'Начать просмотр',exact:true}).click();
 const one=async id=>{await p.locator('#'+id+':modal').waitFor();assert.deepEqual(await p.locator('dialog:modal').evaluateAll(es=>es.map(e=>e.id)),[id]);};
 for(let i=0;i<4;i++){
  await open();await one('quickStart');await p.locator('.provider-trigger').click();await p.getByRole('listbox').waitFor();
  const option=p.getByRole('option',{name:'Прямая ссылка',exact:true});const menuRect=await p.getByRole('listbox').boundingBox(),dialogRect=await p.locator('#quickStart').boundingBox();assert(menuRect.y+menuRect.height>dialogRect.y+dialogRect.height,'menu must escape the modal frame');assert(await option.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'last option must be clickable outside the dialog');assert.equal(await p.locator('#quickStart').evaluate(e=>getComputedStyle(e).overflow),'visible');
  await p.keyboard.press('Escape');await one('quickStart');assert.equal(await p.getByRole('listbox').isVisible(),false);
  await p.keyboard.press('Escape');assert.equal(await p.locator('dialog:modal').count(),0);
 }
 await open();assert.equal(await p.getByRole('listbox').isVisible(),false);
 const r=await p.locator('#quickStart').boundingBox();await p.mouse.click(r.x+r.width/2,r.y+r.height-5);await one('quickStart');
 await p.mouse.click(8,8);assert.equal(await p.locator('dialog:modal').count(),0);
 await p.evaluate(()=>{window.originalCopy=document.getElementById('copy');window.originalCreate=document.getElementById('hostChoice');});
 await selectLanguage(p,'zh');assert.equal(await p.locator('html').getAttribute('lang'),'zh');assert.equal(await p.getByRole('button',{name:'开始观看',exact:true}).count(),1);
 assert(!/[А-Яа-яЁё]/.test(await p.locator('body').innerText()),'Chinese landing must be translated');
 await p.locator('#theme button').click();await p.waitForFunction(()=>document.documentElement.dataset.theme==='light'&&document.querySelector('#ambientAscii source').getAttribute('src')==='/art/devault-light.mp4');
 await selectLanguage(p,'en');
 assert(await p.evaluate(()=>window.originalCopy===document.getElementById('copy')&&window.originalCreate===document.getElementById('hostChoice')),'preference changes retain the real button nodes');
 await p.locator('#guestChoice').click();assert(await p.locator('#homeChoice').isVisible());await one('guestEntry');assert.equal(await p.locator('#joinUrl').evaluate(e=>e===document.activeElement),true);
 await p.locator('#guestBack').click();assert(await p.locator('#guestEntry').isHidden());assert(await p.locator('#homeChoice').isVisible());
 await p.getByRole('button',{name:'Start watching',exact:true}).click();await p.locator('#hostChoice').click();await p.waitForURL(/\/r\//);await p.keyboard.press('Escape');
 await p.locator('#settingsButton').click();await one('settings');
 const sheet=await p.locator('#settings').boundingBox();assert.equal(sheet.x+sheet.width,1440);assert.equal(sheet.y,0);assert.equal(sheet.height,900);
 assert.equal(await p.locator('#settings').getByRole('slider').count(),2);assert(await p.locator('#volume').isHidden());assert(await p.locator('#voiceVolume').isHidden());
 await p.keyboard.press('Escape');assert.equal(await p.locator('dialog:modal').count(),0);await p.locator('#settingsButton').click();await one('settings');
 await p.evaluate(()=>window.wwatcherUI.openDialog('sourceDialog'));await one('sourceDialog');await p.keyboard.press('Escape');await p.locator('#settingsButton').click();await one('settings');await p.keyboard.press('Escape');
 await p.goto(base);await p.locator('#homeChoice[data-revealed=true]').waitFor();
 const duplicateIds=await p.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.filter((id,i)=>ids.indexOf(id)!==i);});assert.deepEqual(duplicateIds,[]);
 const css=await p.locator('link[rel=stylesheet]').evaluateAll(es=>es.map(e=>e.href));assert.equal(css.length,2);
 for(const url of css){const hash=new URL(url).pathname.match(/^\/ui-assets\/(?:knowns|app)-([a-f0-9]{12})\.css$/)?.[1];assert(hash,'content-addressed CSS');const response=await p.request.get(url);assert.equal(response.status(),200);assert.equal(createHash('sha256').update(await response.body()).digest('hex').slice(0,12),hash);}
 assert.match(await p.locator('script[type=module][src^="/shell-"]').getAttribute('src'),/^\/shell-[A-Z0-9]+\.js$/);
 await p.reload();await p.locator('#homeChoice[data-revealed=true]').waitFor();assert.equal(await p.locator('html').getAttribute('lang'),'en');assert.equal(await p.locator('html').getAttribute('data-theme'),'light');
 assert.deepEqual(errors,[]);console.log('PASS: original Knowns button metrics; repeated menu/modal escape, backdrop hit areas, one modal, stable controls across preference changes, one visible home flow, unique IDs, immutable CSS/JS and cached reload.');
}finally{await b.close();}
