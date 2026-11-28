const {app, BrowserWindow, Menu, dialog, shell, session} = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const {fileURLToPath} = require('node:url');
const {validUrl,sameOrigin} = require('./policy.cjs');
const {BUILD_TAG,ORIGIN,checkRelease} = require('./releases.cjs');
const OFFICIAL = 'https://170.168.16.240/';
const setupFile = path.join(__dirname, 'setup.html');
const prefs = {nodeIntegration:false, contextIsolation:true, sandbox:true, webSecurity:true};
let win, panel, baseUrl, chosenUrl, failed = false, navigation = 0;
let pendingRelease, releaseResult, checking = false;
function configPath() { return path.join(app.getPath('userData'),'server.json'); }
function loadConfig() { try { return validUrl(JSON.parse(fs.readFileSync(configPath(),'utf8')).url); } catch { return null; } }
function exactSetup(url) { try { return fileURLToPath(url) === setupFile; } catch { return false; } }
function own(url) { return sameOrigin(baseUrl,url); }
async function external(url) {
  if (!/^https?:\/\//i.test(url)) return;
  const answer = await dialog.showMessageBox(win, {type:'question', buttons:['Отмена','Открыть'], defaultId:0, cancelId:0, message:'Открыть ссылку в браузере?', detail:url.slice(0,500)});
  if (answer.response === 1) await shell.openExternal(url).catch(() => {});
}
function setup(target, custom = false) {
  if (!target || target.isDestroyed()) return;
  target.loadFile(setupFile, {query:{version:BUILD_TAG,address:chosenUrl||'',custom:custom?'1':'0',failed:failed?'1':'',result:releaseResult||'',download:pendingRelease?.newer?'1':'0'}}).catch(() => {});
}
function openSettings() {
  if (failed) { setup(win); return; }
  if (panel && !panel.isDestroyed()) { panel.focus(); return; }
  panel = new BrowserWindow({parent:win,modal:true,width:580,height:580,minWidth:350,minHeight:440,autoHideMenuBar:true,backgroundColor:'#141414',webPreferences:prefs});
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
    catch { dialog.showErrorBox('wwatcher', 'Не удалось сохранить адрес между запусками.'); }
  }
  win.loadURL(url).catch(() => {
    if (n !== navigation || win.isDestroyed()) return;
    failed = true; baseUrl = null; setup(win);
  });
}
async function command(target, url) {
  const u = new URL(url);
  switch (u.hostname) {
    case 'official': connect(OFFICIAL,true); break;
    case 'connect': { const chosen = validUrl(u.searchParams.get('url')); if (chosen) connect(chosen,true); break; }
    case 'releases': await shell.openExternal(ORIGIN).catch(() => {}); break;
    case 'download': if (pendingRelease?.newer) await shell.openExternal(pendingRelease.download).catch(() => {}); break;
    case 'check':
      if (checking) return;
      checking = true; pendingRelease = undefined;
      try {
        pendingRelease = process.arch === 'x64' ? await checkRelease(process.platform,BUILD_TAG) : null;
        releaseResult = !pendingRelease ? 'Нет подходящей сборки для этого устройства.'
          : pendingRelease.newer ? 'Доступна версия ' + pendingRelease.tag.replace(/^v/,'') + '. Установка вручную.'
          : 'У вас актуальная сборка.';
      } catch { releaseResult = 'Не удалось проверить выпуски. Повтори позже или открой список сборок.'; }
      finally { checking = false; if (!target.isDestroyed() && exactSetup(target.webContents.getURL())) setup(target); }
  }
}
function guard(target) {
  target.webContents.setWindowOpenHandler(({url}) => {
    if (url === ORIGIN && target === win) openSettings(); else external(url);
    return {action:'deny'};
  });
  target.webContents.on('will-navigate',(event,url) => {
    if (target === win && own(url) && !exactSetup(target.webContents.getURL())) return;
    event.preventDefault();
    if (url.startsWith('wwatcher-config:') && exactSetup(target.webContents.getURL())) command(target,url).catch(() => {});
    else if (url === ORIGIN && target === win) openSettings();
    else external(url);
  });
  target.webContents.on('will-redirect',(event,url) => { if (target !== win || !own(url)) event.preventDefault(); });
}
app.whenReady().then(() => {
  win = new BrowserWindow({width:1180,height:800,minWidth:360,minHeight:520,backgroundColor:'#141414',autoHideMenuBar:true,webPreferences:prefs});
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {label:'wwatcher',submenu:[{label:'Настройки приложения',accelerator:'CmdOrCtrl+Shift+S',click:openSettings},{role:'quit',label:'Закрыть'}]},
    {label:'Вид',submenu:[{role:'reload',label:'Обновить страницу'},{role:'togglefullscreen',label:'На весь экран'}]},
  ]));
  session.defaultSession.setPermissionCheckHandler((_wc, permission, origin) => permission === 'media' && own(origin));
  session.defaultSession.setPermissionRequestHandler(async (wc, permission, callback, details) => {
    if (wc !== win.webContents || permission !== 'media' || !own(details.requestingUrl) || !details.mediaTypes?.length || details.mediaTypes.some(t => t !== 'audio')) return callback(false);
    const origin = new URL(baseUrl).origin;
    const answer = await dialog.showMessageBox(win,{type:'question',buttons:['Нет','Разрешить'],defaultId:0,cancelId:0,message:'Разрешить микрофон для разговора в комнате?',detail:origin});
    callback(answer.response === 1 && own(details.requestingUrl));
  });
  guard(win);
  win.webContents.on('will-prevent-unload',e => e.preventDefault());
  win.webContents.on('did-navigate',(_event,url,code) => {
    if (own(url) && code >= 500) { failed = true; baseUrl = null; setup(win); }
  });
  connect(validUrl(process.env.WWATCHER_URL||'')||loadConfig()||OFFICIAL);
});
app.on('window-all-closed',() => app.quit());
