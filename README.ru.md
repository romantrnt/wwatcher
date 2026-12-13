[English](README.md) · [**Русский**](README.ru.md) · [简体中文](README.zh-CN.md)

<div align="center">

[English](README.md) · **Русский**

<img src="docs/assets/showcase/cover.webp" width="1280" alt="Комната Wwatcher в браузере и нативный Android-клиент">

[![Web: Open app](https://img.shields.io/badge/Web-Open%20app-8A3055?style=flat-square&logo=googlechrome&logoColor=white)](https://170.168.16.240/) [![Native: v0.3.0-rc.1](https://img.shields.io/badge/Native-v0.3.0--rc.1-A55328?style=flat-square&logo=github&logoColor=white)](https://github.com/romantrnt/wwatcher/releases/tag/v0.3.0-rc.1) [![Clients: Android / Linux / Windows](https://img.shields.io/badge/Clients-Android%20%2F%20Linux%20%2F%20Windows-524784?style=flat-square&logo=android&logoColor=white)](https://github.com/romantrnt/wwatcher/releases/tag/v0.3.0-rc.1) [![Build checks](https://github.com/romantrnt/wwatcher/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/romantrnt/wwatcher/actions/workflows/check.yml)

**Одна комната и одна ссылка. Смотрите вместе.**

[Открыть веб-версию](https://170.168.16.240/) · [Нативный релиз-кандидат](https://github.com/romantrnt/wwatcher/releases/tag/v0.3.0-rc.1) · [Развернуть](DEPLOY.md) · [Собрать](NATIVE.md) · [Проверки](tests/SOURCES-RESULTS.md)


</div>

## первый запуск

1. Открой [публичный wwatcher](https://170.168.16.240/) в браузере или установи клиент из таблицы ниже. В приложении выбери «Открыть wwatcher». Для своего сервера используй один и тот же HTTPS-адрес у обоих участников.
2. Создай комнату, выбери источник и вставь ссылку на видео. Открой «Пригласить» и скопируй адрес комнаты.
3. Друг открывает приглашение в браузере или вводит его в приложении через «Свой сервер или приглашение». После входа проверьте паузу и перемотку. Если автозапуск заблокирован, нажми локальную кнопку воспроизведения.
4. Для разговора включи микрофон и разреши доступ. Смотреть можно без микрофона. Громкость собеседников и их mute меняются только у тебя.

Пауза и перемотка общие; громкость видео и собеседников настраивается только у тебя.

Для запуска из исходников на своём компьютере нужны **Node.js 22+** и npm:

```sh
npm ci
npm start
```

Веб откроется на `http://127.0.0.1:8787`. Чтобы приглашение работало через интернет, нужен свой [HTTPS-сервер](DEPLOY.md). В опубликованных клиентах 0.3.0-rc.1 по умолчанию указан [публичный сервер](https://170.168.16.240/); HTTPS-адрес можно изменить в настройках. Регистрации в wwatcher нет. Приглашённый участник может войти в комнату; ведущий может ограничить общее управление воспроизведением.

<details>
<summary><strong>На телефоне</strong></summary>

<p align="center"><img src="docs/assets/phone.webp" alt="Комната wwatcher на узком экране телефона" width="280"></p>

Если браузер не даёт запустить видео удалённо, нажми «включить видео». Плеер догонит комнату, не перематывая ролик у друга.

</details>

## что играет

Ниже — результаты опубликованной основы; новые локальные проверки не означают выход нового релиза.

| Источник | Статус |
| --- | --- |
| MP4, WebM, HLS | Прямые ссылки. MP4 и HLS прошли прогон в двух браузерах. |
| Google Drive | Публичные видео до 64 МиБ. Просмотр и перемотка проверены в двух браузерах. Приватные файлы и страницы подтверждения скачивания не поддерживаются. |
| Rutube | Просмотр, пауза и перемотка прошли; при повторном запуске был таймаут. |
| YouTube и VK Видео | Подключены официальные плееры, стабильный просмотр вдвоём пока не подтверждён. Действуют ограничения на встраивание. |

Сервер передаёт состояние комнаты и чат, помогает браузерам состыковать голос. Видео грузится из источника; исключение — ограниченная подача публичного Drive. Для голоса в некоторых сетях нужен отдельный TURN. [Подробности проверок](tests/SOURCES-RESULTS.md) · [Статус релиза](RELEASE.md)

## приложения и проверки

В текущем кандидате 0.3.0-rc.1 три отдельных интерфейса: веб, нативные Material-экраны Android и Qt Quick на Linux/Windows. В Qt браузерный движок отвечает только за видео и контроллер комнаты. Electron остаётся историей, новый десктопный выпуск его не использует.

| Linux Qt AppImage | Qt на Windows, установленный в CI |
| --- | --- |
| <img src="docs/assets/platforms/current/linux-qt-room.png" alt="Реальный Qt AppImage: нативное управление и включённый микрофон" width="580"> | <img src="docs/assets/platforms/current/windows-qt-room.png" alt="Установленный Qt-клиент Windows после Leave и Escape" width="580"> |

<img src="docs/assets/platforms/current/android-rooms.png" alt="Эмулятор Android35: нативный экран комнат, подписанный code16" width="250"> <img src="docs/assets/platforms/current/android-watch.png" alt="Нативный Просмотр Android и четыре раздела комнаты" width="250">

Это реальные кадры Qt/Android-кандидата; старые сборки 0.2.0 используют другой интерфейс. На Linux штатное разрешение микрофона и передача звука второму браузерному участнику прошли с настоящим аудиовходом ноутбука. Windows CI установил EXE в профиль пользователя, сохранил данные, воспроизвёл видео и вернулся из Leave по Escape с тем же плеером. Android обновился code15→16 без удаления, сохранил English/светлую тему; громкость и mute участника корректно складываются с общей громкостью. Физические телефоны, микрофон физической Windows и голос между внешними сетями не проверены.

Плеер и чат сохраняются при переходе в настройки. В Qt есть Системная/Светлая/Тёмная темы, сохранение RU/EN/中文, нативное разрешение микрофона и проверка подписи обновлений. [Сборка и текущие файлы кандидата](NATIVE.md) · [Артефакты Windows-кандидата](https://github.com/romantrnt/wwatcher/actions/runs/46268237412)

Отдельные локальные проверки прошли с примерами YouTube, Rutube, публичного Drive, MP4, WebM и HLS. Это не гарантия любого ролика и не финальная нативная приёмка всех провайдеров. VK включён с явным предупреждением о нестабильности: официальный iframe не воспроизвёл ролик на проверенном VPN-выходе, хотя top-level страница работала. Сравнения с прямым российским подключением нет; влияние VPN не установлено. Нестабильный DOM-контроллер не включён. Совпадающие публичные frontend/backend развёрнуты; приёмка внешних сетей/TURN ещё не завершена.

## скачать

[Выпуск 0.3.0-rc.1](https://github.com/romantrnt/wwatcher/releases/tag/v0.3.0-rc.1) содержит новые Qt/Android-клиенты. Совпадающие frontend/backend доступны на [публичном HTTPS-сервере](https://170.168.16.240/), запущенный SHA приложения `fb4024c2f091b34be0b8ac71a639967797e828f9`. Пакеты остаются релиз-кандидатом; ограничения проверки физических устройств и разных сетей указаны выше.

| Платформа | Пакет |
| --- | --- |
| Android 8+ | [Подписанный release APK](https://github.com/romantrnt/wwatcher/releases/download/v0.3.0-rc.1/wwatcher-0.3.0-android-release.apk) |
| Linux x86-64 | [Нативный Qt AppImage](https://github.com/romantrnt/wwatcher/releases/download/v0.3.0-rc.1/wwatcher-0.3.0-linux-x86_64.AppImage) |
| Windows x64 | [Установщик нативного Qt-клиента](https://github.com/romantrnt/wwatcher/releases/download/v0.3.0-rc.1/wwatcher-0.3.0-win-x64.exe) |
| Веб / свой сервер | [Совпадающие исходники и собранный frontend](https://github.com/romantrnt/wwatcher/archive/refs/tags/v0.3.0-rc.1.tar.gz) · [Развёртывание](DEPLOY.md) |

[Суммы SHA256](https://github.com/romantrnt/wwatcher/releases/download/v0.3.0-rc.1/SHA256SUMS) · [Подписанный manifest обновлений](https://github.com/romantrnt/wwatcher/releases/download/v0.3.0-rc.1/update-manifest.txt). Приложения проверяют подпись и хэши до установки; замена и перезапуск требуют подтверждения. Android сохраняет ID `io.github.romantrnt.wwatcher` и прежний release-сертификат. EXE не имеет подписи издателя Authenticode. Старые Electron-сборки остаются в [0.2.0-rc.1](https://github.com/romantrnt/wwatcher/releases/tag/v0.2.0-rc.1), нового Qt-интерфейса в них нет.
