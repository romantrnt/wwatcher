const {WebContentsView,ipcMain,clipboard}=require('electron');
const path=require('node:path');
const {fileURLToPath}=require('node:url');
const policy=require('./room-policy.cjs');

/** Local workspace capabilities. The remote stage has no preload or privileged IPC. */
class RoomHost {
 constructor(win,{own,settings,external,failure,ready,language,acceptState=()=>true}){
  this.win=win;this.own=own;this.settings=settings;this.external=external;this.failure=failure;this.ready=ready;this.language=language;
  this.roomFile=path.join(__dirname,'room.html');this.revision=0;this.closed=false;this.state=null;this.stage=null;this.busy=false;this.missing=0;
  this.acceptState=acceptState;
  this.view=new WebContentsView({webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true}});
  this.view.setVisible(false);win.contentView.addChildView(this.view);
  const wc=this.view.webContents;
  this.engineContents=wc;
  wc.setWindowOpenHandler(({url})=>{external(url);return{action:'deny'};});
  wc.on('will-navigate',(event,url)=>{if(!own(url)){event.preventDefault();external(url);}});
  wc.on('will-redirect',(event,url)=>{if(!own(url))event.preventDefault();});
  wc.on('did-start-navigation',(_event,_url,_inPlace,mainFrame)=>{if(mainFrame)this.reset();});
  wc.on('did-finish-load',()=>{if(!own(wc.getURL()))return;ready();this.poll();});
  wc.on('did-navigate',(_event,url,code)=>{if(own(url)&&code>=500)failure();});
  wc.on('did-fail-load',(_event,code,_text,url,mainFrame)=>{if(mainFrame&&code!==-3&&own(url))failure();});
  wc.on('render-process-gone',()=>{this.reset();this.publish({kind:'error',code:'OFFLINE',message:''});});
  wc.on('will-prevent-unload',event=>event.preventDefault());
  win.webContents.on('did-start-navigation',()=>this.view.setVisible(false));
  win.webContents.on('did-finish-load',()=>this.layout());
  win.on('resize',()=>this.layout());
  for(const event of ['enter-full-screen','leave-full-screen','maximize','unmaximize'])win.on(event,()=>this.publishWindow());
  this.handlers=new Map();
  this.handle('subscribe',()=>{if(this.state)this.publish({kind:'state',snapshot:this.state});this.publishWindow();return{ok:true};});
  this.handle('command',request=>this.command(request));
  this.handle('settings',async()=>{await settings();return{ok:true};});
  this.handle('fullscreen',value=>{if(typeof value!=='boolean')return{ok:false,code:'INVALID_REQUEST'};win.setFullScreen(value);return{ok:true};});
  this.handle('window-action',(...args)=>{
   if(args.length!==1||!['minimize','toggleMaximize','close'].includes(args[0]))return{ok:false,code:'INVALID_REQUEST'};
   if(args[0]==='minimize')win.minimize();
   else if(args[0]==='toggleMaximize'){if(win.isFullScreen())return{ok:false,code:'UNSUPPORTED'};if(win.isMaximized())win.unmaximize();else win.maximize();}
   else win.close();
   return{ok:true};
  });
  this.handle('share',(invitePath,mode)=>{
   if(!['copy','share'].includes(mode))return{ok:false,code:'INVALID_REQUEST'};
   const url=policy.invite(this.state,invitePath,wc.getURL());
   if(!url||!own(url))return{ok:false,code:'FORBIDDEN'};
   if(mode==='share')return{ok:false,code:'UNSUPPORTED'};
   clipboard.writeText(url);return{ok:true};
  });
  this.stageHandler=(event,value)=>{if(!this.trusted(event))return;this.stage=value;this.layout();};
  ipcMain.on('wwatcher:room-stage',this.stageHandler);
  win.on('closed',()=>this.dispose());
 }
 get webContents(){return this.engineContents;}
 publishWindow(){if(!this.closed&&!this.win.isDestroyed())this.publish({kind:'window',fullscreen:this.win.isFullScreen(),maximized:this.win.isMaximized()});}
 local(url){try{return fileURLToPath(url)===this.roomFile;}catch{return false;}}
 trusted(event){return !this.closed&&policy.trusted(event,this.win.webContents,this.roomFile);}
 handle(name,fn){
  const channel='wwatcher:room-'+name;
  const handler=async(event,...args)=>{if(!this.trusted(event))return{ok:false,code:'FORBIDDEN'};return fn(...args);};
  this.handlers.set(channel,handler);ipcMain.handle(channel,handler);
 }
 publish(event){if(!this.closed&&!this.win.isDestroyed()&&this.local(this.win.webContents.getURL()))this.win.webContents.send('wwatcher:room-state',event);}
 reset(){this.revision++;clearTimeout(this.timer);this.timer=null;this.state=null;this.busy=false;this.stage=null;this.missing=0;try{this.view.setVisible(false);}catch{/* Native owner may already have closed. */}}
 connect(url){
  this.reset();
  this.win.loadFile(this.roomFile,{query:{language:this.language()}}).catch(()=>this.failure());
  return this.webContents.loadURL(url);
 }
 async poll(){
  const wc=this.webContents,url=wc.getURL(),revision=this.revision;
  if(this.closed||wc.isDestroyed()||!this.own(url))return;
  try{
   const state=await this.evaluate('(()=>{const c=window.wwatcherClient;if(!c)return null;c.attach();return c.snapshot();})()',false,1500);
   if(this.closed||revision!==this.revision||url!==wc.getURL())return;
   if(policy.valid('snapshot',state)&&state.attached){this.missing=0;if(this.acceptState(state)){this.state=state;this.publish({kind:'state',snapshot:state});this.layout();}}
   else {this.view.setVisible(false);if(++this.missing===20)this.publish({kind:'error',code:'NOT_READY',message:''});}
  }catch{if(!this.closed&&revision===this.revision){this.view.setVisible(false);if(++this.missing===20)this.publish({kind:'error',code:'OFFLINE',message:''});}}
  if(!this.closed&&revision===this.revision)this.timer=setTimeout(()=>this.poll(),500).unref();
 }
 async evaluate(script,userGesture,timeout){
  let timer;try{return await Promise.race([this.webContents.executeJavaScript(script,userGesture),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Engine timeout')),timeout);})]);}finally{clearTimeout(timer);}
 }
 async command(request){
  const reject=code=>({version:1,requestId:typeof request?.requestId==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(request.requestId)?request.requestId:'',ok:false,code,message:'',pending:false});
  if(!policy.valid('request',request))return reject('INVALID_REQUEST');
  const wc=this.webContents,url=wc.getURL(),revision=this.revision;
  if(this.busy)return reject('ACTION_FAILED');
  if(this.closed||wc.isDestroyed()||!this.own(url))return reject('OFFLINE');
  this.busy=true;
  try{
   const reply=await this.evaluate('(()=>{const c=window.wwatcherClient;return c?c.command('+JSON.stringify(request)+'):null;})()',true,2000);
   if(this.closed||revision!==this.revision||url!==wc.getURL())return reject('OFFLINE');
   if(!policy.valid('reply',reply)||reply.requestId!==request.requestId)return reject('ACTION_FAILED');
   this.publish({kind:'result',result:reply});return reply;
  }catch{return reject('ACTION_FAILED');}finally{if(revision===this.revision)this.busy=false;}
 }
 layout(){
  if(this.closed||this.win.isDestroyed())return;
  const [width,height]=this.win.getContentSize();
  const rectangle=policy.bounds(this.stage,width,height,this.win.webContents.getZoomFactor());
  const visible=Boolean(rectangle&&this.state?.route==='room'&&this.local(this.win.webContents.getURL()));
  if(visible)this.view.setBounds(rectangle);this.view.setVisible(visible);
 }
 dispose(){
  if(this.closed)return;this.reset();this.closed=true;
  ipcMain.removeListener('wwatcher:room-stage',this.stageHandler);
  for(const channel of this.handlers.keys())ipcMain.removeHandler(channel);
  if(!this.webContents.isDestroyed())this.webContents.close({waitForBeforeUnload:false});
 }
}
module.exports={RoomHost};
