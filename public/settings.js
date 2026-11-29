const defaults = { language: 'ru', theme: 'dark', volume: 100, voiceVolume:100, muted: false, nickname: '' };

export function cleanSettings(raw) {
  const x = raw && typeof raw === 'object' ? raw : {};
  return {
    language: ['ru','en','zh'].includes(x.language) ? x.language : defaults.language,
    theme: ['system', 'dark', 'light'].includes(x.theme) ? x.theme : defaults.theme,
    volume: typeof x.volume === 'number' && Number.isFinite(x.volume) ? Math.max(0, Math.min(100, Math.round(x.volume))) : defaults.volume,
    voiceVolume: typeof x.voiceVolume === 'number' && Number.isFinite(x.voiceVolume) ? Math.max(0, Math.min(100, Math.round(x.voiceVolume))) : defaults.voiceVolume,
    muted: x.muted === true,
    nickname: typeof x.nickname === 'string' ? x.nickname.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0,32) : ''
  };
}

const english = {
  'смотрим вместе':'watch together', 'Источник видео':'Video source', 'Источник':'Source', 'Вставь ссылку на видео':'Paste a video link', 'Создаём…':'Creating…', 'Готово':'Done', 'Настройки комнаты':'Room settings', 'Тёмная тема':'Dark theme', 'Светлая тема':'Light theme', 'Действия плеера':'Player actions', 'Другие действия плеера':'More player actions', 'Синхронизировать':'Resync video', 'Воспроизвести / пауза':'Play / pause', 'Enter — отправить, Shift+Enter — новая строка.':'Enter to send, Shift+Enter for a new line.', 'Сообщение отправлено':'Message sent',
  'что смотрим?':'what are we watching?', 'открыть ссылку':'open link',
  'Открыть ссылку':'Open link','видео или приглашение':'video or invitation','вставь ссылку':'paste a link','пустая комната':'empty room','комната':'room',
  'ссылка на видео или приглашение':'video or invitation link', 'создать пустую комнату':'create an empty room',
  'YouTube · Rutube · VK Видео · файлы':'YouTube · Rutube · VK Video · files',
  'вход по приглашению':'join by invitation',
  'Создать комнату':'Create room', 'Создать без видео':'Create without video',
  'Добавь видео':'Add a video', 'Видео ещё нет':'No video yet', 'Добавить видео':'Add video', 'Включить видео':'Play video', 'Повторить':'Retry', 'Открыть оригинал':'Open original',
  'Здесь будет видео':'Your video goes here',
  'Добавь ссылку, чтобы начать просмотр.':'Add a link to start watching.',
  'Комната закрыта':'Room closed',
  'Создай новую комнату на главной.':'Create a new room from the home page.',
  'Создать пустую комнату':'Create an empty room',
  'Что включим первым?':'What shall we play first?',
  'Выбери видео. Друзей можно позвать уже сейчас.':'Choose a video. You can invite friends already.',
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
  'Rutube и VK сейчас могут работать нестабильно.':'Rutube and VK may currently be unreliable.',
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
  'видео':'video', '+ видео':'+ video', 'видео в комнате':'room video', 'Что смотрим?':'What are we watching?', 'добавить':'add',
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
const chinese = Object.fromEntries(Object.entries({
 'Воспроизвести / пауза':'播放 / 暂停','Enter — отправить, Shift+Enter — новая строка.':'Enter 发送，Shift+Enter 换行。','Сообщение отправлено':'消息已发送','Ссылка на видео':'视频链接','Смотреть':'播放','Rutube и VK пока могут работать нестабильно.':'Rutube 和 VK 目前可能不稳定。','Rutube и VK сейчас могут работать нестабильно.':'Rutube 和 VK 目前可能不稳定。',
 'У файла должен быть открыт доступ по ссылке.':'文件需要允许通过链接访问。','нужен открытый доступ к файлу':'文件需要开放访问权限','Настройки комнаты':'房间设置','Сообщений пока нет':'还没有消息','Подключаем видео':'正在连接视频','К содержимому':'跳到内容',
 'Включай видео.':'播放视频。','Зови своих.':'叫上朋友。','Видео идёт синхронно у всех в комнате.':'所有人的视频同步播放。','Начать просмотр':'开始观看','Войти в комнату':'加入房间','Назад':'返回',
 'Нужна ссылка, которую прислал ведущий.':'粘贴房主分享的邀请链接。','Ссылка на комнату':'房间链接','Открыть комнату':'打开房间','Приглашение в комнату':'房间邀请','Нажми, чтобы присоединиться к просмотру.':'加入房间，一起观看。','Войти и смотреть':'加入观看','На главную':'返回首页','Очередь пуста':'播放列表为空','На связи':'语音通话','Что смотрим?':'看点什么？','Вставь ссылку на видео.':'粘贴视频链接。','По этой ссылке можно войти в комнату.':'分享此链接，邀请朋友加入房间。',
 'Источник видео':'视频来源','Источник':'来源','Прямая ссылка':'直接链接','Вставь ссылку на видео':'粘贴视频链接','Создаём…':'正在创建…','Создаём комнату…':'正在创建房间…','Копируем…':'正在复制…','Готово':'完成','Создать без видео':'先创建空房间','Создать комнату':'创建房间','Комната создана':'房间已创建','Копировать ссылку':'复制链接','Копировать':'复制','Ссылка скопирована':'链接已复制',
 'Тёмная тема':'深色主题','Светлая тема':'浅色主题','Действия плеера':'播放器操作','Другие действия плеера':'更多播放操作','Синхронизировать':'重新同步','Синхронизировать видео':'重新同步视频','сверяем время с комнатой…':'正在同步房间进度…','Кинозал':'影院模式','Во весь экран':'全屏',
 'язык':'语言','тема':'主题','системная':'跟随系统','тёмная':'深色','светлая':'浅色','настройки':'设置','имя в комнате':'房间昵称','зритель':'观众','ведущий':'房主','гость':'访客','ты':'你','участники':'参与者','люди':'成员','комната':'房间','пустая комната':'空房间','новая комната':'新房间',
 'чат':'聊天','очередь':'待播','сообщение':'输入消息','Сообщения':'消息','Отправить сообщение':'发送消息','отпр.':'发送','Панель комнаты':'房间面板','пригласить':'邀请','поделиться':'分享','ссылка-приглашение':'邀请链接','по приглашению':'通过邀请加入','вход по приглашению':'通过邀请加入','войти':'加入','видео в комнате':'房间视频',
 'громкость видео':'视频音量','громкость голоса':'语音音量','громкость собеседника':'成员音量','заглушить собеседника':'静音此成员','вернуть голос':'取消静音','сборки и обновления':'下载与更新','микрофон вкл':'麦克风已开启','микрофон выкл':'麦克风已关闭','Позиция видео':'播放进度','Выключить звук видео':'视频静音','Включить звук видео':'取消视频静音','Звук видео':'视频声音','Воспроизвести':'播放','играть':'播放','пауза':'暂停','Пробел':'空格','Закрыть':'关闭',
 'только ведущий управляет видео':'仅房主控制播放','Плеером управляет ведущий.':'仅房主可控制播放器。','автоматически включать следующее':'自动播放下一个','в очередь':'加入待播','следующее':'下一个','убрать':'移除','добавь следующее видео по ссылке':'粘贴下一个视频链接','В очереди уже двадцать видео.':'待播列表已满（20 个视频）。','Этого видео уже нет в очереди.':'此视频已不在待播列表中。',
 'Добавь видео':'添加视频','Видео ещё нет':'还没有视频','Добавить видео':'添加视频','Добавь ссылку, чтобы начать просмотр.':'粘贴链接，开始观看。','Включить видео':'播放视频','Включи видео':'播放视频','Повторить':'重试','Открыть оригинал':'打开原视频','Здесь будет видео':'视频将在这里播放','Что включим первым?':'先看点什么？','Выбери видео. Друзей можно позвать уже сейчас.':'选择视频，也可以先邀请朋友。','Комната закрыта':'房间已关闭','Создай новую комнату на главной.':'回到首页创建新房间。','Создать пустую комнату':'创建空房间','Браузеру нужно нажатие, чтобы начать воспроизведение.':'点击后浏览器才能开始播放。',
 'подключение…':'正在连接…','переподключение…':'正在重新连接…','комната открыта в другой вкладке':'房间已在另一个标签页打开','комната закрыта':'房间已关闭','видео':'视频','+ видео':'+ 视频','сменить видео':'更换视频','открыть':'打开','добавить':'添加','выбрать источник':'选择来源','вставь ссылку под плеером':'在播放器下粘贴链接','видео на паузе':'视频已暂停','браузер ждёт первого нажатия':'点击以允许播放','загружаем видео':'正在加载视频','видео подгружается…':'正在缓冲…','видео не открылось':'视频无法打开','VK Видео':'VK 视频','MP4, WebM или HLS':'MP4、WebM 或 HLS','вставь ссылку на ролик':'粘贴视频链接',
 'Похоже, ссылка неполная. Попроси прислать её ещё раз.':'邀请链接不完整，请让朋友重新发送。','Не удалось проверить приглашение. Попробуй ещё раз.':'无法验证邀请，请重试。','Нужна ссылка на комнату этого сервера.':'请使用此服务器的房间邀请链接。','Эту ссылку нельзя синхронизировать.':'此链接无法同步播放。','Не удалось создать комнату. Попробуй ещё раз.':'无法创建房间，请重试。','Не получилось. Попробуй снова.':'操作失败，请重试。','Комната уже закрыта. Создай новую на главной.':'房间已关闭，请回首页创建新房间。','Связь с комнатой потеряна.':'与房间的连接已断开。','скопируй выделенную ссылку':'请复制选中的链接',
 'голос подключён':'语音已连接','ждём второго участника':'等待其他人加入','соединяем голос…':'正在连接语音…','нажми на экран, чтобы услышать собеседника':'点击屏幕以播放其他人的声音','голос не соединился. попробуй включить микрофон заново':'语音连接失败，请重新开启麦克风','не удалось подключить голос':'无法连接语音','для микрофона открой комнату по https':'请通过 HTTPS 打开房间以使用麦克风','микрофон недоступен. проверь разрешение в браузере':'麦克风不可用，请检查浏览器权限',
 'Нужна полная ссылка: https://…':'请输入以 https:// 开头的完整链接。','Поддерживаются только обычные HTTP/HTTPS-ссылки без пароля.':'请使用不含密码的 HTTP 或 HTTPS 链接。','Не удалось найти ролик YouTube в этой ссылке.':'此链接中未找到 YouTube 视频。','Нужна ссылка на конкретное видео Rutube.':'请提供具体的 Rutube 视频链接。','Нужна полная ссылка VK Видео или кодовая ссылка video_ext.php.':'请提供完整的 VK 视频或 video_ext.php 链接。','Этот сайт пока не подключён. Подойдут YouTube, Rutube, VK Видео или прямая ссылка MP4, WebM, HLS.':'暂不支持此网站。可使用 YouTube、Rutube、VK 视频或 MP4、WebM、HLS 直链。',
 'Плеер не загрузился. Проверь доступность источника.':'播放器加载失败，请检查视频来源是否可访问。','Не удалось загрузить плеер источника.':'无法加载来源播放器。','Источник не ответил. Попробуй открыть его отдельно и проверить доступ.':'来源未响应，请尝试打开原链接。','Браузер не смог декодировать видео. Проверь кодек и целостность файла.':'浏览器无法解码视频，请检查文件与编码。','Сеть прервала загрузку видео. Проверь доступность ссылки.':'视频加载因网络中断，请检查链接。','Не удалось открыть файл. Проверь доступ, формат и срок действия ссылки.':'无法打开文件，请检查权限、格式和链接是否过期。','Этот браузер не поддерживает HLS.':'此浏览器不支持 HLS。'
}).map(([key,value])=>[key.toLowerCase(),value]));
const englishFolded=Object.fromEntries(Object.entries(english).map(([key,value])=>[key.toLowerCase(),value]));
export function translate(value, language) {
  if (typeof value !== 'string') return value;
  const sentence=text=>language==='zh'?text:text.replace(/^\p{Ll}/u,c=>c.toLocaleUpperCase(language==='en'?'en':'ru'));
  if(language==='ru')return sentence(value);
  if (/^\d+ в комнате$/.test(value)) return value.replace(' в комнате',language==='zh'?' 人在房间':' in room');
  if(language==='zh') return Object.hasOwn(chinese,value.toLowerCase()) ? chinese[value.toLowerCase()] : value;
  return sentence(Object.hasOwn(english, value) ? english[value] : Object.hasOwn(englishFolded,value.toLowerCase()) ? englishFolded[value.toLowerCase()] : value);
}

export function initSettings(onChange) {
  const storageKey = 'wwatcher-preferences-v1';
  let value;
  try { value = JSON.parse(localStorage.getItem(storageKey)); } catch {}
  if(!value?.theme && document.documentElement.dataset.client && document.documentElement.dataset.client!=='web')value={...value,theme:'system'};
  value = cleanSettings(value);
  const $ = id => document.getElementById(id);
  const media = matchMedia('(prefers-color-scheme: light)');
  const staticNodes = [
    ['.admission-field label'], ['#panelTitle'], ['#firstUrl','placeholder'], ['#emptyRoom'], ['#launch','aria-label'], ['#launch span'], ['#settingsButton > span.relative'], ['#invite > span.relative'],
    ['#unlock > span.relative'], ['#pickSource > span.relative'], ['#retryVideo > span.relative'], ['#openOriginal'], ['#nativeShare'], ['#cinema','aria-label'], ['#cinema','title'], ['#resync','aria-label'], ['#resync','title'], ['#sourceForm label'], ['#chooseVideo > span.relative'], ['#sourceTitle'], ['#queueAddVideo > span.relative'], ['#sourceDialog button[aria-label]','aria-label'], ['#sourceForm button[name=open] > span.relative'], ['#sourceForm button[name=queue] > span.relative'], ['#queueTitle'], ['#queueNext > span.relative'],  ['#autoplayText'],
    ['#roomPeopleTitle'], ['#chatTabLabel'], ['#peopleTabLabel'], ['#queueTabLabel'], ['.room-tools','aria-label'], ['#hostModeText'], ['label[for=nickname]'], ['#nickname','placeholder'], ['#chat label'],
    ['#share h2'], ['#languageLabel'], ['#themeLabel'],
    ['label[for=volume]'], ['label[for=voiceVolume]'],
    ['#releaseLink'], ['#toggle','title'], ['#seek','aria-label'], ['#mute','title'], ['#fullscreen','title'],
    ['#fullscreen','aria-label'], ['#messages','aria-label'],
    ['#share button[aria-label]','aria-label'], ['#roomDrawer button[aria-label]','aria-label'], ['#settings button[aria-label]','aria-label'], ['#inviteLink','aria-label'],
  ].map(([selector, attr]) => {
    const node = document.querySelector(selector);
    return node && [node, attr, attr ? node.getAttribute(attr) : node.textContent];
  }).filter(Boolean);
  function render() {
    document.documentElement.lang = value.language;
    document.documentElement.dataset.theme = value.theme === 'system' ? (media.matches ? 'light' : 'dark') : value.theme;
    document.querySelector('meta[name=theme-color]').content = document.documentElement.dataset.theme === 'light' ? '#f6f6f7' : '#08080a';
    for (const [node, attr, original] of staticNodes) {
      const text = translate(original, value.language);
      if (attr) node.setAttribute(attr, text);
      else if (original.includes('\n')) {
        const [one, two] = text.split('\n'); node.replaceChildren(one, document.createElement('br'), two);
      } else node.textContent = text;
    }
    window.dispatchEvent(new CustomEvent('wwatcher:settings',{detail:value}));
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
  $('settingsButton').addEventListener('click', () => globalThis.wwatcherUI.openDialog('settings'));
  window.addEventListener('wwatcher:settings-change',e=>set(e.detail));
  $('voiceVolume').addEventListener('input', e => set({voiceVolume:Number(e.target.value)}));
  $('volume').addEventListener('input', e => set({volume:Number(e.target.value)}));
  media.addEventListener?.('change', () => { if (value.theme === 'system') render(); });
  $('nickname').addEventListener('change', e => {set({nickname:e.target.value}); e.target.value=value.nickname;});
  render();
  return { get value() { return value; }, set, t: input => translate(input, value.language) };
}
