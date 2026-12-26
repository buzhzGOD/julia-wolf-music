# Собственный плеер и тихий редизайн — план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Заменить набор встроенных плееров одним собственным нижним док-плеером на 30-секундных превью Apple Music и одним общим слотом полной версии (Яндекс Музыка, Spotify-фолбэк), полностью обновив визуальный язык сайта.

**Architecture:** Статичный vanilla JS без зависимостей. `catalog.js` остаётся источником правил и валидации и получает чистую функцию `fullPlaybackSource(track, release)`. `app.js` владеет одним `Audio` для превью, очередью выбранного релиза и единственным iframe полной версии над доком. `index.html` и `styles.css` переписываются под редакционный стиль «ночной эфир / конверт пластинки».

**Tech Stack:** HTML5, CSS (custom properties, grid/flex, container-free media queries), vanilla ES2017 IIFE, Web Audio через `HTMLAudioElement`, Media Session API (опционально), Service Worker/PWA.

**Spec:** `docs/superpowers/specs/2026-12-26-custom-player-redesign.md`

## Global Constraints

- Никаких внешних JS/CSS-зависимостей, сборки или бэкенда; шрифты и иконки локальные. Сторонние запросы — только Apple artwork/аудио-превью и один iframe Яндекс Музыки или Spotify по требованию.
- РФ без VPN: превью Apple Music работают всегда; полная версия — Яндекс Музыка при наличии проверенного ID; Spotify только как фолбэк для треков без Яндекса.
- Все 100 треков каталога имеют `previewUrl`; длительностей в данных нет — в строках треков только номер и название, время только в доке.
- Удалить: секцию `#listen`, 10 карточек площадок, artist-плеер, верхнюю пилюлю, ссылки Apple с карточек, кнопки источников у треков, встроенные `<audio>`, YouTube/Spotify iframe как основные плееры.
- Сохранить: поиск с ранжированием, фильтры, избранное в localStorage, загрузку `releases.json` с JSONP-фолбэком, обновление каталога, PWA/офлайн, `/` → поиск, доступность, отсутствие горизонтального переполнения 320–1440, фан-дисклеймер.
- После реализации: тесты Node/Python, браузерная проверка Edge/Playwright, коммит и пуш в `main`, проверка live-деплоя.

## Review Focus

- Трек без `previewUrl` или с ошибкой загрузки: док не зависает в «загрузке», показывает понятное состояние, кнопка полной версии остаётся доступной, `next/prev` пропускают непроигрываемые треки.
- Одновременность: при открытии полного плеера превью ставится на паузу; при старте превью полный iframe закрывается и удаляется из DOM; всегда не более одного iframe.
- Фокус и Escape: закрытие полного плеера/очереди возвращает фокус на кнопку-триггер; `Escape` в поиске очищает запрос, вне поиска закрывает верхний слой.
- Пустой релиз (0 треков) и обновление каталога во время воспроизведения: панель предлагает Spotify-альбом или Apple Music; текущий трек не сбрасывается, если релиз остался в каталоге.
- Длинные названия/артисты и узкие экраны 320px: заголовок дока и строки треков переносятся/обрываются без переполнения, кнопки не наезжают друг на друга.
- Spotify-фолбэк: кнопка Spotify показывается только когда у трека/релиза нет проверенного Яндекс-ID; при наличии Яндекс-альбома или трека Spotify не предлагается.

---

### Task 1: Правило выбора полной версии в `catalog.js`

**Files:**
- Modify: `catalog.js` (exports + новая функция)
- Test: `tests/catalog.test.cjs`

**Interfaces:**
- Produces: `fullPlaybackSource(track, release)` → `null` или объект
  `{ service: 'yandex'|'spotify', label: 'Яндекс Музыка'|'Spotify', type: 'track'|'album', id: string, embedUrl: string, href: string, height: 220|152|352 }`.
- Приоритет: Yandex track ID → Yandex album ID релиза → Spotify `track.spotifyId` → Spotify album ID релиза → `null`.
- Embed/href: Yandex `https://music.yandex.ru/iframe/#track|album/<id>` и `https://music.yandex.ru/track|album/<id>` (height 220); Spotify `https://open.spotify.com/embed/track/<id>?utm_source=generator` и `/embed/album/<id>?utm_source=generator` (height 152/352), href `https://open.spotify.com/track|album/<id>`.

- [ ] **Step 1: Написать падающие тесты** в `tests/catalog.test.cjs` для `fullPlaybackSource`:
  - трек с Yandex-ID (`My Way`) → yandex track 149733826, без Spotify;
  - трек без Yandex-ID в релизе с Yandex-альбомом (`PRESSURE`) → yandex album 41189272;
  - трек без Yandex с `spotifyId` (например `WITH ME` или `jennifer's body`) → spotify track embed/href/height 152;
  - трек без Yandex-ID и Spotify-ID в релизе с Spotify-альбомом (`R.I.P. to the Club`) → spotify album embed/href/height 352;
  - трек без источников (`In My Room VIP`) → `null`; невалидные входы → `null`.
- [ ] **Step 2: Запустить** `node --test tests/catalog.test.cjs` — новые тесты падают (`fullPlaybackSource is not a function`).
- [ ] **Step 3: Реализовать `fullPlaybackSource`** в `catalog.js` и экспортировать. Использовать существующие валидаторы и функции (`yandexTrackIdForTitle`, `yandexAlbumIdForTitle`, `spotifyEmbedUrl`, `spotifyAlbumIdForTitle`, `spotifyAlbumEmbedUrl`), без дублирования URL-правил. Для Spotify-ID трека проверять `spotifyEmbedUrl(track.spotifyId)`.
- [ ] **Step 4: Запустить** `node --check catalog.js` и `node --test tests/catalog.test.cjs` — все тесты проходят.

### Task 2: Новая разметка и стили

**Files:**
- Rewrite: `index.html`
- Rewrite: `styles.css`

**Interfaces:**
- DOM-контракт для `app.js`:
  - `#releases`, `#refresh-button`, `#update-status` (с вложенным `<span>`), `#search-input`, `.filter-button[data-filter]`, `#release-count`, `#release-list`, `#show-more`;
  - hero: `#hero-play`, `#hero-cover`, `#hero-release-title`, `#hero-release-date`;
  - `#player-dock` (hidden до загрузки), `#dock-cover`, `#dock-track`, `#dock-release`, `#prev-button`, `#play-toggle`, `#next-button`, `#seek-range`, `#current-time`, `#total-time`, `#volume-range`, `#full-version-button`, `#queue-button`, `#player-live`;
  - `#full-version-sheet` (hidden), `#full-sheet-title`, `#full-sheet-open`, `#full-sheet-close`, `#full-sheet-slot`;
  - `#queue-sheet` (hidden), `#queue-title`, `#queue-close`, `#queue-list`.
- Стилевые классы, которые создаёт `app.js`: `.release-card`, `.cover-button`, `.release-meta`, `.release-title-button`, `.release-artist`, `.favorite-button.is-saved`, `.track-panel`, `.track-row.is-current.is-playing`, `.empty-state`, `.skeleton-card`, `.dock-full`, `.sheet-open` и состояния дока (`data-state`/`.is-loading`).

- [ ] **Step 1: Переписать `index.html`**: сохранить meta/manifest/icons/fonts/JSON-LD/canonical, обновить description/OG/Twitter/theme-color (`#F3EFE8`), подключение скриптов в прежнем порядке. Удалить `#listen` и верхнюю пилюлю. Шапка: wordmark + «Релизы» и «Официальные ссылки». Hero с заголовком, текстом, `#hero-play`, обложкой-конвертом и контурной звездой. Секция релизов с поиском/фильтрами. Подвал с фан-дисклеймером и тихими официальными ссылками (Яндекс Музыка, Apple Music, официальный сайт, Spotify, соцсети). Разметка дока, листа полной версии и очереди.
- [ ] **Step 2: Переписать `styles.css`**: токены бумаги/чернил/вишни/лайма/дока, только Onest, редакционная типографика, адаптивная сетка карточек 4→3→2→1 без «карточной» тени, панель треков, строки треков с лаймовым активным состоянием, skeleton, пустые состояния, фиксированный док и листы над ним, safe-area, `[hidden]{display:none!important}`, focus-visible, reduced-motion. Без старых фиолетовых градиентов и без горизонтального скролла.
- [ ] **Step 3: Проверить**, что в `index.html`/`styles.css` не осталось `#listen`, `top-listen`, `artist-player`, `platform-grid`, старых `--spotify`/`--yandex` стилей плееров; выполнить проверку позже в браузере (Task 4).

### Task 3: Логика приложения — каталог, поиск, избранное, собственный плеер

**Files:**
- Rewrite: `app.js`

**Interfaces:**
- Consumes: `window.JuliaWolfCatalog` (включая `fullPlaybackSource`), `window.JuliaWolfState`, DOM-контракт Task 2.
- Produces: рабочее поведение сайта; отдельного публичного API нет.

- [ ] **Step 1: Перенести проверенные части** из старой версии без изменения поведения: форматтеры дат, `esc`, чтение/сохранение каталога (`normalizeHostedCatalog`, `readCachedCatalog`, `saveCatalog`), JSONP-загрузку, `loadCatalog`, поиск/фильтры/ранжирование, избранное, skeleton, обновление hero-обложки, обработку ошибок обложек.
- [ ] **Step 2: Реализовать карточки релизов**: обложка-кнопка и кнопка названия открывают/закрывают `#release-panel-<index>`; внутри — строки треков (`button.track-row[data-track-index]`, `aria-current` для активного) и примечание «Превью 30 секунд · Apple Music»; для 0 треков — кнопка Spotify-альбома или ссылка Apple. Кнопка избранного с `aria-pressed`, без ссылок Apple и кнопок источников.
- [ ] **Step 3: Реализовать движок превью**: один `Audio`, выбор трека/релиза, play/pause, prev/next с пропуском треков без превью, seek, громкость, авто-переход и остановка после последнего, обработка `waiting/playing/pause/ended/error`, `current / total` (`0:00 / 0:30` до метаданных), Media Session с защитой, live-регион для смены трека/ошибок. Кнопка hero запускает первый проигрываемый трек самого свежего релиза.
- [ ] **Step 4: Реализовать полную версию и очередь**: `fullPlaybackSource` для текущего трека; кнопка дока показывает «Яндекс Музыка» или «Spotify» (или скрыта); открытие листа ставит превью на паузу, создаёт ровно один валидный iframe; повторный клик/крестик/Escape закрывают лист с возвратом фокуса; старт превью закрывает лист. Очередь показывает треки выбранного релиза, активный выделен, клик запускает превью; открытие очереди закрывает полный лист и наоборот.
- [ ] **Step 5: Связать всё**: обновление каталога не сбрасывает играющий трек, если релиз остался; после `render()` синхронизировать активные строки; `Escape` в поиске очищает запрос, `/` фокусирует поиск; клики по пустым состояниям сбрасывают фильтр/поиск/повторяют загрузку.
- [ ] **Step 6: Проверить синтаксис** `node --check app.js`.

### Task 4: Документация, PWA, тесты и браузерная проверка

**Files:**
- Modify: `sw.js`, `README.md`, `tests/pwa.test.cjs` (и `tests/catalog.test.cjs` при необходимости)

- [ ] **Step 1: Обновить `sw.js`** (версия кэша `julia-wolf-shell-v9`), не меняя список shell-файлов, если новых файлов нет.
- [ ] **Step 2: Обновить `README.md`**: собственный док на превью Apple 30 сек, один слот полной версии (Яндекс → Spotify-фолбэк), удаление прежних встроенных плееров, актуальные ограничения и ссылки.
- [ ] **Step 3: Добавить в `tests/pwa.test.cjs` проверки**: в `index.html` нет `id="listen"`, есть `#player-dock` и `#full-version-sheet`; `styles.css` использует новые токены/классы; в `app.js` есть один `Audio` и вызов `fullPlaybackSource`. Затем запустить:
  - `node --check app.js catalog.js site-state.js pwa.js sw.js`
  - `node --test tests/*.test.cjs` — все проходят
  - `python -m unittest discover -s tests -p 'test_*.py'` — все проходят
- [ ] **Step 4: Локальная браузерная проверка** (Playwright + Edge, `python -m http.server 8765` из `C:\Users\buzhz\Desktop`, URL `http://127.0.0.1:8765/julia-wolf-music/`):
  - загрузка 51 релиза, 12 на старте, «Показать все релизы (51)», фильтры, поиск/ранжирование, избранное и его сохранение;
  - hero-кнопка запускает превью, `audio.paused === false`, `currentTime` растёт; пауза/продолжение, seek, next/prev, авто-переход, конец очереди, громкость;
  - открытие панели треков, клик по строке запускает превью и подсвечивает строку; переключение трека;
  - полный плеер: PRESSURE → `#album/41189272`; My Way → `#track/149733826`; кнопка Spotify на треке без Яндекса (например `WITH ME` или `IN MY ROOM`) → Spotify embed; отсутствие Spotify-кнопки у Яндекса; на странице не более одного iframe полной версии; взаимное исключение с превью; Escape/фокус;
  - очередь, пустой фильтр/поиск, `The Year (demo)`/`R.I.P. to the Club`/`In My Room VIP` (фолбэк без ошибок);
  - вёрстка и `scrollWidth - clientWidth === 0` на 320/360/390/480/600/768/1024/1440; скриншоты hero/каталога/панели/дока/листа/мобильной версии; отсутствие ошибок собственного кода в консоли.
- [ ] **Step 5: Исправить найденные проблемы**, перепроверить, сделать скриншоты и повторно прогнать тесты.

### Task 5: Коммит, деплой и проверка live

- [ ] **Step 1:** Проверить `git diff`/`git status`, закоммитить изменения (включая одобренный spec и план) и запушить `main`.
- [ ] **Step 2:** Дождаться успешного GitHub Actions Pages deploy.
- [ ] **Step 3:** На `https://buzhzgod.github.io/julia-wolf-music/` в свежем контексте Playwright убедиться: 51 релиз, новый док, превью реально играет из РФ, полный плеер Яндекса открывается и играет, кнопка Spotify-фолбэка появляется только где нужно, нет переполнения и ошибок нашего кода, Service Worker активен.
- [ ] **Step 4:** Закрыть дерево прогресса `jw-player` со статусом `done` и отчитаться пользователю на русском.
