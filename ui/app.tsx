import {T,useText,useLanguage} from "./locale";
import {getDiscoverySnapshot,DiscoverySummary,PublicRoomDirectory,RoomCreationOptions,RoomVisibilitySettings} from "./discovery";
import {Play,Plus,ArrowRight,ArrowLeft,Settings2,Maximize,RefreshCw,RectangleHorizontal,Mic,MessageCircle,UsersRound,ListVideo,Link,X,Volume2,VolumeX,Circle,ChevronDown,ArrowUpRight} from "lucide-react";
import { useEffect, useLayoutEffect, useState, useRef } from "react";
import { AsciiReveal, AsciiSkeleton } from "ascii-reveal";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { Button, buttonClass } from "./knowns/registry/knowns/ui/knowns/button";
import { ChatComposer } from "./knowns/registry/knowns/ui/knowns/chat-composer/chat-composer";
import { Input, InputGroup } from "./knowns/registry/knowns/ui/knowns/input";
import { Sheet } from "./knowns/registry/knowns/ui/knowns/sheet";
import { ThemeToggle, type Theme } from "./knowns/registry/knowns/ui/knowns/theme-toggle";
import { translate } from "../public/settings.js";
import { Dialog } from "./knowns/registry/knowns/ui/knowns/dialog";
import {
  Tooltip,
  TooltipGroup,
} from "./knowns/registry/knowns/ui/knowns/tooltip";
import { SegmentedControl } from "./knowns/registry/knowns/ui/knowns/segmented-control";
import { Empty } from "./knowns/registry/knowns/ui/knowns/empty";
import { StatusDot } from "./knowns/registry/knowns/ui/knowns/status-dot";
import { Alert } from "./knowns/registry/knowns/ui/knowns/alert";
import { ActionButton, type ActionState } from "./knowns/registry/knowns/ui/knowns/action-button/action-button";
import { Avatar } from "./knowns/registry/knowns/ui/knowns/avatar";
import { Menu } from "./knowns/registry/knowns/ui/knowns/menu";
import { detectedProvider } from "../public/source-picker.js";
import { Slider } from "./knowns/registry/knowns/ui/knowns/slider";
import { Switch } from "./knowns/registry/knowns/ui/knowns/switch";
import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "./knowns/registry/knowns/ui/knowns/tabs";
const icons:Record<string,any>={play:Play,plus:Plus,arrow:ArrowRight,back:ArrowLeft,settings:Settings2,expand:Maximize,sync:RefreshCw,cinema:RectangleHorizontal,mic:Mic,chat:MessageCircle,people:UsersRound,queue:ListVideo,link:Link,close:X};
export const Icon=({name}:{name:string})=>{if(name==='volume')return <span className="volume-symbols"><Volume2 className="sound" aria-hidden="true"/><VolumeX className="slash" aria-hidden="true"/></span>;const Glyph=icons[name]||Circle;return <Glyph aria-hidden="true" strokeWidth={1.7}/>;};
const B = ({ id, children, icon, primary = false, ...props }: any) => (
  <Button
    id={id}
    size="md"
    variant={primary ? "primary" : "secondary"}
    className="app-button"
    icon={icon ? <Icon name={icon} /> : undefined}
    {...props}
  >
    {children}
  </Button>
);
const I = ({ id, ...props }: any) => (
  <Input id={id} size="lg" className="app-input" {...props} />
);
function Err({id}: {id:string}) {
  const [text, setText] = useState("");
  useEffect(() => {
    const proxy = document.getElementById(id)!;
    const sync = () => setText(proxy.hidden ? "" : proxy.textContent || "");
    const observer = new MutationObserver(sync);
    observer.observe(proxy, {attributes:true,childList:true,characterData:true,subtree:true});
    sync(); return () => observer.disconnect();
  }, [id]);
  return <div className="error-boundary"><p id={id} className="sr-only" aria-hidden="true" hidden />{text && <Alert tone="danger">{text}</Alert>}</div>;
}
const Modal = ({ id, title, children, ...props }: any) => (
  <Dialog
    id={id}
    title={title}
    onOpenChange={() => {}}
    sheet
    className="app-dialog"
    {...props}
  >
    {children}
  </Dialog>
);
const providers = [
  ["youtube", "YouTube"],
  ["rutube", "Rutube"],
  ["vk", "VK Видео"],
  ["drive", "Google Drive"],
  ["link", "MP4 / HLS"],
];
function Hint({ ru, en, children }: any) {
  const language = useLanguage();
  return <Tooltip content={language === "en" ? en : translate(ru,language)}>{children}</Tooltip>;
}
function ProtocolSwitch({ id }: { id: string }) {
  const language = useLanguage();
  const [checked, setChecked] = useState(false),
    [disabled, setDisabled] = useState(false);
  useEffect(() => {
    const sync = () => {
      const input = document.getElementById(id) as HTMLInputElement;
      if (input) {
        setChecked(input.checked);
        setDisabled(input.disabled);
      }
    };
    window.addEventListener("wwatcher:controls", sync);
    sync();
    return () => window.removeEventListener("wwatcher:controls", sync);
  }, [id]);
  return (
    <>
      <input
        id={id}
        type="checkbox"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
      />
      <Switch
        checked={checked}
        disabled={disabled}
        aria-label={translate(id === "hostOnly" ? "только ведущий управляет видео" : "автоматически включать следующее",language)}
        onCheckedChange={(value) => {
          const input = document.getElementById(id) as HTMLInputElement;
          input.checked = value;
          input.dispatchEvent(new Event("change", { bubbles: true }));
          setChecked(input.checked);
        }}
      />
    </>
  );
}
function RoomTabs() {
  const [value, setValue] = useState("showChat");
  useEffect(() => {
    const change = (e: any) => setValue(e.detail);
    window.addEventListener("wwatcher:panel", change);
    return () => window.removeEventListener("wwatcher:panel", change);
  }, []);
  return (
    <Tabs
      value={value}
      onValueChange={(v) => {
        setValue(v);
        window.dispatchEvent(
          new CustomEvent("wwatcher:select-panel", { detail: v }),
        );
      }}
      variant="underline"
      fullWidth
      className="room-tabs"
    >
      <TabsList aria-label="Панель комнаты" className="room-tools">
        <TabsTrigger id="showChat" value="showChat" controls="chatView" icon={document.documentElement.dataset.client!=='web'?<Icon name="chat"/>:undefined}>
          <span id="chatTabLabel">Чат</span>
        </TabsTrigger>
        <TabsTrigger id="showQueue" value="showQueue" controls="queuePanel" icon={document.documentElement.dataset.client!=='web'?<Icon name="queue"/>:undefined}>
          <span id="queueTabLabel">Очередь</span>
        </TabsTrigger>
        <TabsTrigger id="showPeople" value="showPeople" controls="roomPeople" icon={document.documentElement.dataset.client!=='web'?<Icon name="people"/>:undefined}>
          <span id="peopleTabLabel">люди</span>
          <span id="roomPeopleCount" />
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
function SeekControl() {
  const [s, set] = useState({
    value: 0,
    max: 1,
    disabled: true,
    label: "Позиция видео",
  });
  useEffect(() => {
    const sync = () => {
      const input = document.getElementById("seek") as HTMLInputElement;
      set({
        value: +input.value,
        max: Math.max(1, +input.max),
        disabled: input.disabled,
        label: input.getAttribute("aria-label") || "",
      });
    };
    window.addEventListener("wwatcher:transport", sync);
    return () => window.removeEventListener("wwatcher:transport", sync);
  }, []);
  const change = (value: number, commit = false) => {
    const input = document.getElementById("seek") as HTMLInputElement;
    input.value = String(value);
    input.dispatchEvent(
      new Event(commit ? "change" : "input", { bubbles: true }),
    );
    set((old) => ({ ...old, value }));
  };
  return (
    <Slider
      className="seek-control"
      size="sm"
      value={s.value}
      min={0}
      max={s.max}
      step={0.1}
      disabled={s.disabled}
      tooltip={false}
      aria-label={s.label}
      onValueChange={(v) => change(v)}
      onValueCommit={(v) => change(v, true)}
    />
  );
}
function openDialog(id:string) {
  const dialog=document.getElementById(id) as HTMLDialogElement;
  for(const other of document.querySelectorAll<HTMLDialogElement>('dialog:modal')) if(other!==dialog) other.close();
  if(id==='settings'){window.dispatchEvent(new CustomEvent("wwatcher:settings-panel"));return;}
  if(!dialog.open) dialog.showModal();
  [...dialog.querySelectorAll<HTMLInputElement>('input:not([type=hidden]):not([disabled])')].find(input=>input.getClientRects().length>0)?.focus();
}
function ConnectedAction({kind}: {kind:'create'|'copy'}) {
  const text=useText();
  const en=useLanguage()==='en';
  const [state,setState]=useState<ActionState>('idle');
  useEffect(()=>{const sync=(e:any)=>{if(e.detail.kind===kind)setState(e.detail.state);};window.addEventListener('wwatcher:action',sync);return()=>window.removeEventListener('wwatcher:action',sync);},[kind]);
  return <ActionButton id={kind==='create'?'hostChoice':'copy'} state={state} doneFor={0} variant={kind==='create'?'quiet':'primary'} icon={<Icon name={kind==='create'?'plus':'link'}/>} workingLabel={text(kind==='create'?'Создаём…':'Копируем…')} doneLabel={text('Готово')}>{text(kind==='create'?'Создать без видео':'Копировать ссылку')}</ActionButton>;
}
function PreferenceVolume({id}: {id:'volume'|'voiceVolume'}) {
  const text=useText();
  const en=useLanguage()==='en';
  const [value,setValue]=useState(()=>{try{return JSON.parse(localStorage.getItem('wwatcher-preferences-v1')||'{}')[id]??100;}catch{return 100;}});
  useEffect(()=>{const sync=(e:any)=>setValue(e.detail[id]);window.addEventListener('wwatcher:settings',sync);return()=>window.removeEventListener('wwatcher:settings',sync);},[id]);
  return <><input id={id} type="range" min="0" max="100" defaultValue="100" hidden/><Slider value={value} min={0} max={100} step={1} tooltip={false} aria-label={text(id==='volume'?'громкость видео':'громкость голоса')} onValueChange={v=>window.dispatchEvent(new CustomEvent('wwatcher:settings-change',{detail:{[id]:v}}))}/></>;
}
/** Native back consumes the nearest UI layer before native history/navigation. No room state is changed. */
function back():boolean {
  if(document.querySelector('[data-kn-menu][data-state=open]')){
    flushSync(()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true,cancelable:true})));
    return true;
  }
  const dialog=document.querySelector<HTMLDialogElement>('dialog:modal');
  if(dialog){dialog.close();return true;}
  if(document.fullscreenElement){void document.exitFullscreen?.();return true;}
  if(document.getElementById('room')?.classList.contains('cinema')){document.getElementById('cinema')?.click();return true;}
  const room=document.getElementById('room'),chat=document.getElementById('chatView');
  if(room&&!room.hidden&&chat?.hidden){document.getElementById('showChat')?.click();return true;}
  return false;
}
(globalThis as any).wwatcherUI = {
  buttonClass,
  discovery:getDiscoverySnapshot,
  openDialog,
  back,
  mountAvatar: (node:HTMLElement, label:string) => {
    const root = createRoot(node);
    root.render(<Avatar label={label} size="md" shape="square" hue="#dedede" decorative />);
    return () => root.unmount();
  },
  mountPeerSlider: (
    node: HTMLElement,
    value: number,
    label: string,
    change: (v: number) => void,
  ) => {
    const root = createRoot(node);
    const render = (v: number) =>
      root.render(
        <Slider
          value={v}
          min={0}
          max={100}
          tooltip={false}
          aria-label={label}
          onValueChange={change}
        />,
      );
    render(value);
    return { update: render, unmount: () => root.unmount() };
  },
};
function useMenuEscape(open:boolean, close:()=>void) {
  useLayoutEffect(()=>{
    if(!open)return;
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}};
    document.addEventListener('keydown',escape,true);
    return()=>document.removeEventListener('keydown',escape,true);
  },[open,close]);
}
function HomeComposer() {
  const text=useText();
  const en = useLanguage() === "en";
  const [value, setValue] = useState("");
  const [source, setSource] = useState("youtube");
  const [busy, setBusy] = useState(false);
  const [menuOpen,setMenuOpen] = useState(false);
  useMenuEscape(menuOpen,()=>{setMenuOpen(false);(document.querySelector("#quickStart .provider-trigger") as HTMLElement)?.focus();});
  useEffect(() => {
    const change = (e:any) => setBusy(e.detail);
    const close=()=>setMenuOpen(false);const dialog=document.getElementById("quickStart")!;dialog.addEventListener("close",close);
    window.addEventListener("wwatcher:launch", change);
    return () => {window.removeEventListener("wwatcher:launch", change);dialog.removeEventListener("close",close);};
  }, []);
  const current = providers.find(([id]) => id === source) || providers[0];
  return <>
    <form className="launch-form" noValidate onSubmit={e => {e.preventDefault();window.dispatchEvent(new CustomEvent("wwatcher:start",{detail:value}));}}>
      <label htmlFor="quickUrl"><T ru="Ссылка на видео" en="Video link" /></label>
      <div className="launch-fields"><InputGroup className="launch-input-group">
        <Menu open={menuOpen} onOpenChange={setMenuOpen} role="listbox" aria-label={text('Источник видео')} width={248} items={providers.map(([id,name]) => ({id,label:id==='link'?(text('Прямая ссылка')):text(name),icon:<img src={"/icons/mono/"+id+".svg"} alt=""/>,kind:'radio',checked:id===source}))} onSelect={item=>{setSource(item.id);document.getElementById('quickUrl')?.focus();}} trigger={<Button variant="secondary" size="lg" className="provider-trigger" disabled={busy} aria-label={(text('Источник')+': ')+current[1]} icon={<img src={"/icons/mono/"+current[0]+".svg"} alt=""/>} iconRight={<ChevronDown/>}/>}/>
        <Input id="quickUrl" size="lg" className="launch-input" value={value} disabled={busy} inputMode="url" autoComplete="off" spellCheck={false} placeholder={text('Вставь ссылку на видео')} aria-describedby="homeError" onChange={e=>{setValue(e.target.value);const p=detectedProvider(e.target.value);if(p)setSource(p==='direct'?'link':p);}} />
      </InputGroup>
        <Button id="watchLink" type="submit" size="md" loading={busy} className="watch-link" icon={<Icon name="play"/>}><T ru="Смотреть" en="Watch" /></Button>
      </div>
    </form>
    {['vk','rutube'].includes(source) && <Alert tone="warning" className="provider-warning"><T ru="Rutube и VK пока могут работать нестабильно." en="Rutube and VK may currently be unreliable."/></Alert>}
  </>;
}
function SourceServiceMenu() {
  const text=useText();
  const en=useLanguage()==='en';
  const [source,setSource]=useState<string|null>(null),[open,setOpen]=useState(false),[disabled,setDisabled]=useState(false);
  useMenuEscape(open,()=>{setOpen(false);(document.querySelector('#sourceForm .source-trigger') as HTMLElement)?.focus();});
  useEffect(()=>{
    const input=document.getElementById('sourceUrl') as HTMLInputElement,dialog=document.getElementById('sourceDialog')!;
    const sync=()=>{const detected=detectedProvider(input.value);setSource(detected==='direct'?'link':detected);setDisabled(input.disabled);if(input.disabled)setOpen(false);};
    const close=()=>setOpen(false),observer=new MutationObserver(sync);observer.observe(input,{attributes:true,attributeFilter:['disabled']});
    input.addEventListener('input',sync);dialog.addEventListener('close',close);sync();
    return()=>{observer.disconnect();input.removeEventListener('input',sync);dialog.removeEventListener('close',close);};
  },[]);
  const current=providers.find(([id])=>id===source),name=current?(source==='link'?(text('Прямая ссылка')):text(current[1])):(text('Источник'));
  return <div className="source-service">
    <Menu open={open} onOpenChange={setOpen} role="listbox" aria-label={text('Источник видео')} width={248} items={providers.map(([id,label])=>({id,label:id==='link'?(text('Прямая ссылка')):text(label),icon:<img className="provider-mark" src={'/icons/mono/'+id+'.svg'} alt=""/>,kind:'radio',checked:id===source}))} onSelect={item=>{setSource(item.id);const input=document.getElementById('sourceUrl') as HTMLInputElement;const hints:Record<string,string>={youtube:'https://youtube.com/watch?v=…',rutube:'https://rutube.ru/video/…',vk:'https://vkvideo.ru/video-…',drive:'https://drive.google.com/file/d/…',link:'https://…/video.mp4'};input.placeholder=hints[item.id];input.focus();}} trigger={<Button className="source-trigger" data-source={source==='link'?'direct':source||'auto'} variant="secondary" disabled={disabled} icon={<img className="provider-mark" src={'/icons/mono/'+(source||'link')+'.svg'} alt=""/>} iconRight={<ChevronDown/>}>{name}</Button>}/>
    {source==='drive'&&<p className="source-service-hint"><T ru="У файла должен быть открыт доступ по ссылке." en="The file must be accessible by link."/></p>}
    {['vk','rutube'].includes(source||'')&&<p className="source-service-hint"><T ru="Rutube и VK пока могут работать нестабильно." en="Rutube and VK may currently be unreliable."/></p>}
  </div>;
}
function HeaderPreferences() {
  const text=useText(),language=useLanguage(),localeGeneration=useRef(0),[localeOpen,setLocaleOpen]=useState(false);
  useMenuEscape(localeOpen,()=>{setLocaleOpen(false);(document.querySelector("#language button") as HTMLElement)?.focus();});
  const [theme,setTheme]=useState<Theme>(()=>document.documentElement.dataset.theme as Theme||'dark');
  useEffect(()=>{const sync=(e:any)=>setTheme(e.detail.theme);window.addEventListener('wwatcher:settings',sync);return()=>window.removeEventListener('wwatcher:settings',sync);},[]);
  const change=(detail:any)=>window.dispatchEvent(new CustomEvent('wwatcher:settings-change',{detail}));
  return <div className="header-preferences">
    <div id="language"><Menu open={localeOpen} onOpenChange={setLocaleOpen} role="listbox" aria-label={text('язык')} width={168} items={[{id:'ru',label:'Русский',kind:'radio',checked:language==='ru'},{id:'en',label:'English',kind:'radio',checked:language==='en'},{id:'zh',label:'中文',kind:'radio',checked:language==='zh'}]} onSelect={async item=>{const value=item.id,generation=++localeGeneration.current;if(value==='zh')await Promise.allSettled([document.fonts.load('400 64px "LXGW WenKai TC"','今天一起看什么？'),document.fonts.load('400 15px "Noto Sans SC"','视频房间聊天设置邀请')]);if(generation===localeGeneration.current)change({language:value});}} trigger={<Button variant="secondary" className="locale-trigger" aria-label={text('язык')+': '+({ru:'RU',en:'EN',zh:'中文'}[language]||'RU')} iconRight={<ChevronDown/>}>{({ru:'RU',en:'EN',zh:'中文'}[language]||'RU')}</Button>}/></div>
    <div id="theme" title={text(theme==='light'?'Тёмная тема':'Светлая тема')}><ThemeToggle label={text(theme==='light'?'Тёмная тема':'Светлая тема')} theme={theme} onThemeChange={value=>change({theme:value})} variant="circle" duration={360}/></div>
  </div>;
}
function RoomSettings({children}:any) {
  const text=useText();
  const [open,setOpen]=useState(false);
  useEffect(()=>{const show=()=>setOpen(true),closed=()=>setOpen(false),node=document.getElementById('settings')!;
    window.addEventListener('wwatcher:settings-panel',show);node.addEventListener('close',closed);
    return()=>{window.removeEventListener('wwatcher:settings-panel',show);node.removeEventListener('close',closed);};},[]);
  return <Sheet closeLabel={text("Закрыть")} id="settings" open={open} onOpenChange={setOpen} side="right" size="md" className="settings-panel" title={<span id="settingsTitle"><T ru="Настройки комнаты" en="Room settings"/></span>} onOpen={node=>node.querySelector<HTMLInputElement>('#nickname')?.focus()}>{children}</Sheet>;
}
function RoomStatus() {
  const [state,setState]=useState<'busy'|'failed'|'finished'>('busy');
  useEffect(()=>{const node=document.getElementById('roomOnline')!;const sync=()=>setState(/^\d/.test(node.textContent||'')?'finished':/закрыт|closed|другой|another/.test(node.textContent||'')?'failed':'busy');const observer=new MutationObserver(sync);observer.observe(node,{childList:true,characterData:true,subtree:true});sync();return()=>observer.disconnect();},[]);
  return <StatusDot state={state} label={false} pulse={false}/>;
}
function RoomComposer() {
  const text=useText(),[draft,setDraft]=useState('');
  useEffect(()=>{const sent=()=>setDraft('');window.addEventListener('wwatcher:chat-sent',sent);return()=>window.removeEventListener('wwatcher:chat-sent',sent);},[]);
  return <div id="chat" className="chat-compose"><ChatComposer inputId="message" inputLabel={text('сообщение')} inputHint={text('Enter — отправить, Shift+Enter — новая строка.')} submittedLabel={text('Сообщение отправлено')} sendLabel={text('Отправить сообщение')} placeholder={text('сообщение')} maxLength={500} maxRows={3} value={draft} onValueChange={setDraft} clearOnSubmit={false} onSubmit={message=>window.dispatchEvent(new CustomEvent('wwatcher:send-message',{detail:{text:message.text}}))} models={[]} apps={[]} folders={[]} skills={[]} attachMenu={false} modeMenu={false} footer={false}/></div>;
}
function ChatEmpty() {
  const [empty,setEmpty]=useState(true);
  useEffect(()=>{const node=document.getElementById('messages')!;const sync=()=>setEmpty(node.childElementCount===0);const observer=new MutationObserver(sync);observer.observe(node,{childList:true});sync();return()=>observer.disconnect();},[]);
  return empty?<Empty size="sm" className="chat-empty" title={<T ru="Сообщений пока нет" en="No messages yet"/>}/>:null;
}
function PlayerMenu() {
  const [open,setOpen]=useState(false);
  useMenuEscape(open,()=>{setOpen(false);(document.querySelector('.player-more') as HTMLElement)?.focus();});
  const text=useText();
  const en = useLanguage() === 'en';
  const [state, setState] = useState({resyncDisabled:true, cinema:false});
  const sync = () => setState({resyncDisabled:(document.getElementById('resync') as HTMLButtonElement)?.disabled ?? true, cinema:document.getElementById('cinema')?.getAttribute('aria-pressed')==='true'});
  return <span className="mobile-player-menu"><Menu open={open} aria-label={text('Действия плеера')} width={236} onOpenChange={value=>{setOpen(value);if(value)sync();}} onSelect={item=>{document.getElementById(item.id)?.click();sync();}} items={[
    {id:'resync',label:text('Синхронизировать'),icon:<Icon name="sync"/>,disabled:state.resyncDisabled},
    {id:'cinema',label:text('Кинозал'),icon:<Icon name="cinema"/>,kind:'checkbox',checked:state.cinema,keepOpen:false},
    {id:'fullscreen',label:text('Во весь экран'),icon:<Icon name="expand"/>}
  ]} trigger={<Button variant="ghost" size="lg" className="player-more" aria-label={text('Другие действия плеера')} icon={<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="19" cy="12" r="1.4" fill="currentColor"/></svg>}/>}/></span>;
}
function DitherStage({ children }: any) {
  const language = useLanguage();
  const loadingLabel = language==="zh"?"正在连接视频":language==="en"?"Connecting video":"Подключаем видео";
  const [loading, setLoading] = useState(true);
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    const change = (e: any) => {setLoading(e.detail.loading); if(e.detail.loading) setRevealed(false);};
    window.addEventListener("wwatcher:stage", change);
    return () => window.removeEventListener("wwatcher:stage", change);
  }, []);
  return <div className="stage-boundary" data-loading={loading || undefined} data-revealed={revealed}>
    {loading && <div className="stage-skeleton" role="status" aria-label={loadingLabel}>
      <AsciiSkeleton variant="dither" rows={48} width="100%" height="100%" />
      <span><T ru="Подключаем видео" en="Connecting video" /></span>
    </div>}
    <AsciiReveal className="stage-reveal" preset="dither" duration="fast" loading={loading} shimmer={false} revealOnMount={false} lazy={false} onRevealComplete={() => Promise.allSettled(document.querySelector(".stage-reveal")?.getAnimations().map(a => a.finished) || []).then(() => setRevealed(true))}>
      {children}
    </AsciiReveal>
  </div>;
}
function BootSkeleton() {
  return <div className="boot-skeleton" role="status" aria-label="Загрузка шрифтов">
    <AsciiSkeleton variant="dither" lines={1} widths={[146]}/>
    <div><AsciiSkeleton variant="dither" lines={2} widths={["80%","65%"]}/><AsciiSkeleton variant="dither" lines={1} widths={["50%"]}/></div>
  </div>;
}
function Shell() {
  const [homeRevealed, setHomeRevealed] = useState(false);
  return (
    <TooltipGroup>
      <video
        data-ascii="skip"
        id="ambientAscii"
        className="global-ambient"
        autoPlay={!matchMedia("(prefers-reduced-motion: reduce)").matches}
        loop
        muted
        playsInline
        preload="metadata"
        poster={document.documentElement.dataset.theme==='light'?"/art/devault-light-poster.webp":"/art/devault-tiles-poster.webp"}
        aria-hidden="true"
      >
        <source src={document.documentElement.dataset.theme==='light'?"/art/devault-light.mp4":"/art/devault-tiles.mp4"} type="video/mp4" />
      </video>
      <div className="ambient-shade" aria-hidden="true" />
      <a className="skip-link" href="#main">
        <T ru="К содержимому" en="Skip to content" />
      </a>
      <header className="mast">
        <a className="identity" href="/" aria-label="wwatcher">
          <img
            className="wordmark dark-mark"
            src="/brand/wordmark-white.png"
            alt="wwatcher"
          />
          <img
            className="wordmark light-mark"
            src="/brand/wordmark-black.png"
            alt="wwatcher"
          />
        </a>
        <span id="presence" className="sr-only">
          подключение…
        </span>
        <div className="mast-actions">
          <HeaderPreferences/>
          <B id="settingsButton" icon="settings" aria-haspopup="dialog">
            настройки
          </B>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <section id="home" className="foyer"><div className="home-stage">
          <AsciiReveal id="homeChoice" data-revealed={homeRevealed} onRevealComplete={() => Promise.allSettled(document.getElementById("homeChoice")?.getAnimations().map(a => a.finished) || []).then(() => setHomeRevealed(true))} className="launch-workspace" preset="dither" duration="fast" origin="top-left" lazy={false}>
            <div className="workspace-heading">
              <h1 className="question-heading"><T ru="Что сегодня" en="What are we" zh="今天一起"/><br/><T ru="посмотрим?" en="watching today?" zh="看什么？"/></h1>
            </div>
            <div className="hero-actions" data-ascii="fade">
              <Button size="md" aria-haspopup="dialog" aria-controls="quickStart" icon={<Icon name="play"/>} onClick={()=>openDialog("quickStart")}><T ru="Начать просмотр" en="Start watching"/></Button>
              <Button id="guestChoice" size="md" variant="secondary" aria-haspopup="dialog" aria-controls="guestEntry" icon={<Icon name="link"/>} onClick={()=>openDialog("guestEntry")}><T ru="Войти в комнату" en="Join a room"/></Button>
            </div>
          </AsciiReveal>

          <DiscoverySummary/>
          </div><PublicRoomDirectory/>
        </section>
        <section id="joinGate" className="guest-gate" hidden>
          <div className="reel-token">
            <Icon name="people" />
          </div>
          <h1 id="joinGateTitle">
            <T ru="Приглашение в комнату" en="Room invitation" />
          </h1>
          <p>
            <T
              ru="Нажми, чтобы присоединиться к просмотру."
              en="Join the room to watch together."
            />
          </p>
          <Err id="gateError" />
          <B id="enterRoom" primary icon="arrow" disabled>
            <T ru="Войти и смотреть" en="Join and watch" />
          </B>
          <a id="joinGateHome" href="/">
            <T ru="На главную" en="Back home" />
          </a>
        </section>
        <section id="room" hidden>
          <div className="room-top">
            <div className="room-heading">
              <RoomStatus />
              <h1 id="panelTitle">комната</h1>
              <span id="nowSource" hidden />
            </div>
            <div id="headerActions" hidden>
              <span id="roomOnline" role="status" />
              <B id="invite" primary icon="people">
                пригласить
              </B>
            </div>
          </div>
          <div className="watch-grid">
            <div className="watch-main">
              <div id="viewingSurface">
                <div id="screen" data-theme="dark">
                <DitherStage>
                  <div id="player" data-ascii="fade" />
                  <div id="placeholder">
                    <Empty size="sm" icon={<Icon name="play"/>} title={<strong id="stageTitle">Добавь видео</strong>} description={<span id="stageHint"/>} actions={<>
                      <B id="unlock" primary hidden>Включить видео</B>
                      <B id="pickSource" primary icon="plus" hidden>Добавить видео</B>
                      <div id="sourceRecovery" hidden><B id="retryVideo">Повторить</B><a id="openOriginal" target="_blank" rel="noopener noreferrer">Открыть оригинал</a></div>
                    </>} />
                  </div>
                </DitherStage>
                </div>
                <div className="transport">
                  <div className="current-time">
                    <input
                      id="seek"
                      type="range"
                      min="0"
                      max="0"
                      step="0.1"
                      defaultValue="0"
                      disabled
                      aria-label="Позиция видео"
                      hidden
                    />
                    <SeekControl />
                    <div className="playback-time"><span id="time">0:00</span><span aria-hidden="true">/</span><span id="duration">0:00</span></div>
                  </div>
                  <div className="player-actions">
                    <Hint ru="Воспроизвести / пауза" en="Play / pause"><Button id="toggle" variant="secondary" size="lg" className="player-icon" disabled aria-label="Воспроизвести" title="Пробел" data-playing="false" icon={<svg viewBox="0 0 24 24" aria-hidden="true"><path className="play-symbol" d="m9 5 11 7-11 7z" fill="currentColor" stroke="none"/><g className="pause-symbol" fill="currentColor" stroke="none"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></g></svg>}/></Hint>
                    {[
                      ["mute", "volume", "Выключить звук видео", "Video sound"],
                      [
                        "resync",
                        "sync",
                        "Синхронизировать видео",
                        "Resync video",
                      ],
                      ["cinema", "cinema", "Кинозал", "Cinema mode"],
                      ["fullscreen", "expand", "Во весь экран", "Full screen"],
                    ].map(([id, icon, label, en]) => (
                      <Hint key={id} ru={label} en={en}>
                        <Button
                          id={id}
                          variant="ghost"
                          size="lg"
                          className="player-icon"
                          aria-label={label}
                          title={label}
                          icon={<Icon name={icon} />}
                          disabled={id === "resync"}
                          aria-pressed={
                            id === "mute" || id === "cinema" ? false : undefined
                          }
                        />
                      </Hint>
                    ))}
                    <PlayerMenu/>
                    <B id="chooseVideo" icon="plus">
                      видео
                    </B>
                  </div>
                </div>
              </div>
              <p id="playbackNote" aria-live="polite" hidden />
              <Err id="roomError" />
            </div>
            <aside id="roomCompanion">
              <RoomTabs />
              <section id="roomDrawer" aria-labelledby="drawerTitle">
                <h2 id="drawerTitle" className="sr-only">чат</h2>
                <section id="chatView" role="tabpanel" aria-labelledby="showChat" hidden>
                  <ChatEmpty/>
                  <ol id="messages" aria-live="polite" aria-label="Сообщения" />
                  <RoomComposer/>
                </section>
                <section
                  id="roomPeople"
                  role="tabpanel"
                  aria-labelledby="showPeople"
                  hidden
                >
                  <h2 id="roomPeopleTitle" className="sr-only">
                    участники
                  </h2>
                  <ol id="peopleList" />
                  <label id="hostModeLabel" hidden>
                    <ProtocolSwitch id="hostOnly" />
                    <span id="hostModeText">
                      только ведущий управляет видео
                    </span>
                  </label>
                </section>
                <section id="queuePanel" role="tabpanel" aria-labelledby="showQueue" hidden>
                  <h2 id="queueTitle" className="sr-only">
                    очередь
                  </h2>
                  <div className="queue-actions">
                    <B id="queueAddVideo" icon="plus">
                      добавить
                    </B>
                    <B id="queueNext" disabled icon="arrow">
                      следующее
                    </B>
                  </div>
                  <label id="autoplayLabel" hidden>
                    <ProtocolSwitch id="autoplayNext" />
                    <span id="autoplayText">
                      автоматически включать следующее
                    </span>
                  </label>
                  <Empty id="queueEmpty" size="sm" title={<span id="queueEmptyLabel"><T ru="Очередь пуста" en="Queue is empty"/></span>}/>
                  <ol id="queueList" />
                </section>
              </section>
              <div className="voice-dock">
                <div className="voice-heading">
                  <Icon name="mic" />
                  <T ru="На связи" en="Voice" />
                </div>
                <B id="voice" icon="mic" aria-pressed="false">
                  микрофон выкл
                </B>
                <p id="voiceStatus" aria-live="polite" hidden />
              </div>
            </aside>
          </div>
        </section>
      </main>
      <Modal id="guestEntry" title={<T ru="Войти в комнату" en="Join a room"/>} size="lg">
          <div className="join-card">
            <B id="guestBack" icon="back" variant="ghost">
              <T ru="Назад" en="Back" />
            </B>
            <p>
              <T
                ru="Нужна ссылка, которую прислал ведущий."
                en="Use the invitation link from your host."
              />
            </p>
            <form id="joinForm" noValidate>
              <label htmlFor="joinUrl">
                <T ru="Ссылка на комнату" en="Room invitation" />
              </label>
              <I
                id="joinUrl"
                inputMode="url"
                placeholder="https://…/r/…"
                autoComplete="off"
                spellCheck={false}
                aria-describedby="joinError"
              />
              <Err id="joinError" />
              <B id="joinSubmit" type="submit" primary icon="arrow">
                <T ru="Открыть комнату" en="Open room" />
              </B>
            </form>
          </div>
      </Modal>
      <Modal id="quickStart" title={<T ru="Что смотрим?" en="What are we watching?"/>} size="lg">
        <RoomCreationOptions/>
        <HomeComposer/>
        <Err id="homeError"/>
        <div className="empty-room-action"><ConnectedAction kind="create"/></div>
      </Modal>
      <Modal
        id="sourceDialog"
        title={<span id="sourceTitle">Что смотрим?</span>}
        size="lg"
      >
        <p className="dialog-intro">
          <T
            ru="Вставь ссылку на видео."
            en="Paste a video link."
          />
        </p>
        <form id="sourceForm">
          <SourceServiceMenu/>
          <label htmlFor="sourceUrl">ссылка на видео</label>
          <I
            id="sourceUrl"
            type="url"
            placeholder="https://…"
            required
            autoComplete="off"
            icon={<Icon name="link" />}
          />
          <div className="source-actions">
            <B type="submit" name="queue">
              в очередь
            </B>
            <B type="submit" name="open" primary icon="play">
              смотреть
            </B>
          </div>
        </form>
        <Err id="sourceError" />
      </Modal>
      <Modal id="share" title="ссылка на комнату">
        <p className="dialog-intro">
          <T
            ru="По этой ссылке можно войти в комнату."
            en="Share this link to invite someone to the room."
          />
        </p>
        <label className="sr-only" htmlFor="inviteLink">
          Ссылка на комнату
        </label>
        <I id="inviteLink" readOnly aria-label="Ссылка на комнату" />
        <div className="share-actions">
          <B id="nativeShare" hidden>
            поделиться
          </B>
          <ConnectedAction kind="copy"/>
        </div>
        <small id="copyResult" aria-live="polite" />
      </Modal>
      <RoomSettings>
        <RoomVisibilitySettings/>
        <div className="setting">
          <label htmlFor="nickname">имя в комнате</label>
          <I
            id="nickname"
            maxLength={32}
            autoComplete="off"
            placeholder="зритель"
          />
        </div>
        {[
          ["volume", "громкость видео"],
          ["voiceVolume", "громкость голоса"],
        ].map(([id, label]) => (
          <div className="setting" key={id}>
            <div className="setting-line">
              <label htmlFor={id}>{label}</label>
              <output htmlFor={id} id={id + "Value"}>
                100%
              </output>
            </div>
            <PreferenceVolume id={id as "volume"|"voiceVolume"}/>
          </div>
        ))}
        {document.documentElement.dataset.client==='web'?<a id="githubRepository" className={buttonClass('secondary','md',false,'github-repository')} href="https://github.com/romantrnt/wwatcher" target="_blank" rel="noopener noreferrer"><img className="github-mark github-mark-dark" src="/icons/mono/github-white.svg" alt=""/><img className="github-mark github-mark-light" src="/icons/mono/github-black.svg" alt=""/><span>GitHub</span><ArrowUpRight aria-hidden="true"/></a>:<a id="releaseLink" className="release-link" href="https://github.com/romantrnt/wwatcher/releases" target="_blank" rel="noopener noreferrer">Сборки и обновления</a>}
      </RoomSettings>
    </TooltipGroup>
  );
}
// Preserve the first normal Start click while the controller chunk is loading.
let controllerReady=false,hasPendingStart=false,pendingStart:any;
const deferStart=(event:Event)=>{if(!controllerReady){event.stopImmediatePropagation();pendingStart=(event as CustomEvent).detail;hasPendingStart=true;}};
window.addEventListener('wwatcher:start',deferStart,true);
const root = createRoot(document.getElementById("app")!);
flushSync(() => root.render(<BootSkeleton/>));
await Promise.allSettled([
  document.fonts.load("600 48px Onest","Включай видео. Press play."),
  document.fonts.load('400 13px "Geist Mono"'),
  document.fonts.load('400 30px "Playwrite AU SA"'),
  document.fonts.load('400 52px "Bad Script"',"Что сегодня посмотрим? Ёё"),
  ...(document.documentElement.lang==='zh'?[document.fonts.load('400 64px \"LXGW WenKai TC\"','今天一起看什么？'),document.fonts.load('400 15px \"Noto Sans SC\"','视频房间聊天设置邀请')]:[]),
]);
flushSync(() => root.render(<Shell />));
// The protocol controller starts only after its stable React surfaces exist.
await import("../public/app.js");
controllerReady=true;
window.removeEventListener('wwatcher:start',deferStart,true);
if(hasPendingStart)window.dispatchEvent(new CustomEvent('wwatcher:start',{detail:pendingStart}));
await import("../public/ambient-ascii.js");
