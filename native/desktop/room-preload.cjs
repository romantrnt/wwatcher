// Loaded only by the local room workspace. Provider/engine pages never receive it.
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('wwatcherDesktop',Object.freeze({
  subscribe(listener){
    if(typeof listener!=='function')throw new TypeError('Expected a snapshot listener');
    const receive=(_event,snapshot)=>listener(snapshot);
    ipcRenderer.on('wwatcher:room-state',receive);
    ipcRenderer.invoke('wwatcher:room-subscribe').catch(()=>{});
    return ()=>ipcRenderer.removeListener('wwatcher:room-state',receive);
  },
  command(value){return ipcRenderer.invoke('wwatcher:room-command',value);},
  stageBounds(value){ipcRenderer.send('wwatcher:room-stage',value);},
  share(invitePath,mode='copy'){return ipcRenderer.invoke('wwatcher:room-share',invitePath,mode);},
  settings(){return ipcRenderer.invoke('wwatcher:room-settings');},
  fullscreen(value){return ipcRenderer.invoke('wwatcher:room-fullscreen',value);},
  windowAction(action){return ipcRenderer.invoke('wwatcher:room-window-action',action);},
}));
