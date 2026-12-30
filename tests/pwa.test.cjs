const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

test('PWA manifest declares standalone app and required PNG icons', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.name, 'Julia Wolf — музыка и релизы');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, './');
  assert.deepEqual(manifest.icons.map((icon) => icon.sizes), ['192x192', '192x192', '512x512', '512x512']);
  assert.deepEqual(manifest.icons.map((icon) => icon.purpose), ['any', 'maskable', 'any', 'maskable']);
  assert.ok(manifest.categories.includes('music'));
  for (const icon of manifest.icons) {
    const bytes = fs.readFileSync(path.join(root, icon.src));
    assert.equal(bytes.toString('hex', 0, 8), '89504e470d0a1a0a');
    assert.equal(bytes.readUInt32BE(16), Number(icon.sizes.split('x')[0]));
  }
  const desktopIcon = fs.readFileSync(path.join(root, 'icons', 'icon.ico'));
  assert.equal(desktopIcon.readUInt16LE(0), 0);
  assert.equal(desktopIcon.readUInt16LE(2), 1);
  assert.equal(desktopIcon.readUInt16LE(4), 1);
  for (const [file, width, height] of [['icons/apple-touch-icon.png', 180, 180], ['icons/og-image.png', 1200, 630]]) {
    const image = fs.readFileSync(path.join(root, file));
    assert.equal(image.toString('hex', 0, 8), '89504e470d0a1a0a');
    assert.equal(image.readUInt32BE(16), width);
    assert.equal(image.readUInt32BE(20), height);
  }
  for (const file of ['fonts/onest-cyrillic.woff2', 'fonts/onest-latin.woff2', 'fonts/OFL.txt', 'robots.txt', 'sitemap.xml', '404.html']) {
    assert.ok(fs.statSync(path.join(root, file)).size > 0, `${file} should exist`);
  }
  const styles = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
  assert.match(styles, /fonts\/onest-cyrillic\.woff2/);
  assert.doesNotMatch(styles, /fonts\.googleapis\.com/);
});

test('site links manifest and registers a scoped service worker', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const pwa = fs.readFileSync(path.join(root, 'pwa.js'), 'utf8');
  assert.match(html, /rel="manifest" href="\.\/manifest\.webmanifest"/);
  assert.match(pwa, /serviceWorker\.register\('\.\/sw\.js'/);
});

test('service worker refreshes cached app files from network and falls back offline', () => {
  const worker = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const pwa = fs.readFileSync(path.join(root, 'pwa.js'), 'utf8');
  assert.match(worker, /fetch\(event\.request\)/);
  assert.match(worker, /caches\.match\(event\.request\)/);
  assert.match(worker, /self\.skipWaiting\(\)/);
  assert.match(worker, /font/);
  assert.match(pwa, /window\.location\.reload\(\)/);
});

test('redesign ships one own dock player and a shared full-version sheet', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  const styles = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
  const worker = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

  assert.match(html, /id="player-dock"/);
  assert.match(html, /id="full-version-sheet"/);
  assert.match(html, /id="full-sheet-slot"/);
  assert.doesNotMatch(html, /id="listen"|class="top-listen"|id="artist-player"/);
  assert.doesNotMatch(html, /(?:youtube(?:-nocookie)?\.com\/embed|open\.spotify\.com\/embed)/);

  assert.equal((app.match(/new Audio\(/g) || []).length, 1);
  assert.match(app, /catalog\.fullPlaybackSource\(/);
  assert.match(app, /yandexEngineEmbedUrl/);
  assert.doesNotMatch(app, /youtube(?:-nocookie)?\.com|YouTube|ytimg/i);

  assert.match(styles, /--paper:\s*#F3EFE8/i);
  assert.match(styles, /--dock:\s*#151219/i);
  assert.match(styles, /--lime:\s*#D8F36A/i);
  assert.doesNotMatch(styles, /\.platform-card|\.artist-player|\.top-listen/);
  assert.match(styles, /\.yandex-engine[^{]*\{/);
  assert.match(styles, /\.sc-engine[^{]*\{[\s\S]*?left:\s*-9999px/);

  assert.match(worker, /julia-wolf-shell-v20/);
  assert.match(worker, /'\.\/app\.js'/);
  assert.match(worker, /'\.\/styles\.css'/);
});

test('covers play releases while titles and track toggles own the list panel', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.match(app, /data-play-release="\$\{esc\(release\.url\)\}"/);
  assert.match(app, /function playRelease\(release\)/);
  assert.match(app, /function syncCoverState\(\)/);
  assert.match(app, /started: false/);
  assert.match(app, /isCurrent && player\.started \? `Продолжить релиз/);
  assert.match(app, /function yearLabel\(value\)/);
  assert.match(app, /const PAUSE_SVG =/);
  assert.match(app, /heroPlay\.setAttribute\('aria-label'/);
  assert.doesNotMatch(app, /class="release-artist"/);
});

test('Yandex full versions play through the hidden engine controlled by the dock', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.match(app, /function hasYandex\(track\)/);
  assert.match(app, /function ensureYandexEngine\(\)/);
  assert.match(app, /function handleYandexMessage\(event\)/);
  assert.match(app, /event\.origin !== 'https:\/\/music\.yandex\.ru'/);
  assert.match(app, /event\.source !== frame\.contentWindow/);
  assert.match(app, /type: 'PAUSE'/);
  assert.match(app, /type: 'RESUME'/);
  assert.match(app, /function fullSourceFor\(track, release\)/);
  assert.match(app, /if \(hasYandex\(track\)\) \{/);
  assert.match(app, /window\.addEventListener\('message', handleYandexMessage\)/);
});

test('SoundCloud full tracks play first through the hidden widget engine', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.match(app, /function hasSoundcloud\(track\)/);
  assert.match(app, /function loadScApi\(\)/);
  assert.match(app, /https:\/\/w\.soundcloud\.com\/player\/api\.js/);
  assert.match(app, /catalog\.soundcloudWidgetUrl\(trackId\)/);
  assert.match(app, /SC\.Widget\(frame\)/);
  assert.match(app, /events\.PLAY_PROGRESS/);
  assert.match(app, /events\.FINISH/);
  assert.match(app, /widget\.seekTo\(Math\.round\(clamped \* 1000\)\)/);
  assert.match(app, /className = 'sc-engine'/);
  assert.match(app, /if \(hasSoundcloud\(track\)\) return null;/);
  assert.match(htmlMeta(), /preconnect" href="https:\/\/w\.soundcloud\.com"/);
  function htmlMeta() { return fs.readFileSync(path.join(root, 'index.html'), 'utf8'); }
});

test('remaining catalog tracks play full length through the proxied audio engine', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.match(app, /const ytEngine = \{/);
  assert.match(app, /function hasYt\(track\)/);
  assert.match(app, /function ytUrls\(track\)/);
  assert.match(app, /catalog\.ytTrackIdForTitle\(track\.title\)/);
  assert.match(app, /catalog\.ytAudioUrls\(id, itag\)/);
  assert.match(app, /function armYtTimeout\(\)/);
  assert.match(app, /function tryNextYtUrl\(\)/);
  assert.match(app, /function ytFail\(\)/);
  assert.match(app, /if \(hasYt\(track\)\) return null;/);
  assert.match(app, /function hasFull\(track\) \{\s*return hasSoundcloud\(track\) \|\| hasYt\(track\) \|\| hasYandex\(track\);/);
});

test('minimal quick-access controls: cover play, random track and compact grid', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const styles = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.match(html, /id="hero-random"[\s\S]*?<span>Случайный<\/span>/);
  assert.match(app, /function playRandomTrack\(\)/);
  assert.match(app, /heroRandom\.addEventListener\('click', playRandomTrack\)/);
  assert.match(styles, /\.cover-button \.cover-play\s*\{[^}]*opacity:\s*1/s);
  assert.match(styles, /\.release-grid\s*\{[^}]*repeat\(5,\s*minmax\(0,\s*1fr\)\)/s);
  assert.match(styles, /\.hero-random\s*\{[^}]*border-radius:\s*999px/s);
});

test('desktop shortcut uses the public URL and a portable icon name', () => {
  const shortcut = fs.readFileSync(path.join(root, 'Julia Wolf.url'), 'utf8');
  assert.match(shortcut, /URL=https:\/\/buzhzgod\.github\.io\/julia-wolf-music\//);
  assert.match(shortcut, /IconFile=(?:Julia Wolf\.ico|C:\\Users\\[^\r\n]+\\Julia Wolf\.ico)/);
  assert.ok(fs.existsSync(path.join(root, 'Julia Wolf.ico')));
});

test('minimal shell keeps a compact hero, sticky catalog bar and no duplicate hints', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const styles = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
  assert.match(html, /class="hero-latest"/);
  assert.match(html, /id="hero-cover"/);
  assert.match(html, /id="hero-release-title"/);
  assert.match(html, /id="hero-release-date"/);
  assert.match(html, /id="hero-play"[\s\S]*?<span>Слушать<\/span>/);
  assert.doesNotMatch(html, /hero-art|hero-star|hero-vinyl|hero-lead|hero-note|play-hint|source-note/);
  assert.match(styles, /\.catalog-bar\s*\{[^}]*position:\s*sticky/s);
  assert.doesNotMatch(styles, /\.hero-art|\.hero-star|\.hero-vinyl|\.hero-lead|\.hero-note|\.play-hint|\.source-note|\.release-artist/);
  const mobileRules = styles.slice(styles.indexOf('@media (max-width: 640px)'), styles.indexOf('@media (max-width: 400px)'));
  assert.match(mobileRules, /\.hero-kicker\s*\{\s*display:\s*none;\s*\}/);
});

test('upgrade P0-P3: deep links, track favorites, shuffle/repeat, sorting, coverage', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const state = fs.readFileSync(path.join(root, 'site-state.js'), 'utf8');
  const worker = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.match(app, /function syncUrl\(\)/);
  assert.match(app, /function applyInitialSelection\(\)/);
  assert.match(app, /function persistPlayer\(/);
  assert.match(app, /function toggleTrackFavorite\(/);
  assert.match(app, /function cycleRepeat\(\)/);
  assert.match(app, /function poolNeighbor\(/);
  assert.match(app, /function playLikedTracks\(/);
  assert.match(app, /ArrowLeft/);
  assert.match(app, /seekforward/);
  assert.match(app, /srcset="\$\{esc\(artworkFor\(release\.artwork, 300\)\)\}/);
  assert.match(state, /julia-wolf-track-favorites/);
  assert.match(state, /julia-wolf-player/);
  assert.match(html, /id="shuffle-button"/);
  assert.match(html, /id="repeat-button"/);
  assert.match(html, /id="favorite-track-button"/);
  assert.match(html, /id="sort-select"/);
  assert.match(html, /data-filter="liked"/);
  assert.match(html, /id="about"/);
  assert.ok(fs.existsSync(path.join(root, 'scripts', 'scan-soundcloud.cjs')));
  assert.match(worker, /staleWhileRevalidate/);
  assert.match(worker, /cacheFirst/);
});

test('polish: play-all action, panel-free state restore and compact mobile catalog bar', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const styles = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
  assert.match(html, /id="hero-all"[\s\S]*?<span>Все треки<\/span>/);
  assert.match(app, /function playAllTracks\(\)/);
  assert.match(app, /playbackMode = 'all'/);
  assert.match(app, /heroAll\.addEventListener\('click', playAllTracks\)/);
  assert.match(app, /options\.openPanel !== false/);
  assert.match(app, /if \(openPanel\) openReleaseUrl = release\.url;/);
  assert.match(app, /if \(shouldSyncUrl\) syncUrl\(\);/);
  assert.match(app, /\{ openPanel: fromLink, syncUrl: fromLink \}/);
  assert.match(app, /if \(!fromLink\) return;/);
  assert.match(app, /Нажмите на трек — играет полная версия/);
  assert.match(styles, /\.filter-group\s*\{[^}]*flex-wrap:\s*nowrap/s);
  assert.match(styles, /\.filter-group::-webkit-scrollbar\s*\{\s*display:\s*none;/);
  assert.match(html, /каждый трек играет целиком прямо на сайте/);
});

test('quality selector switches stream bitrate and persists the choice', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const styles = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
  const state = fs.readFileSync(path.join(root, 'site-state.js'), 'utf8');
  assert.match(html, /id="quality-select"/);
  assert.match(html, /<option value="lossless" selected>Lossless · макс\. качество<\/option>/);
  assert.match(html, /<option value="high">Высокое · 128 кбит\/с<\/option>/);
  assert.match(html, /<option value="low">Эконом · 48 кбит\/с<\/option>/);
  assert.match(app, /const qualitySelect = document\.getElementById\('quality-select'\);/);
  assert.match(app, /let audioQuality = 'lossless';/);
  assert.match(app, /function applyQualityChange\(\)/);
  assert.match(app, /catalog\.ytQualityItagChain\(audioQuality\)/);
  assert.match(app, /catalog\.ytAudioUrls\(id, itag\)/);
  assert.match(app, /storage\.saveQuality\(localStorage, audioQuality\)/);
  assert.match(app, /storage\.readQuality\(localStorage\)/);
  assert.match(app, /qualitySelect\.addEventListener\('change', applyQualityChange\)/);
  assert.match(state, /julia-wolf-quality/);
  assert.match(state, /function readQuality\(storage\)/);
  assert.match(state, /function saveQuality\(storage, quality\)/);
  assert.match(styles, /\.quality-select\s*\{/);
});

test('sound enhancement: Web Audio presets, CORS-safe stream binding and persistence', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const styles = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
  const state = fs.readFileSync(path.join(root, 'site-state.js'), 'utf8');
  assert.match(html, /id="sound-button"/);
  assert.match(html, /id="sound-sheet"/);
  assert.match(html, /data-sound="original" aria-pressed="false">Оригинал</);
  assert.match(html, /data-sound="studio" aria-pressed="false">Студия</);
  assert.match(html, /data-sound="warm" aria-pressed="false">Тёплый</);
  assert.match(html, /data-sound="bass" aria-pressed="false">Бас</);
  assert.match(html, /data-sound="vocal" aria-pressed="false">Вокал</);
  assert.match(app, /let audioSound = 'studio';/);
  assert.match(app, /const SOUND_PRESETS = \{/);
  assert.match(app, /function ensureDspGraph\(\)/);
  assert.match(app, /ctx\.createMediaElementSource\(audio\)/);
  assert.match(app, /comp\.knee\.value = 24/);
  assert.match(app, /function probeDspCors\(url\)/);
  assert.match(app, /function armNativeSource\(url\)/);
  assert.match(app, /function scheduleDspUpgrade\(url\)/);
  assert.match(app, /function applySoundChange\(next\)/);
  assert.match(app, /armNativeSource\(urls\[0\]\)/);
  assert.match(app, /armNativeSource\(track\.previewUrl\)/);
  assert.match(app, /armNativeSource\(urls\[nextIndex\]\)/);
  assert.match(app, /audio\.crossOrigin = 'anonymous'/);
  assert.match(app, /storage\.saveSound\(localStorage, audioSound\)/);
  assert.match(app, /storage\.readSound\(localStorage\)/);
  assert.match(app, /soundOpen/);
  assert.match(state, /julia-wolf-sound/);
  assert.match(state, /function readSound\(storage\)/);
  assert.match(state, /function saveSound\(storage, sound\)/);
  assert.match(styles, /\.sound-preset\s*\{/);
  assert.match(styles, /\.sound-preset\[aria-pressed="true"\]/);
});
