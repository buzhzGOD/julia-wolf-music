(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.JuliaWolfState = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const FAVORITES_KEY = 'julia-wolf-favorites';
  const TRACK_FAVORITES_KEY = 'julia-wolf-track-favorites';
  const CATALOG_KEY = 'julia-wolf-catalog';
  const PLAYER_KEY = 'julia-wolf-player';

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

  function readTrackFavorites(storage) {
    return readArray(storage, TRACK_FAVORITES_KEY).filter((value) => typeof value === 'string');
  }

  function toggleTrackFavorite(storage, key) {
    const list = readTrackFavorites(storage);
    const next = list.includes(key) ? list.filter((value) => value !== key) : [...list, key];
    writeArray(storage, TRACK_FAVORITES_KEY, next);
    return next;
  }

  function readPlayer(storage) {
    try {
      const value = JSON.parse(storage.getItem(PLAYER_KEY) || 'null');
      return value && typeof value === 'object' ? value : null;
    } catch {
      return null;
    }
  }

  function savePlayer(storage, state) {
    if (!state || typeof state !== 'object') return;
    try { storage.setItem(PLAYER_KEY, JSON.stringify(state)); } catch {}
  }

  function readCatalog(storage) { return readArray(storage, CATALOG_KEY); }
  function saveCatalog(storage, catalog) { writeArray(storage, CATALOG_KEY, catalog); }

  const QUALITY_KEY = 'julia-wolf-quality';
  const QUALITIES = ['lossless', 'high', 'low'];
  function readQuality(storage) {
    try {
      const value = storage.getItem(QUALITY_KEY);
      if (value === 'standard') return 'high';
      return QUALITIES.includes(value) ? value : '';
    } catch {
      return '';
    }
  }
  function saveQuality(storage, quality) {
    if (!QUALITIES.includes(quality)) return;
    try { storage.setItem(QUALITY_KEY, quality); } catch {}
  }

  const SOUND_KEY = 'julia-wolf-sound';
  const SOUNDS = ['original', 'studio', 'warm', 'bass', 'vocal'];
  function readSound(storage) {
    try {
      const value = storage.getItem(SOUND_KEY);
      return SOUNDS.includes(value) ? value : '';
    } catch {
      return '';
    }
  }
  function saveSound(storage, sound) {
    if (!SOUNDS.includes(sound)) return;
    try { storage.setItem(SOUND_KEY, sound); } catch {}
  }

  return {
    readFavorites, toggleFavorite, readTrackFavorites, toggleTrackFavorite, readPlayer, savePlayer,
    readCatalog, saveCatalog, readQuality, saveQuality, readSound, saveSound,
  };
});
