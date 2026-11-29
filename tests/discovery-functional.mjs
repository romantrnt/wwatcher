// Real browser sessions and existing room entry. Catalog UI rendering belongs to the integrated UI candidate.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {createRoomServer} from '../server/index.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const app=createRoomServer();await new Promise(r=>app.server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${app.server.address().port}`;
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const contexts=await Promise.all([browser.newContext(),browser.newContext(),browser.newContext()]);
for(const c of contexts)await c.addInitScript(()=>{window.WebSocket=class extends window.WebSocket{constructor(...args){super(...args);window.acceptanceSocket=this;this.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.state)window.acceptanceState=m.state;});}};});
const checks=[];
async function check(users,connections,rooms,label){for(let i=0;i<80;i++){const s=await(await fetch(origin+'/api/discovery')).json();if(s.onlineUsers===users&&s.onlineConnections===connections&&s.publicRooms.length===rooms){checks.push({label,...s});return s;}await new Promise(r=>setTimeout(r,25));}assert.fail(label);}
const subscribe=p=>p.evaluate(()=>{window.acceptanceEvents=new EventSource('/api/discovery/events');window.acceptanceEvents.addEventListener('discovery',e=>window.acceptanceDiscovery=JSON.parse(e.data));});
try{
 const host=await contexts[0].newPage(),guest=await contexts[1].newPage(),visitor=await contexts[2].newPage();
 await host.goto(origin);await host.locator('#hostChoice').click();await host.waitForURL(/\/r\//);await host.waitForFunction(()=>window.acceptanceState);await subscribe(host);
 await guest.goto(host.url());await guest.locator('#enterRoom').click();await guest.waitForFunction(()=>window.acceptanceState);await subscribe(guest);
 const tab=await contexts[0].newPage();await tab.goto(origin);await subscribe(tab);await check(2,5,0,'two sessions, duplicate tab, private room');
 // Server contract command; no publish control exists in this old isolated UI baseline.
 await host.evaluate(()=>window.acceptanceSocket.send(JSON.stringify({type:'room-visibility',visibility:'public',title:'Browser acceptance'})));
 const directory=await check(2,5,1,'explicit host publication');assert.equal(directory.publicRooms[0].participants,2);await tab.waitForFunction(()=>window.acceptanceDiscovery?.publicRooms[0]?.participants===2);
 await visitor.goto(origin+'/r/'+directory.publicRooms[0].id);await visitor.locator('#enterRoom').click();await visitor.waitForFunction(()=>window.acceptanceState);await subscribe(visitor);await check(3,7,1,'join public directory target through ordinary room gate');await tab.waitForFunction(()=>window.acceptanceDiscovery?.onlineUsers===3&&window.acceptanceDiscovery?.publicRooms[0]?.participants===3);
 await host.evaluate(()=>window.acceptanceSocket.send(JSON.stringify({type:'room-visibility',visibility:'private'})));await check(3,7,0,'hide room immediately');await tab.waitForFunction(()=>window.acceptanceDiscovery?.publicRooms.length===0);
 await visitor.reload();await visitor.waitForFunction(()=>window.acceptanceState);assert.equal(await visitor.evaluate(()=>window.acceptanceState.visibility),'private');await subscribe(visitor);await check(3,7,0,'private invite and reconnect still work');
 await contexts[2].close();await check(2,5,0,'visitor disconnected');await contexts[1].close();await check(1,3,0,'guest disconnected');await tab.close();await check(1,2,0,'duplicate tab disconnected');await contexts[0].close();await check(0,0,0,'all disconnected');
 console.log(JSON.stringify({status:'passed',realLocalBrowser:true,uiPublicationAndTilesVerified:false,checks}));
}finally{await browser.close();await app.close();}
