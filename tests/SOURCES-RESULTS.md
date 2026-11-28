# Проверка публичных источников — 2026-11-28

Checkout: `/home/khugardin/Documents/wwatcher`, исходная база `42059dd`.
Проверено через `http://127.0.0.1:8787/`: форма создания комнаты,
приглашение второго отдельного browser context, кнопки play/pause и ползунок seek.
Chromium `/usr/bin/chromium`, Playwright из отдельного временного стенда.
Авторизация, cookies аккаунтов, прокси и извлечение потоков из закрытых плееров не использовались.

## Наблюдавшиеся результаты

| Источник | Публичный пример | Что действительно подтверждено |
| --- | --- | --- |
| YouTube | https://www.youtube.com/watch?v=M7lc1UVf-VE | Официальный пример IFrame API. В первом браузере API готов, длительность 22:23, позиция дошла до 0:05, затем buffering. Второй остался на загрузке. Синхронное воспроизведение двух клиентов **не подтверждено**. |
| Rutube | https://rutube.ru/video/62e86d1b2150c29bc46d8115604633ef/ | В первом прогоне оба клиента дошли до 0:06 при длительности 10:44; pause/seek установили обоих на 0:30. В повторном прогоне один клиент готов, второй получил ready_timeout. Пример действительно работал, стабильность сети не подтверждена. |
| VK Видео | https://vkvideo.ru/video-233135040_456239150 | Свежая открытая ссылка из официального пресс-релиза VK. Оба клиента не прошли готовность, воспроизведение **не подтверждено**. Старый пример `oid=-22822305&id=456241864` также не прошёл. |
| HLS | https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8 | Пример из README hls.js. Первый клиент реально декодировал 187 кадров, позиция 6.05 s, readyState=4; второй требовал пользовательского тапа (autoplay). Pause/seek поставили обоих на 30 s. В повторном прогоне manifest завершился ERR_CONNECTION_CLOSED. |
| Google Drive | https://drive.usercontent.google.com/download?export=download&id=1v7T9tGRQznTzXe2TMceW2TA3lni8JZTe | Публичный `small.mp4`, 383631 байт. Обычный Range GET с Origin комнаты получает 206 video/mp4, Content-Range и настоящую MP4-сигнатуру. В Chromium no-CORS загрузка блокируется ERR_BLOCKED_BY_ORB; anonymous CORS загрузка — отсутствием Access-Control-Allow-Origin. Воспроизведение **не подтверждено**. |

Drive-файл опубликован владельцем как скачиваемый пример:
https://sites.google.com/view/call2027ry/resources/using-google-drive .
Второй публично опубликованный файл (https://github.com/MicoleKurt/video-generator)
`1ZpfdJDnzWwFsoNE79vg2NN23Ob0Zx8yr` тоже отдал 206 video/mp4 по обычному HTTP;
его браузерное воспроизведение не проверено. Превью Drive намеренно не принимается.
Обычная HTTP-доступность **не означает** пригодность файла для `<video>`.

## Разделение дефектов и внешних ограничений

Исправлены и покрыты автономными регрессионными тестами:

- VK `seeked` больше не сбрасывает признак playing; mute использует mute/unmute SDK.
- VK ссылки нормализуются на официальный vkvideo.ru; поддерживается входной vk.ru,
  сохраняются hash и js_api. SDK загружается с официального vkvideo.ru.
- Rutube `adEnd` снимает рекламный блок; последующий rollState.complete
  не вызывает второй resync. Обратный порядок тоже проверен.
- YouTube 153 объясняет отсутствие Referer/идентификации приложения;
  обработка onAutoplayBlocked и возможность последующего локального play/seek сохранены.
- Drive download endpoint требует export=download и id. Для публичного Drive
  задаётся anonymous CORS до src; это использует разрешение сервера, не обходит его.
- Сетевые ошибки и ошибки декодирования HTMLMediaElement имеют разные причины;
  отказ открыть Drive не выдаётся за готовый плеер.

Внешние наблюдения:

- `vk.com/js/api/videoplayer.js` однажды ответил HTTP 418. На vkvideo.ru SDK
  и embed отвечали 200. В диагностическом браузере embed оставался interactive,
  тело без видимого плеера, без API-сообщений; обязательный chunk
  `st.vkvideo.ru/.../803.f40360d0.js` ещё не завершился к снимку через 8 секунд.
  HEAD этого chunk позже дал 200. **Это не доказывает ни поломку адаптера,
  ни чисто сетевую причину таймаута VK.**
- У YouTube были закрытия соединений к рекламным доменам и прерванные запросы
  googlevideo. Эти события сами по себе не доказывают причину buffering.
- У повторного HLS есть прямое свидетельство ERR_CONNECTION_CLOSED на manifest.
- У Drive есть точное сообщение Chromium: запрос video заблокирован CORS,
  потому что на полученном браузером ответе нет Access-Control-Allow-Origin.
  У обычного HTTP-клиента заголовок `Access-Control-Allow-Origin: *` присутствовал.
  Отсутствие доступа не обходилось.

## Как повторить

`npm test` — **26 passed, 0 failed, 5 skipped**. Пропущены только внешние
приёмочные тесты, которые включаются явно и не маскируются под unit-успех.

С запущенным `npm start` и доступным Playwright:

```sh
WWATCHER_LIVE_SOURCES=all \
WWATCHER_PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs \
node --test tests/sources.integration.test.mjs
```

Можно выбрать `drive,vk` или другой список. Опциональны WWATCHER_BASE_URL и
WWATCHER_CHROMIUM. Тест требует продвижения обоих таймлайнов, реальных декодированных
кадров, общего pause/seek и возобновления. Ошибки провайдера завершают тест ошибкой;
вывод содержит состояние UI и сетевые ошибки без query-параметров.
Последние opt-in прогоны были **неуспешны** по описанным выше внешним причинам/таймаутам.
Исходные локальные логи: `/tmp/kinoroom-source-test/wwatcher-*.txt` и
`wwatcher-baseline.jsonl` (временные, не входят в Git).

Первичные контракты: https://rutube.ru/info/embed/ ,
https://developers.google.com/youtube/iframe_api_reference ,
https://vkvideo.ru/js/api/videoplayer.js ,
https://developers.google.com/workspace/drive/api/guides/manage-downloads ,
https://github.com/video-dev/hls.js .
