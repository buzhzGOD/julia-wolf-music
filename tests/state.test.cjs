const test = require('node:test');
const assert = require('node:assert/strict');
const { readFavorites, toggleFavorite, readCatalog, saveCatalog } = require('../site-state.js');

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test('favorites persist and toggle independently', () => {
  const storage = memoryStorage();
  assert.deepEqual(toggleFavorite(storage, 'release-a'), ['release-a']);
  assert.deepEqual(toggleFavorite(storage, 'release-b'), ['release-a', 'release-b']);
  assert.deepEqual(toggleFavorite(storage, 'release-a'), ['release-b']);
  assert.deepEqual(readFavorites(storage), ['release-b']);
});

test('corrupt saved data falls back to an empty collection', () => {
  const storage = memoryStorage({ 'julia-wolf-favorites': '{bad json' });
  assert.deepEqual(readFavorites(storage), []);
  assert.deepEqual(readCatalog(storage), []);
});

test('catalog cache round-trips through local storage', () => {
  const storage = memoryStorage();
  const records = [{ wrapperType: 'collection', collectionName: 'Test' }];
  saveCatalog(storage, records);
  assert.deepEqual(readCatalog(storage), records);
});
