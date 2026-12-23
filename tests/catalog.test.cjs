const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeReleases, spotifyEmbedUrl, spotifyAlbumEmbedUrl, spotifyAlbumIdForTitle, youtubeEmbedUrl, youtubeVideoIdForTitle } = require('../catalog.js');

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
