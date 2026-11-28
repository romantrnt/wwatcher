import {Slider} from './registry/knowns/ui/knowns/slider';
import {createRoot} from 'react-dom/client';
import {ActionButton,type ActionState} from './registry/knowns/ui/knowns/action-button/action-button';

const Arrow=()=> <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>;
const Copy=()=> <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>;

export function mountAction(node:HTMLElement,kind:'create'|'copy',run:()=>void){
 const root=createRoot(node);
 return (text:{idle:string,working:string,done:string},state:ActionState='idle')=>root.render(
  <ActionButton id={kind==='create'?'hostChoice':'copy'} className={'kit-action kit-'+kind} size="lg" icon={kind==='create'?<Arrow/>:<Copy/>} state={state} onAction={run} workingLabel={text.working} doneLabel={text.done}>{text.idle}</ActionButton>
 );
}

export function mountVolume(node:HTMLElement,change:(value:number)=>void){
 const root=createRoot(node);
 return (value:number,label:string)=>root.render(
  <Slider className="kit-volume" aria-label={label} min={0} max={100} step={1} value={value} tooltip={false} formatValue={v=>v+'%'} onValueChange={change} />
 );
}
