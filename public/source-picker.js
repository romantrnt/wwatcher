import { resolveSource } from './sources.js';

const sources = [
  {id:'youtube', name:'YouTube', icon:'youtube', hint:'youtube.com/watch?v=…'},
  {id:'rutube', name:'Rutube', icon:'rutube', hint:'rutube.ru/video/…'},
  {id:'vk', name:'VK Видео', icon:'vk', hint:'vkvideo.ru/video-…'},
  {id:'drive', name:'Google Drive', icon:'drive', hint:'drive.google.com/file/d/…'},
  {id:'direct', name:'Прямая ссылка', icon:'link', hint:'…/video.mp4'},
];
export function detectedProvider(url) {
  try {
    const type=resolveSource(url).type;
    return type==='hls'?'direct':type;
  } catch { return null; }
}
export function initSourcePicker(form, translate) {
  const input=form.querySelector('input[type=url]');
  const group=document.createElement('div');
  group.className='source-picker';
  group.setAttribute('role','group');
  const label=document.createElement('span');
  label.className='source-picker-label';
  const list=document.createElement('div');
  list.className='source-picker-list';
  group.append(label,list);
  const hint=document.createElement('small');
  hint.className='source-picker-hint';
  hint.id=form.id+'-source-tip';
  input.setAttribute('aria-describedby',hint.id);
  if(form.id==='start')form.append(hint,group);
  else {form.prepend(group);form.append(hint);}
  let selection=null, preferSelection=false;
  const home=form.id==='start' ? form.closest('#home') : null;
  const buttons=sources.map(source=>{
    const b=document.createElement('button');
    b.type='button';
    b.className=globalThis.wwatcherUI?.buttonClass('secondary','lg')||'';
    b.dataset.source=source.id;
    const icon=document.createElement('img');
    icon.className='source-glyph'; icon.src='/icons/'+source.icon+'-pixel.svg'; icon.alt='';
    icon.width=32; icon.height=32; icon.setAttribute('aria-hidden','true');
    const name=document.createElement('span');
    b.append(icon,name);list.append(b);
    b.addEventListener('click',()=>{selection=source.id;preferSelection=true;render();input.focus();input.select();});
    return {b,name,source};
  });
  function render() {
    label.textContent=translate('источник');
    group.setAttribute('aria-label',label.textContent);
    const detected=detectedProvider(input.value);
    const current=sources.find(item=>item.id===(preferSelection ? selection : detected||selection));
    if(home) home.dataset.source = current?.id || 'idle';
    for(const {b,name,source} of buttons){
      name.textContent=translate(source.name);
      b.setAttribute('aria-pressed',String(source.id===current?.id));
      b.disabled=input.disabled;
    }
    input.placeholder=current ? 'https://'+current.hint.replace(/^https:\/\//,'') : 'https://…';
    hint.hidden=!current;
    hint.textContent=['rutube','vk'].includes(current?.id) ? translate('Rutube и VK сейчас могут работать нестабильно.') : current?.id==='drive' ? translate('нужен открытый доступ к файлу') :
      current?.id==='direct' ? translate('MP4, WebM или HLS') : current ? translate('вставь ссылку на ролик') : '';
  }
  input.addEventListener('input',()=>{preferSelection=false;render();});
  render();
  return render;
}
