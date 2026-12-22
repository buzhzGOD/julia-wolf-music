const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeReleases, spotifyEmbedUrl } = require('../catalog.js');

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

test('builds Spotify embeds only from a valid official track ID', () => {
  assert.equal(spotifyEmbedUrl('2Ui2JtVjnbHZuExldryCOA'), 'https://open.spotify.com/embed/track/2Ui2JtVjnbHZuExldryCOA?utm_source=generator');
  assert.equal(spotifyEmbedUrl('javascript:alert(1)'), '');
});
