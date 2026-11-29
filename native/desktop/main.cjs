const {app, BrowserWindow, Menu, dialog, shell, session} = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const {fileURLToPath} = require('node:url');
const {validUrl,sameOrigin} = require('./policy.cjs');
const {BUILD_TAG,ORIGIN,checkRelease} = require('./releases.cjs');
const {checkSigned,downloadVerified,verifyFile,replaceAppImage} = require('./update.cjs');
const {DELAY_MS,shouldDiscover,availableHint}=require('./discovery.cjs');
const {languageCode}=require('./locale.cjs');
const {translate}=require('./native-copy.cjs');
const {RoomHost}=require('./room-host.cjs');
const OFFICIAL = 'https://170.168.16.240/';
const setupFile = path.join(__dirname, 'setup.html');
const prefs = {nodeIntegration:false, contextIsolation:true, sandbox:true, webSecurity:true};
let win, panel, baseUrl, chosenUrl, failed = false, navigation = 0;
let pendingRelease, releaseResult, discovery, checking, installing = false;
let uiLanguage='ru', pendingLanguage=false, roomHost;
const remote=()=>roomHost?.webContents;
const nativeText=text=>translate(text,uiLanguage);
function localePath(){return path.join(app.getPath('userData'),'ui-language.json');}
function saveLanguage(value,pending=false){
  const code=languageCode(value);if(!code)return false;uiLanguage=code;pendingLanguage=pending;
  try{fs.mkdirSync(app.getPath('userData'),{recursive:true});fs.writeFileSync(localePath(),JSON.stringify({language:code,pending:pendingLanguage}),{mode:0o600});}catch{}
  if(app.isReady()) refreshMenu();
  return true;
}
async function applyPendingLanguage(attempt=0,url=remote()?.getURL(),revision=navigation){
  if(!pendingLanguage||!remote()||remote().isDestroyed()||!own(url)||url!==remote().getURL()||revision!==navigation)return;
  const language=uiLanguage,detail=JSON.stringify({language});
  let applied=false;
  try{applied=await remote().executeJavaScript("(()=>{if(!globalThis.wwatcherUI)return false;dispatchEvent(new CustomEvent('wwatcher:settings-change',{detail:"+detail+"}));return document.documentElement.lang==="+JSON.stringify(language)+"})()");}catch{}
  if(!remote()||remote().isDestroyed()||revision!==navigation||url!==remote().getURL()||language!==uiLanguage)return;
  if(applied)saveLanguage(language,false);
  else if(attempt<50)setTimeout(()=>applyPendingLanguage(attempt+1,url,revision).catch(()=>{}),100).unref();
}
async function captureRemoteLanguage(){
  if(pendingLanguage||!remote()||remote().isDestroyed())return;
  const url=remote().getURL(),revision=navigation;
  if(!own(url)||exactSetup(url))return;
  try{
    const value=await Promise.race([remote().executeJavaScript('document.documentElement.lang'),new Promise(resolve=>setTimeout(resolve,600))]);
    if(!remote().isDestroyed()&&revision===navigation&&url===remote().getURL()&&own(url))saveLanguage(value);
  }catch{}
}
const fsp = fs.promises;
function configPath() { return path.join(app.getPath('userData'),'server.json'); }
function loadConfig() { try { return validUrl(JSON.parse(fs.readFileSync(configPath(),'utf8')).url); } catch { return null; } }
function exactSetup(url) { try { return fileURLToPath(url) === setupFile; } catch { return false; } }
function own(url) { return sameOrigin(baseUrl,url); }
async function external(url) {
  if (!/^https?:\/\//i.test(url)) return;
  const answer = await dialog.showMessageBox(win, {type:'question', buttons:['Отмена','Открыть'].map(nativeText), defaultId:0, cancelId:0, message:nativeText('Открыть ссылку в браузере?'), detail:url.slice(0,500)});
  if (answer.response === 1) await shell.openExternal(url).catch(() => {});
}
function setup(target, custom = false) {
  if (!target || target.isDestroyed()) return;
  target.loadFile(setupFile, {query:{language:uiLanguage,version:BUILD_TAG,address:chosenUrl||'',custom:custom?'1':'0',failed:failed?'1':'',result:updateStatus().result,download:pendingRelease?'1':'0',badge:updateStatus().available?'1':'0'}}).catch(() => {});
}
async function openSettings() {
  await captureRemoteLanguage();
  if (failed) { setup(win); return; }
  if (panel && !panel.isDestroyed()) { panel.focus(); return; }
  panel = new BrowserWindow({parent:win,modal:true,width:580,height:580,minWidth:350,minHeight:440,autoHideMenuBar:true,backgroundColor:'#141414',icon:path.join(__dirname,'icons/icon.png'),webPreferences:prefs});
  panel.on('closed', () => { panel = undefined; });
  guard(panel);
  setup(panel);
}
function connect(url, persist = false) {
  const n = ++navigation;
  if (panel && !panel.isDestroyed()) panel.close();
  failed = false;
  chosenUrl = url;
  baseUrl = url;
  if (persist) {
    try { fs.mkdirSync(app.getPath('userData'),{recursive:true}); fs.writeFileSync(configPath(),JSON.stringify({url}),{mode:0o600}); }
    catch { dialog.showErrorBox('wwatcher', nativeText('Не удалось сохранить адрес между запусками.')); }
  }
  roomHost.connect(url).catch(() => {
    if (n !== navigation || win.isDestroyed()) return;
    failed = true; baseUrl = null; setup(win);
  });
}
function updateStatus() {
  const hint=availableHint(discovery,BUILD_TAG);
  return {
    result:nativeText(releaseResult || (hint ? 'Последняя проверка нашла версию '+hint.replace(/^v/,'')+'. Проверь ещё раз для загрузки.' : '')),
    available:Boolean(pendingRelease||hint),download:Boolean(pendingRelease)
  };
}
function redraw(target) {
  if (!target || target.isDestroyed() || !exactSetup(target.webContents.getURL())) return;
  // Send only display data, and do not navigate/reload the settings document.
  target.webContents.executeJavaScript("if(location.protocol==='file:') dispatchEvent(new CustomEvent('wwatcher-update-status',{detail:" + JSON.stringify(updateStatus()) + '}))').catch(()=>{});
}
function refreshSettings() {redraw(win);redraw(panel);}
function discoveryPath() {return path.join(app.getPath('userData'),'update-check.json');}
function loadDiscovery() {try{return JSON.parse(fs.readFileSync(discoveryPath(),'utf8'));}catch{return undefined;}}
async function recordDiscovery(value) {
  discovery=value;
  await fsp.mkdir(app.getPath('userData'),{recursive:true,mode:0o700});
  const tmp=await fsp.mkdtemp(path.join(app.getPath('userData'),'.check-'));
  try {
    const f=path.join(tmp,'check.json');
    await fsp.writeFile(f,JSON.stringify(value),{mode:0o600});
    await fsp.rename(f,discoveryPath());
  } finally {await fsp.rm(tmp,{recursive:true,force:true});}
}
async function performCheck() {
  const now=Date.now();
  // Record the attempt before using the network, so repeated short launches are rate-limited too.
  await recordDiscovery({at:now,build:BUILD_TAG,available:availableHint(discovery,BUILD_TAG)});
  const release=await checkRelease(process.platform,BUILD_TAG);
  if(release?.newer) {
    const signed=await checkSigned(release.tag,process.platform,{floor:await floor()});
    await remember(signed.code);
    await recordDiscovery({at:now,build:BUILD_TAG,available:signed.tag});
    pendingRelease=signed;
    return 'Доступна проверенная версия '+signed.tag.slice(1)+'.';
  }
  await recordDiscovery({at:now,build:BUILD_TAG,available:null});
  pendingRelease=undefined;
  return release ? 'У вас актуальная сборка.' : 'Нет подходящей сборки для этого устройства.';
}
async function findUpdates(automatic) {
  if(installing || process.arch!=='x64' || !['linux','win32'].includes(process.platform)) return;
  if(automatic && !shouldDiscover(discovery,BUILD_TAG)) return;
  if(!checking) checking=performCheck();
  const attempt=checking;
  try {releaseResult=await attempt;}
  catch {if(!automatic) releaseResult='Не удалось подтвердить обновление. Повтори позже или открой список сборок.';}
  finally {if(checking===attempt) checking=undefined;refreshSettings();}
}
function floorPath() {return path.join(app.getPath('userData'),'update-floor.json');}
async function floor() {
  try {const n=JSON.parse(await fsp.readFile(floorPath(),'utf8')).code;return Number.isSafeInteger(n) && n>0 ? n : 0;}
  catch(e) {if(e.code==='ENOENT') return 0;throw e;}
}
async function remember(code) {
  const tmp=floorPath()+'.pending';
  await fsp.mkdir(app.getPath('userData'),{recursive:true,mode:0o700});
  await fsp.writeFile(tmp,JSON.stringify({code}),{mode:0o600});
  await fsp.rename(tmp,floorPath());
}
async function installUpdate(target,candidate) {
  let staged;
  try {
    staged=await downloadVerified(candidate.asset,path.join(app.getPath('userData'),'updates'));
    if (target.isDestroyed() || !exactSetup(target.webContents.getURL())) return;
    const ask=await dialog.showMessageBox(target,{type:'question',buttons:['Отмена',process.platform==='linux'?'Установить':'Запустить новую версию'].map(nativeText),defaultId:0,cancelId:0,
      message:nativeText('Установить wwatcher '+candidate.tag.slice(1)+'?'),detail:nativeText(process.platform==='linux'?'Текущий AppImage будет сохранён как резервная копия. После установки перезапусти приложение.':'Новая проверенная EXE запускается отдельно. Текущий файл останется на месте.')});
    if(ask.response!==1) {releaseResult='Установка отменена.';return;}
    if(process.platform==='linux') {
      const backup=await replaceAppImage(staged.file,candidate.asset,process.env.APPIMAGE||'');
      releaseResult='Обновление установлено. Закрой и заново открой приложение.';
      pendingRelease=undefined;
      await recordDiscovery({at:Date.now(),build:BUILD_TAG,available:null}).catch(()=>{});
      await dialog.showMessageBox(target,{type:'info',message:nativeText(releaseResult),detail:nativeText('Резервная копия: '+backup)});
    } else {
      await verifyFile(staged.file,candidate.asset);
      const error=await shell.openPath(staged.file);
      if(error) throw Error('Не удалось открыть проверенную сборку.');
      staged=undefined; // Windows executes the staged portable file and owns its lifetime.
      pendingRelease=undefined;
      app.quit();
    }
  } catch (error) {
    releaseResult='Не удалось установить обновление. Текущая версия сохранена. Открой список сборок для ручной установки.';
    console.warn('wwatcher update install:', error.message);
  } finally {
    if(staged) await fsp.rm(staged.dir,{recursive:true,force:true}).catch(()=>{});
    redraw(target);
  }
}
async function command(target, url) {
  const u = new URL(url);
  switch (u.hostname) {
    case 'language': {
      if(!exactSetup(target.webContents.getURL()))return;
      const language=languageCode(u.searchParams.get('value'));
      if(!language||!saveLanguage(language,true))return;
      await applyPendingLanguage();
      refreshSettings();
      break;
    }
    case 'official': connect(OFFICIAL,true); break;
    case 'connect': { const chosen = validUrl(u.searchParams.get('url')); if (chosen) connect(chosen,true); break; }
    case 'releases': await shell.openExternal(ORIGIN).catch(() => {}); break;
    case 'download':
      if (installing || checking || !pendingRelease) {redraw(target);return;}
      installing=true;
      try {await installUpdate(target,pendingRelease);} finally {installing=false;refreshSettings();}
      break;
    case 'check':
      if(installing) {redraw(target);return;}
      if(process.arch!=='x64' || !['linux','win32'].includes(process.platform)) {
        releaseResult='Нет подходящей сборки для этого устройства.';
        redraw(target);return;
      }
      await findUpdates(false);


  }
}
function guard(target) {
  target.webContents.setWindowOpenHandler(({url}) => {
    if (url === ORIGIN && target === win) openSettings(); else external(url);
    return {action:'deny'};
  });
  target.webContents.on('will-navigate',(event,url) => {
    event.preventDefault();
    if (url.startsWith('wwatcher-config:') && exactSetup(target.webContents.getURL())) command(target,url).catch(() => {});
    else if (url === ORIGIN && target === win) openSettings();
    else external(url);
  });
  target.webContents.on('will-redirect',event => event.preventDefault());
}
function refreshMenu(){
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {label:'wwatcher',submenu:[{label:nativeText('Настройки приложения'),accelerator:'CmdOrCtrl+Shift+S',click:openSettings},{role:'quit',label:nativeText('Закрыть')}]},
    {label:nativeText('Вид'),submenu:[{role:'reload',label:nativeText('Обновить страницу')},{role:'togglefullscreen',label:nativeText('На весь экран')}]},
  ]));
}
app.whenReady().then(() => {
  try{const saved=JSON.parse(fs.readFileSync(localePath(),'utf8'));const code=languageCode(saved.language);uiLanguage=code||'ru';pendingLanguage=Boolean(code&&saved.pending===true);}catch{}
  // Layout hint only; it never grants access or changes the room URL.
  app.userAgentFallback = app.userAgentFallback + " wwatcher/desktop";
  win = new BrowserWindow({width:1280,height:820,minWidth:800,minHeight:600,frame:!['linux','win32'].includes(process.platform),backgroundColor:'#141414',autoHideMenuBar:true,icon:path.join(__dirname,'icons/icon.png'),webPreferences:{...prefs,preload:path.join(__dirname,'room-preload.cjs')}});
  roomHost=new RoomHost(win,{own,settings:openSettings,external:url=>{if(url===ORIGIN)openSettings();else external(url);},language:()=>uiLanguage,acceptState:state=>{if(pendingLanguage)return false;const code=languageCode(state.preferences.language);if(code&&code!==uiLanguage)saveLanguage(code);return true;},ready:()=>applyPendingLanguage().catch(()=>{}),failure:()=>{if(!win.isDestroyed()){failed=true;baseUrl=null;setup(win);}}});
  refreshMenu();
  session.defaultSession.setPermissionCheckHandler((wc, permission, origin) => wc===remote() && permission === 'media' && own(origin));
  session.defaultSession.setPermissionRequestHandler(async (wc, permission, callback, details) => {
    if (wc !== remote() || permission !== 'media' || !own(details.requestingUrl) || !details.mediaTypes?.length || details.mediaTypes.some(t => t !== 'audio')) return callback(false);
    const origin = new URL(baseUrl).origin;
    const answer = await dialog.showMessageBox(win,{type:'question',buttons:['Нет','Разрешить'].map(nativeText),defaultId:0,cancelId:0,message:nativeText('Разрешить микрофон для разговора в комнате?'),detail:origin});
    callback(answer.response === 1 && own(details.requestingUrl));
  });
  guard(win);
  win.webContents.on('will-prevent-unload',e => e.preventDefault());

  discovery=loadDiscovery();
  connect(validUrl(process.env.WWATCHER_URL||'')||loadConfig()||OFFICIAL);
  if(app.isPackaged) setTimeout(()=>findUpdates(true),DELAY_MS).unref();
});
app.on('window-all-closed',() => app.quit());
