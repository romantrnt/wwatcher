const test=require('node:test'),assert=require('node:assert/strict'),{EventEmitter}=require('node:events');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),{createRequire}=require('node:module');
test('remote/subframe callers cannot reach desktop room host capabilities',async()=>{
 const handlers=new Map(),ipc=new EventEmitter(),views=[],copied=[];let settings=0,fullscreen=false,maximized=false,minimized=0,closeRequested=0;const events=[];
 ipc.handle=(name,handler)=>handlers.set(name,handler);ipc.removeHandler=name=>handlers.delete(name);
 class Contents extends EventEmitter {
  constructor(url){super();this.url=url;this.mainFrame={url};this.dead=false;}
  isDestroyed(){return this.dead;}getURL(){return this.url;}getZoomFactor(){return 1;}
  setWindowOpenHandler(fn){this.open=fn;}send(channel,event){events.push(event);}close(){this.dead=true;}
 }
 class View {
  constructor(options){this.options=options;this.webContents=new Contents('https://example.org/');views.push(this);}
  setVisible(value){this.visible=value;}setBounds(value){this.bounds=value;}
 }
 const file=require.resolve('./room-host.cjs'),local=path.join(__dirname,'room.html');
 const win=new EventEmitter();Object.assign(win,{webContents:new Contents('file://'+local+'?language=ru'),contentView:{addChildView(){}},isDestroyed:()=>false,isFullScreen:()=>fullscreen,isMaximized:()=>maximized,minimize:()=>{minimized++;},maximize:()=>{maximized=true;win.emit('maximize');},unmaximize:()=>{maximized=false;win.emit('unmaximize');},close:()=>{closeRequested++;},setFullScreen:value=>{fullscreen=value;},getContentSize:()=>[1180,800]});
 const exported={exports:{}};vm.runInNewContext(fs.readFileSync(file,'utf8'),{module:exported,exports:exported.exports,__dirname,require(name){return name==='electron'?{WebContentsView:View,ipcMain:ipc,clipboard:{writeText:value=>copied.push(value)}}:createRequire(file)(name);},setTimeout,clearTimeout,console});
 const host=new exported.exports.RoomHost(win,{own:url=>url.startsWith('https://example.org/'),settings:()=>{settings++;},external:()=>{},failure:()=>{},ready:()=>{},language:()=> 'ru'});
 assert.equal(views[0].options.webPreferences.preload,undefined);assert.equal(views[0].options.webPreferences.sandbox,true);assert.equal(views[0].options.webPreferences.nodeIntegration,false);
 const trusted={sender:win.webContents,senderFrame:win.webContents.mainFrame};
 for(const sender of [{...trusted,sender:host.webContents},{...trusted,senderFrame:{url:win.webContents.getURL()}}])for(const fn of handlers.values())assert.equal((await fn(sender)).code,'FORBIDDEN');
 assert.equal(settings,0);await handlers.get('wwatcher:room-settings')(trusted);assert.equal(settings,1);
 await handlers.get('wwatcher:room-fullscreen')(trusted,'true');assert.equal(fullscreen,false);
 await handlers.get('wwatcher:room-fullscreen')(trusted,true);assert.equal(fullscreen,true);
 const windowAction=handlers.get('wwatcher:room-window-action');
 for(const bad of [undefined,'executeJavaScript',{},['close']])assert.equal((await windowAction(trusted,bad)).code,'INVALID_REQUEST');
 assert.equal((await windowAction(trusted,'close','extra')).code,'INVALID_REQUEST');assert.equal(closeRequested,0);
 assert.equal((await windowAction(trusted,'toggleMaximize')).code,'UNSUPPORTED');fullscreen=false;
 await windowAction(trusted,'toggleMaximize');assert.equal(maximized,true);assert.equal(events.at(-1).maximized,true);
 await windowAction(trusted,'toggleMaximize');assert.equal(maximized,false);assert.equal(events.at(-1).maximized,false);
 await windowAction(trusted,'minimize');assert.equal(minimized,1);await windowAction(trusted,'close');assert.equal(closeRequested,1);
 await handlers.get('wwatcher:room-subscribe')(trusted);assert.equal(events.at(-1).fullscreen,false);assert.equal(events.at(-1).maximized,false);
 const invitePath='/r/'+'A'.repeat(24);host.state={route:'room',room:{invitePath}};host.webContents.url='https://example.org'+invitePath;
 assert.equal((await handlers.get('wwatcher:room-share')(trusted,invitePath,'copy')).ok,true);assert.equal(copied[0],'https://example.org'+invitePath);
 assert.equal((await handlers.get('wwatcher:room-share')(trusted,'https://evil.org','copy')).code,'FORBIDDEN');
 const request={version:1,requestId:'test_1',type:'playPause',sourceVersion:0};
 host.webContents.executeJavaScript=async()=>({version:1,requestId:'wrong',ok:true,code:'OK',message:'',pending:false});
 assert.equal((await handlers.get('wwatcher:room-command')(trusted,request)).code,'ACTION_FAILED');
 host.dispose();assert.equal(handlers.size,0);assert.equal(ipc.listenerCount('wwatcher:room-stage'),0);assert(host.webContents.isDestroyed());
});
