import {nativeText,validNativeLanguage} from '../../public/native-copy.js';
const $ = id => document.getElementById(id);
const p = new URLSearchParams(location.search);
const go = (action, extra = '') => { location.href = 'wwatcher-config://' + action + extra; };
const messages=new Map();
const set = (id, text) => {messages.set(id,text); $(id).hidden = !text; $(id).textContent = nativeText(text||'',document.documentElement.lang); };
addEventListener('wwatcher:native-language',event=>{if(!validNativeLanguage(event.detail))return;for(const[id,text]of messages)set(id,text);if(!event.defaultPrevented)go('language','?value='+event.detail);});
$('version').textContent = (p.get('version') || '0.1.0').replace(/^v/, '');
$('address').value = p.get('address') || '';
if (p.get('failed')) {
  set('connection', 'Не удалось открыть сервер. Проверь соединение или выбери другой адрес.');
  $('retry').hidden = !$('address').value;
}
function renderUpdate({result,available,download}) {
  set('result',result);
  $('updateBadge').hidden=!available;
  $('download').hidden=!download;
  $('check').disabled=false;
  $('download').disabled=false;
}
renderUpdate({result:p.get('result'),available:p.get('badge')==='1',download:p.get('download')==='1'});
addEventListener('wwatcher-update-status',event=>renderUpdate(event.detail));
$('custom').open = p.get('custom') === '1';
$('official').onclick = () => go('official');
$('retry').onclick = () => document.querySelector('form').requestSubmit();
$('check').onclick = () => { $('check').disabled = true; set('result', 'Проверяем выпуски…'); go('check'); };
$('releases').onclick = () => go('releases');
$('download').onclick = () => {$('download').disabled=true;set('result','Скачиваем и проверяем подпись…');go('download');};
document.querySelector('form').onsubmit = e => {
  e.preventDefault();
  try {
    const u = new URL($('address').value);
    const local = u.protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(u.hostname);
    if ((!local && u.protocol !== 'https:') || u.username || u.password) throw Error();
    go('connect', '?url=' + encodeURIComponent(u.href));
  } catch { set('error', 'Введите HTTPS-адрес сервера.'); }
};
