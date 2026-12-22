(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.JuliaWolfState = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const FAVORITES_KEY = 'julia-wolf-favorites';
  const CATALOG_KEY = 'julia-wolf-catalog';

  function readArray(storage, key) {
    try {
      const value = JSON.parse(storage.getItem(key) || '[]');
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  }

  function writeArray(storage, key, value) {
    try { storage.setItem(key, JSON.stringify(value)); } catch {}
  }

  function readFavorites(storage) {
    return readArray(storage, FAVORITES_KEY).filter((value) => typeof value === 'string');
  }

  function toggleFavorite(storage, id) {
    const favorites = readFavorites(storage);
    const next = favorites.includes(id) ? favorites.filter((value) => value !== id) : [...favorites, id];
    writeArray(storage, FAVORITES_KEY, next);
    return next;
  }

  function readCatalog(storage) { return readArray(storage, CATALOG_KEY); }
  function saveCatalog(storage, catalog) { writeArray(storage, CATALOG_KEY, catalog); }

  return { readFavorites, toggleFavorite, readCatalog, saveCatalog };
});
