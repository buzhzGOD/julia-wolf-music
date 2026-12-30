const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeReleases, spotifyEmbedUrl, spotifyAlbumEmbedUrl, spotifyAlbumIdForTitle, spotifyTrackIdForTitle, youtubeEmbedUrl, youtubeVideoIdForTitle, ytQualityKey, ytQualityItagChain, yandexAlbumEmbedUrl, yandexTrackEmbedUrl, yandexEngineEmbedUrl, yandexAlbumIdForTitle, yandexTrackIdForTitle, soundcloudTrackIdForTitle, soundcloudWidgetUrl, youtubeTrackIdForTitle, youtubeAudioUrls, fullPlaybackSource, displayTitle, releaseKind, formatReleaseCount } = require('../catalog.js');

test('keeps Julia Wolf releases and sorts newest first', () => {
  const releases = normalizeReleases([
    { wrapperType: 'artist', artistName: 'Julia Wolf' },
    { wrapperType: 'collection', artistName: 'Julia Wolf', collectionName: 'Older', releaseDate: '2024-01-01', collectionViewUrl: 'https://music.apple.com/old' },
    { wrapperType: 'collection', artistName: 'Drake', collectionName: 'Other artist', releaseDate: '2026-01-01', collectionViewUrl: 'https://music.apple.com/other' },
    { wrapperType: 'collection', artistName: 'Drake, Julia Wolf & Yeat', collectionName: 'Collaboration', releaseDate: '2025-01-01', collectionViewUrl: 'https://music.apple.com/collab' },
    { wrapperType: 'collection', artistName: 'Julia Wolf', collectionName: 'Newest', releaseDate: '2026-01-01', collectionViewUrl: 'https://music.apple.com/new' },
  ]);

  assert.deepEqual(releases.map(({ title }) => title), ['Newest', 'Collaboration', 'Older']);
});

test('ignores malformed records and releases without an Apple Music link', () => {
  const releases = normalizeReleases([
    null,
    { wrapperType: 'collection', artistName: 'Julia Wolf', collectionName: 'No link', releaseDate: '2026-01-01' },
    { wrapperType: 'collection', artistName: 'Julia Wolf', collectionName: 'Valid', releaseDate: '2026-01-01', collectionViewUrl: 'https://music.apple.com/valid' },
  ]);

  assert.deepEqual(releases.map(({ title }) => title), ['Valid']);
});

test('normalizes invalid dates and rejects links outside Apple Music', () => {
  const releases = normalizeReleases([
    { wrapperType: 'collection', artistName: 'Julia Wolf', collectionName: 'Valid link', releaseDate: 'not-a-date', collectionViewUrl: 'https://music.apple.com/valid' },
    { wrapperType: 'collection', artistName: 'Julia Wolf', collectionName: 'Unsafe link', releaseDate: '2026-01-01', collectionViewUrl: 'javascript:alert(1)' },
  ]);

  assert.equal(releases.length, 1);
  assert.equal(releases[0].date, '');
  assert.equal(releases[0].artwork, '');
});

test('rejects artwork URLs outside Apple image hosting', () => {
  const releases = normalizeReleases([
    { wrapperType: 'collection', artistName: 'Julia Wolf', collectionName: 'Unsafe art', releaseDate: '2026-01-01', collectionViewUrl: 'https://music.apple.com/valid', artworkUrl100: 'javascript:alert(1)' },
  ]);

  assert.equal(releases[0].artwork, '');
});

test('keeps only safe official Apple track previews inside each release', () => {
  const releases = normalizeReleases([{
    wrapperType: 'collection', artistName: 'Julia Wolf', collectionName: 'Release', collectionViewUrl: 'https://music.apple.com/release',
    tracks: [
      { title: 'Playable', artist: 'Julia Wolf', url: 'https://music.apple.com/track', previewUrl: 'https://audio-ssl.itunes.apple.com/sample.m4a', trackNumber: 1, spotifyId: '2Ui2JtVjnbHZuExldryCOA' },
      { title: 'Unsafe Spotify ID', artist: 'Julia Wolf', url: 'https://music.apple.com/track3', previewUrl: '', trackNumber: 3, spotifyId: 'javascript:alert(1)' },
      { title: 'Unsafe preview', artist: 'Julia Wolf', url: 'https://music.apple.com/track2', previewUrl: 'javascript:alert(1)', trackNumber: 2 },
    ],
  }]);

  assert.deepEqual(releases[0].tracks, [
    { title: 'Playable', artist: 'Julia Wolf', url: 'https://music.apple.com/track', previewUrl: 'https://audio-ssl.itunes.apple.com/sample.m4a', trackNumber: 1, spotifyId: '2Ui2JtVjnbHZuExldryCOA' },
    { title: 'Unsafe preview', artist: 'Julia Wolf', url: 'https://music.apple.com/track2', previewUrl: '', trackNumber: 2, spotifyId: '' },
    { title: 'Unsafe Spotify ID', artist: 'Julia Wolf', url: 'https://music.apple.com/track3', previewUrl: '', trackNumber: 3, spotifyId: '' },
  ]);
});

test('attaches official Spotify album IDs by normalized release title', () => {
  const releases = normalizeReleases([
    { wrapperType: 'collection', artistName: 'Julia Wolf', collectionName: 'lamb (feat. Kellin Quinn) - Single', releaseDate: '2026-01-01T00:00:00Z', collectionViewUrl: 'https://music.apple.com/us/album/lamb/1', kind: 'album' },
    { wrapperType: 'collection', artistName: 'Julia Wolf', collectionName: 'WITH ME [Crankdat Remix] - Single', releaseDate: '2025-12-01T00:00:00Z', collectionViewUrl: 'https://music.apple.com/us/album/with-me/2', kind: 'album' },
    { wrapperType: 'collection', artistName: 'Julia Wolf', collectionName: 'Total Unknown - Single', releaseDate: '2025-11-01T00:00:00Z', collectionViewUrl: 'https://music.apple.com/us/album/unknown/3', kind: 'album' },
  ]);
  assert.equal(releases[0].spotifyAlbumId, '6q5Ifer7omoq9iBJ6tADaP');
  assert.equal(releases[1].spotifyAlbumId, '3gHTcUva1zhO2SZHu6dxa8');
  assert.equal(releases[2].spotifyAlbumId, '');
});

test('maps a release title to an official Spotify album ID without full normalization', () => {
  assert.equal(spotifyAlbumIdForTitle('lamb (feat. Kellin Quinn) - Single'), '6q5Ifer7omoq9iBJ6tADaP');
  assert.equal(spotifyAlbumIdForTitle('WITH ME [Crankdat Remix] - Single'), '3gHTcUva1zhO2SZHu6dxa8');
  assert.equal(spotifyAlbumIdForTitle('Total Unknown - Single'), '');
  assert.equal(spotifyAlbumIdForTitle(''), '');
});

test('builds Spotify album embeds only from a valid official album ID', () => {
  assert.equal(spotifyAlbumEmbedUrl('6q5Ifer7omoq9iBJ6tADaP'), 'https://open.spotify.com/embed/album/6q5Ifer7omoq9iBJ6tADaP?utm_source=generator');
  assert.equal(spotifyAlbumEmbedUrl('bad'), '');
});

test('builds Spotify embeds only from a valid official track ID', () => {
  assert.equal(spotifyEmbedUrl('2Ui2JtVjnbHZuExldryCOA'), 'https://open.spotify.com/embed/track/2Ui2JtVjnbHZuExldryCOA?utm_source=generator');
  assert.equal(spotifyEmbedUrl('javascript:alert(1)'), '');
});

test('maps additional official Spotify albums and YouTube fallbacks by normalized title', () => {
  assert.equal(spotifyAlbumIdForTitle('Deep End - Single'), '7szpMHMU4ZOz5bkttY9spE');
  assert.equal(spotifyAlbumIdForTitle('Hydra - Single'), '35Q1l3VWkjiFnxXfxJrxNk');
  assert.equal(spotifyAlbumIdForTitle('Wolf - EP'), '5xLJGKDVb5UZkNMSSyAEqb');
  assert.equal(spotifyAlbumIdForTitle('Girls In Purgatory (Full Moon Edition)'), '08hQYW3XbwAhtHO0lA69Ia');
  assert.equal(youtubeVideoIdForTitle('Ghost - Single'), 'baFePA3Nhq8');
  assert.equal(youtubeVideoIdForTitle('Hydra (Stripped) - Single'), 'vtFg7M-n7IE');
  assert.equal(youtubeVideoIdForTitle('Unknown - Single'), '');
});

test('builds YouTube embeds only from a valid video ID', () => {
  assert.equal(youtubeEmbedUrl('baFePA3Nhq8'), 'https://www.youtube.com/embed/baFePA3Nhq8?autoplay=1&rel=0');
  assert.equal(youtubeEmbedUrl('bad'), '');
  assert.equal(youtubeEmbedUrl('javascript:'), '');
});

test('normalizeReleases attaches a YouTube fallback when no Spotify album exists', () => {
  const releases = normalizeReleases([
    { wrapperType: 'collection', artistName: 'Julia Wolf', collectionName: 'Ghost - Single', releaseDate: '2024-01-01', collectionViewUrl: 'https://music.apple.com/ghost' },
  ]);
  assert.equal(releases[0].spotifyAlbumId, '');
  assert.equal(releases[0].youtubeVideoId, 'baFePA3Nhq8');
});

test('formats display titles, release kinds and Russian release counts', () => {
  assert.equal(displayTitle('WITH ME [Crankdat Remix] - Single'), 'WITH ME (Crankdat Remix)');
  assert.equal(displayTitle('Wolf - EP'), 'Wolf');
  assert.equal(displayTitle('Girls In Purgatory'), 'Girls In Purgatory');
  assert.equal(releaseKind('Deep End - Single'), 'single');
  assert.equal(releaseKind('Wolf - EP'), 'ep');
  assert.equal(releaseKind('Girls In Purgatory'), 'album');
  assert.equal(formatReleaseCount(0), '0 релизов');
  assert.equal(formatReleaseCount(1), '1 релиз');
  assert.equal(formatReleaseCount(2), '2 релиза');
  assert.equal(formatReleaseCount(5), '5 релизов');
  assert.equal(formatReleaseCount(11), '11 релизов');
  assert.equal(formatReleaseCount(21), '21 релиз');
  assert.equal(formatReleaseCount(53), '53 релиза');
});

test('maps top track titles to official Spotify track IDs at runtime', () => {
  assert.equal(spotifyTrackIdForTitle('DOG HOUSE'), '47Sa7pC00F7D5Z0i7HC5la');
  assert.equal(spotifyTrackIdForTitle('WITH ME (Crankdat Remix)'), '0CNeSfSqaXGDkTKOG8soRk');
  assert.equal(spotifyTrackIdForTitle('In My Room (Acoustic)'), '5wht91j4wnPotO8iClHkI3');
  assert.equal(spotifyTrackIdForTitle('In My Room VIP'), '');
  assert.equal(spotifyTrackIdForTitle('Unknown Song'), '');
  const releases = normalizeReleases([{
    wrapperType: 'collection', artistName: 'Julia Wolf', collectionName: 'In My Room - Single', collectionViewUrl: 'https://music.apple.com/in-my-room',
    tracks: [{ title: 'IN MY ROOM', artist: 'Julia Wolf', url: 'https://music.apple.com/track', previewUrl: '', trackNumber: 1 }],
  }]);
  assert.equal(releases[0].tracks[0].spotifyId, '2Ui2JtVjnbHZuExldryCOA');
});

test('dedupes cleaned re-releases, preferring explicit and then the earliest date', () => {
  const base = { wrapperType: 'collection', artistName: 'Drake, Julia Wolf & Yeat', collectionName: 'DOG HOUSE - Single' };
  const releases = normalizeReleases([
    { ...base, releaseDate: '2025-09-10', collectionExplicitness: 'cleaned', collectionViewUrl: 'https://music.apple.com/cleaned' },
    { ...base, releaseDate: '2025-09-09', collectionExplicitness: 'explicit', collectionViewUrl: 'https://music.apple.com/explicit' },
    { wrapperType: 'collection', artistName: 'Julia Wolf', collectionName: 'Old Song - Single', releaseDate: '2024-02-01', collectionExplicitness: 'cleaned', collectionViewUrl: 'https://music.apple.com/late' },
    { wrapperType: 'collection', artistName: 'Julia Wolf', collectionName: 'Old Song - Single', releaseDate: '2024-01-01', collectionExplicitness: 'cleaned', collectionViewUrl: 'https://music.apple.com/early' },
    { wrapperType: 'collection', artistName: 'Julia Wolf & Badger', collectionName: 'In My Room - Single', releaseDate: '2025-06-01', collectionViewUrl: 'https://music.apple.com/collab' },
    { wrapperType: 'collection', artistName: 'Julia Wolf', collectionName: 'In My Room - Single', releaseDate: '2024-06-01', collectionViewUrl: 'https://music.apple.com/solo' },
  ]);
  assert.deepEqual(releases.map(({ url }) => url), ['https://music.apple.com/explicit', 'https://music.apple.com/collab', 'https://music.apple.com/solo', 'https://music.apple.com/early']);
  assert.equal('_explicit' in releases[0], false);
});

test('maps verified Yandex Music albums and tracks for playback in Russia', () => {
  assert.equal(yandexAlbumIdForTitle('PRESSURE - Single'), '41189272');
  assert.equal(yandexAlbumIdForTitle('Good Thing We Stayed - EP'), '24588233');
  assert.equal(yandexAlbumIdForTitle('DOG HOUSE - Single'), '38126925');
  assert.equal(yandexAlbumIdForTitle('iris - Single'), '36642807');
  assert.equal(yandexAlbumIdForTitle('Hot Killer - Single'), '22789382');
  assert.equal(yandexAlbumIdForTitle('In My Room - Single'), '');
  assert.equal(yandexAlbumIdForTitle('Unknown Album'), '');
  assert.equal(yandexTrackIdForTitle('My Way - Single'), '149733826');
  assert.equal(yandexTrackIdForTitle('Wings'), '142875974');
  assert.equal(yandexTrackIdForTitle('WITH ME'), '148462330');
  assert.equal(yandexTrackIdForTitle('Get Off My - Single'), '107609045');
  assert.equal(yandexTrackIdForTitle('In My Room'), '149347929');
  assert.equal(yandexTrackIdForTitle('Pearl'), '149347918');
  assert.equal(yandexTrackIdForTitle('Fingernails'), '149347920');
  assert.equal(yandexTrackIdForTitle('Kill You Off'), '149347914');
  assert.equal(yandexTrackIdForTitle('WITH ME (Crankdat Remix)'), '');
});

test('builds Yandex Music embeds only from numeric IDs', () => {
  assert.equal(yandexAlbumEmbedUrl('41189272'), 'https://music.yandex.ru/iframe/#album/41189272');
  assert.equal(yandexTrackEmbedUrl('149733826'), 'https://music.yandex.ru/iframe/#track/149733826');
  assert.equal(yandexAlbumEmbedUrl('abc'), '');
  assert.equal(yandexAlbumEmbedUrl('12345'), '');
  assert.equal(yandexTrackEmbedUrl('javascript:alert(1)'), '');
  assert.equal(yandexTrackEmbedUrl('1234567890123'), '');
  assert.equal(
    yandexEngineEmbedUrl('149347918', 'https://buzhzgod.github.io'),
    'https://music.yandex.ru/iframe/?parentOrigin=https%3A%2F%2Fbuzhzgod.github.io&display=bandlink-wiki&autoplay=1#track/149347918',
  );
  assert.equal(yandexEngineEmbedUrl('149347918', 'https://buzhzgod.github.io/path'), '');
  assert.equal(yandexEngineEmbedUrl('abc', 'https://buzhzgod.github.io'), '');
  assert.equal(yandexEngineEmbedUrl('149347918', 'javascript:alert(1)'), '');
});

test('chooses full playback source with Yandex priority and Spotify fallback', () => {
  const single = { title: 'WITH ME - Single' };
  const withMe = fullPlaybackSource({ title: 'WITH ME', spotifyId: '2LwVs4VcKzTgeqM0QaXDvh', url: 'https://music.apple.com/us/album/x?i=1' }, single);
  assert.equal(withMe.service, 'yandex');
  assert.equal(withMe.id, '148462330');
  const spotifyTrack = fullPlaybackSource({ title: 'IN MY ROOM', spotifyId: '2Ui2JtVjnbHZuExldryCOA' }, { title: '2MUCHPRESSURE' });
  assert.equal(spotifyTrack.service, 'yandex');
  assert.equal(spotifyTrack.id, '149347929');
  const spotifyOnlyTrack = fullPlaybackSource({ title: 'In My Room (Acoustic)' }, { title: 'In My Room (Acoustic) - Single' });
  assert.deepEqual(spotifyOnlyTrack, {
    service: 'spotify', label: 'Spotify', type: 'track', id: '5wht91j4wnPotO8iClHkI3',
    embedUrl: 'https://open.spotify.com/embed/track/5wht91j4wnPotO8iClHkI3?utm_source=generator',
    href: 'https://open.spotify.com/track/5wht91j4wnPotO8iClHkI3', height: 152,
  });

  const yandexTrack = fullPlaybackSource({ title: 'My Way', spotifyId: '2LwVs4VcKzTgeqM0QaXDvh' }, single);
  assert.equal(yandexTrack.service, 'yandex');
  assert.equal(yandexTrack.type, 'track');
  assert.equal(yandexTrack.label, 'Яндекс Музыка');
  assert.equal(yandexTrack.id, '149733826');
  assert.equal(yandexTrack.embedUrl, 'https://music.yandex.ru/iframe/#track/149733826');
  assert.equal(yandexTrack.href, 'https://music.yandex.ru/track/149733826');
  assert.equal(yandexTrack.height, 220);

  const yandexAlbum = fullPlaybackSource({ title: "Unmatched Song" }, { title: 'PRESSURE - Single' });
  assert.equal(yandexAlbum.service, 'yandex');
  assert.equal(yandexAlbum.type, 'album');
  assert.equal(yandexAlbum.id, '41189272');
  assert.equal(yandexAlbum.embedUrl, 'https://music.yandex.ru/iframe/#album/41189272');
  assert.equal(yandexAlbum.href, 'https://music.yandex.ru/album/41189272');
  assert.equal(yandexAlbum.height, 220);
  const yandexPearl = fullPlaybackSource({ title: 'Pearl', spotifyId: '7Cs6hyQ9Ecyjejra0PTJnl' }, { title: 'PRESSURE - Single' });
  assert.equal(yandexPearl.service, 'yandex');
  assert.equal(yandexPearl.type, 'track');
  assert.equal(yandexPearl.id, '149347918');

  const spotifyAlbum = fullPlaybackSource({ title: 'Unmatched' }, { title: 'R.I.P. to the Club - Single' });
  assert.equal(spotifyAlbum.service, 'spotify');
  assert.equal(spotifyAlbum.type, 'album');
  assert.equal(spotifyAlbum.id, '4Gvuo7jc2LcXCJFlH5Oqb3');
  assert.equal(spotifyAlbum.embedUrl, 'https://open.spotify.com/embed/album/4Gvuo7jc2LcXCJFlH5Oqb3?utm_source=generator');
  assert.equal(spotifyAlbum.href, 'https://open.spotify.com/album/4Gvuo7jc2LcXCJFlH5Oqb3');
  assert.equal(spotifyAlbum.height, 352);

  assert.equal(fullPlaybackSource({ title: 'In My Room VIP', url: 'https://music.apple.com/us/album/x?i=1' }, { title: 'In My Room VIP - Single' }), null);
  assert.equal(fullPlaybackSource(null, single), null);
  assert.equal(fullPlaybackSource({ title: 'No Such Track', spotifyId: 'bad' }, { title: 'Unknown' }), null);
});

test('maps verified official YouTube alternatives for releases unavailable on Yandex', () => {
  assert.equal(youtubeVideoIdForTitle('In My Way - Single'), 'aWdpIC5R0DY');
  assert.equal(youtubeVideoIdForTitle('Deep End - Single'), 'yGrOgu7NDJg');
  assert.equal(youtubeVideoIdForTitle('Hydra'), 'lnjB6JB69o8');
  assert.equal(youtubeVideoIdForTitle('MagSafe - Acoustic'), '3ibKoMJUpsM');
  assert.equal(youtubeVideoIdForTitle('Checkmate'), 'vmn17wpkPpM');
  assert.equal(youtubeVideoIdForTitle('Bottle of Advil'), 'ucvnq1uSqmg');
  assert.equal(youtubeVideoIdForTitle('In My Room'), '');
  assert.equal(youtubeVideoIdForTitle('WITH ME'), '');
  assert.equal(youtubeVideoIdForTitle('Not an official song'), '');
});

test('maps free full-length SoundCloud uploads and builds widget URLs from numeric ids', () => {
  assert.equal(soundcloudTrackIdForTitle('Chlorine'), '824007904');
  assert.equal(soundcloudTrackIdForTitle('Gigi Hadid (Cami interlude) [feat. Cami Capello]'), '1118396476');
  assert.equal(soundcloudTrackIdForTitle('Goodnight (Cami interlude) [feat. Cami Capello]'), '1118396512');
  assert.equal(soundcloudTrackIdForTitle('R.I.P. to the Club'), '1221122917');
  assert.equal(soundcloudTrackIdForTitle('WITH ME'), '2272909130');
  assert.equal(soundcloudTrackIdForTitle('WITH ME (Crankdat Remix)'), '2427880494');
  assert.equal(soundcloudTrackIdForTitle('Play It Safe (Stripped)'), '879463288');
  assert.equal(soundcloudTrackIdForTitle('Not an official song'), '');
  assert.equal(soundcloudTrackIdForTitle(''), '');

  const url = soundcloudWidgetUrl('824007904');
  assert.equal(url, 'https://w.soundcloud.com/player/?url=https%3A%2F%2Fapi.soundcloud.com%2Ftracks%2F824007904&auto_play=true&hide_related=true&show_comments=false&show_user=false&show_reposts=false&visual=false&show_artwork=false');
  assert.equal(soundcloudWidgetUrl('javascript:alert(1)'), '');
  assert.equal(soundcloudWidgetUrl(''), '');
});

test('maps full-length audio for every catalog title and builds proxy stream URLs', () => {
  assert.equal(youtubeTrackIdForTitle('lamb (feat. Kellin Quinn)'), 'S6XpZqs6WY4');
  assert.equal(youtubeTrackIdForTitle('Deep End'), 'yGrOgu7NDJg');
  assert.equal(youtubeTrackIdForTitle('DOG HOUSE'), 'NESMSBcqfVI');
  assert.equal(youtubeTrackIdForTitle('My Way'), 'A-XEsSrLYLA');
  assert.equal(youtubeTrackIdForTitle('KILL YOU OFF'), 'WzG_t5LpIRs');
  assert.equal(youtubeTrackIdForTitle('Kill You Off'), 'BgiFra3G5Xc');
  assert.equal(youtubeTrackIdForTitle('IN MY ROOM'), 'fPMsAIld9Ss');
  assert.equal(youtubeTrackIdForTitle('In My Room'), 'AhaISeg6zpE');
  assert.equal(youtubeTrackIdForTitle('Wings'), 'NVQaVSXT-g8');
  assert.equal(youtubeTrackIdForTitle('Bottle of Advil'), 'ucvnq1uSqmg');
  assert.equal(youtubeTrackIdForTitle('Not an official song'), '');

  const urls = youtubeAudioUrls('S6XpZqs6WY4');
  assert.ok(urls.length >= 1);
  assert.equal(urls[0], 'https://yt.chocolatemoo53.com/latest_version?id=S6XpZqs6WY4&itag=140&local=true');
  assert.deepEqual(youtubeAudioUrls('bad'), []);
});

test('builds Apple Music-style quality tiers with compatible itag fallbacks', () => {
  assert.deepEqual(ytQualityItagChain('lossless'), ['251', '140']);
  assert.deepEqual(ytQualityItagChain('high'), ['140', '139']);
  assert.deepEqual(ytQualityItagChain('low'), ['139', '140']);
  assert.deepEqual(ytQualityItagChain('standard'), ['140', '139']);
  assert.equal(ytQualityKey('lossless'), 'lossless');
  assert.equal(ytQualityKey('low'), 'low');
  assert.equal(ytQualityKey('standard'), 'high');
  assert.equal(ytQualityKey('bogus'), 'lossless');
  assert.equal(ytQualityKey(''), 'lossless');

  const lossless = youtubeAudioUrls('S6XpZqs6WY4', '251');
  assert.equal(lossless[0], 'https://yt.chocolatemoo53.com/latest_version?id=S6XpZqs6WY4&itag=251&local=true');
  const low = youtubeAudioUrls('S6XpZqs6WY4', '139');
  assert.equal(low[0], 'https://yt.chocolatemoo53.com/latest_version?id=S6XpZqs6WY4&itag=139&local=true');
  assert.equal(youtubeAudioUrls('S6XpZqs6WY4', '999')[0].includes('itag=140'), true);
  assert.equal(youtubeAudioUrls('S6XpZqs6WY4', '140;alert(1)')[0].includes('itag=140'), true);
});
