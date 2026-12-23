(function () {
  const lookup = 'https://itunes.apple.com/lookup?id=1482698876&entity=album&limit=200&callback=__juliaWolfCatalog';
  const hostedCatalog = './releases.json';
  const list = document.querySelector('#release-list');
  const status = document.querySelector('#update-status');
  const count = document.querySelector('#release-count');
  const search = document.querySelector('#search-input');
  const more = document.querySelector('#show-more');
  const refresh = document.querySelector('#refresh-button');
  const filters = [...document.querySelectorAll('.filter-button')];
  const storage = window.JuliaWolfState;
  let localStore;
  try { localStore = window.localStorage; } catch { localStore = null; }
  const isSafeRelease = (release) => release && typeof release.title === 'string' && typeof release.artist === 'string' && /^https:\/\/music\.apple\.com\//i.test(release.url) && (!release.artwork || /^https:\/\/is\d+-ssl\.mzstatic\.com\//i.test(release.artwork));
  let releases = storage && localStore ? storage.readCatalog(localStore).filter(isSafeRelease) : [];
  let favorites = storage && localStore ? storage.readFavorites(localStore).filter((url) => /^https:\/\/music\.apple\.com\//i.test(url)) : [];
  let selected = 'all';
  let expanded = false;
  let requestId = 0;

  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const dateLabel = (value) => value && Number.isFinite(Date.parse(value)) ? new Intl.DateTimeFormat('ru-RU', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(value)) : 'Дата не указана';
  const isAlbum = (release) => !/\b(single|ep|remix)\b/i.test(release.title);
  const spotifyEmbedUrl = window.JuliaWolfCatalog.spotifyEmbedUrl;
  const spotifyAlbumEmbedUrl = window.JuliaWolfCatalog.spotifyAlbumEmbedUrl;
  const spotifyAlbumIdForTitle = window.JuliaWolfCatalog.spotifyAlbumIdForTitle;
  const youtubeEmbedUrl = window.JuliaWolfCatalog.youtubeEmbedUrl;
  const youtubeVideoIdForTitle = window.JuliaWolfCatalog.youtubeVideoIdForTitle;
  const withAlbumId = (release) => ({ ...release, spotifyAlbumId: release.spotifyAlbumId || spotifyAlbumIdForTitle(release.title), youtubeVideoId: release.youtubeVideoId || youtubeVideoIdForTitle(release.title) });
  const safeTracks = (tracks) => (Array.isArray(tracks) ? tracks : []).filter((track) => track && typeof track.title === 'string' && typeof track.artist === 'string' && /^https:\/\/music\.apple\.com\//i.test(track.url) && Number.isInteger(track.trackNumber) && track.trackNumber > 0).map((track) => ({
    title: track.title,
    artist: track.artist,
    url: track.url,
    previewUrl: /^https:\/\/audio-ssl\.itunes\.apple\.com\//i.test(track.previewUrl || '') ? track.previewUrl : '',
    trackNumber: track.trackNumber,
    spotifyId: spotifyEmbedUrl(track.spotifyId) ? track.spotifyId : '',
  }));

  function render() {
    const term = search.value.trim().toLocaleLowerCase('ru');
    const filtered = releases.filter((release) => {
      const matchesType = selected === 'all' || (selected === 'favorite' ? favorites.includes(release.url) : selected === 'album' ? isAlbum(release) : !isAlbum(release));
      return matchesType && `${release.title} ${release.artist}`.toLocaleLowerCase('ru').includes(term);
    });
    const visible = expanded ? filtered : filtered.slice(0, 12);
    count.textContent = `${filtered.length} ${filtered.length === 1 ? 'релиз' : 'релизов'}`;
    list.innerHTML = visible.length ? visible.map((release) => {
      const albumId = release.spotifyAlbumId || spotifyAlbumIdForTitle(release.title);
      const youtubeId = release.youtubeVideoId || youtubeVideoIdForTitle(release.title);
      const playable = Boolean(albumId || youtubeId);
      const playAttrs = albumId
        ? `data-album-spotify="${escapeHtml(albumId)}" aria-expanded="false"`
        : youtubeId ? `data-album-youtube="${escapeHtml(youtubeId)}" aria-expanded="false"` : 'data-open-tracks';
      const playLabel = playable ? `Слушать ${escapeHtml(release.title)} прямо на сайте` : `Показать треки ${escapeHtml(release.title)}`;
      return `
      <article class="release-item">
        <button class="cover-link" type="button" ${playAttrs} aria-label="${playLabel}">
          ${release.artwork ? `<img src="${escapeHtml(release.artwork.replace(/100x100bb/, '600x600bb'))}" alt="Обложка ${escapeHtml(release.title)}" loading="lazy">` : '<span class="cover-fallback">JW</span>'}
          <span class="cover-play" aria-hidden="true">${playable ? '▶ Слушать' : '▶ Треки'}</span>
        </button>
        <div class="release-meta"><span>${isAlbum(release) ? 'Альбом / EP' : 'Сингл'}</span><time datetime="${escapeHtml(release.date)}">${escapeHtml(dateLabel(release.date))}</time></div>
        <div class="release-title-row"><h3><button class="release-title-button" type="button" ${playAttrs}>${escapeHtml(release.title)}</button></h3><button class="favorite-button${favorites.includes(release.url) ? ' is-saved' : ''}" type="button" data-favorite="${escapeHtml(release.url)}" aria-pressed="${favorites.includes(release.url)}" aria-label="${favorites.includes(release.url) ? 'Убрать из сохранённых' : 'Сохранить релиз'}">${favorites.includes(release.url) ? '♥' : '♡'}</button></div>
        <p>${escapeHtml(release.artist)}</p>
        ${playable ? '<div class="spotify-album-player" hidden></div>' : ''}
        ${trackMarkup(release)}
      </article>`;
    }).join('') : '<p class="empty-state">Ничего не найдено. Попробуйте изменить запрос или фильтр.</p>';
    more.hidden = filtered.length <= 12;
    more.textContent = expanded ? 'Свернуть список ↑' : 'Показать все релизы ↓';

    if (releases[0]) {
      const hero = document.querySelector('#hero-cover');
      if (releases[0].artwork) hero.style.backgroundImage = `url("${releases[0].artwork.replace(/100x100bb/, '600x600bb')}")`;
      const year = releases[0].date ? new Date(releases[0].date).getUTCFullYear() : '';
      document.querySelector('#hero-release-date').textContent = year ? `Релиз · ${year}` : 'Свежие релизы';
    }
  }

  function trackMarkup(release) {
    const tracks = safeTracks(release.tracks);
    if (!tracks.length) return '';
    return `<details class="track-list"><summary>Треки · ${tracks.length}</summary><ol>${tracks.map((track) => {
      const youtubeId = !track.spotifyId ? youtubeVideoIdForTitle(track.title) : '';
      const fullButton = track.spotifyId
        ? `<button class="spotify-track-button" type="button" data-spotify-id="${escapeHtml(track.spotifyId)}" aria-expanded="false">Слушать в Spotify</button><div class="spotify-track-player" hidden></div>`
        : youtubeId ? `<button class="spotify-track-button" type="button" data-track-youtube="${escapeHtml(youtubeId)}" aria-expanded="false">Слушать полностью</button><div class="spotify-track-player" hidden></div>` : '';
      return `<li><span class="track-title">${escapeHtml(track.title)}</span><a href="${escapeHtml(track.url)}" target="_blank" rel="noreferrer" aria-label="Открыть ${escapeHtml(track.title)} в Apple Music">Apple Music ↗</a>${track.previewUrl ? `<audio controls preload="none" aria-label="Предпрослушать ${escapeHtml(track.title)}" src="${escapeHtml(track.previewUrl)}"></audio>` : '<span class="preview-unavailable">Превью недоступно</span>'}${fullButton}</li>`;
    }).join('')}</ol><small>Полные треки играют во встроенных плеерах Spotify или официального YouTube. Для части релизов доступны превью Apple Music.</small></details>`;
  }

  function loadCatalog() {
    const current = ++requestId;
    const callbackName = `__juliaWolfCatalog${current}`;
    status.classList.remove('is-error');
    status.innerHTML = '<i></i> Обновляем каталог';
    refresh.disabled = true;
    let script;
    let timeout;
    let liveFallbackStarted = false;

    function finish(error, payload) {
      if (current !== requestId) return;
      window.clearTimeout(timeout);
      delete window[callbackName];
      script?.remove();
      refresh.disabled = false;
      if (error) {
        status.classList.add('is-error');
        status.innerHTML = `<i></i> ${releases.length ? 'Офлайн · сохранённый каталог' : 'Не удалось обновить каталог'}`;
        if (!releases.length) list.innerHTML = '<p class="empty-state">Каталог временно недоступен. Откройте <a href="https://music.apple.com/us/artist/julia-wolf/1482698876" target="_blank" rel="noreferrer">официальную страницу Julia Wolf в Apple Music</a>.</p>';
        return;
      }
      const records = Array.isArray(payload?.releases) ? payload.releases : Array.isArray(payload?.results) ? payload.results : [];
      releases = (Array.isArray(payload?.releases) ? records.filter(isSafeRelease).map(withAlbumId) : window.JuliaWolfCatalog.normalizeReleases(records));
      if (!releases.length) {
        finish(new Error('Каталог пуст'));
        return;
      }
      if (storage && localStore) storage.saveCatalog(localStore, releases);
      favorites = storage && localStore ? storage.readFavorites(localStore).filter((url) => /^https:\/\/music\.apple\.com\//i.test(url)) : favorites;
      status.innerHTML = `<i></i> ${payload?.updatedAt ? `Каталог · ${dateLabel(payload.updatedAt)}` : `Обновлено ${new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(new Date())}`}`;
      render();
    }

    const hostedTimeout = window.setTimeout(() => {
      if (current === requestId && !script) {
        liveFallbackStarted = true;
        loadLiveCatalog();
      }
    }, 4000);
    fetch(hostedCatalog, { cache: 'no-store' }).then((response) => {
      if (!response.ok) throw new Error('Опубликованный каталог недоступен');
      return response.json();
    }).then((snapshot) => {
      if (current !== requestId || liveFallbackStarted) return;
      window.clearTimeout(hostedTimeout);
      finish(null, { releases: Array.isArray(snapshot) ? snapshot : snapshot?.releases, updatedAt: snapshot?.updatedAt });
    }).catch(() => {
      if (current !== requestId || liveFallbackStarted) return;
      window.clearTimeout(hostedTimeout);
      liveFallbackStarted = true;
      loadLiveCatalog();
    });

    function loadLiveCatalog() {
      if (current !== requestId || script) return;
      script = document.createElement('script');
      timeout = window.setTimeout(() => finish(new Error('Превышено время ожидания каталога')), 12000);
      window[callbackName] = (payload) => finish(null, payload);
      script.onerror = () => finish(new Error('Ошибка сети'));
      script.src = lookup.replace('__juliaWolfCatalog', callbackName);
      document.head.appendChild(script);
    }
  }

  function closePlayers() {
    list.querySelectorAll('.spotify-album-player, .spotify-track-player').forEach((player) => { player.hidden = true; player.replaceChildren(); });
    list.querySelectorAll('[data-album-spotify][aria-expanded], [data-album-youtube][aria-expanded]').forEach((button) => button.setAttribute('aria-expanded', 'false'));
    list.querySelectorAll('[data-spotify-id], [data-track-youtube]').forEach((button) => {
      button.setAttribute('aria-expanded', 'false');
      button.textContent = button.hasAttribute('data-spotify-id') ? 'Слушать в Spotify' : 'Слушать полностью';
    });
  }

  search.addEventListener('input', () => { expanded = false; render(); });
  filters.forEach((button) => button.addEventListener('click', () => {
    selected = button.dataset.filter;
    expanded = false;
    filters.forEach((item) => { const active = item === button; item.classList.toggle('is-active', active); item.setAttribute('aria-pressed', String(active)); });
    render();
  }));
  list.addEventListener('click', (event) => {
    if (event.target.closest('[data-close-player]')) {
      closePlayers();
      return;
    }
    const openTracks = event.target.closest('[data-open-tracks]');
    if (openTracks) {
      const details = openTracks.closest('.release-item').querySelector('.track-list');
      if (details) {
        closePlayers();
        details.open = true;
        details.scrollIntoView({ block: 'nearest' });
      }
      return;
    }
    const albumButton = event.target.closest('[data-album-spotify], [data-album-youtube]');
    if (albumButton) {
      const albumId = albumButton.dataset.albumSpotify || '';
      const youtubeId = albumButton.dataset.albumYoutube || '';
      const isYoutube = !albumId;
      const url = isYoutube ? youtubeEmbedUrl(youtubeId) : spotifyAlbumEmbedUrl(albumId);
      if (!url) return;
      const article = albumButton.closest('.release-item');
      const slot = article.querySelector('.spotify-album-player');
      const isOpen = !slot.hidden;
      closePlayers();
      if (!isOpen) {
        const title = article.querySelector('h3').textContent;
        const bar = document.createElement('div');
        bar.className = 'player-bar';
        const label = document.createElement('span');
        label.textContent = `Слушать · ${title}`;
        const close = document.createElement('button');
        close.type = 'button';
        close.className = 'player-close';
        close.dataset.closePlayer = '';
        close.textContent = 'Закрыть';
        bar.append(label, close);
        const frame = document.createElement('iframe');
        frame.src = url;
        frame.title = isYoutube ? `Julia Wolf — ${title} на YouTube` : `Julia Wolf — ${title} в Spotify`;
        frame.width = '100%';
        frame.height = isYoutube ? '240' : '352';
        frame.style.height = isYoutube ? '240px' : '352px';
        frame.loading = 'lazy';
        frame.allow = isYoutube ? 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share' : 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
        if (isYoutube) frame.allowFullscreen = true;
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        slot.append(bar, frame);
        slot.hidden = false;
        article.querySelectorAll('[data-album-spotify][aria-expanded], [data-album-youtube][aria-expanded]').forEach((button) => button.setAttribute('aria-expanded', 'true'));
        slot.scrollIntoView({ block: 'nearest' });
      }
      return;
    }
    const trackButton = event.target.closest('[data-spotify-id], [data-track-youtube]');
    if (trackButton) {
      const spotifyId = trackButton.dataset.spotifyId || '';
      const youtubeId = trackButton.dataset.trackYoutube || '';
      const isYoutube = !spotifyId;
      const url = isYoutube ? youtubeEmbedUrl(youtubeId) : spotifyEmbedUrl(spotifyId);
      if (!url) return;
      const slot = trackButton.nextElementSibling;
      const isOpen = !slot.hidden;
      closePlayers();
      if (!isOpen) {
        const frame = document.createElement('iframe');
        frame.src = url;
        frame.title = isYoutube ? `Julia Wolf — ${trackButton.closest('li').querySelector('.track-title').textContent} на YouTube` : `Julia Wolf — ${trackButton.closest('li').querySelector('.track-title').textContent} в Spotify`;
        frame.width = '100%';
        frame.height = isYoutube ? '200' : '152';
        frame.loading = 'lazy';
        frame.allow = isYoutube ? 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share' : 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
        if (isYoutube) frame.allowFullscreen = true;
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        slot.appendChild(frame);
        slot.hidden = false;
        trackButton.setAttribute('aria-expanded', 'true');
        trackButton.textContent = 'Скрыть плеер';
      }
      return;
    }
    const button = event.target.closest('[data-favorite]');
    if (!button || !storage || !localStore) return;
    favorites = storage.toggleFavorite(localStore, button.dataset.favorite);
    render();
  });
  more.addEventListener('click', () => { expanded = !expanded; render(); });
  document.addEventListener('keydown', (event) => {
    if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
      event.preventDefault();
      search.focus();
    }
  });
  refresh.addEventListener('click', loadCatalog);
  if (releases.length) {
    status.innerHTML = '<i></i> Сохранённый каталог';
    render();
  }
  loadCatalog();
})();
