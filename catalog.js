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
    'deep end': '7szpMHMU4ZOz5bkttY9spE',
    'with me': '3Ftu3XGiFI03GVosY29p4y',
    '2muchpressure': '4bSBCoiEBbuZjwmopMVXXw',
    'wings': '1NVVPoNfsizsJWIf0pE4SC',
    'burning house': '1Rwm1wWUSpqAckV27uzZga',
    'loser': '7jBMjMzRHGQHh3YJnk4x7c',
    "jennifer's body": '1mOHFGk4ujYJT06VRxWfvL',
    'the year (demo)': '79vRBDmoFiL9yrJVZyNsBn',
    'life is a storm': '50OJ6HGM9CkInMHGHpuWtX',
    'get off my': '1rPEkDLACqWW5x32oMxW2w',
    'virginity': '1lwdPLkHsBj6E0I3gDc4M6',
    'hot killer': '7kU3qNDjfwUzEZ0gDA5vqs',
    'r.i.p. to the club': '4Gvuo7jc2LcXCJFlH5Oqb3',
    'girls in purgatory (full moon edition)': '08hQYW3XbwAhtHO0lA69Ia',
    'girls in purgatory': '4tYt0x29RobSYgYzvgXdTC',
    'in my way': '7yzDaKrhtMh0FYZ1k9U8fE',
    'hydra': '35Q1l3VWkjiFnxXfxJrxNk',
    'gotham': '5m7jYZoM6VVhFPRGufdbDA',
    'wolf': '5xLJGKDVb5UZkNMSSyAEqb',
    'julia': '0gKctSGTWnQPmKmLiu6QpB',
  };
  const YOUTUBE_VIDEOS = {
    'gothic babe tendencies (new moon)': 'DO105oixc9k',
    'falling in love': 'A8IpC1PTK6g',
    'resting b*tch face: part 2': 'd8TeAVnQfxA',
    'in my way (stripped)': 'UrCIsMpWdIs',
    'in my way': 'aWdpIC5R0DY',
    'lamb (feat. kellin quinn)': 'S6XpZqs6WY4',
    'deep end': 'yGrOgu7NDJg',
    'fyp': 'djKBJ35FKxw',
    'fingernails': 'adUJMHjJeLU',
    'pearl': '-cOF-0aCPh8',
    'limewire': 'f9kJFAEwfGo',
    'girls': 'c26c5szn7fI',
    'sunshine state': 'XGDCePcatXY',
    "you've lost a lot of blood": '5LWQBLZtH_k',
    'kill you off': 'BgiFra3G5Xc',
    'loser': '9K6EiW7c0jw',
    "jennifer's body": 'pTOS1zNfIS8',
    'hinge boy': 'mn7F4yclorc',
    'in my room (acoustic)': 'WFeFUG-bEew',
    'last summer': 'd2ieE_A0sig',
    'life is a storm': 'iLYvX9CXrWs',
    'burning house': '7NFhI2Yv-Fc',
    'wishbone': 'wQtXrmg6zKM',
    'magsafe - acoustic': '3ibKoMJUpsM',
    'hydra': 'lnjB6JB69o8',
    'nikes': 'c5hhalqHzJA',
    'checkmate': 'vmn17wpkPpM',
    'bottle of advil': 'ucvnq1uSqmg',
    'hydra (stripped)': 'vtFg7M-n7IE',
    'villain': 'PnC1m9oz2tk',
    'high waist jeans': '8tQOBdHDYd4',
    'hoops': '0n7_aw1-hfI',
    'styrofoam cup': 'LUMZdSaBGlQ',
    'play it safe (stripped)': '0W9wRDKGGhE',
    'play dead': 'A95pFHzwPjI',
    'pillow': 'bSRRxocgKDo',
    'ghost': 'baFePA3Nhq8',
    'play it safe': 'E81_yTMdZQ8',
    'immortale': '8QHssTsZ-J8',
    'chlorine': 'A9xLYpXkqII',
    'captions': '7EYDPW3nVnc',
  };
  // Full-length audio map for the proxy audio engine. Exact-case keys win
  // first so older uppercase versions (2MUCHPRESSURE) keep their own uploads.
  const YOUTUBE_AUDIO_TRACKS = {
    ...YOUTUBE_VIDEOS,
    'KILL YOU OFF': 'WzG_t5LpIRs',
    'PEARL': 'W6OOzLVJb7Y',
    'FINGERNAILS': '9s9_0YAzns0',
    'LOSER': '9K6EiW7c0jw',
    "JENNIFER'S BODY": 'Qs_dUCdsMTM',
    'IN MY ROOM': 'fPMsAIld9Ss',
    'in my room': 'AhaISeg6zpE',
    'in my room vip': 'OtPFN1sm_fg',
    'my way': 'A-XEsSrLYLA',
    'dog house': 'NESMSBcqfVI',
    'wings': 'NVQaVSXT-g8',
    'iris': 'JrrOTZlqK7A',
    'now': 'DBNSiYfwbxM',
    'get off my': '0R6rDWvrugQ',
    'dracula': 'NdfovFRbqwE',
    'gothic babe tendencies (feat. blackbear)': 'ilCI8A0Bm8U',
    'sad too young': 'ghN1AzcY7hY',
    'sorority girls': 'F62paVc5vOI',
    'rookie of the year': 'Lt87CQtKNeI',
    'burning house (i wanna kiss you)': 'DcWySg1thWg',
    'in my way (chi sei)': 'AsAkX2TTgzg',
    'hot killer': '88LoaCm-gTc',
    'virginity': 'v08aILaLLdI',
    'with me': '1XvCCLFC1Tg',
    'with me (crankdat remix)': 'cfVh5aZ8_-o',
    'gigi hadid (cami interlude) (feat. cami capello)': 'tHetCrGCwkM',
    'goodnight (cami interlude) (feat. cami capello)': 'CUKQmPAYr44',
    'girls in purgatory': 'Fg-v2XpFN4k',
    'r.i.p. to the club': 'Xn5mi4nMU0M',
  };
  // Yandex Music is the primary full-playback source in Russia. Only map
  // albums and tracks whose Yandex version is verified to be the same release.
  const YANDEX_ALBUMS = {
    'pressure': '41189272',
    'good thing we stayed': '24588233',
    'dog house': '38126925',
    'iris': '36642807',
    'hot killer': '22789382',
  };
  const YANDEX_TRACKS = {
    'dog house': '142684464',
    'dracula': '108276308',
    'fingernails': '149347920',
    'fyp': '149347923',
    'get off my': '107609045',
    'girls': '149347927',
    'gothic babe tendencies (feat. blackbear)': '109320599',
    'hinge boy': '110581405',
    'hot killer': '105325527',
    'in my room': '149347929',
    'iris': '139195658',
    "jennifer's body": '149347928',
    'kill you off': '149347914',
    'limewire': '149347925',
    'loser': '149347922',
    'my way': '149733826',
    'now': '110581404',
    'pearl': '149347918',
    'rookie of the year': '110519393',
    'sad too young': '110581406',
    'sorority girls': '110581407',
    'sunshine state': '149347930',
    'virginity': '106687575',
    'wings': '142875974',
    'with me': '148462330',
    "you've lost a lot of blood": '149347931',
  };
  const SPOTIFY_TRACKS = {
    'in my room': '2Ui2JtVjnbHZuExldryCOA',
    'dog house': '47Sa7pC00F7D5Z0i7HC5la',
    'lamb (feat. kellin quinn)': '4KcJQSNtKzqi42wAdhlIml',
    'iris': '5NnHfx430GU4gpG7Q285hZ',
    'wishbone': '6shsZ1o6lpvx09jHUxXuiU',
    'with me (crankdat remix)': '0CNeSfSqaXGDkTKOG8soRk',
    'last summer': '1jn9WfwLmjCH34BCrUFJj8',
    'with me': '2LwVs4VcKzTgeqM0QaXDvh',
    'in my room (acoustic)': '5wht91j4wnPotO8iClHkI3',
    "jennifer's body": '7Cs6hyQ9Ecyjejra0PTJnl',
  };
  // Official SoundCloud uploads with public playback policy (full length, free, seekable).
  const SOUNDCLOUD_TRACKS = {
    'captions': '824011837',
    'checkmate': '1111476343',
    'chlorine': '824007904',
    'falling in love': '1105446796',
    'ghost': '824013529',
    'gigi hadid (cami interlude) (feat. cami capello)': '1118396476',
    'girls in purgatory': '1109713141',
    'goodnight (cami interlude) (feat. cami capello)': '1118396512',
    'high waist jeans': '940608523',
    'hoops': '923441338',
    'hydra': '993859198',
    'immortale': '824006779',
    'in my way': '1040690209',
    'nikes': '1109618332',
    'pillow': '824922355',
    'play dead': '846939211',
    'play it safe': '824012377',
    'play it safe (stripped)': '879463288',
    'r.i.p. to the club': '1221122917',
    'resting b*tch face: part 2': '1078545859',
    'styrofoam cup': '884123758',
    'villain': '965275687',
    'with me': '2272909130',
    'with me (crankdat remix)': '2427880494',
  };

  const collapse = (value) => String(value || '').replace(/\s+/g, ' ').trim();
  const normTitle = (value) => collapse(value).toLocaleLowerCase('ru')
    .replace(/[\[\]]/g, (c) => (c === '[' ? '(' : ')'))
    .replace(/\s*-\s*(single|ep)$/, '');

  function isAllowedUrl(value, hostPattern, pathPattern) {
    if (typeof value !== 'string') return false;
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && hostPattern.test(url.hostname) && pathPattern.test(url.pathname);
    } catch {
      return false;
    }
  }
  const isAppleUrl = (value) => isAllowedUrl(value, /^music\.apple\.com$/i, /^\/.+/);
  const isArtworkUrl = (value) => isAllowedUrl(value, /^is\d+-ssl\.mzstatic\.com$/i, /^\/.+/);
  const isPreviewUrl = (value) => isAllowedUrl(value, /^audio-ssl\.itunes\.apple\.com$/i, /^\/.+/);
  const isSpotifyId = (value) => /^[A-Za-z0-9]{22}$/.test(value || '');
  const isYouTubeId = (value) => /^[A-Za-z0-9_-]{11}$/.test(value || '');
  const isYandexId = (value) => /^\d{6,12}$/.test(value || '');

  function spotifyAlbumEmbedUrl(id) {
    return isSpotifyId(id) ? `https://open.spotify.com/embed/album/${id}?utm_source=generator` : '';
  }
  function spotifyEmbedUrl(id) {
    return isSpotifyId(id) ? `https://open.spotify.com/embed/track/${id}?utm_source=generator` : '';
  }
  function youtubeEmbedUrl(id) {
    return isYouTubeId(id) ? `https://www.youtube.com/embed/${id}?autoplay=1&rel=0` : '';
  }
  function youtubeVideoIdForTitle(title) {
    const id = YOUTUBE_VIDEOS[normTitle(title)];
    return isYouTubeId(id) ? id : '';
  }
  function youtubeTrackIdForTitle(title) {
    const exact = YOUTUBE_AUDIO_TRACKS[collapse(title)];
    if (isYouTubeId(exact)) return exact;
    const id = YOUTUBE_AUDIO_TRACKS[normTitle(title)];
    return isYouTubeId(id) ? id : '';
  }
  const YOUTUBE_AUDIO_HOSTS = [
    'yt.chocolatemoo53.com',
    'yewtu.be',
    'inv.nadeko.net',
    'invidious.nerdvpn.de',
    'invidious.tiekoetter.com',
    'invidious.f5.si',
  ];
  const YT_AUDIO_ITAGS = ['139', '140', '249', '250', '251'];
  // Quality presets: primary itag first, then a compatible fallback itag.
  // lossless = best available stream (Opus 160k VBR), high = AAC 128k, low = AAC 48k.
  const YT_QUALITIES = {
    lossless: ['251', '140'],
    high: ['140', '139'],
    low: ['139', '140'],
  };
  function ytQualityKey(value) {
    const key = value === 'standard' ? 'high' : value;
    return typeof key === 'string' && Object.prototype.hasOwnProperty.call(YT_QUALITIES, key) ? key : 'lossless';
  }
  function ytQualityItagChain(quality) {
    return YT_QUALITIES[ytQualityKey(quality)].slice();
  }
  function youtubeAudioUrls(videoId, itag = '140') {
    if (!isYouTubeId(videoId)) return [];
    const tag = YT_AUDIO_ITAGS.includes(String(itag)) ? String(itag) : '140';
    return YOUTUBE_AUDIO_HOSTS.map((host) => `https://${host}/latest_version?id=${encodeURIComponent(videoId)}&itag=${tag}&local=true`);
  }
  function spotifyAlbumIdForTitle(title) {
    return SPOTIFY_ALBUMS[normTitle(title)] || '';
  }
  function spotifyTrackIdForTitle(title) {
    const key = collapse(title).toLocaleLowerCase('ru');
    return isSpotifyId(SPOTIFY_TRACKS[key]) ? SPOTIFY_TRACKS[key] : '';
  }
  const isSoundCloudId = (value) => /^\d{6,12}$/.test(value || '');
  function soundcloudTrackIdForTitle(title) {
    const id = SOUNDCLOUD_TRACKS[normTitle(title)];
    return isSoundCloudId(id) ? id : '';
  }
  function soundcloudWidgetUrl(id) {
    if (!isSoundCloudId(id)) return '';
    return `https://w.soundcloud.com/player/?url=${encodeURIComponent(`https://api.soundcloud.com/tracks/${id}`)}&auto_play=true&hide_related=true&show_comments=false&show_user=false&show_reposts=false&visual=false&show_artwork=false`;
  }
  function yandexAlbumIdForTitle(title) {
    const id = YANDEX_ALBUMS[normTitle(title)];
    return isYandexId(id) ? id : '';
  }
  function yandexTrackIdForTitle(title) {
    const id = YANDEX_TRACKS[normTitle(title)];
    return isYandexId(id) ? id : '';
  }
  function yandexAlbumEmbedUrl(id) {
    return isYandexId(id) ? `https://music.yandex.ru/iframe/#album/${id}` : '';
  }
  function yandexTrackEmbedUrl(id) {
    return isYandexId(id) ? `https://music.yandex.ru/iframe/#track/${id}` : '';
  }
  function yandexEngineEmbedUrl(id, parentOrigin) {
    if (!isYandexId(id) || typeof parentOrigin !== 'string' || !/^https?:\/\/[^/]+$/i.test(parentOrigin)) return '';
    return `https://music.yandex.ru/iframe/?parentOrigin=${encodeURIComponent(parentOrigin)}&display=bandlink-wiki&autoplay=1#track/${id}`;
  }

  function fullPlaybackSource(track, release) {
    if (!track || !release) return null;
    const yandexTrackId = yandexTrackIdForTitle(track.title);
    const yandexTrackUrl = yandexTrackEmbedUrl(yandexTrackId);
    if (yandexTrackUrl) {
      return {
        service: 'yandex', label: 'Яндекс Музыка', type: 'track', id: yandexTrackId,
        embedUrl: yandexTrackUrl, href: `https://music.yandex.ru/track/${yandexTrackId}`, height: 220,
      };
    }
    const yandexAlbumId = yandexAlbumIdForTitle(release.title);
    const yandexAlbumUrl = yandexAlbumEmbedUrl(yandexAlbumId);
    if (yandexAlbumUrl) {
      return {
        service: 'yandex', label: 'Яндекс Музыка', type: 'album', id: yandexAlbumId,
        embedUrl: yandexAlbumUrl, href: `https://music.yandex.ru/album/${yandexAlbumId}`, height: 220,
      };
    }
    const spotifyTrackId = isSpotifyId(track.spotifyId) ? track.spotifyId : spotifyTrackIdForTitle(track.title);
    const spotifyTrackUrl = spotifyEmbedUrl(spotifyTrackId);
    if (spotifyTrackUrl) {
      return {
        service: 'spotify', label: 'Spotify', type: 'track', id: spotifyTrackId,
        embedUrl: spotifyTrackUrl, href: `https://open.spotify.com/track/${spotifyTrackId}`, height: 152,
      };
    }
    const spotifyAlbumId = spotifyAlbumIdForTitle(release.title);
    const spotifyAlbumUrl = spotifyAlbumEmbedUrl(spotifyAlbumId);
    if (spotifyAlbumUrl) {
      return {
        service: 'spotify', label: 'Spotify', type: 'album', id: spotifyAlbumId,
        embedUrl: spotifyAlbumUrl, href: `https://open.spotify.com/album/${spotifyAlbumId}`, height: 352,
      };
    }
    return null;
  }

  function displayTitle(title) {
    return collapse(String(title || '').replace(/\s*-\s*(single|ep)$/i, '').replace(/[\[\]]/g, (c) => (c === '[' ? '(' : ')')));
  }
  function releaseKind(title) {
    const value = String(title || '');
    if (/\s-\s*ep$/i.test(value)) return 'ep';
    if (/\s-\s*single$/i.test(value)) return 'single';
    return 'album';
  }
  function formatReleaseCount(count) {
    const n = Math.max(0, Number(count) || 0);
    const mod100 = n % 100;
    const mod10 = n % 10;
    let word = 'релизов';
    if (mod100 < 11 || mod100 > 14) {
      if (mod10 === 1) word = 'релиз';
      else if (mod10 >= 2 && mod10 <= 4) word = 'релиза';
    }
    return `${n} ${word}`;
  }

  function normalizeReleases(records) {
    const mapped = (Array.isArray(records) ? records : [])
      .filter((item) => item && item.wrapperType === 'collection')
      .filter((item) => typeof item.artistName === 'string' && /\bjulia\s+wolf\b/i.test(item.artistName))
      .filter((item) => typeof item.collectionName === 'string' && item.collectionName.trim() && typeof item.collectionViewUrl === 'string')
      .map((item) => ({
        title: item.collectionName.trim(),
        artist: item.artistName.trim(),
        date: typeof item.releaseDate === 'string' && Number.isFinite(Date.parse(item.releaseDate)) ? item.releaseDate : '',
        artwork: isArtworkUrl(item.artworkUrl100) ? item.artworkUrl100 : '',
        url: item.collectionViewUrl,
        spotifyAlbumId: spotifyAlbumIdForTitle(item.collectionName),
        youtubeVideoId: youtubeVideoIdForTitle(item.collectionName),
        tracks: (Array.isArray(item.tracks) ? item.tracks : [])
          .filter((track) => track && typeof track.title === 'string' && track.title.trim() && typeof track.artist === 'string' && Number.isInteger(track.trackNumber) && track.trackNumber > 0)
          .map((track) => {
            const title = track.title.trim();
            const mappedTrackId = spotifyTrackIdForTitle(title);
            return {
              title,
              artist: track.artist.trim(),
              url: track.url,
              previewUrl: isPreviewUrl(track.previewUrl) ? track.previewUrl : '',
              trackNumber: track.trackNumber,
              spotifyId: isSpotifyId(track.spotifyId) ? track.spotifyId : mappedTrackId,
            };
          })
          .filter((track) => isAppleUrl(track.url))
          .sort((a, b) => a.trackNumber - b.trackNumber),
        _explicit: String(item.collectionExplicitness || '').toLowerCase() === 'explicit',
      }))
      .filter((release) => isAppleUrl(release.url));

    // Apple lists explicit and cleaned editions separately; keep one edition.
    const unique = new Map();
    for (const release of mapped) {
      const key = `${release.title.toLocaleLowerCase('ru')}\u0000${release.artist.toLocaleLowerCase('ru')}`;
      const current = unique.get(key);
      if (!current) { unique.set(key, release); continue; }
      const releaseTime = Date.parse(release.date) || 0;
      const currentTime = Date.parse(current.date) || 0;
      if (release._explicit !== current._explicit) {
        if (release._explicit) unique.set(key, release);
      } else if (releaseTime && (!currentTime || releaseTime < currentTime)) {
        unique.set(key, release);
      }
    }

    return Array.from(unique.values())
      .map((release) => {
        const copy = { ...release };
        delete copy._explicit;
        return copy;
      })
      .sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
  }

  const api = {
    normalizeReleases, displayTitle, releaseKind, formatReleaseCount,
    spotifyEmbedUrl, spotifyAlbumEmbedUrl, spotifyAlbumIdForTitle, spotifyTrackIdForTitle,
    youtubeEmbedUrl, youtubeVideoIdForTitle,
    youtubeTrackIdForTitle, youtubeAudioUrls, ytTrackIdForTitle: youtubeTrackIdForTitle, ytAudioUrls: youtubeAudioUrls,
    ytQualityKey, ytQualityItagChain,
    yandexAlbumEmbedUrl, yandexTrackEmbedUrl, yandexEngineEmbedUrl, yandexAlbumIdForTitle, yandexTrackIdForTitle,
    soundcloudTrackIdForTitle, soundcloudWidgetUrl,
    fullPlaybackSource,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.JuliaWolfCatalog = api;
})(typeof globalThis === 'undefined' ? this : globalThis);
