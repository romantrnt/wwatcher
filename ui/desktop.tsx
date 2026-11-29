import {useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {Globe,Download,ArrowUpRight,RotateCw,ArrowRight} from 'lucide-react';
import {Button,buttonClass} from './knowns/registry/knowns/ui/knowns/button';
import {Input} from './knowns/registry/knowns/ui/knowns/input';
import {Tabs,TabsList,TabsTrigger,TabsContent} from './knowns/registry/knowns/ui/knowns/tabs';
import {ThemeToggle,type Theme} from './knowns/registry/knowns/ui/knowns/theme-toggle';
import white from '../public/brand/wordmark-white.png';
import black from '../public/brand/wordmark-black.png';
function DesktopSetup(){
 const [tab,setTab]=useState('connection'),[theme,setTheme]=useState<Theme>(()=>localStorage.getItem('wwatcher-desktop-theme') as Theme||'dark');
 useEffect(()=>{document.documentElement.dataset.theme=theme==='light'?'light':'dark';localStorage.setItem('wwatcher-desktop-theme',theme);},[theme]);
 return <main className="native-setup">
  <video className="native-film" src={'setup-assets/'+(theme==='light'?'light':'dark')+'.mp4'} autoPlay={!matchMedia('(prefers-reduced-motion:reduce)').matches} muted loop playsInline aria-hidden="true"/>
  <header className="native-setup-header"><img src={theme==='light'?black:white} alt="wwatcher"/><ThemeToggle theme={theme} onThemeChange={value=>{document.documentElement.dataset.theme=value;setTheme(value);}} variant="fade"/></header>
  <Tabs value={tab} onValueChange={setTab} orientation="vertical" variant="pill" className="native-preferences">
   <TabsList aria-label="Настройки приложения" className="native-preference-nav"><TabsTrigger value="connection" icon={<Globe/>}>Подключение</TabsTrigger><TabsTrigger value="updates" icon={<Download/>}>Обновления</TabsTrigger></TabsList>
   <div className="native-preference-content">
    <TabsContent keepMounted value="connection"><section aria-labelledby="server"><h1 id="server">Подключение</h1><p id="connection" role="status" hidden/><div className="native-action-stack"><Button id="official" size="lg" iconRight={<ArrowRight/>}>Открыть wwatcher</Button><Button id="retry" variant="secondary" hidden icon={<RotateCw/>}>Повторить</Button></div><details id="custom"><summary className={buttonClass('quiet','md',false)}>Свой сервер или приглашение</summary><form><label htmlFor="address">Адрес</label><Input id="address" type="url" required placeholder="https://…" spellCheck={false} autoComplete="off" size="lg"/><Button type="submit" variant="secondary" size="lg" iconRight={<ArrowRight/>}>Подключиться</Button><p id="error" role="alert" hidden/></form></details></section></TabsContent>
    <TabsContent keepMounted value="updates"><section aria-labelledby="updates"><h1 id="updates">Обновления</h1><small id="updateBadge" hidden>Доступна новая версия</small><p className="native-version">Установлена версия <strong id="version"/></p><div className="native-actions"><Button id="check" size="lg" icon={<RotateCw/>}>Проверить</Button><Button id="releases" variant="secondary" size="lg" iconRight={<ArrowUpRight/>}>Все сборки</Button></div><p id="result" role="status" aria-live="polite" hidden/><Button id="download" size="lg" hidden icon={<Download/>}>Скачать обновление</Button></section></TabsContent>
   </div>
  </Tabs>
 </main>;
}
flushSync(()=>createRoot(document.getElementById('native-root')!).render(<DesktopSetup/>));
void import('../native/desktop/setup-controller.js');
