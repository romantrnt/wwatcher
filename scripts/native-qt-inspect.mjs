// Test-only inspection of the own loopback Qt media stage.
import WebSocket from 'ws';
const pages=await(await fetch('http://127.0.0.1:19860/json/list')).json();
const page=pages.find(p=>p.type==='page'&&p.url.startsWith('http://127.0.0.1:19846/'));
if(!page)throw Error('Own Qt stage missing');
const ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.once('open',r);ws.once('error',j)});
const result=new Promise((r,j)=>{ws.on('message',raw=>{const m=JSON.parse(raw);if(m.id===1)r(m.result?.result?.value??m.error)});setTimeout(()=>j(Error('inspection timeout')),5000).unref()});
ws.send(JSON.stringify({id:1,method:'Runtime.evaluate',params:{expression:(process.argv.includes("--mark")?"window.__wwatcherNativeQaVideo=document.querySelector('#screen video');":"")+`JSON.stringify((()=>{const s=window.wwatcherClient?.snapshot(),v=document.querySelector('#screen video');return{route:s?.route,attached:s?.attached,transport:s?.transport,media:v?{position:v.currentTime,ready:v.readyState,frames:v.getVideoPlaybackQuality().totalVideoFrames,error:v.error?.code,sameVideo:v===window.__wwatcherNativeQaVideo,mp4:v.canPlayType('video/mp4; codecs="avc1.42E01E"')}:null}})())`,returnByValue:true}}));
console.log(await result);ws.close();
