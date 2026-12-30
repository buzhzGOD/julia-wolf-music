#!/usr/bin/env node
/* Weekly-maintenance helper: reports how many catalog tracks have a free
 * full-length SoundCloud source and suggests new ALLOW mappings.
 * Usage: node scripts/scan-soundcloud.cjs [--json]
 */
const fs = require('fs');
const path = require('path');
const catalog = require('../catalog.js');

const CID = 'gqKBMSuBw5rbN9rDRYPqKNvF17ovlObu';
const ARTIST_USER_ID = 53546105;
const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36',
  Origin: 'https://w.soundcloud.com',
  Referer: 'https://w.soundcloud.com/',
};
const API = 'https://api-widget.soundcloud.com';

async function getJson(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(25000) });
      if (response.ok) return await response.json();
    } catch { /* retry */ }
  }
  return null;
}

const base = (value) => String(value || '')
  .toLowerCase()
  .replace(/\((?:feat|ft)\.?[^)]*\)|\[(?:feat|ft)\.?[^\]]*\]/g, ' ')
  .replace(/\s*[-–—]\s*(wolf|julia wolf)\s*$/g, ' ')
  .replace(/[^a-z0-9а-яё]+/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

(async () => {
  const root = path.join(__dirname, '..');
  const payload = JSON.parse(fs.readFileSync(path.join(root, 'releases.json'), 'utf8'));
  const titles = [];
  for (const release of payload.releases || []) {
    for (const track of release.tracks || []) if (!titles.includes(track.title)) titles.push(track.title);
  }

  const tracks = new Map();
  let next = `${API}/users/${ARTIST_USER_ID}/tracks?client_id=${CID}&limit=50&offset=0&linked_partitioning=1&app_version=1796804598`;
  for (let page = 0; page < 8 && next; page++) {
    const data = await getJson(next);
    if (!data) break;
    for (const track of data.collection || []) if (track && track.id) tracks.set(track.id, track);
    next = data.next_href ? `${data.next_href}&client_id=${CID}` : '';
  }
  for (const query of ['Julia Wolf', 'Julia Wolf WITH ME', 'John Summit Julia Wolf', 'Crankdat Julia Wolf']) {
    const data = await getJson(`${API}/search/tracks?q=${encodeURIComponent(query)}&client_id=${CID}&limit=50&offset=0&app_version=1796804598`);
    for (const track of (data && data.collection) || []) {
      if (track && track.id && /julia wolf/i.test(`${track.user && track.user.username} ${track.title}`)) tracks.set(track.id, track);
    }
  }

  const officialAllow = Array.from(tracks.values()).filter((track) => track.policy === 'ALLOW');
  const byBase = new Map();
  for (const track of officialAllow) {
    const key = base(track.title);
    if (!byBase.has(key)) byBase.set(key, []);
    byBase.get(key).push(track);
  }

  let covered = 0;
  const mapped = [];
  const suggestions = [];
  for (const title of titles) {
    const current = catalog.soundcloudTrackIdForTitle(title);
    if (current) {
      covered++;
      mapped.push({ title, id: current });
      continue;
    }
    const candidates = (byBase.get(base(title)) || []).sort((a, b) => (b.playback_count || 0) - (a.playback_count || 0));
    if (candidates.length) suggestions.push({ title, id: String(candidates[0].id), scTitle: candidates[0].title });
  }

  const report = {
    catalogTitles: titles.length,
    mappedTitles: mapped.length,
    coveragePercent: titles.length ? Math.round((covered / titles.length) * 100) : 0,
    soundcloudAllowTracks: officialAllow.length,
    suggestions,
  };
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`Coverage: ${report.mappedTitles}/${report.catalogTitles} titles (${report.coveragePercent}%) have a free full-length SoundCloud source.`);
    if (suggestions.length) {
      console.log('New ALLOW candidates not yet mapped:');
      for (const item of suggestions) console.log(`  ${item.title} -> ${item.id} (${item.scTitle})`);
    } else {
      console.log('No new ALLOW candidates.');
    }
  }
})();
