(function (root) {
  function spotifyEmbedUrl(id) {
    return /^[A-Za-z0-9]{22}$/.test(id || '') ? `https://open.spotify.com/embed/track/${id}?utm_source=generator` : '';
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

  if (typeof module !== 'undefined' && module.exports) module.exports = { normalizeReleases, spotifyEmbedUrl };
  if (root) root.JuliaWolfCatalog = { normalizeReleases, spotifyEmbedUrl };
})(typeof globalThis === 'undefined' ? this : globalThis);
