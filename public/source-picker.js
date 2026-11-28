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
  form.prepend(group);
  form.append(hint);
  let selection=null;
  const buttons=sources.map(source=>{
    const b=document.createElement('button');
    b.type='button';
    b.dataset.source=source.id;
    const icon=document.createElement('span');
    icon.className='source-glyph glyph-'+source.icon;
    icon.setAttribute('aria-hidden','true');
    const name=document.createElement('span');
    b.append(icon,name);list.append(b);
    b.addEventListener('click',()=>{selection=source.id;render();input.focus();});
    return {b,name,source};
  });
  function render() {
    label.textContent=translate('источник');
    group.setAttribute('aria-label',label.textContent);
    const detected=detectedProvider(input.value);
    const current=sources.find(item=>item.id===(detected||selection));
    for(const {b,name,source} of buttons){
      name.textContent=translate(source.name);
      b.setAttribute('aria-pressed',String(source.id===current?.id));
      b.disabled=input.disabled;
    }
    input.placeholder=current ? 'https://'+current.hint.replace(/^https:\/\//,'') : 'https://…';
    hint.hidden=!current;
    hint.textContent=current?.id==='drive' ? translate('нужен открытый доступ к файлу') :
      current?.id==='direct' ? translate('MP4, WebM или HLS') : current ? translate('вставь ссылку на ролик') : '';
  }
  input.addEventListener('input',render);
  render();
  return render;
}
