const defaults = { language: 'ru', theme: 'dark', volume: 100, voiceVolume:100, muted: false, nickname: '' };

export function cleanSettings(raw) {
  const x = raw && typeof raw === 'object' ? raw : {};
  return {
    language: x.language === 'en' ? 'en' : defaults.language,
    theme: ['system', 'dark', 'light'].includes(x.theme) ? x.theme : defaults.theme,
    volume: typeof x.volume === 'number' && Number.isFinite(x.volume) ? Math.max(0, Math.min(100, Math.round(x.volume))) : defaults.volume,
    voiceVolume: typeof x.voiceVolume === 'number' && Number.isFinite(x.voiceVolume) ? Math.max(0, Math.min(100, Math.round(x.voiceVolume))) : defaults.voiceVolume,
    muted: x.muted === true,
    nickname: typeof x.nickname === 'string' ? x.nickname.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0,32) : ''
  };
}

const english = {
  'смотрим вместе':'watch together',
  'что смотрим?':'what are we watching?', 'открыть ссылку':'open link',
  'Открыть ссылку':'Open link','видео или приглашение':'video or invitation','вставь ссылку':'paste a link','пустая комната':'empty room','комната':'room',
  'ссылка на видео или приглашение':'video or invitation link', 'создать пустую комнату':'create an empty room',
  'YouTube · Rutube · VK Видео · файлы':'YouTube · Rutube · VK Video · files',
  'вход по приглашению':'join by invitation',
  'Создать комнату':'Create your room',
  'Создаём комнату…':'Creating room…',
  'Комната создана':'Room created',
  'Копировать':'Copy link',
  'Копируем…':'Copying…',
  'Ссылка скопирована':'Link copied',
  'Похоже, ссылка неполная. Попроси прислать её ещё раз.':'This link looks incomplete. Ask for it again.',
  'Не удалось проверить приглашение. Попробуй ещё раз.':'Could not check this invitation. Try again.',
  'Включи видео':'Start playback',
  'Браузеру нужно нажатие, чтобы начать воспроизведение.':'Your browser needs you to click before it can play.' ,
  'Вход в комнату':'Enter a room', 'новая комната':'new room', 'по приглашению':'join by link',
  'ссылка-приглашение':'invite link', 'войти':'join',
  'Нужна ссылка на комнату этого сервера.':'Use an invitation link for this server.',
  'Панель комнаты':'Room panel', 'люди':'people',
  'выбери видео. скинь ссылку. смотри вместе.': 'pick a video, share a link and watch together.',
  'смотрим':'now watching',
  'источник':'source', 'VK Видео':'VK Video', 'Прямая ссылка':'Direct link',
  'нужен открытый доступ к файлу':'the file must be publicly accessible',
  'вставь ссылку на ролик':'paste a video link', 'MP4, WebM или HLS':'MP4, WebM or HLS',
  'ссылка на видео': 'video link', 'создать комнату': 'create room',
  'настройки': 'settings', 'язык': 'language', 'тема': 'theme', 'системная': 'system', 'тёмная': 'dark', 'светлая': 'light',
  'громкость собеседника':'participant volume', 'заглушить собеседника':'mute participant', 'вернуть голос':'unmute',
  'имя в комнате':'display name', 'зритель':'viewer', 'участники':'people', 'ведущий':'host',
  'только ведущий управляет видео':'only the host controls video', 'Плеером управляет ведущий.':'Only the host controls video.',
  'автоматически включать следующее':'automatically play next',
  'очередь':'queue', 'в очередь':'add to queue', 'следующее':'next', 'смотреть':'play', 'убрать':'remove',
  'добавь следующее видео по ссылке':'add the next video by link', 'В очереди уже двадцать видео.':'The queue already has twenty videos.',
  'Этого видео уже нет в очереди.':'This video is no longer in the queue.',
  'громкость видео': 'video volume', 'громкость голоса':'voice volume', 'сборки и обновления': 'downloads and updates',
  'подключение…': 'connecting…', 'переподключение…': 'reconnecting…',
  'комната открыта в другой вкладке': 'room open in another tab', 'комната закрыта': 'room closed',
  'повторить':'retry', 'открыть оригинал':'open original', 'поделиться':'share', 'Кинозал':'Cinema mode',
  'Синхронизировать видео':'Resync video', 'сверяем время с комнатой…':'resyncing with the room…',
  'пригласить':'invite', 'ссылка на комнату':'room link', 'Ссылка на комнату':'Room link', 'копировать':'copy',
  'ссылка скопирована':'link copied', 'скопируй выделенную ссылку':'copy the selected link',
  'сменить видео':'change video', 'открыть':'open', 'чат':'chat', 'сообщение':'message',
  'отпр.':'send', 'Отправить сообщение':'Send message', 'Сообщения':'Messages',
  'ты':'you', 'гость':'guest', 'микрофон вкл':'mic on', 'микрофон выкл':'mic off',
  'играть':'play', 'пауза':'pause', 'Пауза':'Pause', 'Воспроизвести':'Play', 'Пробел':'Space',
  'Закрыть':'Close', 'Во весь экран':'Full screen', 'Позиция видео':'Video position',
  'Выключить звук видео':'Mute video', 'Включить звук видео':'Unmute video', 'Звук видео':'Video sound',
  '+ видео':'+ video', 'видео в комнате':'room video', 'добавить':'add',
  'выбрать источник':'choose a source', 'добавь видео':'add a video', 'вставь ссылку под плеером':'paste a link below the player',
  'включить видео':'play video', 'видео на паузе':'video paused', 'браузер ждёт первого нажатия':'click to allow playback',
  'загружаем видео':'loading video', 'видео подгружается…':'buffering…', 'видео не открылось':'could not open video',
  'Эту ссылку нельзя синхронизировать.':'This link cannot be synced.',
  'Не удалось создать комнату. Попробуй ещё раз.':'Could not create the room. Try again.',
  'Не получилось. Попробуй снова.':'Something went wrong. Try again.',
  'Комната уже закрыта. Создай новую на главной.':'This room is closed. Create a new one from the home page.',
  'Связь с комнатой потеряна.':'Disconnected from the room.',
  'голос подключён':'voice connected', 'ждём второго участника':'waiting for another participant',
  'соединяем голос…':'connecting voice…', 'нажми на экран, чтобы услышать собеседника':'tap to hear the other participant',
  'голос не соединился. попробуй включить микрофон заново':'voice connection failed. try turning the mic on again',
  'не удалось подключить голос':'could not connect voice',
  'для микрофона открой комнату по https':'open this room over HTTPS to use the mic',
  'микрофон недоступен. проверь разрешение в браузере':'mic unavailable. check your browser permissions',
  'Вставь ссылку на видео.':'Paste a video link.', 'Нужна полная ссылка: https://…':'Use a full link starting with https://.',
  'Поддерживаются только обычные HTTP/HTTPS-ссылки без пароля.':'Use an HTTP or HTTPS link without credentials.',
  'Не удалось найти ролик YouTube в этой ссылке.':'No YouTube video found in this link.',
  'Нужна ссылка на конкретное видео Rutube.':'Use a link to a specific Rutube video.',
  'Нужна полная ссылка VK Видео или кодовая ссылка video_ext.php.':'Use a full VK Video or video_ext.php link.',
  'Этот сайт пока не подключён. Подойдут YouTube, Rutube, VK Видео или прямая ссылка MP4, WebM, HLS.':'This site is not supported. Try YouTube, Rutube, VK Video, or a direct MP4, WebM or HLS link.',
  'Плеер не загрузился. Проверь доступность источника.':'The player did not load. Check the source.',
  'Не удалось загрузить плеер источника.':'Could not load the provider’s player.',
  'Источник не ответил. Попробуй открыть его отдельно и проверить доступ.':'The source did not respond. Try opening the original link.',
  'Браузер не смог декодировать видео. Проверь кодек и целостность файла.':'The browser could not decode this file.',
  'Сеть прервала загрузку видео. Проверь доступность ссылки.':'The connection interrupted the video. Check the link.',
  'Не удалось открыть файл. Проверь доступ, формат и срок действия ссылки.':'Could not open the file. Check its format, access and expiration.',
  'Этот браузер не поддерживает HLS.':'This browser does not support HLS.'
};
export function translate(value, language) {
  if (language !== 'en' || typeof value !== 'string') return value;
  if (/^\d+ в комнате$/.test(value)) return value.replace(' в комнате', ' in room');
  return Object.hasOwn(english, value) ? english[value] : value;
}

export function initSettings(onChange) {
  const storageKey = 'wwatcher-preferences-v1';
  let value;
  try { value = JSON.parse(localStorage.getItem(storageKey)); } catch {}
  value = cleanSettings(value);
  const $ = id => document.getElementById(id);
  const media = matchMedia('(prefers-color-scheme: light)');
  const staticNodes = [
    ['.admission-field label'], ['#panelTitle'], ['#firstUrl','placeholder'], ['#emptyRoom'], ['#launch','aria-label'], ['#launch span'], ['#settingsButton'], ['#invite'],
    ['#unlock'], ['#pickSource'], ['#retryVideo'], ['#openOriginal'], ['#nativeShare'], ['#cinema','aria-label'], ['#cinema','title'], ['#resync','aria-label'], ['#resync','title'], ['#sourceForm label'], ['#chooseVideo'], ['#sourceTitle'], ['#queueAddVideo'], ['#sourceDialog button[aria-label]','aria-label'], ['#sourceForm button[name=open]'], ['#sourceForm button[name=queue]'], ['#queueTitle'], ['#queueNext'], ['#queueEmpty'], ['#autoplayLabel span'],
    ['#roomPeopleTitle'], ['#showChat'], ['#showPeople span:first-child'], ['#showQueue'], ['.room-tools','aria-label'], ['#hostModeLabel span'], ['label[for=nickname]'], ['#nickname','placeholder'], ['#chat label'], ['#chat button'],
    ['#share h2'], ['#copy'], ['#settingsTitle'], ['#languageLabel'], ['#themeLabel'],
    ['label[for=volume]'], ['label[for=voiceVolume]'], ['#theme button[value=system]'], ['#theme button[value=dark]'], ['#theme button[value=light]'],
    ['#releaseLink'], ['#toggle','title'], ['#seek','aria-label'], ['#mute','title'], ['#fullscreen','title'],
    ['#fullscreen','aria-label'], ['#messages','aria-label'], ['#message','placeholder'], ['#chat button','aria-label'],
    ['#share button[aria-label]','aria-label'], ['#roomDrawer button[aria-label]','aria-label'], ['#settings button[aria-label]','aria-label'], ['#inviteLink','aria-label'],
  ].map(([selector, attr]) => {
    const node = document.querySelector(selector);
    return node && [node, attr, attr ? node.getAttribute(attr) : node.textContent];
  }).filter(Boolean);
  function render() {
    document.documentElement.lang = value.language;
    document.documentElement.dataset.theme = value.theme === 'system' ? (media.matches ? 'light' : 'dark') : value.theme;
    document.querySelector('meta[name=theme-color]').content = document.documentElement.dataset.theme === 'light' ? '#ebe8de' : '#080a0d';
    for (const [node, attr, original] of staticNodes) {
      const text = translate(original, value.language);
      if (attr) node.setAttribute(attr, text);
      else if (original.includes('\n')) {
        const [one, two] = text.split('\n'); node.replaceChildren(one, document.createElement('br'), two);
      } else node.textContent = text;
    }
    for(const group of ['language','theme'])for(const button of $(group).querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.value===value[group]));
    $('volume').value = value.volume;
    if(document.activeElement!==$('nickname')) $('nickname').value = value.nickname;
    $('volumeValue').value = value.volume + '%';
    $('voiceVolume').value = value.voiceVolume;
    $('voiceVolumeValue').value = value.voiceVolume + '%';
  }
  function set(patch) {
    value = cleanSettings({...value,...patch});
    try { localStorage.setItem(storageKey, JSON.stringify(value)); } catch {}
    render();
    onChange(value);
  }
  $('settingsButton').addEventListener('click', () => $('settings').showModal());
  for(const group of ['language','theme']) $(group).addEventListener('click', e => {
    const button=e.target.closest('button');
    if(button)set({[group]:button.value});
  });
  $('voiceVolume').addEventListener('input', e => set({voiceVolume:Number(e.target.value)}));
  $('volume').addEventListener('input', e => set({volume:Number(e.target.value)}));
  media.addEventListener?.('change', () => { if (value.theme === 'system') render(); });
  $('nickname').addEventListener('change', e => {set({nickname:e.target.value}); e.target.value=value.nickname;});
  render();
  return { get value() { return value; }, set, t: input => translate(input, value.language) };
}
