const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

test('PWA manifest declares standalone app and required PNG icons', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.name, 'Julia Wolf — музыка и релизы');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, './');
  assert.deepEqual(manifest.icons.map((icon) => icon.sizes), ['192x192', '512x512']);
  for (const icon of manifest.icons) {
    const bytes = fs.readFileSync(path.join(root, icon.src));
    assert.equal(bytes.toString('hex', 0, 8), '89504e470d0a1a0a');
    assert.equal(bytes.readUInt32BE(16), Number(icon.sizes.split('x')[0]));
  }
  const desktopIcon = fs.readFileSync(path.join(root, 'icons', 'icon.ico'));
  assert.equal(desktopIcon.readUInt16LE(0), 0);
  assert.equal(desktopIcon.readUInt16LE(2), 1);
  assert.equal(desktopIcon.readUInt16LE(4), 1);
});

test('site links manifest and registers a scoped service worker', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const pwa = fs.readFileSync(path.join(root, 'pwa.js'), 'utf8');
  assert.match(html, /rel="manifest" href="\.\/manifest\.webmanifest"/);
  assert.match(pwa, /serviceWorker\.register\('\.\/sw\.js'/);
});

test('service worker refreshes cached app files from network and falls back offline', () => {
  const worker = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const pwa = fs.readFileSync(path.join(root, 'pwa.js'), 'utf8');
  assert.match(worker, /fetch\(event\.request\)/);
  assert.match(worker, /caches\.match\(event\.request\)/);
  assert.match(worker, /self\.skipWaiting\(\)/);
  assert.match(pwa, /window\.location\.reload\(\)/);
});

test('desktop shortcut uses the public URL and a portable icon name', () => {
  const shortcut = fs.readFileSync(path.join(root, 'Julia Wolf.url'), 'utf8');
  assert.match(shortcut, /URL=https:\/\/buzhzgod\.github\.io\/julia-wolf-music\//);
  assert.match(shortcut, /IconFile=(?:Julia Wolf\.ico|C:\\Users\\[^\r\n]+\\Julia Wolf\.ico)/);
  assert.ok(fs.existsSync(path.join(root, 'Julia Wolf.ico')));
});
