(() => {
  'use strict';

  const APPLE_LOOKUP = 'https://itunes.apple.com/lookup?id=1482698876';
  const ALBUM_URL = `${APPLE_LOOKUP}&entity=album&limit=200&callback=__juliaWolfCatalog`;
  const SONG_URL = `${APPLE_LOOKUP}&entity=song&limit=200&callback=__juliaWolfCatalog`;
  const HOSTED_CATALOG = './releases.json';
  const PAGE_SIZE = 12;
  const APPLE_ARTIST = 'https://music.apple.com/us/artist/julia-wolf/1482698876';
  const SPOTIFY_ALLOW = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
  const YOUTUBE_ALLOW = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  const HEART_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3 4.7 13.4a4.6 4.6 0 0 1 0-6.6 4.8 4.8 0 0 1 6.7 0l.6.6.6-.6a4.8 4.8 0 0 1 6.7 0 4.6 4.6 0 0 1 0 6.6Z"/></svg>';

  const catalog = window.JuliaWolfCatalog;
  const storage = window.JuliaWolfState || {};
  const list = document.getElementById('release-list');
  const refreshButton = document.getElementById('refresh-button');
  const statusLine = document.getElementById('update-status');
  const statusText = statusLine.querySelector('span');
  const searchInput = document.getElementById('search-input');
  const filterButtons = Array.from(document.querySelectorAll('.filter-button'));
  const countLine = document.getElementById('release-count');
  const showMore = document.getElementById('show-more');
  const heroCover = document.getElementById('hero-cover');
  const heroDate = document.getElementById('hero-release-date');

  const reducedMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const dateFormatter = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const monthFormatter = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const timeFormatter = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });

  let releases = [];
  let renderedReleases = [];
  let favorites = [];
  let selectedFilter = 'all';
  let expanded = false;
  let requestId = 0;
  let jsonpCounter = 0;
  let heroToken = 0;
  let lastPlayerTrigger = null;

  function esc(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  }
  function validDate(value) {
    const time = Date.parse(value);
    return Number.isFinite(time) ? new Date(time) : null;
  }
  function dateLabel(value) {
    const date = validDate(value);
    return date ? dateFormatter.format(date) : 'Дата не указана';
  }
  function heroDateLabel(value) {
    const date = validDate(value);
    if (!date) return 'Свежие релизы';
    const text = monthFormatter.format(date).replace(/\s*г\.$/, '');
    return text.charAt(0).toLocaleUpperCase('ru') + text.slice(1);
  }
  function timeLabel() { return timeFormatter.format(new Date()); }
  function kindLabel(kind) { return kind === 'single' ? 'Сингл' : kind === 'ep' ? 'EP' : 'Альбом'; }
  function readFavorites() {
    let stored = [];
    try { if (typeof storage.readFavorites === 'function') stored = storage.readFavorites(localStorage); } catch {}
    return (Array.isArray(stored) ? stored : []).filter((url) => typeof url === 'string' && catalog && /^https:\/\/music\.apple\.com\//i.test(url));
  }
  function toggleFavorite(url) {
    try {
      if (typeof storage.toggleFavorite === 'function') {
        const next = storage.toggleFavorite(localStorage, url);
        if (Array.isArray(next)) return next;
      }
    } catch {}
    const next = favorites.includes(url) ? favorites.filter((item) => item !== url) : [...favorites, url];
    try { localStorage.setItem('julia-wolf-favorites', JSON.stringify(next)); } catch {}
    return next;
  }
  function normalizeHostedCatalog(payload) {
    if (!catalog || !payload || !Array.isArray(payload.releases)) return [];
    const records = payload.releases.filter((item) => item && typeof item === 'object' && typeof item.title === 'string');
    return catalog.normalizeReleases(records.map((item) => ({
      wrapperType: 'collection',
      artistName: item.artist,
      collectionName: item.title,
      releaseDate: item.date,
      artworkUrl100: item.artwork,
      collectionViewUrl: item.url,
      tracks: (Array.isArray(item.tracks) ? item.tracks : []).filter((track) => track && typeof track === 'object').map((track) => ({
        title: track.title, artist: track.artist, url: track.url, previewUrl: track.previewUrl, trackNumber: track.trackNumber, spotifyId: track.spotifyId,
      })),
    })));
  }
  function readCachedCatalog() {
    try {
      if (typeof storage.readCatalog === 'function') return normalizeHostedCatalog({ releases: storage.readCatalog(localStorage) });
    } catch {}
    return [];
  }
  function saveCatalog(listToSave) {
    try { if (typeof storage.saveCatalog === 'function') storage.saveCatalog(localStorage, listToSave); } catch {}
  }
  function setStatus(text, tone = 'idle') {
    statusLine.classList.toggle('is-loading', tone === 'loading');
    statusLine.classList.toggle('is-error', tone === 'error');
    statusLine.classList.toggle('is-warn', tone === 'warn');
    statusText.textContent = text;
  }
  function setLoading(loading) {
    refreshButton.disabled = loading;
    refreshButton.textContent = loading ? 'Обновляем…' : 'Обновить';
    list.setAttribute('aria-busy', loading ? 'true' : 'false');
  }
  function scrollToElement(element) {
    if (!element || typeof element.scrollIntoView !== 'function') return;
    element.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'nearest' });
  }

  async function fetchHostedCatalog() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const response = await fetch(HOSTED_CATALOG, { cache: 'no-store', signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }
  function loadJsonp(urlTemplate, timeout = 10000) {
    return new Promise((resolve, reject) => {
      const callbackName = `__juliaWolfLookup_${requestId}_${++jsonpCounter}`;
      const script = document.createElement('script');
      let timer = 0;
      const cleanup = () => {
        clearTimeout(timer);
        if (script.parentNode) script.remove();
        try { delete window[callbackName]; } catch { window[callbackName] = undefined; }
      };
      window[callbackName] = (payload) => { cleanup(); resolve(payload); };
      script.onerror = () => { cleanup(); reject(new Error('Не удалось связаться с Apple Music')); };
      timer = setTimeout(() => { cleanup(); reject(new Error('Apple Music не ответил вовремя')); }, timeout);
      script.src = urlTemplate.replace('__juliaWolfCatalog', callbackName);
      script.async = true;
      document.head.appendChild(script);
    });
  }
  async function loadLiveCatalog() {
    const albumPayload = await loadJsonp(ALBUM_URL);
    if (!albumPayload || !Array.isArray(albumPayload.results)) throw new Error('Некорректный ответ каталога');
    const tracksByCollection = new Map();
    try {
      const songPayload = await loadJsonp(SONG_URL);
      if (songPayload && Array.isArray(songPayload.results)) {
        for (const track of songPayload.results) {
          if (!track || track.wrapperType !== 'track' || !Number.isInteger(track.collectionId)) continue;
          if (!tracksByCollection.has(track.collectionId)) tracksByCollection.set(track.collectionId, []);
          tracksByCollection.get(track.collectionId).push(track);
        }
      }
    } catch { /* Album playback still works without the song lookup. */ }
    const albums = albumPayload.results.map((item) => (
      item && item.wrapperType === 'collection' && tracksByCollection.has(item.collectionId)
        ? { ...item, tracks: tracksByCollection.get(item.collectionId) }
        : item
    ));
    const result = catalog.normalizeReleases(albums);
    if (!result.length) throw new Error('Каталог пуст');
    return result;
  }

  function updateHero() {
    const release = releases[0];
    const token = ++heroToken;
    if (!release) {
      heroCover.style.backgroundImage = '';
      heroCover.classList.add('is-missing');
      heroDate.textContent = 'Свежие релизы';
      return;
    }
    heroCover.setAttribute('aria-label', `Обложка последнего релиза: ${catalog.displayTitle(release.title)}`);
    heroDate.textContent = heroDateLabel(release.date);
    if (!release.artwork) {
      heroCover.style.backgroundImage = '';
      heroCover.classList.add('is-missing');
      return;
    }
    const artwork = release.artwork.replace('100x100bb', '600x600bb');
    const probe = new Image();
    probe.onload = () => {
      if (token !== heroToken) return;
      heroCover.style.backgroundImage = `url("${artwork}")`;
      heroCover.classList.remove('is-missing');
    };
    probe.onerror = () => {
      if (token !== heroToken) return;
      heroCover.style.backgroundImage = '';
      heroCover.classList.add('is-missing');
    };
    probe.src = artwork;
  }

  function trackSources(track) {
    const sources = [];
    const yandexId = catalog.yandexTrackIdForTitle(track.title);
    if (yandexId) sources.push({ type: 'yandex', id: yandexId, label: 'Яндекс Музыка' });
    const youtubeId = catalog.youtubeVideoIdForTitle(track.title);
    if (youtubeId) sources.push({ type: 'youtube', id: youtubeId, label: 'YouTube' });
    if (track.spotifyId) sources.push({ type: 'spotify', id: track.spotifyId, label: 'Spotify' });
    return sources;
  }

  function primaryPlayer(release) {
    const tracks = Array.isArray(release.tracks) ? release.tracks : [];
    if (catalog.yandexAlbumEmbedUrl(catalog.yandexAlbumIdForTitle(release.title))) {
      return { type: 'yandex', service: 'Яндекс Музыка' };
    }
    const hasReleaseYoutube = Boolean(catalog.youtubeEmbedUrl(release.youtubeVideoId));
    if (tracks.length > 0) {
      if (tracks.length === 1) {
        const sources = trackSources(tracks[0]);
        if (sources.some((source) => source.type === 'yandex')) return { type: 'yandex-track', service: 'Яндекс Музыка' };
        if (hasReleaseYoutube) return { type: 'youtube', service: 'YouTube' };
        if (sources.some((source) => source.type === 'youtube')) return { type: 'youtube-track', service: 'YouTube' };
        return { type: 'tracks', service: '' };
      }
      if (hasReleaseYoutube) return { type: 'youtube', service: 'YouTube' };
      // A Spotify album embed is often unavailable from Russia: keep Apple Music
      // previews and every per-track source reachable from the track list.
      return { type: 'tracks', service: '' };
    }
    if (catalog.spotifyAlbumEmbedUrl(release.spotifyAlbumId)) return { type: 'spotify', service: 'Spotify' };
    return null;
  }

  function trackMarkup(release, releaseIndex, tracks) {
    const rows = tracks.map((track, trackIndex) => {
      const sources = trackSources(track);
      const slotId = `track-player-${releaseIndex}-${trackIndex}`;
      const buttons = sources.map((source) => `<button type="button" class="track-listen-button" data-track-player="${source.type}" data-media-id="${esc(source.id)}" aria-expanded="false" aria-controls="${slotId}" data-label="${esc(source.label)}">${esc(source.label)}</button>`).join('');
      const preview = track.previewUrl
        ? `<audio controls preload="none" src="${esc(track.previewUrl)}" aria-label="${esc(`Прослушать фрагмент «${track.title}»`)}"></audio>`
        : '<span class="preview-unavailable">Превью недоступно</span>';
      const slot = sources.length ? `<div class="track-player-slot" id="${slotId}" hidden></div>` : '';
      return `<li class="track-row"><span class="track-index" aria-hidden="true">${track.trackNumber}</span><div class="track-body"><div class="track-head"><span class="track-title">${esc(track.title)}</span><a class="track-apple" href="${esc(track.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(`Открыть «${track.title}» в Apple Music (откроется в новой вкладке)`)}">Apple Music <span aria-hidden="true">↗</span></a></div><div class="track-actions">${buttons}${preview}</div>${slot}</div></li>`;
    }).join('');
    const hasFullPlayback = tracks.some((track) => trackSources(track).length > 0);
    const note = hasFullPlayback
      ? 'Полные версии играют во встроенных плеерах Яндекс Музыки, YouTube или Spotify. Фрагменты предоставлены Apple Music.'
      : 'Доступны фрагменты из Apple Music. Полную версию можно открыть в Apple Music.';
    return `<details class="track-list" id="release-tracks-${releaseIndex}"><summary>Треки <span class="track-count">${tracks.length}</span></summary><ol class="track-rows">${rows}</ol><p class="track-note">${note}</p></details>`;
  }

  function releaseCard(release, index) {
    const title = catalog.displayTitle(release.title);
    const kind = catalog.releaseKind(release.title);
    const safeTitle = esc(title);
    const safeUrl = esc(release.url);
    const isSaved = favorites.includes(release.url);
    const tracks = Array.isArray(release.tracks) ? release.tracks : [];
    const hasTracks = tracks.length > 0;
    const primary = primaryPlayer(release);
    const hasSitePlayer = Boolean(primary && primary.type !== 'tracks');
    const fallbackLabel = `Открыть «${title}» в Apple Music (откроется в новой вкладке)`;

    let coverTag;
    let closeTag;
    let titleTag;
    let overlay;
    if (hasSitePlayer) {
      const attrs = `data-album-player="${primary.type}" aria-expanded="false" aria-controls="album-player-${index}"`;
      const label = `Слушать «${title}» на сайте (${primary.service})`;
      coverTag = `<button type="button" class="cover-link" ${attrs} aria-label="${esc(label)}">`;
      closeTag = '</button>';
      titleTag = `<button type="button" class="release-title-button" ${attrs}>${safeTitle}</button>`;
      overlay = '▶ Слушать';
    } else if (hasTracks) {
      const attrs = `data-open-tracks aria-expanded="false" aria-controls="release-tracks-${index}"`;
      coverTag = `<button type="button" class="cover-link" ${attrs} aria-label="${esc(`Показать треки «${title}» на сайте`)}">`;
      closeTag = '</button>';
      titleTag = `<button type="button" class="release-title-button" ${attrs}>${safeTitle}</button>`;
      overlay = '▶ Треки';
    } else {
      coverTag = `<a class="cover-link" href="${safeUrl}" target="_blank" rel="noopener noreferrer" aria-label="${esc(fallbackLabel)}">`;
      closeTag = '</a>';
      titleTag = `<a class="release-title-button" href="${safeUrl}" target="_blank" rel="noopener noreferrer">${safeTitle}</a>`;
      overlay = 'Apple Music ↗';
    }

    const artwork = release.artwork
      ? `<img src="${esc(release.artwork.replace('100x100bb', '600x600bb'))}" alt="" width="600" height="600" loading="lazy" decoding="async">`
      : '<span class="cover-fallback" aria-hidden="true"><span>JW</span></span>';
    const date = release.date
      ? `<time datetime="${esc(release.date)}">${esc(dateLabel(release.date))}</time>`
      : '<span>Дата не указана</span>';
    const favoriteLabel = isSaved ? `Убрать «${title}» из избранного` : `Добавить «${title}» в избранное`;
    const favoriteTitle = isSaved ? 'Убрать из избранного' : 'В избранное';

    return `<article class="release-item" data-index="${index}">
      ${coverTag}${artwork}<span class="cover-play" aria-hidden="true">${overlay}</span>${closeTag}
      <div class="release-meta"><span class="release-kind">${kindLabel(kind)}</span>${date}</div>
      <div class="release-title-row"><h3>${titleTag}</h3><button type="button" class="favorite-button${isSaved ? ' is-saved' : ''}" data-favorite="${safeUrl}" aria-pressed="${isSaved}" aria-label="${esc(favoriteLabel)}" title="${favoriteTitle}">${HEART_SVG}</button></div>
      <div class="release-byline"><p>${esc(release.artist)}</p><a class="apple-link" href="${safeUrl}" target="_blank" rel="noopener noreferrer" aria-label="${esc(fallbackLabel)}">Apple Music <span aria-hidden="true">↗</span></a></div>
      ${hasTracks ? trackMarkup(release, index, tracks) : ''}
      <div class="album-player-slot" id="album-player-${index}" hidden></div>
    </article>`;
  }

  function emptyStateMarkup(term) {
    let message;
    let action;
    const query = searchInput.value.trim();
    if (selectedFilter === 'favorite' && favorites.length === 0 && !term) {
      message = 'В избранном пока пусто. Нажмите на сердечко у релиза, чтобы сохранить его здесь.';
      action = '<button type="button" class="empty-action" data-empty-action="reset-filter">Показать все релизы</button>';
    } else if (term && selectedFilter !== 'all') {
      message = `По запросу «${esc(query)}» в этой подборке ничего не найдено.`;
      action = '<button type="button" class="empty-action" data-empty-action="reset-all">Сбросить поиск и фильтр</button>';
    } else if (term) {
      message = `По запросу «${esc(query)}» ничего не найдено. Попробуйте другое название.`;
      action = '<button type="button" class="empty-action" data-empty-action="reset-search">Очистить поиск</button>';
    } else if (selectedFilter === 'favorite') {
      message = 'В избранном нет релизов, подходящих под этот запрос.';
      action = `<a class="empty-action" href="${APPLE_ARTIST}" target="_blank" rel="noopener noreferrer">Открыть Apple Music <span aria-hidden="true">↗</span></a>`;
    } else {
      message = 'В этой подборке пока нет релизов.';
      action = '<button type="button" class="empty-action" data-empty-action="reset-filter">Показать все релизы</button>';
    }
    return `<div class="empty-state"><p>${message}</p><div class="empty-actions">${action}</div></div>`;
  }

  function renderSkeleton() {
    list.innerHTML = Array.from({ length: 8 }, () => '<div class="release-skeleton" aria-hidden="true"><div class="skeleton-cover"></div><div class="skeleton-line"></div><div class="skeleton-line short"></div></div>').join('');
  }
  function renderLoadError() {
    renderedReleases = [];
    countLine.textContent = '';
    showMore.hidden = true;
    list.innerHTML = `<div class="empty-state"><p>Не удалось загрузить каталог. Проверьте соединение и попробуйте ещё раз — или откройте релизы в Apple Music.</p><div class="empty-actions"><button type="button" class="empty-action" data-retry-catalog>Повторить</button><a class="empty-action" href="${APPLE_ARTIST}" target="_blank" rel="noopener noreferrer">Apple Music <span aria-hidden="true">↗</span></a></div></div>`;
  }

  function searchableText(release) {
    return `${catalog.displayTitle(release.title)} ${release.artist} ${(release.tracks || []).map((track) => track.title).join(' ')}`.toLocaleLowerCase('ru');
  }
  function matchesFilter(release) {
    if (selectedFilter === 'favorite') return favorites.includes(release.url);
    const kind = catalog.releaseKind(release.title);
    if (selectedFilter === 'album') return kind === 'album' || kind === 'ep';
    if (selectedFilter === 'single') return kind === 'single';
    return true;
  }
  function searchScore(release, term) {
    if (!term) return 0;
    const title = catalog.displayTitle(release.title).toLocaleLowerCase('ru');
    if (title === term) return 0;
    if (title.startsWith(term)) return 1;
    if (title.includes(term)) return 2;
    if (release.artist.toLocaleLowerCase('ru').includes(term)) return 3;
    return 4;
  }

  function render() {
    const term = searchInput.value.trim().toLocaleLowerCase('ru');
    let filtered = releases.filter((release) => matchesFilter(release) && (!term || searchableText(release).includes(term)));
    if (term) filtered = filtered.map((release, index) => ({ release, index }))
      .sort((a, b) => searchScore(a.release, term) - searchScore(b.release, term) || a.index - b.index)
      .map((item) => item.release);
    const visible = expanded ? filtered : filtered.slice(0, PAGE_SIZE);
    renderedReleases = visible;
    countLine.textContent = catalog.formatReleaseCount(filtered.length);
    showMore.hidden = filtered.length <= PAGE_SIZE;
    showMore.textContent = expanded ? 'Свернуть список' : `Показать все релизы (${filtered.length})`;
    list.innerHTML = visible.length ? visible.map(releaseCard).join('') : emptyStateMarkup(term);
    list.setAttribute('aria-busy', 'false');
  }

  function syncFilterButtons() {
    filterButtons.forEach((button) => {
      const active = button.dataset.filter === selectedFilter;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  function playerMarkup(player) {
    const openLabel = `Открыть «${player.work}» в ${player.service} (откроется в новой вкладке)`;
    return `<div class="player-bar is-${player.type}"><span class="player-label"><span class="player-dot" aria-hidden="true"></span><span>${esc(player.label)}</span></span><span class="player-actions"><a class="player-open" href="${esc(player.href)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(openLabel)}">${player.service} <span aria-hidden="true">↗</span></a><button type="button" class="player-close" data-close-player aria-label="Закрыть плеер">Закрыть</button></span></div><iframe src="${esc(player.src)}" title="${esc(player.title)}" width="100%" height="${player.height}" style="height:${player.height}px" allow="${esc(player.allow)}"${player.fullscreen ? ' allowfullscreen' : ''} referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  }
  function pausePreviews(except) {
    list.querySelectorAll('audio').forEach((audio) => {
      if (audio !== except && !audio.paused) audio.pause();
    });
  }
  function setAlbumExpanded(article, isOpen) {
    const slot = article.querySelector('.album-player-slot');
    article.classList.toggle('is-expanded', isOpen && Boolean(slot && !slot.hidden));
    article.querySelectorAll('[data-album-player]').forEach((button) => button.setAttribute('aria-expanded', String(isOpen)));
  }
  function closePlayers({ restoreFocus = false } = {}) {
    let hadOpenPlayer = false;
    list.querySelectorAll('.album-player-slot, .track-player-slot').forEach((slot) => {
      if (!slot.hidden) hadOpenPlayer = true;
      slot.hidden = true;
      slot.replaceChildren();
    });
    list.querySelectorAll('.release-item.is-expanded').forEach((article) => article.classList.remove('is-expanded'));
    list.querySelectorAll('[data-album-player]').forEach((button) => button.setAttribute('aria-expanded', 'false'));
    list.querySelectorAll('[data-track-player]').forEach((button) => {
      button.setAttribute('aria-expanded', 'false');
      if (button.dataset.label) button.textContent = button.dataset.label;
    });
    if (hadOpenPlayer) {
      const previousTrigger = lastPlayerTrigger;
      lastPlayerTrigger = null;
      if (restoreFocus && previousTrigger && previousTrigger.isConnected) previousTrigger.focus({ preventScroll: true });
    }
  }

  function buildTrackPlayer(type, mediaId, work) {
    if (type === 'spotify') {
      const embed = catalog.spotifyEmbedUrl(mediaId);
      if (embed) {
        return {
          type: 'spotify', src: embed, href: `https://open.spotify.com/track/${mediaId}`,
          service: 'Spotify', work, label: `Spotify · «${work}»`, title: `Julia Wolf — «${work}» в Spotify`,
          height: 152, allow: SPOTIFY_ALLOW,
        };
      }
    } else if (type === 'youtube') {
      const embed = catalog.youtubeEmbedUrl(mediaId);
      if (embed) {
        return {
          type: 'youtube', src: embed, href: `https://www.youtube.com/watch?v=${mediaId}`,
          service: 'YouTube', work, label: `YouTube · «${work}»`, title: `Julia Wolf — «${work}» на YouTube`,
          height: 200, allow: YOUTUBE_ALLOW, fullscreen: true,
        };
      }
    } else if (type === 'yandex') {
      const embed = catalog.yandexTrackEmbedUrl(mediaId);
      if (embed) {
        return {
          type: 'yandex', src: embed, href: `https://music.yandex.ru/track/${mediaId}`,
          service: 'Яндекс Музыка', work, label: `Яндекс Музыка · «${work}»`, title: `Julia Wolf — «${work}» в Яндекс Музыке`,
          height: 220, allow: SPOTIFY_ALLOW,
        };
      }
    }
    return null;
  }
  function firstTrackSource(release) {
    const track = Array.isArray(release.tracks) ? release.tracks[0] : null;
    if (!track) return null;
    const source = trackSources(track)[0];
    return source ? { type: source.type, id: source.id, work: catalog.displayTitle(track.title) } : null;
  }

  function openAlbumPlayer(article, trigger, release) {
    const slot = article.querySelector('.album-player-slot');
    if (!slot) return;
    const wasOpen = !slot.hidden;
    closePlayers();
    if (wasOpen) return;
    const title = catalog.displayTitle(release.title);
    const type = trigger.dataset.albumPlayer;
    let player = null;
    if (type === 'yandex') {
      const albumId = catalog.yandexAlbumIdForTitle(release.title);
      const embed = catalog.yandexAlbumEmbedUrl(albumId);
      if (embed) {
        player = {
          type: 'yandex', src: embed, href: `https://music.yandex.ru/album/${albumId}`,
          service: 'Яндекс Музыка', work: title, label: `Яндекс Музыка · «${title}»`, title: `Julia Wolf — «${title}» в Яндекс Музыке`,
          height: 220, allow: SPOTIFY_ALLOW,
        };
      }
    } else if (type === 'spotify') {
      const embed = catalog.spotifyAlbumEmbedUrl(release.spotifyAlbumId);
      if (embed) {
        player = {
          type: 'spotify', src: embed, href: `https://open.spotify.com/album/${release.spotifyAlbumId}`,
          service: 'Spotify', work: title, label: `Spotify · «${title}»`, title: `Julia Wolf — «${title}» в Spotify`,
          height: 352, allow: SPOTIFY_ALLOW,
        };
      }
    } else if (type === 'youtube') {
      const embed = catalog.youtubeEmbedUrl(release.youtubeVideoId);
      if (embed) {
        player = {
          type: 'youtube', src: embed, href: `https://www.youtube.com/watch?v=${release.youtubeVideoId}`,
          service: 'YouTube', work: title, label: `YouTube · «${title}»`, title: `Julia Wolf — «${title}» на YouTube`,
          height: 240, allow: YOUTUBE_ALLOW, fullscreen: true,
        };
      }
    } else if (type === 'yandex-track' || type === 'youtube-track' || type === 'spotify-track') {
      const source = firstTrackSource(release);
      if (source) player = buildTrackPlayer(source.type, source.id, source.work);
    }
    if (!player) return;
    pausePreviews();
    slot.innerHTML = playerMarkup(player);
    slot.hidden = false;
    lastPlayerTrigger = trigger;
    setAlbumExpanded(article, true);
    scrollToElement(slot);
  }

  function openTrackPlayer(button) {
    const body = button.closest('.track-body');
    const slot = body ? body.querySelector('.track-player-slot') : null;
    if (!slot) return;
    const wasOpen = !slot.hidden;
    const wasSameButton = wasOpen && button.getAttribute('aria-expanded') === 'true';
    closePlayers();
    if (wasSameButton) return;
    const work = body.querySelector('.track-title')?.textContent.trim() || 'Трек';
    const player = buildTrackPlayer(button.dataset.trackPlayer, button.dataset.mediaId || '', work);
    if (!player) return;
    pausePreviews();
    slot.innerHTML = playerMarkup(player);
    slot.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    button.textContent = 'Скрыть плеер';
    lastPlayerTrigger = button;
    scrollToElement(slot);
  }

  function updateFavoriteButton(button) {
    const saved = favorites.includes(button.dataset.favorite);
    const title = button.closest('.release-item')?.querySelector('.release-title-button')?.textContent.trim() || 'релиз';
    button.classList.toggle('is-saved', saved);
    button.setAttribute('aria-pressed', String(saved));
    button.setAttribute('aria-label', saved ? `Убрать «${title}» из избранного` : `Добавить «${title}» в избранное`);
    button.title = saved ? 'Убрать из избранного' : 'В избранное';
  }
  function applyFilter(filter) {
    if (!['all', 'album', 'single', 'favorite'].includes(filter)) return;
    if (selectedFilter === filter) return;
    selectedFilter = filter;
    expanded = false;
    syncFilterButtons();
    render();
  }
  function handleEmptyAction(action) {
    if (action === 'reset-search') {
      searchInput.value = '';
      expanded = false;
      render();
      searchInput.focus();
    } else if (action === 'reset-filter') {
      selectedFilter = 'all';
      expanded = false;
      syncFilterButtons();
      render();
      filterButtons.find((button) => button.dataset.filter === 'all')?.focus({ preventScroll: true });
    } else if (action === 'reset-all') {
      searchInput.value = '';
      selectedFilter = 'all';
      expanded = false;
      syncFilterButtons();
      render();
      searchInput.focus();
    }
  }

  async function loadCatalog() {
    const current = ++requestId;
    setLoading(true);
    setStatus('Обновляем каталог…', 'loading');
    if (!releases.length) renderSkeleton();
    try {
      let payload = null;
      try { payload = await fetchHostedCatalog(); } catch { payload = null; }
      if (current !== requestId) return;
      let next = payload ? normalizeHostedCatalog(payload) : [];
      let statusLabel = '';
      if (next.length) {
        const updated = payload && typeof payload.updatedAt === 'string' ? payload.updatedAt : '';
        statusLabel = updated && validDate(updated) ? `Каталог · ${dateLabel(updated)}` : `Обновлено в ${timeLabel()}`;
      } else {
        next = await loadLiveCatalog();
        if (current !== requestId) return;
        statusLabel = `Обновлено в ${timeLabel()}`;
      }
      if (current !== requestId) return;
      releases = next;
      expanded = false;
      saveCatalog(releases);
      favorites = readFavorites();
      updateHero();
      render();
      setStatus(statusLabel, 'idle');
    } catch {
      if (current !== requestId) return;
      if (releases.length) {
        if (!renderedReleases.length) render();
        setStatus('Нет связи · показан сохранённый каталог', 'warn');
      } else {
        renderLoadError();
        setStatus('Не удалось загрузить каталог', 'error');
      }
    } finally {
      if (current === requestId) setLoading(false);
    }
  }

  refreshButton.addEventListener('click', () => { if (!refreshButton.disabled) loadCatalog(); });
  filterButtons.forEach((button) => button.addEventListener('click', () => applyFilter(button.dataset.filter)));
  showMore.addEventListener('click', () => {
    expanded = !expanded;
    render();
    if (!expanded) {
      searchInput.focus({ preventScroll: true });
      document.getElementById('releases')?.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    }
  });
  searchInput.addEventListener('input', () => { expanded = false; render(); });
  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && searchInput.value) {
      event.preventDefault();
      event.stopPropagation();
      searchInput.value = '';
      expanded = false;
      render();
    }
  });

  list.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const emptyAction = target.closest('[data-empty-action]');
    if (emptyAction) { handleEmptyAction(emptyAction.dataset.emptyAction); return; }
    if (target.closest('[data-retry-catalog]')) { loadCatalog(); return; }
    if (target.closest('[data-close-player]')) { closePlayers({ restoreFocus: true }); return; }

    const favoriteButton = target.closest('[data-favorite]');
    if (favoriteButton) {
      const url = favoriteButton.dataset.favorite;
      const article = favoriteButton.closest('.release-item');
      const position = article ? Array.from(list.querySelectorAll('.release-item')).indexOf(article) : 0;
      favorites = toggleFavorite(url);
      if (selectedFilter === 'favorite') {
        render();
        const remaining = Array.from(list.querySelectorAll('[data-favorite]'));
        const nextFocus = remaining[Math.min(Math.max(position, 0), remaining.length - 1)] || filterButtons.find((button) => button.dataset.filter === 'all');
        if (nextFocus) nextFocus.focus({ preventScroll: true });
      } else {
        Array.from(list.querySelectorAll('[data-favorite]')).filter((button) => button.dataset.favorite === url).forEach(updateFavoriteButton);
      }
      return;
    }

    const albumTrigger = target.closest('[data-album-player]');
    if (albumTrigger) {
      const article = albumTrigger.closest('.release-item');
      const release = article ? renderedReleases[Number(article.dataset.index)] : null;
      if (article && release) openAlbumPlayer(article, albumTrigger, release);
      return;
    }

    const tracksTrigger = target.closest('[data-open-tracks]');
    if (tracksTrigger) {
      const article = tracksTrigger.closest('.release-item');
      const details = article ? article.querySelector('.track-list') : null;
      if (!article || !details) return;
      closePlayers();
      if (!details.open) details.open = true;
      article.classList.add('has-open-tracks');
      article.querySelectorAll('[data-open-tracks]').forEach((button) => button.setAttribute('aria-expanded', 'true'));
      scrollToElement(details);
      return;
    }

    const trackButton = target.closest('[data-track-player]');
    if (trackButton) openTrackPlayer(trackButton);
  });

  list.addEventListener('toggle', (event) => {
    const details = event.target;
    if (!(details instanceof HTMLDetailsElement) || !details.classList.contains('track-list')) return;
    const article = details.closest('.release-item');
    if (!article) return;
    if (!details.open && details.querySelector('.track-player-slot:not([hidden])')) closePlayers();
    article.classList.toggle('has-open-tracks', details.open);
    article.querySelectorAll('[data-open-tracks]').forEach((button) => button.setAttribute('aria-expanded', String(details.open)));
  }, true);

  list.addEventListener('error', (event) => {
    const image = event.target;
    if (image instanceof HTMLImageElement && image.closest('.cover-link')) {
      const fallback = document.createElement('span');
      fallback.className = 'cover-fallback';
      fallback.setAttribute('aria-hidden', 'true');
      const monogram = document.createElement('span');
      monogram.textContent = 'JW';
      fallback.appendChild(monogram);
      image.replaceWith(fallback);
    }
  }, true);

  list.addEventListener('play', (event) => {
    const audio = event.target;
    if (audio instanceof HTMLAudioElement) {
      pausePreviews(audio);
      closePlayers();
    }
  }, true);

  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === '/') {
      const active = document.activeElement;
      const tag = active ? active.tagName : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (active && active.isContentEditable)) return;
      event.preventDefault();
      searchInput.focus();
      searchInput.select();
      return;
    }
    if (event.key === 'Escape' && list.querySelector('.album-player-slot:not([hidden]), .track-player-slot:not([hidden])')) {
      event.preventDefault();
      closePlayers({ restoreFocus: true });
    }
  });

  function init() {
    favorites = readFavorites();
    const cached = readCachedCatalog();
    if (cached.length) {
      releases = cached;
      updateHero();
      render();
      setStatus('Сохранённый каталог', 'idle');
    } else {
      showMore.hidden = true;
      renderSkeleton();
    }
    loadCatalog();
  }

  init();
})();


