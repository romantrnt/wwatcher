import {useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {Globe,Download,ArrowUpRight,RotateCw,ArrowRight,ChevronDown} from 'lucide-react';
import {Button,buttonClass} from './knowns/registry/knowns/ui/knowns/button';
import {nativeText,validNativeLanguage} from '../public/native-copy.js';
import {Menu} from './knowns/registry/knowns/ui/knowns/menu';
import {Input} from './knowns/registry/knowns/ui/knowns/input';
import {Tabs,TabsList,TabsTrigger,TabsContent} from './knowns/registry/knowns/ui/knowns/tabs';
import {ThemeToggle,type Theme} from './knowns/registry/knowns/ui/knowns/theme-toggle';
import white from '../public/brand/wordmark-white.png';
import black from '../public/brand/wordmark-black.png';
function DesktopSetup(){
 const [tab,setTab]=useState('connection'),[theme,setTheme]=useState<Theme>(()=>localStorage.getItem('wwatcher-desktop-theme') as Theme||'dark');
 useEffect(()=>{document.documentElement.dataset.theme=theme==='light'?'light':'dark';localStorage.setItem('wwatcher-desktop-theme',theme);},[theme]);
 const [language,setLanguage]=useState(()=>{const query=new URLSearchParams(location.search).get('language'),saved=localStorage.getItem('wwatcher-desktop-language');return validNativeLanguage(query)?query:validNativeLanguage(saved)?saved:'ru';});
 const [localeOpen,setLocaleOpen]=useState(false);
 const t=(value:string)=>nativeText(value,language);
 useEffect(()=>{document.documentElement.lang=language;document.title='wwatcher · '+nativeText('Настройки приложения',language);localStorage.setItem('wwatcher-desktop-language',language);},[language]);
 const chooseLanguage=(code:string)=>{if(!validNativeLanguage(code))return;document.documentElement.lang=code;setLocaleOpen(false);setLanguage(code);window.dispatchEvent(new CustomEvent('wwatcher:native-language',{detail:code,cancelable:true}));};
 return <main className="native-setup">
  <video className="native-film" src={'setup-assets/'+(theme==='light'?'light':'dark')+'.mp4'} autoPlay={!matchMedia('(prefers-reduced-motion:reduce)').matches} muted loop playsInline aria-hidden="true"/>
  <header className="native-setup-header"><img src={theme==='light'?black:white} alt="wwatcher"/><div className="native-header-controls"><Menu open={localeOpen} onOpenChange={setLocaleOpen} role="listbox" aria-label={t('Язык')} width={168} items={[{id:'ru',label:'Русский',kind:'radio',checked:language==='ru'},{id:'en',label:'English',kind:'radio',checked:language==='en'},{id:'zh',label:'中文',kind:'radio',checked:language==='zh'}]} onSelect={item=>chooseLanguage(item.id)} trigger={<Button id="nativeLanguage" variant="secondary" iconRight={<ChevronDown/>}>{({ru:'RU',en:'EN',zh:'中文'} as any)[language]}</Button>}/><ThemeToggle label={t(theme==='light'?'Тёмная тема':'Светлая тема')} theme={theme} onThemeChange={value=>{document.documentElement.dataset.theme=value;setTheme(value);}} variant="fade"/></div></header>
  <Tabs value={tab} onValueChange={setTab} orientation="vertical" variant="pill" className="native-preferences">
   <TabsList aria-label={t('Настройки приложения')} className="native-preference-nav"><TabsTrigger value="connection" icon={<Globe/>}>{t('Подключение')}</TabsTrigger><TabsTrigger value="updates" icon={<Download/>}>{t('Обновления')}</TabsTrigger></TabsList>
   <div className="native-preference-content">
    <TabsContent keepMounted value="connection"><section aria-labelledby="server"><h1 id="server">{t('Подключение')}</h1><p id="connection" role="status" hidden/><div className="native-action-stack"><Button id="official" size="lg" iconRight={<ArrowRight/>}>{t('Открыть wwatcher')}</Button><Button id="retry" variant="secondary" hidden icon={<RotateCw/>}>{t('Повторить')}</Button></div><details id="custom"><summary className={buttonClass('quiet','md',false)}>{t('Свой сервер или приглашение')}</summary><form><label htmlFor="address">{t('Адрес')}</label><Input id="address" type="url" required placeholder="https://…" spellCheck={false} autoComplete="off" size="lg"/><Button type="submit" variant="secondary" size="lg" iconRight={<ArrowRight/>}>{t('Подключиться')}</Button><p id="error" role="alert" hidden/></form></details></section></TabsContent>
    <TabsContent keepMounted value="updates"><section aria-labelledby="updates"><h1 id="updates">{t('Обновления')}</h1><small id="updateBadge" hidden>{t('Доступна новая версия')}</small><p className="native-version">{t('Установлена версия %s').replace('%s','')}<strong id="version"/></p><div className="native-actions"><Button id="check" size="lg" icon={<RotateCw/>}>{t('Проверить')}</Button><Button id="releases" variant="secondary" size="lg" iconRight={<ArrowUpRight/>}>{t('Все сборки')}</Button></div><p id="result" role="status" aria-live="polite" hidden/><Button id="download" size="lg" hidden icon={<Download/>}>{t('Скачать обновление')}</Button></section></TabsContent>
   </div>
  </Tabs>
 </main>;
}
flushSync(()=>createRoot(document.getElementById('native-root')!).render(<DesktopSetup/>));
void import('../native/desktop/setup-controller.js');
