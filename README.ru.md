<div align="center">

[English](README.md) · **Русский**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/brand/lockup-dark.png">
  <img src="docs/assets/brand/lockup-light.png" alt="wwatcher" width="640">
</picture>

**Одна комната и одна ссылка. Смотрите вместе.**

[Скачать](https://github.com/romantrnt/wwatcher/releases/tag/v0.2.0-rc.1) · [Развернуть](DEPLOY.md) · [Собрать](NATIVE.md) · [Проверки](tests/SOURCES-RESULTS.md)

<img src="docs/assets/room.webp" alt="Комната wwatcher: видео, общие кнопки управления и чат" width="960">

<sub>Рабочий интерфейс с тестовым видео и сообщениями.</sub>

</div>

## первый запуск

Открой свой сервер wwatcher в браузере или установи [клиент](https://github.com/romantrnt/wwatcher/releases/tag/v0.2.0-rc.1) и введи тот же адрес. Вставь ссылку на ролик, создай комнату и отправь приглашение другу. Пауза и перемотка общие. Громкость видео, микрофон и громкость каждого собеседника настраиваются только у тебя.

Для проверки на своём компьютере:

```sh
npm ci
npm start
```

Веб откроется на `http://127.0.0.1:8787`. Чтобы приглашение работало через интернет, нужен свой [HTTPS-сервер](DEPLOY.md). В опубликованных клиентах 0.2.0 по умолчанию указан [публичный сервер](https://170.168.16.240/); HTTPS-адрес можно изменить в настройках. Регистрации в wwatcher нет: присоединиться и управлять просмотром может любой, у кого есть ссылка на комнату.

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

## скачать

| Платформа | Сборка |
| --- | --- |
| Android 8+ | [Подписанный APK](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/wwatcher-0.2.0-android-release.apk) |
| Linux x86-64 | [AppImage](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/wwatcher-0.2.0-linux-x86_64.AppImage) |
| Windows x64 | [Портативный EXE](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/wwatcher-0.2.0-win-x64.exe) |

[Контрольные суммы SHA256](https://github.com/romantrnt/wwatcher/releases/download/v0.2.0-rc.1/SHA256SUMS). AppImage запускался на Linux. Установка и обновление Android проверены в эмуляторе Android 35, запуск Windows — через Wine. Физические Android и Windows, голос между разными сетями, VPN и TURN relay не проверены. EXE без подписи Authenticode. Переход с 0.1.0 на 0.2.0 делается вручную; дальше клиент проверяет выпуски и подпись внутри приложения.

На Android приложение называется **wwatcher 🍿**. Идентификатор: `io.github.romantrnt.wwatcher`.
