# KlipSaver

Бесплатное скачивание видео и звука по ссылке: TikTok, YouTube, Instagram и другие площадки, которые поддерживает yt-dlp.

- Сервис: https://dev-geniy.github.io/KlipSaver/
- Лендинг: https://dev-geniy.github.io/KlipSaver/landing/
- Программа для Windows и Linux: [Releases](https://github.com/Dev-Geniy/KlipSaver/releases/latest)

## Публикация
1. Создайте публичный репозиторий `KlipSaver` и загрузите все файлы, включая папку `.github`.
2. Settings → Pages → Deploy from a branch → `main` / root.
3. Вкладка Actions: workflow «Программа для ПК» соберёт установщики и выложит релиз.

Новая версия: поднимите номер в `js/version.js`.

## Разработка
`node --test tests/test.js`; запуск программы: `cd desktop && npm install && npm start`.

Скачивайте только свои видео или те, на которые есть разрешение. Используются yt-dlp и FFmpeg (у каждого своя лицензия).

Разработчик: [Chernov Agency](https://chernov.men/). Донаты: USDT TRC-20 `TUzZTShJoWE889oA6sT5RRqRuY1efsvsFH`
