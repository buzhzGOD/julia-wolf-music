(() => {
  'use strict';

  const APPLE_LOOKUP = 'https://itunes.apple.com/lookup?id=1482698876';
  const ALBUM_URL = `${APPLE_LOOKUP}&entity=album&limit=200&callback=__juliaWolfCatalog`;
  const SONG_URL = `${APPLE_LOOKUP}&entity=song&limit=200&callback=__juliaWolfCatalog`;
  const HOSTED_CATALOG = './releases.json';
  const PAGE_SIZE = 12;
  const APPLE_ARTIST = 'https://music.apple.com/us/artist/julia-wolf/1482698876';
  const SPOTIFY_ALLOW = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
  const YANDEX_ALLOW = 'autoplay; encrypted-media; fullscreen';
  const HEART_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3 4.7 13.4a4.6 4.6 0 0 1 0-6.6 4.8 4.8 0 0 1 6.7 0l.6.6.6-.6a4.8 4.8 0 0 1 6.7 0 4.6 4.6 0 0 1 0 6.6Z"/></svg>';
  const PLAY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5Z"/></svg>';
  const PAUSE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7Zm6.5 0H17v14h-3.5Z"/></svg>';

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
  const sortSelect = document.getElementById('sort-select');
  const playLiked = document.getElementById('play-liked');

  const heroPlay = document.getElementById('hero-play');
  const heroAll = document.getElementById('hero-all');
  const heroRandom = document.getElementById('hero-random');
  const heroCover = document.getElementById('hero-cover');
  const heroReleaseTitle = document.getElementById('hero-release-title');
  const heroDate = document.getElementById('hero-release-date');

  const dock = document.getElementById('player-dock');
  const dockCover = document.getElementById('dock-cover');
  const dockTrack = document.getElementById('dock-track');
  const dockRelease = document.getElementById('dock-release');
  const prevButton = document.getElementById('prev-button');
  const playToggle = document.getElementById('play-toggle');
  const nextButton = document.getElementById('next-button');
  const seekRange = document.getElementById('seek-range');
  const currentTimeEl = document.getElementById('current-time');
  const totalTimeEl = document.getElementById('total-time');
  const volumeRange = document.getElementById('volume-range');
  const qualitySelect = document.getElementById('quality-select');
  const soundButton = document.getElementById('sound-button');
  const soundSheet = document.getElementById('sound-sheet');
  const soundClose = document.getElementById('sound-close');
  const queueButton = document.getElementById('queue-button');
  const trackFavButton = document.getElementById('favorite-track-button');
  const shuffleButton = document.getElementById('shuffle-button');
  const repeatButton = document.getElementById('repeat-button');
  const fullButton = document.getElementById('full-version-button');
  const fullLabel = document.getElementById('full-version-label');
  const liveRegion = document.getElementById('player-live');

  const fullSheetEl = document.getElementById('full-version-sheet');
  const fullSheetTitle = document.getElementById('full-sheet-title');
  const fullSheetOpen = document.getElementById('full-sheet-open');
  const fullSheetClose = document.getElementById('full-sheet-close');
  const fullSheetSlot = document.getElementById('full-sheet-slot');

  const queueSheet = document.getElementById('queue-sheet');
  const queueTitle = document.getElementById('queue-title');
  const queueClose = document.getElementById('queue-close');
  const queueList = document.getElementById('queue-list');

  const reducedMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const dateFormatter = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const monthFormatter = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const timeFormatter = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' });

  const audio = new Audio();
  audio.preload = 'metadata';
  audio.volume = 0.8;

  let releases = [];
  let renderedReleases = [];
  let favorites = [];
  let trackFavorites = [];
  let audioQuality = 'lossless';
  let audioSound = 'studio';
  let playbackMode = 'release';
  let sortMode = 'new';
  let repeatMode = 'off';
  let lastSavedAt = 0;
  let lastVolume = 0.8;
  let selectedFilter = 'all';
  let showAll = false;
  let requestId = 0;
  let jsonpCounter = 0;
  let heroToken = 0;
  let openReleaseUrl = null;

  const player = {
    release: null,
    trackIndex: -1,
    playing: false,
    started: false,
    loading: false,
    error: '',
    currentTime: 0,
    duration: 30,
  };
  let loadedKey = '';
  let lastDockCoverKey = '';
  let currentFullSource = null;
  let fullSheet = null;
  let queueOpen = false;
  let soundOpen = false;
  const yandexEngine = { iframe: null, ready: false, sourceId: '', trackId: '', status: 'IDLE', pendingPause: false, timer: 0, failureTimer: 0 };
  const scEngine = { frame: null, widget: null, sourceId: '', status: 'IDLE', position: 0, duration: 0, pendingPause: false, failureTimer: 0, apiPromise: null, failedIds: [] };
  const ytEngine = { videoId: '', urlIndex: 0, timer: 0, failedVideoId: '' };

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
  function yearLabel(value) {
    const date = validDate(value);
    return date ? String(date.getUTCFullYear()) : '';
  }
  function heroDateLabel(value) {
    const date = validDate(value);
    if (!date) return 'Свежие релизы';
    const text = monthFormatter.format(date).replace(/\s*г\.$/, '');
    return text.charAt(0).toLocaleUpperCase('ru') + text.slice(1);
  }
  function timeLabel() { return timeFormatter.format(new Date()); }
  function kindLabel(kind) { return kind === 'single' ? 'Сингл' : kind === 'ep' ? 'EP' : 'Альбом'; }
  function formatTime(seconds) {
    const total = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
  }
  function artworkFor(url, size = 600) {
    return typeof url === 'string' && url ? url.replace('100x100bb', `${size}x${size}bb`) : '';
  }
  function releaseTracks(release) {
    return release && Array.isArray(release.tracks) ? release.tracks : [];
  }
  function hasPreview(track) {
    if (!track || typeof track.previewUrl !== 'string' || !track.previewUrl) return false;
    try {
      const url = new URL(track.previewUrl);
      return url.protocol === 'https:' && url.hostname === 'audio-ssl.itunes.apple.com';
    } catch {
      return false;
    }
  }
  function yandexTrackId(track) {
    return track && catalog && typeof catalog.yandexTrackIdForTitle === 'function' ? catalog.yandexTrackIdForTitle(track.title) : '';
  }
  function hasYandex(track) {
    return Boolean(yandexTrackId(track)) && !hasSoundcloud(track) && !hasYt(track);
  }
  function scTrackId(track) {
    return track && catalog && typeof catalog.soundcloudTrackIdForTitle === 'function' ? catalog.soundcloudTrackIdForTitle(track.title) : '';
  }
  function hasSoundcloud(track) {
    const id = scTrackId(track);
    return Boolean(id) && !scEngine.failedIds.includes(id);
  }
  function ytTrackId(track) {
    return track && catalog && typeof catalog.ytTrackIdForTitle === 'function' ? catalog.ytTrackIdForTitle(track.title) : '';
  }
  function hasYt(track) {
    const id = ytTrackId(track);
    return Boolean(id) && ytEngine.failedVideoId !== id;
  }
  function ytUrls(track) {
    const id = ytTrackId(track);
    if (!id || !catalog || typeof catalog.ytAudioUrls !== 'function') return [];
    const chain = typeof catalog.ytQualityItagChain === 'function' ? catalog.ytQualityItagChain(audioQuality) : ['140'];
    const urls = [];
    chain.forEach((itag) => {
      catalog.ytAudioUrls(id, itag).forEach((url) => { if (!urls.includes(url)) urls.push(url); });
    });
    return urls;
  }
  function hasFull(track) {
    return hasSoundcloud(track) || hasYt(track) || hasYandex(track);
  }
  function playableIndexes(release) {
    const indexes = [];
    releaseTracks(release).forEach((track, index) => { if (hasFull(track) || hasPreview(track)) indexes.push(index); });
    return indexes;
  }
  function isPlayable(track) {
    return Boolean(track && (hasFull(track) || hasPreview(track)));
  }
  function firstPlayable(release) {
    return releaseTracks(release).findIndex(isPlayable);
  }
  function currentTrack() {
    return player.release && player.trackIndex >= 0 ? releaseTracks(player.release)[player.trackIndex] || null : null;
  }
  function trackKey() {
    const track = currentTrack();
    return track && player.release ? `${player.release.url}::${player.trackIndex}::${track.previewUrl}` : '';
  }
  function adjacentPlayable(direction, wrap) {
    const tracks = releaseTracks(player.release);
    const count = tracks.length;
    if (!count || player.trackIndex < 0) return -1;
    for (let step = 1; step <= count; step += 1) {
      let index = player.trackIndex + (direction * step);
      if (wrap) index = ((index % count) + count) % count;
      else if (index < 0 || index >= count) return -1;
      if (isPlayable(tracks[index])) return index;
    }
    return -1;
  }
  function announce(message) {
    if (!message) return;
    liveRegion.textContent = message;
  }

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
  function trackFavKey(release, track) {
    return `${release && release.url ? release.url : ''}|${track && track.title ? track.title : ''}`;
  }
  function isTrackFavorite(release, track) {
    return Boolean(release && track && trackFavorites.includes(trackFavKey(release, track)));
  }
  function readTrackFavorites() {
    let stored = [];
    try { if (typeof storage.readTrackFavorites === 'function') stored = storage.readTrackFavorites(localStorage); } catch {}
    return (Array.isArray(stored) ? stored : []).filter((key) => typeof key === 'string' && key.includes('|'));
  }
  function toggleTrackFavorite(key) {
    if (typeof storage.toggleTrackFavorite === 'function') {
      try {
        const next = storage.toggleTrackFavorite(localStorage, key);
        if (Array.isArray(next)) return next;
      } catch {}
    }
    const next = trackFavorites.includes(key) ? trackFavorites.filter((item) => item !== key) : [...trackFavorites, key];
    try { localStorage.setItem('julia-wolf-track-favorites', JSON.stringify(next)); } catch {}
    return next;
  }
  function persistPlayer(force = false) {
    if (!player.release) return;
    const now = Date.now();
    if (!force && now - lastSavedAt < 1500) return;
    lastSavedAt = now;
    const state = {
      url: player.release.url,
      trackIndex: player.trackIndex,
      position: Number(currentPlaybackSeconds().toFixed(1)) || 0,
      volume: audio.volume,
    };
    try { if (typeof storage.savePlayer === 'function') storage.savePlayer(localStorage, state); } catch {}
  }
  function syncUrl() {
    try {
      const url = new URL(window.location.href);
      if (player.release && player.trackIndex >= 0) {
        url.searchParams.set('release', player.release.url);
        url.searchParams.set('track', String(player.trackIndex));
      } else {
        url.searchParams.delete('release');
        url.searchParams.delete('track');
      }
      history.replaceState(null, '', url.toString());
    } catch { /* Ignore URL sync failures. */ }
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
    } catch { /* Album data still works without the song lookup. */ }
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
      heroCover.classList.remove('has-image');
      heroReleaseTitle.textContent = 'Каталог пуст';
      heroDate.textContent = 'Свежие релизы';
      heroPlay.disabled = true;
      heroPlay.setAttribute('aria-label', 'Слушать последний релиз');
      if (heroAll) heroAll.disabled = true;
      return;
    }
    const title = catalog.displayTitle(release.title);
    const playable = firstPlayable(release) >= 0;
    if (heroAll) heroAll.disabled = !releases.some((item) => playableIndexes(item).length > 0);
    heroReleaseTitle.textContent = title;
    heroDate.textContent = heroDateLabel(release.date);
    heroPlay.disabled = !playable;
    heroPlay.setAttribute('aria-label', playable ? `Слушать последний релиз: «${title}»` : 'У последнего релиза нет доступных превью');
    heroCover.setAttribute('aria-label', `Обложка последнего релиза: ${title}`);
    if (!release.artwork) {
      heroCover.style.backgroundImage = '';
      heroCover.classList.remove('has-image');
      return;
    }
    const artwork = artworkFor(release.artwork, 400);
    const probe = new Image();
    probe.onload = () => {
      if (token !== heroToken) return;
      heroCover.style.backgroundImage = `url("${artwork}")`;
      heroCover.classList.add('has-image');
    };
    probe.onerror = () => {
      if (token !== heroToken) return;
      heroCover.style.backgroundImage = '';
      heroCover.classList.remove('has-image');
    };
    probe.src = artwork;
  }

  function trackPanelContent(release) {
    const tracks = releaseTracks(release);
    if (!tracks.length) {
      const spotifyAlbumId = typeof catalog.spotifyAlbumIdForTitle === 'function' ? catalog.spotifyAlbumIdForTitle(release.title) : '';
      const albumEmbed = catalog.spotifyAlbumEmbedUrl ? catalog.spotifyAlbumEmbedUrl(spotifyAlbumId) : '';
      const spotifyButton = albumEmbed
        ? `<button type="button" class="empty-action is-primary" data-album-embed="${esc(albumEmbed)}" data-album-href="https://open.spotify.com/album/${esc(spotifyAlbumId)}" data-album-title="${esc(catalog.displayTitle(release.title))}">Слушать альбом в Spotify <span aria-hidden="true">↗</span></button>`
        : '';
      const appleLink = `<a class="empty-action" href="${esc(release.url)}" target="_blank" rel="noopener noreferrer">Открыть в Apple Music <span aria-hidden="true">↗</span><span class="sr-only"> (откроется в новой вкладке)</span></a>`;
      return `<div class="track-panel-head"><p class="track-panel-title">Треков пока нет</p></div>
        <div class="empty-actions">${spotifyButton}${appleLink}</div>`;
    }
    const rows = tracks.map((track, index) => {
      const available = isPlayable(track);
      const liked = isTrackFavorite(release, track);
      const num = String(track.trackNumber || index + 1).padStart(2, '0');
      return `<li class="track-item"><button type="button" class="track-row${available ? '' : ' is-unavailable'}" data-track-index="${index}" aria-current="false" ${available ? '' : 'disabled'}>
        <span class="track-num">${num}</span>
        <span class="track-name">${esc(track.title)}</span>
        <span class="track-eq" aria-hidden="true"><i></i><i></i><i></i></span>
        ${available ? '' : '<span class="sr-only">Трек недоступен</span>'}
      </button><button type="button" class="track-heart${liked ? ' is-saved' : ''}" data-track-favorite="${index}" aria-pressed="${liked}" aria-label="${liked ? 'Убрать трек из избранного' : 'Добавить трек в избранное'}" title="${liked ? 'Убрать трек из избранного' : 'В избранное'}">${HEART_SVG}</button></li>`;
    }).join('');
    return `<div class="track-panel-head">
        <p class="track-panel-title">Треки · ${tracks.length}</p>
        <p class="track-panel-note">Нажмите на трек — играет полная версия</p>
      </div>
      <ol class="track-list">${rows}</ol>`;
  }

  function releaseCard(release, index) {
    const title = catalog.displayTitle(release.title);
    const kind = catalog.releaseKind(release.title);
    const tracks = releaseTracks(release);
    const isSaved = favorites.includes(release.url);
    const isOpen = openReleaseUrl === release.url;
    const isCurrent = Boolean(player.release && player.release.url === release.url);
    const artwork = release.artwork
      ? `<img src="${esc(artworkFor(release.artwork, 600))}" srcset="${esc(artworkFor(release.artwork, 300))} 300w, ${esc(artworkFor(release.artwork, 600))} 600w, ${esc(artworkFor(release.artwork, 900))} 900w" sizes="(max-width: 680px) 45vw, (max-width: 1120px) 22vw, 220px" alt="" width="600" height="600" loading="lazy" decoding="async">`
      : '';
    const panelId = `release-panel-${index}`;
    const canPlay = playableIndexes(release).length > 0;
    const isPlaying = isCurrent && player.playing;
    const favoriteLabel = isSaved ? `Убрать «${title}» из избранного` : `Добавить «${title}» в избранное`;
    const coverLabel = canPlay
      ? (isPlaying ? 'Пауза' : isCurrent && player.started ? `Продолжить релиз «${title}»` : `Слушать релиз «${title}»`)
      : `${isOpen ? 'Скрыть' : 'Открыть'} треки релиза «${title}»`;
    const coverAction = canPlay
      ? `data-play-release="${esc(release.url)}" aria-label="${esc(coverLabel)}"`
      : `data-toggle-release aria-expanded="${isOpen}" aria-controls="${panelId}" aria-label="${esc(coverLabel)}"`;
    const toggleLabel = isOpen ? 'Свернуть' : (tracks.length ? `Треки · ${tracks.length}` : 'Треков пока нет');
    const year = yearLabel(release.date);
    const fullCount = tracks.filter((track) => hasFull(track)).length;
    const coverageText = !tracks.length ? '' : fullCount === tracks.length ? 'Полные версии' : fullCount > 0 ? `Полные: ${fullCount}/${tracks.length}` : 'Превью 30 сек';
    const coverageMarkup = coverageText ? `<span class="coverage-badge${fullCount ? ' is-full' : ''}">${esc(coverageText)}</span>` : '';
    const dateMarkup = release.date && year
      ? `<time datetime="${esc(release.date)}" title="${esc(dateLabel(release.date))}" aria-label="${esc(dateLabel(release.date))}">${year}</time>`
      : '<span>Дата не указана</span>';

    return `<article class="release-card${isOpen ? ' is-open' : ''}${isCurrent ? ' is-current-release' : ''}" data-release-url="${esc(release.url)}">
      <div class="release-main">
      <button type="button" class="cover-button${artwork ? ' has-image' : ''}${canPlay ? '' : ' is-list-only'}" ${coverAction}>
        ${artwork}
        <span class="cover-fallback" aria-hidden="true"><span>JW</span></span>
        <span class="cover-play" data-state="${isPlaying ? 'pause' : 'play'}" aria-hidden="true">${isPlaying ? PAUSE_SVG : PLAY_SVG}</span>
      </button>
      <div class="release-meta">
        <button type="button" class="release-title-button" data-toggle-release aria-expanded="${isOpen}" aria-controls="${panelId}" title="Открыть треки релиза">${esc(title)}</button>
        <button type="button" class="favorite-button${isSaved ? ' is-saved' : ''}" data-favorite="${esc(release.url)}" aria-pressed="${isSaved}" aria-label="${esc(favoriteLabel)}" title="${isSaved ? 'Убрать из избранного' : 'В избранное'}">${HEART_SVG}</button>
        <p class="release-sub"><span>${esc(kindLabel(kind))}</span><span class="dot" aria-hidden="true"></span>${dateMarkup}${coverageMarkup}</p>
        <button type="button" class="track-toggle" data-toggle-release aria-expanded="${isOpen}" aria-controls="${panelId}">${esc(toggleLabel)}</button>
      </div>
      </div>
      <div class="track-panel" id="${panelId}"${isOpen ? '' : ' hidden'}>${isOpen ? trackPanelContent(release) : ''}</div>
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
    list.innerHTML = Array.from({ length: 8 }, () => '<div class="skeleton-card" aria-hidden="true"><div class="sk-cover"></div><div class="sk-line"></div><div class="sk-line is-short"></div></div>').join('');
  }
  function renderLoadError() {
    renderedReleases = [];
    countLine.textContent = '';
    showMore.hidden = true;
    list.innerHTML = `<div class="empty-state"><p>Не удалось загрузить каталог. Проверьте соединение и попробуйте ещё раз — или откройте релизы в Apple Music.</p><div class="empty-actions"><button type="button" class="empty-action is-primary" data-retry-catalog>Повторить</button><a class="empty-action" href="${APPLE_ARTIST}" target="_blank" rel="noopener noreferrer">Apple Music <span aria-hidden="true">↗</span></a></div></div>`;
  }

  function searchableText(release) {
    return `${catalog.displayTitle(release.title)} ${release.artist} ${releaseTracks(release).map((track) => track.title).join(' ')}`.toLocaleLowerCase('ru');
  }
  function matchesFilter(release) {
    if (selectedFilter === 'favorite') return favorites.includes(release.url);
    if (selectedFilter === 'liked') return releaseTracks(release).some((track) => isTrackFavorite(release, track));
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

  function releaseByUrl(url) {
    return releases.find((release) => release.url === url) || null;
  }

  function syncLikedButton() {
    if (!playLiked) return;
    playLiked.hidden = !releases.some((release) => releaseTracks(release).some((track) => isTrackFavorite(release, track) && isPlayable(track)));
  }

  function playLikedTracks() {
    const pool = releases.flatMap((release) => playableIndexes(release).map((index) => ({ release, index })))
      .filter((item) => isTrackFavorite(item.release, releaseTracks(item.release)[item.index]));
    if (!pool.length) return;
    playbackMode = 'liked';
    const pick = pool[Math.floor(Math.random() * pool.length)];
    playTrackFromRelease(pick.release, pick.index);
    announce('Микс из любимых треков');
  }

  function syncTrackState() {
    list.querySelectorAll('.release-card').forEach((card) => {
      card.classList.toggle('is-current-release', Boolean(player.release && card.dataset.releaseUrl === player.release.url));
    });
    syncCoverState();
    list.querySelectorAll('.track-row').forEach((row) => {
      const card = row.closest('.release-card');
      const index = Number(row.dataset.trackIndex);
      const isCurrent = Boolean(card && player.release && card.dataset.releaseUrl === player.release.url && index === player.trackIndex);
      row.classList.toggle('is-current', isCurrent);
      row.classList.toggle('is-playing', isCurrent && player.playing);
      row.setAttribute('aria-current', isCurrent ? 'true' : 'false');
    });
    queueList.querySelectorAll('[data-queue-index]').forEach((button) => {
      const index = Number(button.dataset.queueIndex);
      const isCurrent = Boolean(player.release && index === player.trackIndex);
      button.classList.toggle('is-current', isCurrent);
      button.setAttribute('aria-current', isCurrent ? 'true' : 'false');
    });
  }

  function syncCoverState() {
    list.querySelectorAll('.cover-button[data-play-release]').forEach((button) => {
      const release = releaseByUrl(button.dataset.playRelease);
      if (!release) return;
      const title = catalog.displayTitle(release.title);
      const isCurrent = Boolean(player.release && player.release.url === release.url);
      const isPlaying = isCurrent && player.playing;
      button.setAttribute('aria-label', isPlaying ? 'Пауза' : isCurrent && player.started ? `Продолжить релиз «${title}»` : `Слушать релиз «${title}»`);
      const icon = button.querySelector('.cover-play');
      const state = isPlaying ? 'pause' : 'play';
      if (icon && icon.dataset.state !== state) {
        icon.dataset.state = state;
        icon.innerHTML = isPlaying ? PAUSE_SVG : PLAY_SVG;
      }
    });
  }

  function render() {
    const term = searchInput.value.trim().toLocaleLowerCase('ru');
    let filtered = releases.filter((release) => matchesFilter(release) && (!term || searchableText(release).includes(term)));
    if (term) {
      filtered = filtered.map((release, index) => ({ release, index }))
        .sort((a, b) => searchScore(a.release, term) - searchScore(b.release, term) || a.index - b.index)
        .map((item) => item.release);
    } else if (sortMode === 'old') {
      filtered = filtered.slice().reverse();
    } else if (sortMode === 'az') {
      filtered = filtered.slice().sort((a, b) => catalog.displayTitle(a.title).localeCompare(catalog.displayTitle(b.title), 'ru'));
    }
    syncLikedButton();
    if (openReleaseUrl && !filtered.some((release) => release.url === openReleaseUrl)) {
      if (fullSheet && fullSheet.trigger && !fullSheet.trigger.isConnected) closeFullSheet({ restoreFocus: false });
      openReleaseUrl = null;
    }
    const visible = showAll ? filtered : filtered.slice(0, PAGE_SIZE);
    renderedReleases = visible;
    countLine.textContent = catalog.formatReleaseCount(filtered.length);
    showMore.hidden = filtered.length <= PAGE_SIZE;
    showMore.textContent = showAll ? 'Свернуть список' : `Показать все релизы (${filtered.length})`;
    list.innerHTML = visible.length ? visible.map(releaseCard).join('') : emptyStateMarkup(term);
    list.setAttribute('aria-busy', 'false');
    syncTrackState();
  }

  function syncFilterButtons() {
    filterButtons.forEach((button) => {
      const active = button.dataset.filter === selectedFilter;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  /* ---------- Own preview player ---------- */

  function updateMediaMetadata(track, release) {
    if (!('mediaSession' in navigator) || typeof window.MediaMetadata !== 'function') return;
    try {
      if (!track || !release) {
        navigator.mediaSession.metadata = null;
        return;
      }
      const artwork = release.artwork
        ? [{ src: artworkFor(release.artwork, 512), sizes: '512x512', type: 'image/jpeg' }]
        : [];
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: track.title,
        artist: track.artist || release.artist || 'Julia Wolf',
        album: catalog.displayTitle(release.title),
        artwork,
      });
    } catch { /* Media Session metadata is optional. */ }
  }
  function updateMediaPlaybackState() {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.playbackState = player.playing ? 'playing' : 'paused';
    } catch { /* Optional. */ }
  }
  function initMediaSession() {
    if (!('mediaSession' in navigator)) return;
    const handlers = {
      play: () => playAudio(),
      pause: () => pausePreview(),
      previoustrack: () => stepTrack(-1),
      nexttrack: () => stepTrack(1),
      seekbackward: (details) => seekTo(currentPlaybackSeconds() - (Number(details && details.seekOffset) || 10)),
      seekforward: (details) => seekTo(currentPlaybackSeconds() + (Number(details && details.seekOffset) || 10)),
      seekto: (details) => { if (details && Number.isFinite(details.seekTime)) seekTo(details.seekTime); },
      stop: () => pausePreview(),
    };
    for (const [action, handler] of Object.entries(handlers)) {
      try { navigator.mediaSession.setActionHandler(action, handler); } catch { /* Unsupported action. */ }
    }
  }

  function renderDockCover(release) {
    const key = release ? `${release.url}|${release.artwork || ''}` : '';
    if (key === lastDockCoverKey) return;
    lastDockCoverKey = key;
    if (!release) {
      dockCover.classList.remove('has-image');
      dockCover.innerHTML = '<span aria-hidden="true">JW</span>';
      return;
    }
    dockCover.setAttribute('aria-label', `Обложка: ${catalog.displayTitle(release.title)}`);
    if (!release.artwork) {
      dockCover.classList.remove('has-image');
      dockCover.innerHTML = '<span aria-hidden="true">JW</span>';
      return;
    }
    dockCover.classList.add('has-image');
    dockCover.innerHTML = `<img src="${esc(artworkFor(release.artwork, 200))}" alt="" width="200" height="200" decoding="async">`;
    const image = dockCover.querySelector('img');
    if (image) {
      image.addEventListener('error', () => {
        if (lastDockCoverKey !== key) return;
        dockCover.classList.remove('has-image');
        dockCover.innerHTML = '<span aria-hidden="true">JW</span>';
      });
    }
  }

  function renderFullButton() {
    const track = currentTrack();
    const release = player.release;
    const source = track && release ? fullSourceFor(track, release) : null;
    currentFullSource = source;
    fullButton.hidden = !source;
    if (!source) {
      fullButton.classList.remove('is-spotify');
      fullButton.setAttribute('aria-expanded', 'false');
      fullButton.removeAttribute('aria-label');
      fullLabel.textContent = 'Полная версия';
      return;
    }
    fullLabel.textContent = source.label;
    fullButton.classList.toggle('is-spotify', source.service === 'spotify');
    fullButton.setAttribute('aria-expanded', String(Boolean(fullSheet && fullSheet.trigger === fullButton)));
    fullButton.setAttribute('aria-label', `${source.label}: полная версия трека «${track.title}»`);
  }

  function syncQueueButton() {
    queueButton.setAttribute('aria-expanded', String(queueOpen));
    queueButton.setAttribute('aria-pressed', String(queueOpen));
  }

  function syncSoundButton() {
    if (!soundButton) return;
    soundButton.setAttribute('aria-expanded', String(soundOpen));
    soundButton.setAttribute('aria-pressed', String(soundOpen));
    soundButton.classList.toggle('is-on', audioSound !== 'original');
  }

  function syncSoundControls() {
    if (soundSheet) {
      soundSheet.querySelectorAll('[data-sound]').forEach((button) => {
        const active = button.dataset.sound === audioSound;
        button.setAttribute('aria-pressed', String(active));
        button.classList.toggle('is-active', active);
      });
    }
    syncSoundButton();
  }

  function syncDock() {
    const track = currentTrack();
    const release = player.release;
    syncYandexEngine();
    if (!release) {
      dock.hidden = true;
      return;
    }
    dock.hidden = false;
    const playable = isPlayable(track);
    const key = trackKey();
    const full = hasFull(track);
    const soundcloud = hasSoundcloud(track);
    const yandex = hasYandex(track);
    const loaded = playable && (soundcloud
      ? Boolean(scEngine.frame && scEngine.sourceId === scTrackId(track))
      : yandex ? Boolean(yandexEngine.iframe) : loadedKey === key);
    let state = 'paused';
    if (player.error) state = 'error';
    else if (player.loading) state = 'loading';
    else if (player.playing) state = 'playing';
    dock.dataset.state = state;
    playToggle.dataset.state = state;

    renderDockCover(release);
    dockTrack.textContent = track ? track.title : 'Трек не выбран';
    const releaseLine = catalog.displayTitle(release.title);
    dockRelease.textContent = player.error || (full ? `${releaseLine} · полная версия` : releaseLine);
    document.title = track ? `${track.title} — Julia Wolf` : 'Julia Wolf — музыка и релизы';
    if (trackFavButton) {
      const liked = isTrackFavorite(release, track);
      trackFavButton.disabled = !track;
      trackFavButton.classList.toggle('is-active', liked);
      trackFavButton.setAttribute('aria-pressed', String(liked));
      trackFavButton.setAttribute('aria-label', liked ? 'Убрать трек из избранного' : 'Добавить трек в избранное');
      trackFavButton.title = liked ? 'Убрать трек из избранного' : 'В избранное';
    }
    if (shuffleButton) {
      shuffleButton.classList.toggle('is-active', playbackMode === 'shuffle');
      shuffleButton.setAttribute('aria-pressed', String(playbackMode === 'shuffle'));
      shuffleButton.setAttribute('aria-label', playbackMode === 'shuffle' ? 'Перемешивание включено' : 'Перемешать весь каталог');
    }
    if (repeatButton) {
      repeatButton.dataset.mode = repeatMode;
      repeatButton.classList.toggle('is-active', repeatMode !== 'off');
      repeatButton.setAttribute('aria-label', repeatMode === 'one' ? 'Повтор одного трека' : repeatMode === 'all' ? 'Повтор всего каталога' : 'Повтор выключен');
      repeatButton.title = repeatMode === 'one' ? 'Повтор трека' : repeatMode === 'all' ? 'Повтор всего' : 'Повтор';
      repeatButton.textContent = repeatMode === 'one' ? 'Повтор 1' : 'Повтор';
    }

    const playableCount = playableIndexes(release).length;
    const canStep = playbackMode !== 'release' ? globalPool().length > 1 : playableCount > 1;
    prevButton.disabled = !canStep;
    nextButton.disabled = !canStep;
    playToggle.disabled = !playable;
    playToggle.setAttribute('aria-pressed', String(player.playing));
    playToggle.setAttribute('aria-label', !playable
      ? 'Трек недоступен'
      : state === 'loading'
        ? (full ? 'Загрузка полной версии' : 'Загрузка превью')
        : state === 'playing'
          ? 'Пауза'
          : state === 'error'
            ? (full ? 'Повторить полную версию' : 'Повторить превью')
            : (full ? 'Воспроизвести полную версию' : 'Воспроизвести превью'));
    queueButton.disabled = releaseTracks(release).length === 0;
    seekRange.disabled = !playable || !loaded;

    const nextIndex = adjacentPlayable(1, true);
    const prevIndex = adjacentPlayable(-1, true);
    prevButton.setAttribute('aria-label', prevButton.disabled ? 'Предыдущий трек' : `Предыдущий трек: ${releaseTracks(release)[prevIndex]?.title || ''}`);
    nextButton.setAttribute('aria-label', nextButton.disabled ? 'Следующий трек' : `Следующий трек: ${releaseTracks(release)[nextIndex]?.title || ''}`);

    renderFullButton();
    syncQueueButton();
    syncSoundButton();
    updateProgress();
    updateMediaPlaybackState();
    syncTrackState();
  }

  function updateProgress() {
    const track = currentTrack();
    const yandex = hasYandex(track);
    const soundcloud = hasSoundcloud(track);
    const available = Boolean(track && (hasFull(track) || hasPreview(track)));
    const scLoaded = soundcloud && Boolean(scEngine.frame && scEngine.sourceId === scTrackId(track));
    const loaded = available && (soundcloud ? scLoaded : yandex ? Boolean(yandexEngine.iframe) : loadedKey === trackKey());
    const metaDuration = !yandex && !soundcloud && Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
    const duration = soundcloud
      ? (scLoaded && scEngine.duration > 0 ? scEngine.duration : 0)
      : loaded && metaDuration ? metaDuration : (player.duration > 0 ? player.duration : 30);
    const rawCurrent = yandex ? 0 : soundcloud ? (scLoaded ? scEngine.position : 0) : (loaded ? audio.currentTime || 0 : player.currentTime || 0);
    const current = available ? Math.min(Math.max(rawCurrent, 0), duration || 0) : 0;

    currentTimeEl.textContent = formatTime(current);
    totalTimeEl.textContent = formatTime(duration || 0);
    seekRange.max = String(duration);
    seekRange.value = String(current);
    seekRange.style.setProperty('--fill', `${duration > 0 ? Math.min(100, (current / duration) * 100) : 0}%`);
    seekRange.setAttribute('aria-valuetext', `${formatTime(current)} из ${formatTime(duration)}`);

    const volume = Number.isFinite(audio.volume) ? audio.volume : 0.8;
    volumeRange.value = String(volume);
    volumeRange.style.setProperty('--fill', `${Math.round(volume * 100)}%`);
  }

  /* ---------- Sound enhancement (Web Audio) ---------- */

  const SOUND_PRESETS = {
    original: { low: 0, body: 0, presence: 0, air: 0, preamp: 1, threshold: 0, ratio: 1 },
    studio: { low: 2.2, body: -0.6, presence: 1.4, air: 2, preamp: 0.97, threshold: -14, ratio: 2 },
    warm: { low: 3.2, body: 0.8, presence: -0.8, air: -1.8, preamp: 0.96, threshold: -10, ratio: 1.8 },
    bass: { low: 6, body: 1.6, presence: 0, air: 0.8, preamp: 0.93, threshold: -12, ratio: 2.5 },
    vocal: { low: -1.5, body: -1.2, presence: 2.8, air: 1.2, preamp: 0.96, threshold: -16, ratio: 2.2 },
  };
  const SOUND_LABELS = { original: 'Оригинал', studio: 'Студия', warm: 'Тёплый', bass: 'Бас', vocal: 'Вокал' };
  const dsp = { ctx: null, source: null, preamp: null, low: null, body: null, presence: null, air: null, comp: null };
  const dspCors = new Map();

  function applyDspParams() {
    if (!dsp.ctx || !dsp.source) return;
    const preset = SOUND_PRESETS[audioSound] || SOUND_PRESETS.studio;
    const now = dsp.ctx.currentTime;
    const set = (param, value) => {
      try { param.setTargetAtTime(value, now, 0.02); } catch { param.value = value; }
    };
    set(dsp.preamp.gain, preset.preamp);
    set(dsp.low.gain, preset.low);
    set(dsp.body.gain, preset.body);
    set(dsp.presence.gain, preset.presence);
    set(dsp.air.gain, preset.air);
    set(dsp.comp.threshold, preset.threshold);
    set(dsp.comp.ratio, preset.ratio);
  }

  function ensureDspGraph() {
    if (dsp.source) {
      if (dsp.ctx && dsp.ctx.state === 'suspended') { try { dsp.ctx.resume(); } catch { /* Ignore resume errors. */ } }
      applyDspParams();
      return true;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    try {
      const ctx = new Ctx();
      const source = ctx.createMediaElementSource(audio);
      const preamp = ctx.createGain();
      const low = ctx.createBiquadFilter();
      low.type = 'lowshelf'; low.frequency.value = 115;
      const body = ctx.createBiquadFilter();
      body.type = 'peaking'; body.frequency.value = 320; body.Q.value = 0.9;
      const presence = ctx.createBiquadFilter();
      presence.type = 'peaking'; presence.frequency.value = 3200; presence.Q.value = 0.9;
      const air = ctx.createBiquadFilter();
      air.type = 'highshelf'; air.frequency.value = 10500;
      const comp = ctx.createDynamicsCompressor();
      comp.knee.value = 24; comp.attack.value = 0.004; comp.release.value = 0.25;
      source.connect(preamp);
      preamp.connect(low);
      low.connect(body);
      body.connect(presence);
      presence.connect(air);
      air.connect(comp);
      comp.connect(ctx.destination);
      dsp.ctx = ctx; dsp.source = source; dsp.preamp = preamp; dsp.low = low;
      dsp.body = body; dsp.presence = presence; dsp.air = air; dsp.comp = comp;
      if (ctx.state === 'suspended') { try { ctx.resume(); } catch { /* Ignore resume errors. */ } }
      applyDspParams();
      return true;
    } catch {
      return false;
    }
  }

  function dspCorsKey(url) {
    const value = String(url || '');
    if (value.includes('/latest_version')) return 'stream';
    try { return `origin:${new URL(value, window.location.href).origin}`; } catch { return 'origin:local'; }
  }

  function dspCorsStatus(url) {
    const value = dspCors.get(dspCorsKey(url));
    return value === true || value === false ? value : null;
  }

  function probeDspCors(url) {
    const key = dspCorsKey(url);
    const known = dspCors.get(key);
    if (known === true || known === false) return Promise.resolve(known);
    if (known && typeof known.then === 'function') return known;
    const request = new Promise((resolve) => {
      let done = false;
      const finish = (ok) => {
        if (done) return;
        done = true;
        dspCors.set(key, ok);
        resolve(ok);
      };
      const controller = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = setTimeout(() => {
        if (controller) { try { controller.abort(); } catch { /* Ignore abort errors. */ } }
        finish(false);
      }, 3500);
      fetch(url, { mode: 'cors', headers: { Range: 'bytes=0-0' }, signal: controller ? controller.signal : undefined })
        .then((response) => {
          clearTimeout(timer);
          const ok = Boolean(response && (response.ok || response.status === 206));
          try { if (response.body && response.body.cancel) response.body.cancel().catch(() => {}); } catch { /* Ignore cancel errors. */ }
          finish(ok);
        })
        .catch(() => { clearTimeout(timer); finish(false); });
    });
    dspCors.set(key, request);
    return request;
  }

  function scheduleDspUpgrade(url) {
    if (audioSound === 'original' || dsp.source) return;
    const key = loadedKey;
    probeDspCors(url).then((ok) => {
      if (!ok || audioSound === 'original' || dsp.source) return;
      const track = currentTrack();
      if (!track || hasSoundcloud(track) || hasYandex(track)) return;
      if (!key || loadedKey !== key || key !== trackKey() || !audio.src) return;
      if (audio.error) return;
      const wasPlaying = player.playing || (!audio.paused && !audio.ended);
      const position = Number.isFinite(audio.currentTime) && audio.currentTime > 0 ? audio.currentTime : player.currentTime || 0;
      if (!ensureDspGraph()) return;
      audio.pause();
      audio.crossOrigin = 'anonymous';
      audio.src = url;
      audio.load();
      if (position > 0) {
        player.currentTime = position;
        pendingSeek = position;
      }
      if (wasPlaying) {
        player.playing = true;
        player.loading = true;
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') playPromise.catch(() => {});
      }
      syncDock();
      updateProgress();
    });
  }

  function armNativeSource(url) {
    const wantDsp = audioSound !== 'original';
    const status = dspCorsStatus(url);
    const bind = dsp.source ? true : Boolean(wantDsp && status === true && ensureDspGraph());
    if (bind) audio.crossOrigin = 'anonymous';
    else audio.removeAttribute('crossorigin');
    audio.src = url;
    audio.load();
    if (wantDsp && !dsp.source && status === null) scheduleDspUpgrade(url);
  }

  function applySoundChange(next) {
    if (!SOUND_PRESETS[next]) return;
    audioSound = next;
    if (storage && typeof storage.saveSound === 'function') storage.saveSound(localStorage, audioSound);
    syncSoundControls();
    const label = SOUND_LABELS[audioSound] || audioSound;
    const track = currentTrack();
    const nativeActive = Boolean(track && player.release && loadedKey === trackKey() && !hasSoundcloud(track) && !hasYandex(track));
    if (!nativeActive) {
      announce(`Звук: ${label}`);
      return;
    }
    if (dsp.source) {
      if (dsp.ctx && dsp.ctx.state === 'suspended') { try { dsp.ctx.resume(); } catch { /* Ignore resume errors. */ } }
      applyDspParams();
      announce(`Звук: ${label}`);
      return;
    }
    if (audioSound === 'original') {
      announce(`Звук: ${label}`);
      return;
    }
    const url = audio.src;
    if (!url) {
      announce(`Звук: ${label}`);
      return;
    }
    const status = dspCorsStatus(url);
    if (status === false) {
      announce(`Звук: ${label} · недоступно для источника`);
      return;
    }
    if (status === null) {
      scheduleDspUpgrade(url);
      announce(`Звук: ${label}`);
      return;
    }
    const wasPlaying = player.playing || (!audio.paused && !audio.ended);
    const position = Number.isFinite(audio.currentTime) && audio.currentTime > 0 ? audio.currentTime : player.currentTime || 0;
    if (!ensureDspGraph()) {
      announce(`Звук: ${label}`);
      return;
    }
    audio.pause();
    audio.crossOrigin = 'anonymous';
    audio.src = url;
    audio.load();
    if (position > 0) {
      player.currentTime = position;
      pendingSeek = position;
    }
    if (wasPlaying) {
      player.playing = true;
      player.loading = true;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') playPromise.catch(() => {});
    }
    syncDock();
    updateProgress();
    announce(`Звук: ${label}`);
  }

  function loadTrack() {
    audio.pause();
    resetYtEngine();
    const track = currentTrack();
    const key = trackKey();
    loadedKey = '';
    player.currentTime = 0;
    player.duration = 30;
    player.playing = false;
    player.started = false;
    player.loading = false;
    player.error = '';
    const urls = track && !hasSoundcloud(track) && hasYt(track) ? ytUrls(track) : [];
    if (urls.length) {
      loadedKey = key;
      ytEngine.videoId = ytTrackId(track);
      ytEngine.urlIndex = 0;
      armNativeSource(urls[0]);
      armYtTimeout();
    } else if (track && hasPreview(track)) {
      loadedKey = key;
      armNativeSource(track.previewUrl);
    } else {
      loadedKey = '';
      audio.removeAttribute('src');
      audio.load();
    }
    updateMediaMetadata(track, player.release);
    syncDock();
  }

  function syncYandexEngine() {
    const track = currentTrack();
    const yandex = hasYandex(track);
    const current = Boolean(player.release && track);
    if (!yandex) {
      if (yandexEngine.iframe && (yandexEngine.pendingPause || yandexEngine.status !== 'PLAYING')) {
        if (yandexEngine.pendingPause || yandexEngine.status === 'LOADING') yandexPost({ source: 'EXTERNAL_PLAYER', type: 'PAUSE' });
      }
      return;
    }
    if (!current || !player.playing) return;
    const trackId = yandexTrackId(track);
    if (!yandexEngine.iframe || yandexEngine.sourceId !== trackId || (yandexEngine.ready && yandexEngine.status === 'IDLE')) {
      startYandexTrack(trackId);
    } else if (yandexEngine.pendingPause || yandexEngine.status === 'PAUSED') {
      resumeYandexEngine();
    }
  }

  /* ---------- SoundCloud full-track engine ---------- */

  function loadScApi() {
    if (window.SC && window.SC.Widget) return Promise.resolve(window.SC);
    if (scEngine.apiPromise) return scEngine.apiPromise;
    scEngine.apiPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://w.soundcloud.com/player/api.js';
      script.async = true;
      script.onload = () => {
        if (window.SC && window.SC.Widget) resolve(window.SC);
        else reject(new Error('SoundCloud API unavailable'));
      };
      script.onerror = () => reject(new Error('SoundCloud API failed'));
      document.head.appendChild(script);
    }).catch((error) => {
      scEngine.apiPromise = null;
      throw error;
    });
    return scEngine.apiPromise;
  }

  function scFail(message) {
    clearTimeout(scEngine.failureTimer);
    const active = currentTrack();
    if (!active || !hasSoundcloud(active) || scEngine.sourceId !== scTrackId(active)) return;
    const failedId = scTrackId(active);
    if (hasYt(active) && !scEngine.failedIds.includes(failedId)) {
      scEngine.failedIds.push(failedId);
      stopScEngine();
      player.error = '';
      loadTrack();
      player.loading = true;
      player.playing = true;
      syncDock();
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') playPromise.catch(() => {});
      announce('Играет полная версия');
      return;
    }
    player.playing = false;
    player.loading = false;
    player.error = message || 'Полная версия не запустилась. Проверьте связь с SoundCloud.';
    syncDock();
    announce(player.error);
  }

  function armScFailure(trackId) {
    clearTimeout(scEngine.failureTimer);
    scEngine.failureTimer = setTimeout(() => {
      if (scEngine.sourceId !== trackId || scEngine.status === 'PLAYING') return;
      scFail();
    }, 10000);
  }

  function stopScEngine() {
    clearTimeout(scEngine.failureTimer);
    if (scEngine.frame) {
      if (scEngine.widget) {
        try { scEngine.widget.pause(); } catch { /* Ignore widget pause errors. */ }
      }
      if (scEngine.frame.parentNode) scEngine.frame.remove();
    }
    scEngine.frame = null;
    scEngine.widget = null;
    scEngine.sourceId = '';
    scEngine.status = 'IDLE';
    scEngine.position = 0;
    scEngine.duration = 0;
    scEngine.pendingPause = false;
  }

  function resetScEngine() {
    stopScEngine();
    setTimeout(() => { syncDock(); }, 0);
  }

  function refreshScDuration(widget) {
    if (typeof widget.getDuration !== 'function') return;
    widget.getDuration((ms) => {
      if (scEngine.widget !== widget) return;
      const seconds = Number(ms) / 1000;
      if (Number.isFinite(seconds) && seconds > 0) {
        scEngine.duration = seconds;
        updateProgress();
      }
    });
  }

  function bindScWidget(widget, trackId) {
    const SC = window.SC;
    if (!SC || !SC.Widget || !SC.Widget.Events) return;
    const events = SC.Widget.Events;
    const isCurrent = () => scEngine.widget === widget && scEngine.sourceId === trackId;
    widget.bind(events.READY, () => {
      if (!isCurrent()) return;
      refreshScDuration(widget);
      if (scEngine.pendingPause && !player.playing) widget.pause();
    });
    widget.bind(events.PLAY, () => {
      if (!isCurrent()) return;
      scEngine.status = 'PLAYING';
      clearTimeout(scEngine.failureTimer);
      refreshScDuration(widget);
      if (!player.playing || scEngine.pendingPause) {
        scEngine.pendingPause = true;
        widget.pause();
        return;
      }
      player.loading = false;
      player.playing = true;
      player.started = true;
      player.error = '';
      syncDock();
    });
    widget.bind(events.RESUME, () => {
      if (!isCurrent()) return;
      scEngine.status = 'PLAYING';
      clearTimeout(scEngine.failureTimer);
      if (!player.playing || scEngine.pendingPause) {
        scEngine.pendingPause = true;
        widget.pause();
        return;
      }
      player.loading = false;
      player.playing = true;
      player.started = true;
      player.error = '';
      syncDock();
    });
    widget.bind(events.PAUSE, () => {
      if (!isCurrent()) return;
      scEngine.status = 'PAUSED';
      if (!player.playing) scEngine.pendingPause = false;
      syncDock();
    });
    widget.bind(events.PLAY_PROGRESS, (payload) => {
      if (!isCurrent()) return;
      const ms = Number(payload && payload.currentPosition);
      if (!Number.isFinite(ms)) return;
      scEngine.position = ms / 1000;
      const active = currentTrack();
      if (active && hasSoundcloud(active) && scTrackId(active) === trackId) updateProgress();
    });
    widget.bind(events.SEEK, () => {
      if (!isCurrent()) return;
      updateProgress();
    });
    widget.bind(events.FINISH, () => {
      if (!isCurrent()) return;
      scEngine.status = 'FINISHED';
      scEngine.position = scEngine.duration || 0;
      if (player.playing) handleEnded();
      else syncDock();
    });
    widget.bind(events.ERROR, () => {
      if (!isCurrent()) return;
      scEngine.status = 'ERROR';
      scFail('Полная версия не загрузилась. Попробуйте ещё раз.');
    });
  }

  function startScTrack(trackId) {
    const url = catalog && typeof catalog.soundcloudWidgetUrl === 'function' ? catalog.soundcloudWidgetUrl(trackId) : '';
    if (!url) { scFail(); return; }
    clearTimeout(scEngine.failureTimer);
    loadScApi().then((SC) => {
      const active = currentTrack();
      if (!active || scTrackId(active) !== trackId || !player.playing) return;
      stopScEngine();
      const frame = document.createElement('iframe');
      frame.title = 'SoundCloud: полные версии';
      frame.setAttribute('aria-hidden', 'true');
      frame.tabIndex = -1;
      frame.width = '320';
      frame.height = '220';
      frame.allow = 'autoplay';
      frame.className = 'sc-engine';
      frame.src = url;
      document.body.appendChild(frame);
      scEngine.frame = frame;
      scEngine.sourceId = trackId;
      scEngine.status = 'LOADING';
      scEngine.position = 0;
      scEngine.duration = 0;
      scEngine.pendingPause = false;
      const widget = SC.Widget(frame);
      scEngine.widget = widget;
      bindScWidget(widget, trackId);
      armScFailure(trackId);
      syncDock();
    }).catch(() => scFail());
  }

  /* ---------- Full-track audio stream in the native audio element ---------- */

  function clearYtTimeout() {
    clearTimeout(ytEngine.timer);
    ytEngine.timer = 0;
  }

  function resetYtEngine() {
    clearYtTimeout();
    ytEngine.videoId = '';
    ytEngine.urlIndex = 0;
  }

  function ytTrackActive(track) {
    return Boolean(player.release && track && loadedKey === trackKey() && !hasSoundcloud(track) && hasYt(track));
  }

  function armYtTimeout() {
    clearYtTimeout();
    if (!player.playing && !player.loading) return;
    const key = trackKey();
    ytEngine.timer = setTimeout(() => {
      const active = currentTrack();
      if (!active || loadedKey !== key || !ytTrackActive(active)) return;
      if (!audio.paused && audio.readyState >= 2) return;
      ytFail();
    }, 12000);
  }

  function tryNextYtUrl() {
    const track = currentTrack();
    if (!track || !ytTrackActive(track)) return false;
    const urls = ytUrls(track);
    const nextIndex = ytEngine.urlIndex + 1;
    if (nextIndex >= urls.length) return false;
    ytEngine.urlIndex = nextIndex;
    player.error = '';
    player.loading = true;
    armNativeSource(urls[nextIndex]);
    armYtTimeout();
    if (player.playing) {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') playPromise.catch(() => {});
    }
    syncDock();
    return true;
  }

  function ytFail() {
    clearYtTimeout();
    const active = currentTrack();
    if (!active || !ytTrackActive(active)) return;
    if (tryNextYtUrl()) return;
    const id = ytTrackId(active);
    if (id) ytEngine.failedVideoId = id;
    player.playing = false;
    player.loading = false;
    player.error = '';
    loadTrack();
    if (isPlayable(currentTrack())) {
      playAudio();
      announce('Играет другая версия трека');
      return;
    }
    player.error = 'Полная версия не загрузилась. Попробуйте ещё раз.';
    syncDock();
    announce(player.error);
  }

  function applyQualityChange() {
    if (!qualitySelect) return;
    const next = catalog && typeof catalog.ytQualityKey === 'function' ? catalog.ytQualityKey(qualitySelect.value) : 'lossless';
    audioQuality = next;
    if (storage && typeof storage.saveQuality === 'function') storage.saveQuality(localStorage, audioQuality);
    const option = qualitySelect.options[qualitySelect.selectedIndex];
    const label = option ? option.textContent : '';
    const track = currentTrack();
    const streamActive = Boolean(track && player.release && !hasSoundcloud(track) && hasYt(track) && loadedKey === trackKey());
    if (!streamActive) {
      announce(`Качество: ${label}`);
      return;
    }
    const wasPlaying = player.playing || (!audio.paused && !audio.ended);
    const position = Number.isFinite(audio.currentTime) && audio.currentTime > 0 ? audio.currentTime : player.currentTime || 0;
    loadTrack();
    if (position > 0) {
      player.currentTime = position;
      pendingSeek = position;
    }
    if (wasPlaying) {
      player.playing = true;
      player.loading = true;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') playPromise.catch(() => {});
    }
    syncDock();
    updateProgress();
    announce(`Качество: ${label}`);
  }

  function playAudio() {
    const track = currentTrack();
    if (!isPlayable(track)) return;
    if (fullSheet) closeFullSheet({ restoreFocus: false });
    player.error = '';
    if (hasSoundcloud(track)) {
      if (!audio.paused) audio.pause();
      stopYandexEngine();
      loadedKey = '';
      player.loading = true;
      player.playing = true;
      const trackId = scTrackId(track);
      const currentSc = Boolean(scEngine.frame && scEngine.sourceId === trackId && scEngine.widget);
      if (currentSc) {
        scEngine.pendingPause = false;
        if (scEngine.status !== 'PLAYING') {
          scEngine.status = 'LOADING';
          scEngine.widget.play();
          armScFailure(trackId);
        }
      } else {
        startScTrack(trackId);
      }
      syncDock();
      return;
    }
    if (hasYandex(track)) {
      stopScEngine();
      if (!audio.paused) audio.pause();
      loadedKey = '';
      player.loading = true;
      player.playing = true;
      const trackId = yandexTrackId(track);
      if (yandexEngine.iframe && yandexEngine.sourceId === trackId && yandexEngine.status === 'PAUSED') resumeYandexEngine();
      else if (yandexEngine.iframe && yandexEngine.sourceId === trackId && !player.loading) yandexPost({ source: 'EXTERNAL_PLAYER', type: 'RESUME' });
      else startYandexTrack(trackId);
      syncDock();
      return;
    }
    stopYandexEngine();
    stopScEngine();
    const key = trackKey();
    if (player.error || loadedKey !== key) loadTrack();
    player.error = '';
    if (!audio.paused && !audio.ended) {
      player.playing = true;
      player.loading = false;
      syncDock();
      return;
    }
    player.loading = true;
    syncDock();
    const expected = audio.src;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((error) => {
        const active = currentTrack();
        if (!active || audio.src !== expected) return;
        if (error && error.name === 'AbortError') return;
        player.playing = false;
        player.loading = false;
        if (!audio.currentTime) player.started = false;
        player.error = error && error.name === 'NotAllowedError'
          ? 'Нажмите ▶ ещё раз, чтобы включить звук'
          : (hasFull(track) ? 'Не удалось включить трек' : 'Не удалось включить превью');
        syncDock();
        announce(player.error);
      });
    }
  }

  function pausePreview() {
    if (!audio.paused) audio.pause();
    clearYtTimeout();
    if (yandexEngine.iframe) pauseYandexEngine();
    if (scEngine.frame && scEngine.widget) {
      scEngine.pendingPause = true;
      if (scEngine.status === 'PLAYING') scEngine.status = 'PAUSED';
      scEngine.widget.pause();
    }
    player.playing = false;
    player.loading = false;
    persistPlayer(true);
    syncDock();
  }

  function playTrackFromRelease(release, index) {
    const track = releaseTracks(release)[index];
    if (!release || !isPlayable(track)) return false;
    closeFullSheet({ restoreFocus: false });
    closeQueue({ restoreFocus: false });
    const key = `${release.url}::${index}::${track.previewUrl}`;
    const wasSameRelease = Boolean(player.release && player.release.url === release.url && player.trackIndex === index);
    const sameTrack = wasSameRelease && (hasSoundcloud(track)
      ? Boolean(scEngine.frame && scEngine.sourceId === scTrackId(track))
      : hasYandex(track) ? Boolean(yandexEngine.iframe && yandexEngine.sourceId === yandexTrackId(track)) : loadedKey === key);
    player.release = release;
    player.trackIndex = index;
    syncUrl();
    if (!sameTrack || player.error || hasYandex(track)) {
      loadTrack();
      announce(`Трек: ${track.title}`);
    } else {
      player.error = '';
      syncDock();
    }
    playAudio();
    return true;
  }

  function playRelease(release) {
    if (!release || playableIndexes(release).length === 0) return;
    if (player.release && player.release.url === release.url) {
      const yandexActive = Boolean(yandexEngine.iframe && (yandexEngine.status === 'PLAYING' || yandexEngine.status === 'LOADING'));
      const scActive = Boolean(scEngine.frame && (scEngine.status === 'PLAYING' || scEngine.status === 'LOADING'));
      const active = player.playing || yandexActive || scActive || (!audio.paused && !audio.ended);
      if (active) { pausePreview(); return; }
      if (isPlayable(releaseTracks(release)[player.trackIndex])) { playAudio(); return; }
    }
    playTrackFromRelease(release, firstPlayable(release));
  }

  function nonzeroPlayableCount() {
    return playableIndexes(player.release).length;
  }

  function stepTrack(direction) {
    if (!player.release) return;
    if (playbackMode !== 'release' && releases.length) {
      const next = poolNeighbor(direction, true);
      if (next) {
        playTrackFromRelease(next.release, next.index);
        if (playbackMode === 'shuffle') announce(`Случайный трек: ${releaseTracks(next.release)[next.index]?.title || ''}`);
      }
      return;
    }
    if (nonzeroPlayableCount() < 2) return;
    const index = adjacentPlayable(direction, true);
    if (index < 0) return;
    playTrackFromRelease(player.release, index);
  }

  function globalPool() {
    const pool = [];
    releases.forEach((release) => {
      playableIndexes(release).forEach((index) => {
        if (playbackMode === 'liked' && !isTrackFavorite(release, releaseTracks(release)[index])) return;
        pool.push({ release, index });
      });
    });
    return pool.length || playbackMode !== 'liked' ? pool : [];
  }

  function poolNeighbor(direction, wrap) {
    const pool = globalPool();
    if (!pool.length) return null;
    const currentIndex = pool.findIndex((item) => player.release && item.release.url === player.release.url && item.index === player.trackIndex);
    if (playbackMode === 'shuffle') {
      if (pool.length === 1) return pool[0];
      const others = pool.filter((item, index) => index !== currentIndex);
      return others[Math.floor(Math.random() * others.length)];
    }
    if (currentIndex < 0) return pool[0];
    let target = currentIndex + direction;
    if (target >= pool.length) target = wrap ? 0 : -1;
    if (target < 0) target = wrap ? pool.length - 1 : -1;
    return target >= 0 ? pool[target] : null;
  }

  function handleEnded() {
    if (repeatMode === 'one' && player.release) {
      seekTo(0);
      playAudio();
      return;
    }
    if (playbackMode !== 'release' && releases.length) {
      const next = poolNeighbor(1, repeatMode !== 'off' || playbackMode === 'liked');
      if (next) {
        playTrackFromRelease(next.release, next.index);
        announce(`Далее: ${releaseTracks(next.release)[next.index]?.title || ''}`);
        return;
      }
      player.playing = false;
      player.loading = false;
      player.currentTime = 0;
      syncDock();
      announce('Очередь завершена');
      return;
    }
    const nextIndex = adjacentPlayable(1, false);
    if (nextIndex >= 0) {
      player.trackIndex = nextIndex;
      const nextTrack = currentTrack();
      loadTrack();
      announce(`Далее: ${nextTrack ? nextTrack.title : ''}`);
      playAudio();
      return;
    }
    if (repeatMode === 'all') {
      const first = firstPlayable(player.release);
      if (first >= 0 && first !== player.trackIndex) {
        playTrackFromRelease(player.release, first);
        return;
      }
      if (player.release) {
        seekTo(0);
        playAudio();
        return;
      }
    }
    player.playing = false;
    player.loading = false;
    player.currentTime = 0;
    try { audio.currentTime = 0; } catch { /* Ignore ended media reset issues. */ }
    syncDock();
    announce('Очередь завершена');
  }

  function currentPlaybackSeconds() {
    const track = currentTrack();
    if (!track) return 0;
    if (hasSoundcloud(track)) return scEngine.position || 0;
    if (hasYandex(track)) return 0;
    return Number.isFinite(audio.currentTime) ? audio.currentTime : (player.currentTime || 0);
  }

  function seekTo(seconds) {
    const track = currentTrack();
    if (!track) return;
    const target = Math.max(0, Number(seconds) || 0);
    if (hasSoundcloud(track)) {
      if (!scEngine.frame || scEngine.sourceId !== scTrackId(track) || !scEngine.widget) return;
      const limit = scEngine.duration > 0 ? scEngine.duration : target;
      const clamped = Math.min(target, limit);
      scEngine.position = clamped;
      player.currentTime = clamped;
      scEngine.widget.seekTo(Math.round(clamped * 1000));
      updateProgress();
      return;
    }
    if (hasYandex(track)) return;
    const loaded = loadedKey === trackKey();
    if (!loaded) return;
    const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 30;
    const clamped = Math.min(target, duration);
    try { audio.currentTime = clamped; } catch { return; }
    player.currentTime = clamped;
    updateProgress();
  }

  /* ---------- Full-version sheet and queue ---------- */

  function buildQueueMarkup() {
    const tracks = releaseTracks(player.release);
    return tracks.map((track, index) => {
      const available = isPlayable(track);
      const num = String(track.trackNumber || index + 1).padStart(2, '0');
      return `<li class="queue-item"><button type="button" class="queue-track${available ? '' : ' is-unavailable'}" data-queue-index="${index}" aria-current="false" ${available ? '' : 'disabled'}>
        <span class="track-num">${num}</span>
        <span class="track-name">${esc(track.title)}</span>
        <span class="queue-mark">${available ? (hasFull(track) ? 'полная' : '30 сек') : 'нет'}</span>
      </button></li>`;
    }).join('');
  }

  function renderQueueContent() {
    queueTitle.textContent = player.release ? `Очередь · ${catalog.displayTitle(player.release.title)}` : 'Очередь';
    queueList.innerHTML = buildQueueMarkup();
  }

  function openQueue() {
    if (!player.release || queueOpen) return;
    if (fullSheet) closeFullSheet({ restoreFocus: false });
    if (soundOpen) closeSound({ restoreFocus: false });
    if (!releaseTracks(player.release).length) return;
    renderQueueContent();
    queueOpen = true;
    queueSheet.hidden = false;
    syncDock();
  }

  function closeQueue({ restoreFocus = false } = {}) {
    if (!queueOpen) {
      syncQueueButton();
      return;
    }
    queueOpen = false;
    queueSheet.hidden = true;
    syncDock();
    if (restoreFocus) queueButton.focus({ preventScroll: true });
  }

  function openSound() {
    if (!player.release || soundOpen) return;
    if (fullSheet) closeFullSheet({ restoreFocus: false });
    if (queueOpen) closeQueue({ restoreFocus: false });
    soundOpen = true;
    soundSheet.hidden = false;
    syncDock();
  }

  function closeSound({ restoreFocus = false } = {}) {
    if (!soundOpen) {
      syncSoundButton();
      return;
    }
    soundOpen = false;
    soundSheet.hidden = true;
    syncDock();
    if (restoreFocus && soundButton) soundButton.focus({ preventScroll: true });
  }

  function fullSourceFor(track, release) {
    if (hasSoundcloud(track)) return null;
    if (hasYt(track)) return null;
    const yandexId = yandexTrackId(track);
    if (yandexId && typeof catalog.yandexEngineEmbedUrl === 'function') {
      const embedUrl = catalog.yandexEngineEmbedUrl(yandexId, window.location.origin);
      if (embedUrl) {
        return {
          service: 'yandex', label: 'Яндекс Музыка', type: 'track', id: yandexId,
          embedUrl, href: `https://music.yandex.ru/track/${yandexId}`, height: 220,
        };
      }
    }
    const fallback = catalog.fullPlaybackSource(track, release);
    return fallback && fallback.service !== 'yandex' ? fallback : null;
  }

  function yandexPost(message) {
    const frame = yandexEngine.iframe;
    if (!frame || !frame.contentWindow) return false;
    try { frame.contentWindow.postMessage(message, 'https://music.yandex.ru'); return true; } catch { return false; }
  }

  function ensureYandexEngine() {
    if (yandexEngine.iframe) return yandexEngine.iframe;
    const frame = document.createElement('iframe');
    frame.title = 'Яндекс Музыка: полные версии';
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.allow = YANDEX_ALLOW;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.className = 'yandex-engine';
    frame.addEventListener('load', () => { yandexEngine.ready = false; });
    document.body.appendChild(frame);
    yandexEngine.iframe = frame;
    return frame;
  }

  function stopYandexEngine() {
    clearTimeout(yandexEngine.failureTimer);
    if (yandexEngine.iframe) {
      yandexPost({ source: 'EXTERNAL_PLAYER', type: 'PAUSE' });
      if (yandexEngine.iframe.parentNode) yandexEngine.iframe.remove();
    }
    yandexEngine.iframe = null;
    yandexEngine.ready = false;
    yandexEngine.sourceId = '';
    yandexEngine.trackId = '';
    yandexEngine.status = 'IDLE';
    yandexEngine.pendingPause = false;
    setTimeout(() => { syncDock(); }, 0);
  }

  function startYandexTrack(trackId) {
    clearTimeout(yandexEngine.timer);
    clearTimeout(yandexEngine.failureTimer);
    const frame = ensureYandexEngine();
    const embedUrl = catalog.yandexEngineEmbedUrl(trackId, window.location.origin);
    yandexEngine.trackId = trackId;
    yandexEngine.status = 'LOADING';
    yandexEngine.pendingPause = false;
    if (yandexEngine.sourceId !== trackId || !yandexEngine.ready) {
      yandexEngine.ready = false;
      yandexEngine.sourceId = trackId;
      frame.src = embedUrl;
    }
    const expected = `${player.release ? player.release.url : ''}::${player.trackIndex}::${trackId}`;
    yandexEngine.failureTimer = setTimeout(() => {
      const active = currentTrack();
      const key = active && player.release ? `${player.release.url}::${player.trackIndex}::${yandexTrackId(active)}` : '';
      if (key !== expected || !player.playing || yandexEngine.status === 'PLAYING') return;
      yandexEngine.status = 'ERROR';
      player.playing = false;
      player.loading = false;
      player.error = '';
      setTimeout(() => { syncDock(); }, 1200);
      announce(player.error);
    }, 9000);
  }

  function resetYandexEngine() {
    clearTimeout(yandexEngine.timer);
    clearTimeout(yandexEngine.failureTimer);
    if (yandexEngine.iframe) {
      try { if (yandexEngine.iframe.parentNode) yandexEngine.iframe.remove(); } catch { /* Ignore DOM removal errors. */ }
    }
    yandexEngine.iframe = null;
    yandexEngine.ready = false;
    yandexEngine.sourceId = '';
    yandexEngine.trackId = '';
    yandexEngine.status = 'IDLE';
    yandexEngine.pendingPause = false;
  }

  function pauseYandexEngine() {
    clearTimeout(yandexEngine.failureTimer);
    yandexEngine.pendingPause = true;
    yandexPost({ source: 'EXTERNAL_PLAYER', type: 'PAUSE' });
    if (yandexEngine.status === 'PLAYING') yandexEngine.status = 'PAUSED';
  }

  function resumeYandexEngine() {
    const track = currentTrack();
    const trackId = yandexTrackId(track);
    if (!trackId || !yandexEngine.iframe || yandexEngine.sourceId !== trackId) { startYandexTrack(trackId); return; }
    yandexEngine.pendingPause = false;
    yandexPost({ source: 'EXTERNAL_PLAYER', type: 'RESUME' });
  }

  function handleYandexMessage(event) {
    if (event.origin !== 'https://music.yandex.ru') return;
    const frame = yandexEngine.iframe;
    if (!frame || event.source !== frame.contentWindow) return;
    const data = event.data;
    if (!data) return;
    if (data.source === 'EXTERNAL_PLAYER') {
      if (data.type === 'PAUSE') yandexEngine.pendingPause = true;
      if (data.type === 'RESUME' && player.playing) yandexEngine.pendingPause = false;
      return;
    }
    if (data.source !== 'YANDEX_MUSIC') return;
    if (data.type === 'READY') {
      yandexEngine.ready = true;
      if (yandexEngine.pendingPause) {
        if (player.playing) yandexPost({ source: 'EXTERNAL_PLAYER', type: 'RESUME' });
        else yandexPost({ source: 'EXTERNAL_PLAYER', type: 'PAUSE' });
      }
      return;
    }
    if (data.type === 'STATE') {
      const payload = data.payload || {};
      const status = String(payload.status || 'IDLE');
      yandexEngine.status = status;
      if (status === 'PLAYING') {
        clearTimeout(yandexEngine.failureTimer);
        if (!player.playing) {
          yandexEngine.pendingPause = true;
          yandexPost({ source: 'EXTERNAL_PLAYER', type: 'PAUSE' });
          syncDock();
          return;
        }
        yandexEngine.pendingPause = false;
        const active = currentTrack();
        if (!active || !hasYandex(active)) return;
        player.loading = false;
        player.error = '';
        syncDock();
        return;
      }
      if (status === 'PAUSED' || status === 'STOPPED') {
        if (player.playing && yandexEngine.pendingPause) {
          yandexEngine.status = 'LOADING';
          resumeYandexEngine();
          return;
        }
        syncDock();
        return;
      }
      if (status === 'LOADING') {
        if (yandexEngine.pendingPause && player.playing) yandexPost({ source: 'EXTERNAL_PLAYER', type: 'RESUME' });
        return;
      }
      if (status === 'ENDED') {
        clearTimeout(yandexEngine.failureTimer);
        const active = currentTrack();
        if (!active || !hasYandex(active) || !player.playing) return;
        player.playing = false;
        player.loading = false;
        yandexEngine.status = 'ENDED';
        handleEnded();
        return;
      }
      if (status === 'ERROR') {
        clearTimeout(yandexEngine.failureTimer);
        player.playing = false;
        player.loading = false;
        player.error = 'Яндекс Музыка не смогла воспроизвести трек.';
        syncDock();
        announce(player.error);
      }
    }
  }

  function openFullSheet(source, title, trigger) {
    if (!source || !source.embedUrl) return;
    stopYandexEngine();
    stopScEngine();
    pausePreview();
    closeQueue({ restoreFocus: false });
    fullSheet = { source, title, trigger: trigger || null };
    fullSheetTitle.textContent = `${source.label} · «${title}»`;
    fullSheetOpen.href = source.href;
    fullSheetOpen.innerHTML = `Открыть в ${esc(source.label)} <span aria-hidden="true">↗</span>`;
    fullSheetOpen.setAttribute('aria-label', `Открыть «${title}» в ${source.label} (откроется в новой вкладке)`);

    fullSheetSlot.replaceChildren();
    const iframe = document.createElement('iframe');
    iframe.src = source.embedUrl;
    iframe.title = `${source.label}: ${title}`;
    iframe.width = '100%';
    iframe.height = String(source.height);
    iframe.style.height = `${source.height}px`;
    iframe.loading = 'eager';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    if (source.service === 'spotify') {
      iframe.allow = SPOTIFY_ALLOW;
      iframe.allowFullscreen = true;
    } else {
      iframe.allow = YANDEX_ALLOW;
    }
    fullSheetSlot.appendChild(iframe);
    fullSheetEl.hidden = false;
    syncDock();
    announce(`Открыт полный плеер: ${source.label}`);
  }

  function closeFullSheet({ restoreFocus = false } = {}) {
    if (!fullSheet && fullSheetEl.hidden) return;
    const trigger = fullSheet ? fullSheet.trigger : null;
    fullSheet = null;
    fullSheetSlot.replaceChildren();
    fullSheetEl.hidden = true;
    syncDock();
    if (restoreFocus) {
      const target = trigger && trigger.isConnected && !trigger.hidden ? trigger : fullButton;
      if (target && !target.hidden && !target.disabled) target.focus({ preventScroll: true });
    }
  }

  function syncPanelTriggerLabels(card, release, open) {
    const title = catalog.displayTitle(release.title);
    const cover = card.querySelector('.cover-button');
    if (cover && !cover.hasAttribute('data-play-release')) {
      cover.setAttribute('aria-label', `${open ? 'Скрыть' : 'Открыть'} треки релиза «${title}»`);
    }
    const toggle = card.querySelector('.track-toggle');
    if (toggle) {
      const count = releaseTracks(release).length;
      toggle.textContent = open ? 'Свернуть' : count ? `Треки · ${count}` : 'Треков пока нет';
    }
  }

  function toggleReleasePanel(card, release) {
    const wasOpen = card.classList.contains('is-open');
    if (wasOpen) {
      card.classList.remove('is-open');
      const panel = card.querySelector('.track-panel');
      if (panel) { panel.hidden = true; panel.innerHTML = ''; }
      card.querySelectorAll('[data-toggle-release]').forEach((button) => button.setAttribute('aria-expanded', 'false'));
      syncPanelTriggerLabels(card, release, false);
      if (openReleaseUrl === release.url) openReleaseUrl = null;
      if (fullSheet && fullSheet.trigger && card.contains(fullSheet.trigger)) closeFullSheet({ restoreFocus: false });
      return;
    }
    list.querySelectorAll('.release-card.is-open').forEach((other) => {
      const otherRelease = releaseByUrl(other.dataset.releaseUrl);
      other.classList.remove('is-open');
      const otherPanel = other.querySelector('.track-panel');
      if (otherPanel) { otherPanel.hidden = true; otherPanel.innerHTML = ''; }
      other.querySelectorAll('[data-toggle-release]').forEach((button) => button.setAttribute('aria-expanded', 'false'));
      if (otherRelease) syncPanelTriggerLabels(other, otherRelease, false);
      if (fullSheet && fullSheet.trigger && other.contains(fullSheet.trigger)) closeFullSheet({ restoreFocus: false });
    });
    openReleaseUrl = release.url;
    card.classList.add('is-open');
    const panel = card.querySelector('.track-panel');
    if (panel) {
      panel.innerHTML = trackPanelContent(release);
      panel.hidden = false;
    }
    card.querySelectorAll('[data-toggle-release]').forEach((button) => button.setAttribute('aria-expanded', 'true'));
    syncPanelTriggerLabels(card, release, true);
    syncTrackState();
  }

  /* ---------- Catalog, search and favorites ---------- */

  function reconcilePlayerWithCatalog() {
    if (!releases.length) {
      if (!audio.paused) audio.pause();
      resetYandexEngine();
      resetScEngine();
      player.release = null;
      player.trackIndex = -1;
      loadedKey = '';
      lastDockCoverKey = '';
      syncDock();
      return;
    }
    const currentRelease = player.release ? releases.find((release) => release.url === player.release.url) : null;
    if (currentRelease && isPlayable(releaseTracks(currentRelease)[player.trackIndex])) {
      player.release = currentRelease;
      if (queueOpen) renderQueueContent();
      syncDock();
      return;
    }
    if (!audio.paused) audio.pause();
    resetYandexEngine();
    resetScEngine();
    resetYtEngine();
    loadedKey = '';
    try { audio.removeAttribute('src'); audio.load(); } catch { /* Ignore audio reset errors. */ }
    player.playing = false;
    player.started = false;
    player.loading = false;
    player.error = '';
    player.currentTime = 0;
    player.duration = 30;
    const fallback = releases.find((release) => firstPlayable(release) >= 0) || null;
    player.release = fallback;
    player.trackIndex = fallback ? firstPlayable(fallback) : -1;
    updateMediaMetadata(currentTrack(), player.release);
    if (queueOpen) {
      if (player.release && releaseTracks(player.release).length) renderQueueContent();
      else closeQueue({ restoreFocus: false });
    }
    syncDock();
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
      showAll = false;
      saveCatalog(releases);
      favorites = readFavorites();
      updateHero();
      reconcilePlayerWithCatalog();
      render();
      applyInitialSelection();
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

  function updateFavoriteButton(button) {
    const saved = favorites.includes(button.dataset.favorite);
    const title = button.closest('.release-card')?.querySelector('.release-title-button')?.textContent.trim() || 'релиз';
    button.classList.toggle('is-saved', saved);
    button.setAttribute('aria-pressed', String(saved));
    button.setAttribute('aria-label', saved ? `Убрать «${title}» из избранного` : `Добавить «${title}» в избранное`);
    button.title = saved ? 'Убрать из избранного' : 'В избранное';
  }
  function applyFilter(filter) {
    if (!['all', 'album', 'single', 'favorite', 'liked'].includes(filter)) return;
    if (selectedFilter === filter) return;
    selectedFilter = filter;
    showAll = false;
    syncFilterButtons();
    render();
  }
  function handleEmptyAction(action) {
    if (action === 'reset-search') {
      searchInput.value = '';
      showAll = false;
      render();
      searchInput.focus();
    } else if (action === 'reset-filter') {
      selectedFilter = 'all';
      showAll = false;
      syncFilterButtons();
      render();
      filterButtons.find((button) => button.dataset.filter === 'all')?.focus({ preventScroll: true });
    } else if (action === 'reset-all') {
      searchInput.value = '';
      selectedFilter = 'all';
      showAll = false;
      syncFilterButtons();
      render();
      searchInput.focus();
    }
  }

  list.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const emptyAction = target.closest('[data-empty-action]');
    if (emptyAction) { handleEmptyAction(emptyAction.dataset.emptyAction); return; }
    if (target.closest('[data-retry-catalog]')) { loadCatalog(); return; }

    const favoriteButton = target.closest('[data-favorite]');
    if (favoriteButton) {
      const url = favoriteButton.dataset.favorite;
      const card = favoriteButton.closest('.release-card');
      const position = card ? Array.from(list.querySelectorAll('.release-card')).indexOf(card) : 0;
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

    const coverPlay = target.closest('[data-play-release]');
    if (coverPlay) {
      const release = releaseByUrl(coverPlay.dataset.playRelease);
      if (release) playRelease(release);
      return;
    }

    const toggle = target.closest('[data-toggle-release]');
    if (toggle) {
      const card = toggle.closest('.release-card');
      const release = card ? releaseByUrl(card.dataset.releaseUrl) : null;
      if (card && release) toggleReleasePanel(card, release);
      return;
    }

    const trackFav = target.closest('[data-track-favorite]');
    if (trackFav) {
      const card = trackFav.closest('.release-card');
      const release = card ? releaseByUrl(card.dataset.releaseUrl) : null;
      const track = release ? releaseTracks(release)[Number(trackFav.dataset.trackFavorite)] : null;
      if (!release || !track) return;
      const key = trackFavKey(release, track);
      trackFavorites = toggleTrackFavorite(key);
      const saved = trackFavorites.includes(key);
      list.querySelectorAll('[data-track-favorite]').forEach((button) => {
        const bcard = button.closest('.release-card');
        const brelease = bcard ? releaseByUrl(bcard.dataset.releaseUrl) : null;
        const btrack = brelease ? releaseTracks(brelease)[Number(button.dataset.trackFavorite)] : null;
        if (!brelease || !btrack || trackFavKey(brelease, btrack) !== key) return;
        button.classList.toggle('is-saved', saved);
        button.setAttribute('aria-pressed', String(saved));
        button.setAttribute('aria-label', saved ? 'Убрать трек из избранного' : 'Добавить трек в избранное');
        button.title = saved ? 'Убрать трек из избранного' : 'В избранное';
      });
      if (player.release && currentTrack() === track) syncDock();
      syncLikedButton();
      if (selectedFilter === 'liked' && !saved) render();
      announce(saved ? `Трек «${track.title}» в избранном` : `Трек «${track.title}» убран из избранного`);
      return;
    }

    const trackRow = target.closest('[data-track-index]');
    if (trackRow) {
      const card = trackRow.closest('.release-card');
      const release = card ? releaseByUrl(card.dataset.releaseUrl) : null;
      if (release) playTrackFromRelease(release, Number(trackRow.dataset.trackIndex));
      return;
    }

    const albumTrigger = target.closest('[data-album-embed]');
    if (albumTrigger) {
      const source = {
        service: 'spotify',
        label: 'Spotify',
        type: 'album',
        id: '',
        embedUrl: albumTrigger.dataset.albumEmbed,
        href: albumTrigger.dataset.albumHref,
        height: 352,
      };
      openFullSheet(source, albumTrigger.dataset.albumTitle || 'Альбом', albumTrigger);
    }
  });

  list.addEventListener('error', (event) => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement)) return;
    const button = image.closest('.cover-button');
    if (button) {
      button.classList.remove('has-image');
      image.remove();
    }
  }, true);

  heroPlay.addEventListener('click', () => {
    const release = releases[0];
    if (!release) return;
    const index = firstPlayable(release);
    if (index < 0) return;
    if (player.release && player.release.url === release.url && player.trackIndex === index) {
      const active = player.playing || (!audio.paused && !audio.ended)
        || (yandexEngine.iframe && (yandexEngine.status === 'PLAYING' || yandexEngine.status === 'LOADING'))
        || (scEngine.frame && (scEngine.status === 'PLAYING' || scEngine.status === 'LOADING'));
      if (active) pausePreview(); else playAudio();
      return;
    }
    playTrackFromRelease(release, index);
  });

  function playRandomTrack() {
    const pool = globalPool();
    if (!pool.length) return;
    playbackMode = 'shuffle';
    let pick = pool[Math.floor(Math.random() * pool.length)];
    const current = player.release ? { release: player.release, index: player.trackIndex } : null;
    if (pool.length > 1 && current) {
      const filtered = pool.filter((item) => !(item.release.url === current.release.url && item.index === current.index));
      pick = filtered[Math.floor(Math.random() * filtered.length)] || pick;
    }
    playTrackFromRelease(pick.release, pick.index);
    announce(`Случайный трек: ${releaseTracks(pick.release)[pick.index]?.title || ''}`);
  }
  if (heroRandom) heroRandom.addEventListener('click', playRandomTrack);

  function playAllTracks() {
    const previousMode = playbackMode;
    playbackMode = 'all';
    const pool = globalPool();
    if (!pool.length) { playbackMode = previousMode; return; }
    const first = pool[0];
    playTrackFromRelease(first.release, first.index);
    announce(`Все треки подряд: ${releaseTracks(first.release)[first.index]?.title || ''}`);
  }
  if (heroAll) heroAll.addEventListener('click', playAllTracks);

  function cycleRepeat() {
    repeatMode = repeatMode === 'off' ? 'all' : repeatMode === 'all' ? 'one' : 'off';
    syncDock();
    announce(repeatMode === 'one' ? 'Повтор одного трека' : repeatMode === 'all' ? 'Повтор всего каталога' : 'Повтор выключен');
  }
  function toggleShuffle() {
    playbackMode = playbackMode === 'shuffle' ? 'release' : 'shuffle';
    syncDock();
    announce(playbackMode === 'shuffle' ? 'Перемешивание всего каталога включено' : 'Перемешивание выключено');
  }
  function toggleCurrentTrackFavorite() {
    const track = currentTrack();
    if (!track || !player.release) return;
    trackFavorites = toggleTrackFavorite(trackFavKey(player.release, track));
    syncDock();
    syncTrackState();
    const messages = Array.from(list.querySelectorAll('[data-track-favorite]'));
    messages.forEach((button) => {
      const card = button.closest('.release-card');
      const release = card ? releaseByUrl(card.dataset.releaseUrl) : null;
      const row = release ? releaseTracks(release)[Number(button.dataset.trackFavorite)] : null;
      if (!release || !row) return;
      const saved = isTrackFavorite(release, row);
      button.classList.toggle('is-saved', saved);
      button.setAttribute('aria-pressed', String(saved));
      button.setAttribute('aria-label', saved ? 'Убрать трек из избранного' : 'Добавить трек в избранное');
    });
    syncLikedButton();
    if (selectedFilter === 'liked') render();
    announce(isTrackFavorite(player.release, track) ? 'Трек добавлен в избранное' : 'Трек убран из избранного');
  }
  if (trackFavButton) trackFavButton.addEventListener('click', toggleCurrentTrackFavorite);
  if (shuffleButton) shuffleButton.addEventListener('click', toggleShuffle);
  if (repeatButton) repeatButton.addEventListener('click', cycleRepeat);

  playToggle.addEventListener('click', () => {
    const active = player.playing || (!audio.paused && !audio.ended);
    if (active) pausePreview();
    else playAudio();
  });
  prevButton.addEventListener('click', () => stepTrack(-1));
  nextButton.addEventListener('click', () => stepTrack(1));

  seekRange.addEventListener('input', () => {
    seekTo(Number(seekRange.value));
  });
  if (qualitySelect) qualitySelect.addEventListener('change', applyQualityChange);
  volumeRange.addEventListener('input', () => {
    const value = Math.min(1, Math.max(0, Number(volumeRange.value) || 0));
    audio.volume = value;
    if (scEngine.widget) {
      try { scEngine.widget.setVolume(Math.round(value * 100)); } catch { /* Ignore volume errors. */ }
    }
    updateProgress();
  });

  queueButton.addEventListener('click', () => {
    if (queueOpen) closeQueue({ restoreFocus: false });
    else openQueue();
  });
  queueClose.addEventListener('click', () => closeQueue({ restoreFocus: true }));
  if (soundButton) {
    soundButton.addEventListener('click', () => {
      if (soundOpen) closeSound({ restoreFocus: false });
      else openSound();
    });
  }
  if (soundClose) soundClose.addEventListener('click', () => closeSound({ restoreFocus: true }));
  if (soundSheet) {
    soundSheet.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target : null;
      const preset = target ? target.closest('[data-sound]') : null;
      if (!preset || !preset.dataset.sound) return;
      applySoundChange(preset.dataset.sound);
    });
  }
  fullButton.addEventListener('click', () => {
    if (fullSheet) {
      closeFullSheet({ restoreFocus: true });
      return;
    }
    const track = currentTrack();
    if (track && currentFullSource) openFullSheet(currentFullSource, track.title, fullButton);
  });
  fullSheetClose.addEventListener('click', () => closeFullSheet({ restoreFocus: true }));

  queueSheet.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const item = target ? target.closest('[data-queue-index]') : null;
    if (!item || !player.release || item.disabled) return;
    const index = Number(item.dataset.queueIndex);
    const release = player.release;
    closeQueue({ restoreFocus: false });
    if (playTrackFromRelease(release, index)) playToggle.focus({ preventScroll: true });
  });

  audio.addEventListener('loadedmetadata', () => {
    if (loadedKey !== trackKey()) return;
    player.duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 30;
    if (pendingSeek > 0) {
      const limit = player.duration || 30;
      const target = Math.min(pendingSeek, Math.max(0, limit - 1));
      pendingSeek = 0;
      try { audio.currentTime = target; player.currentTime = target; } catch { /* Ignore seek restore errors. */ }
    }
    updateProgress();
  });
  audio.addEventListener('durationchange', () => {
    if (loadedKey !== trackKey()) return;
    if (Number.isFinite(audio.duration) && audio.duration > 0) player.duration = audio.duration;
    updateProgress();
  });
  audio.addEventListener('play', () => {
    if (audio.paused) return;
    player.playing = true;
    player.started = true;
    player.loading = audio.readyState < 3;
    player.error = '';
    syncDock();
  });
  audio.addEventListener('playing', () => {
    clearYtTimeout();
    player.playing = true;
    player.loading = false;
    player.error = '';
    syncDock();
  });
  audio.addEventListener('waiting', () => {
    if (audio.paused || !player.playing) return;
    player.loading = true;
    syncDock();
  });
  audio.addEventListener('pause', () => {
    if (!audio.paused) return;
    player.playing = false;
    player.loading = false;
    persistPlayer(true);
    syncDock();
  });
  audio.addEventListener('timeupdate', () => {
    if (loadedKey !== trackKey()) return;
    player.currentTime = audio.currentTime;
    persistPlayer();
    updateProgress();
  });
  window.addEventListener('pagehide', () => persistPlayer(true));
  audio.addEventListener('ended', handleEnded);
  audio.addEventListener('error', () => {
    if (!loadedKey || loadedKey !== trackKey()) return;
    const track = currentTrack();
    if (track && !hasSoundcloud(track) && hasYt(track)) { ytFail(); return; }
    clearYtTimeout();
    player.playing = false;
    player.loading = false;
    player.error = hasFull(track)
      ? 'Полная версия не загрузилась. Попробуйте ещё раз.'
      : 'Превью не загрузилось. Попробуйте ещё раз или откройте полную версию.';
    syncDock();
    announce(player.error);
  });

  refreshButton.addEventListener('click', () => { if (!refreshButton.disabled) loadCatalog(); });
  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      sortMode = ['new', 'old', 'az'].includes(sortSelect.value) ? sortSelect.value : 'new';
      showAll = false;
      render();
    });
  }
  if (playLiked) playLiked.addEventListener('click', playLikedTracks);
  filterButtons.forEach((button) => button.addEventListener('click', () => applyFilter(button.dataset.filter)));
  showMore.addEventListener('click', () => {
    showAll = !showAll;
    render();
    if (!showAll) {
      document.getElementById('releases')?.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      showMore.focus({ preventScroll: true });
    }
  });
  searchInput.addEventListener('input', () => { showAll = false; render(); });
  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && searchInput.value) {
      event.preventDefault();
      event.stopPropagation();
      searchInput.value = '';
      showAll = false;
      render();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    const focused = document.activeElement;
    const focusedTag = focused ? focused.tagName : '';
    const typing = focusedTag === 'INPUT' || focusedTag === 'TEXTAREA' || focusedTag === 'SELECT' || (focused && focused.isContentEditable);
    if (event.key === '/' && !typing) {
      event.preventDefault();
      searchInput.focus();
      searchInput.select();
      return;
    }
    if ((event.key === ' ' || event.code === 'Space') && !typing && focusedTag !== 'BUTTON' && focusedTag !== 'A') {
      if (!player.release || !isPlayable(currentTrack())) return;
      event.preventDefault();
      if (player.playing) pausePreview(); else playAudio();
      return;
    }
    if (!typing && player.release && isPlayable(currentTrack())) {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        const step = event.key === 'ArrowRight' ? 5 : -5;
        seekTo((currentPlaybackSeconds() || 0) + step);
        return;
      }
      if (event.key === 'm' || event.key === 'M' || event.key === 'ь' || event.key === 'Ь') {
        event.preventDefault();
        if (audio.volume > 0) { lastVolume = audio.volume; audio.volume = 0; }
        else { audio.volume = lastVolume || 0.8; }
        if (scEngine.widget) {
          try { scEngine.widget.setVolume(Math.round(audio.volume * 100)); } catch { /* Ignore volume errors. */ }
        }
        volumeRange.value = String(audio.volume);
        updateProgress();
        announce(audio.volume > 0 ? 'Звук включён' : 'Звук выключен');
        return;
      }
      if (event.key === 'f' || event.key === 'F' || event.key === 'а' || event.key === 'А') {
        event.preventDefault();
        toggleCurrentTrackFavorite();
        return;
      }
    }
    if (event.key !== 'Escape') return;
    if (queueOpen) {
      event.preventDefault();
      closeQueue({ restoreFocus: true });
      return;
    }
    if (soundOpen) {
      event.preventDefault();
      closeSound({ restoreFocus: true });
      return;
    }
    if (fullSheet) {
      event.preventDefault();
      closeFullSheet({ restoreFocus: true });
      return;
    }
    if (searchInput.value) {
      event.preventDefault();
      searchInput.value = '';
      showAll = false;
      render();
    }
  });

  window.addEventListener('message', handleYandexMessage);

  /* ---------- Full-version sheet and queue ---------- */

  let pendingSeek = 0;
  let selectionApplied = false;

  function selectTrackWithoutPlaying(release, index, position = 0, options = {}) {
    if (!release || !isPlayable(releaseTracks(release)[index])) return false;
    const openPanel = options.openPanel !== false;
    const shouldSyncUrl = options.syncUrl !== false;
    player.release = release;
    player.trackIndex = index;
    player.playing = false;
    player.started = false;
    player.currentTime = Math.max(0, Number(position) || 0);
    if (openPanel) openReleaseUrl = release.url;
    loadTrack();
    const track = currentTrack();
    if (track && hasPreview(track) && !hasSoundcloud(track) && !hasYandex(track) && player.currentTime > 0) pendingSeek = player.currentTime;
    if (shouldSyncUrl) syncUrl();
    return true;
  }

  function applyInitialSelection() {
    if (selectionApplied || !releases.length) return;
    selectionApplied = true;
    const params = new URLSearchParams(window.location.search);
    const linkUrl = params.get('release') || '';
    const fromLink = Boolean(linkUrl);
    const linkTrack = Number(params.get('track'));
    let release = linkUrl ? releaseByUrl(linkUrl) : null;
    let index = Number.isInteger(linkTrack) && linkTrack >= 0 ? linkTrack : -1;
    let position = 0;
    let restoredVolume = null;
    if (!release && typeof storage.readPlayer === 'function') {
      let saved = null;
      try { saved = storage.readPlayer(localStorage); } catch {}
      if (saved) {
        release = releaseByUrl(saved.url);
        index = Number.isInteger(saved.trackIndex) ? saved.trackIndex : -1;
        position = Number(saved.position) || 0;
        if (Number.isFinite(saved.volume)) restoredVolume = Math.min(1, Math.max(0, saved.volume));
      }
    }
    if (restoredVolume !== null) {
      audio.volume = restoredVolume;
      volumeRange.value = String(restoredVolume);
      if (scEngine.widget) { try { scEngine.widget.setVolume(Math.round(restoredVolume * 100)); } catch { /* Ignore volume errors. */ } }
    }
    if (!release) { syncDock(); return; }
    let targetIndex = index;
    if (!isPlayable(releaseTracks(release)[targetIndex])) targetIndex = firstPlayable(release);
    if (targetIndex < 0) { syncDock(); return; }
    selectTrackWithoutPlaying(release, targetIndex, position, { openPanel: fromLink, syncUrl: fromLink });
    render();
    if (!fromLink) return;
    const card = list.querySelector(`[data-release-url="${CSS.escape ? CSS.escape(release.url) : release.url}"]`);
    if (card) setTimeout(() => card.scrollIntoView({ block: 'center', behavior: reducedMotion.matches ? 'auto' : 'smooth' }), 60);
  }

  function init() {
    favorites = readFavorites();
    trackFavorites = readTrackFavorites();
    const savedQuality = storage && typeof storage.readQuality === 'function' ? storage.readQuality(localStorage) : '';
    audioQuality = catalog && typeof catalog.ytQualityKey === 'function' ? catalog.ytQualityKey(savedQuality || 'lossless') : 'lossless';
    if (qualitySelect) qualitySelect.value = audioQuality;
    if (storage && typeof storage.readSound === 'function') {
      const savedSound = storage.readSound(localStorage);
      audioSound = SOUND_PRESETS[savedSound] ? savedSound : 'studio';
    }
    syncSoundControls();
    const initialQuery = new URLSearchParams(window.location.search).get('q');
    if (initialQuery) { searchInput.value = initialQuery; showAll = true; }
    audio.volume = 0.8;
    volumeRange.value = '0.8';
    updateProgress();
    initMediaSession();
    const cached = readCachedCatalog();
    if (cached.length) {
      releases = cached;
      updateHero();
      reconcilePlayerWithCatalog();
      render();
      applyInitialSelection();
      setStatus('Сохранённый каталог', 'idle');
    } else {
      showMore.hidden = true;
      renderSkeleton();
    }
    loadCatalog();
  }

  init();
})();
