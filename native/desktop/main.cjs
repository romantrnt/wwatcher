const { app, BrowserWindow, dialog, shell, session } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
let win, baseUrl;
const {validUrl,sameOrigin} = require('./policy.cjs');
function configPath() { return path.join(app.getPath('userData'), 'server.json'); }
function loadConfig() { try { return validUrl(JSON.parse(fs.readFileSync(configPath(), 'utf8')).url); } catch { return null; } }
function isOwn(url) {return sameOrigin(baseUrl,url);}
async function external(url) { if (!/^https?:\/\//i.test(url)) return; const answer = await dialog.showMessageBox(win, {type:'question', buttons:['Отмена','Открыть'], defaultId:0, cancelId:0, message:'Открыть ссылку в браузере?', detail:url.slice(0,500)}); if(answer.response===1) await shell.openExternal(url); }
function setup() { baseUrl = null; win.loadFile(path.join(__dirname, 'setup.html')); }
function connect(url) { baseUrl = url; win.loadURL(url).catch(() => setup()); }
app.whenReady().then(() => {
  win = new BrowserWindow({ width: 1180, height: 800, minWidth: 360, minHeight: 520, backgroundColor: '#111111', autoHideMenuBar: true, webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true } });
  session.defaultSession.setPermissionCheckHandler((_wc, permission, origin) => permission === 'media' && isOwn(origin));
  session.defaultSession.setPermissionRequestHandler(async (_wc, permission, callback, details) => {
    if (permission !== 'media' || !isOwn(details.requestingUrl) || !details.mediaTypes?.length || details.mediaTypes.some(t => t !== 'audio')) return callback(false);
    const answer = await dialog.showMessageBox(win, { type:'question', buttons:['Нет','Разрешить'], defaultId:0, cancelId:0, message:'Разрешить микрофон для разговора в комнате?', detail:new URL(baseUrl).origin });
    callback(answer.response === 1);
  });
  win.webContents.setWindowOpenHandler(({url}) => { external(url); return {action:'deny'}; });
  win.webContents.on('will-navigate', (event, url) => { if (!isOwn(url)) { event.preventDefault(); external(url); } });
  // Only the bundled setup document can select a backend. No preload or Node access is exposed to remote pages.
  win.webContents.on('will-prevent-unload', event => event.preventDefault());
  win.webContents.on('before-input-event', (event, input) => { if (input.type === 'keyDown' && input.control && input.shift && input.key.toLowerCase() === 's') { event.preventDefault(); setup(); } });
  // Setup form uses a narrowly scoped custom navigation, not an IPC bridge.
  win.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith('smotrelka-config:') && win.webContents.getURL().startsWith('file:')) {
      event.preventDefault(); const chosen=validUrl(new URL(url).searchParams.get('url')); if (chosen) { fs.mkdirSync(app.getPath('userData'), {recursive:true}); fs.writeFileSync(configPath(), JSON.stringify({url:chosen}), {mode:0o600}); connect(chosen); }
    }
  });
  const initial = validUrl(process.env.SMOTRELKA_URL || '') || loadConfig(); initial ? connect(initial) : setup();
});
app.on('window-all-closed', () => app.quit());
