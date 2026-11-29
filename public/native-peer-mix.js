import {normalizePeerMix} from './voice-mix.js';
const equal=(a,b)=>Math.abs(a.gain-b.gain)<.001&&a.muted===b.muted;
/** Compose gestures against one desired value; a delayed poll may not undo a newer local gesture. */
export function createDesiredPeerMix(initial,send,publish=()=>{}){
 let actual=normalizePeerMix(initial),desired={...actual},optimistic=false,serial=Promise.resolve(),sequence=0,disposed=false;
 const emit=()=>{if(!disposed)publish({...desired});};
 return {
  value:()=>({...desired}),
  snapshot(value){actual=normalizePeerMix(value);if(!optimistic||equal(actual,desired)){optimistic=false;desired={...actual};emit();}},
  change(patch){if(disposed)return Promise.resolve({ok:false});desired=normalizePeerMix({...desired,...patch});optimistic=true;const next={...desired},ticket=++sequence;emit();
   serial=serial.catch(()=>{}).then(()=>disposed?{ok:false}:send(next)).then(result=>{if(result?.ok===false&&!disposed&&ticket===sequence){optimistic=false;desired={...actual};emit();}return result;});return serial;
  },
  dispose(){disposed=true;}
 };
}
