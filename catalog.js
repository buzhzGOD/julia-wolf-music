(function (root) {
  const SPOTIFY_ALBUMS = {
    'with me (crankdat remix)': '3gHTcUva1zhO2SZHu6dxa8',
    'pressure': '4vIzHHL3D8TacHTRQzYIYe',
    'in my room': '6NOGTCUjEgYcF3UZsaFEpB',
    'dog house': '3r4vAHYjjrGp84E0g909W6',
    'lamb (feat. kellin quinn)': '6q5Ifer7omoq9iBJ6tADaP',
    'iris': '3zPK1g3Cctift1J1G8EHBs',
    'in my room (acoustic)': '6qXyqNmQlDSGgDtKHrMMlf',
    'wishbone': '46KhJQ4cb4L4XHG0Cf6s38',
    'last summer': '3gxAeCDk7O5wpQcKb34IYB',
    'good thing we stayed': '5dD6Wiq5qbFX0hNoFlQpkX',
    'adl': '6sKe2lWmQxRYhhUnN7dln3',
    'ctrl escape': '3M5cmrMP6IkqcrpHKOwO6e',
    'the indomitable human spirit': '0b2X0hMvpZJRKItQIqdDcd',
    'existential crisis': '2UFZRUF2iKpdAqdzmwdE0k',
    'the indomitable human spirit (deluxe)': '6NKa2bilK8wHrtua9QbXg4',
    'dread': '233secapP2hwkOG4P1IpFr',
    'i feel everything': '18F60nsdKBUr0twtBqWK3o',
    'wishbone (disfiguring the goddess remix)': '7d7Ofl1igwsmkG2vEeJpS1',
  };
  const normTitle = (value) => String(value).toLocaleLowerCase('ru')
    .replace(/[\[\]]/g, (c) => (c === '[' ? '(' : ')'))
    .replace(/\s*-\s*(single|ep)$/, '')
    .replace(/\s+/g, ' ').trim();
  function spotifyAlbumEmbedUrl(id) {
    return /^[A-Za-z0-9]{22}$/.test(id || '') ? `https://open.spotify.com/embed/album/${id}?utm_source=generator` : '';
  }
  function spotifyEmbedUrl(id) {
    return /^[A-Za-z0-9]{22}$/.test(id || '') ? `https://open.spotify.com/embed/track/${id}?utm_source=generator` : '';
  }

  function spotifyAlbumIdForTitle(title) {
    return SPOTIFY_ALBUMS[normTitle(title || '')] || '';
  }
  function normalizeReleases(records) {
    return (Array.isArray(records) ? records : [])
      .filter((item) => item && item.wrapperType === 'collection')
      .filter((item) => typeof item.artistName === 'string' && /\bjulia\s+wolf\b/i.test(item.artistName))
      .filter((item) => typeof item.collectionName === 'string' && typeof item.collectionViewUrl === 'string' && /^https:\/\/music\.apple\.com\//i.test(item.collectionViewUrl))
      .map((item) => ({
        title: item.collectionName,
        artist: item.artistName,
        date: item.releaseDate && Number.isFinite(Date.parse(item.releaseDate)) ? item.releaseDate : '',
        artwork: typeof item.artworkUrl100 === 'string' && /^https:\/\/is\d+-ssl\.mzstatic\.com\//i.test(item.artworkUrl100) ? item.artworkUrl100 : '',
        url: item.collectionViewUrl,
        spotifyAlbumId: spotifyAlbumIdForTitle(item.collectionName),
        tracks: (Array.isArray(item.tracks) ? item.tracks : []).filter((track) => track && typeof track.title === 'string' && typeof track.artist === 'string' && /^https:\/\/music\.apple\.com\//i.test(track.url) && Number.isInteger(track.trackNumber) && track.trackNumber > 0).map((track) => ({
          title: track.title,
          artist: track.artist,
          url: track.url,
          previewUrl: /^https:\/\/audio-ssl\.itunes\.apple\.com\//i.test(track.previewUrl || '') ? track.previewUrl : '',
          trackNumber: track.trackNumber,
          spotifyId: /^[A-Za-z0-9]{22}$/.test(track.spotifyId || '') ? track.spotifyId : '',
        })).sort((a, b) => a.trackNumber - b.trackNumber),
      }))
      .sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { normalizeReleases, spotifyEmbedUrl, spotifyAlbumEmbedUrl, spotifyAlbumIdForTitle };
  if (root) root.JuliaWolfCatalog = { normalizeReleases, spotifyEmbedUrl, spotifyAlbumEmbedUrl, spotifyAlbumIdForTitle };
})(typeof globalThis === 'undefined' ? this : globalThis);
