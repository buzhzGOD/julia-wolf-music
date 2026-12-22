(function (root) {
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
      }))
      .sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { normalizeReleases };
  if (root) root.JuliaWolfCatalog = { normalizeReleases };
})(typeof globalThis === 'undefined' ? this : globalThis);
