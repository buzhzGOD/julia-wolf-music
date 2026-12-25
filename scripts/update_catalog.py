"""Fetch and validate Julia Wolf releases from Apple's public catalog."""

import json
import re
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import urlopen


LOOKUP_URL = "https://itunes.apple.com/lookup?id=1482698876&entity=album&limit=200"
SONGS_URL = "https://itunes.apple.com/lookup?id=1482698876&entity=song&limit=200"
OUTPUT = Path(__file__).resolve().parents[1] / "releases.json"
SPOTIFY_TOP_TRACKS = {
    "in my room": "2Ui2JtVjnbHZuExldryCOA",
    "dog house": "47Sa7pC00F7D5Z0i7HC5la",
    "lamb (feat. kellin quinn)": "4KcJQSNtKzqi42wAdhlIml",
    "iris": "5NnHfx430GU4gpG7Q285hZ",
    "wishbone": "6shsZ1o6lpvx09jHUxXuiU",
    "with me (crankdat remix)": "0CNeSfSqaXGDkTKOG8soRk",
    "last summer": "1jn9WfwLmjCH34BCrUFJj8",
    "with me": "2LwVs4VcKzTgeqM0QaXDvh",
    "in my room (acoustic)": "5wht91j4wnPotO8iClHkI3",
    "jennifer's body": "7Cs6hyQ9Ecyjejra0PTJnl",
}


def fetch_catalog(opener=urlopen):
    def lookup(url):
        with opener(url, timeout=20) as response:
            payload = json.load(response)
        if not isinstance(payload, dict) or not isinstance(payload.get("results"), list):
            raise ValueError("Apple lookup response has no results array")
        return payload["results"]

    albums = lookup(LOOKUP_URL)
    tracks = lookup(SONGS_URL)
    tracks_by_collection = {}
    for item in tracks:
        if not isinstance(item, dict) or item.get("wrapperType") != "track":
            continue
        artist = item.get("artistName")
        collection_id = item.get("collectionId")
        title = item.get("trackName")
        url = item.get("trackViewUrl")
        preview = item.get("previewUrl")
        if not isinstance(artist, str) or not re.search(r"\bjulia\s+wolf\b", artist, re.I):
            continue
        if not isinstance(collection_id, int) or not isinstance(title, str) or not title.strip():
            continue
        if not isinstance(url, str) or not re.match(r"^https://music\.apple\.com/", url, re.I):
            continue
        if not isinstance(preview, str) or not re.match(r"^https://audio-ssl\.itunes\.apple\.com/", preview, re.I):
            preview = ""
        number = item.get("trackNumber")
        if not isinstance(number, int) or number < 1:
            number = 0
        track = {"title": title.strip(), "artist": artist, "url": url, "previewUrl": preview, "trackNumber": number}
        spotify_id = SPOTIFY_TOP_TRACKS.get(title.strip().casefold())
        if spotify_id:
            track["spotifyId"] = spotify_id
        tracks_by_collection.setdefault(collection_id, []).append(track)

    releases = []
    for item in albums:
        if not isinstance(item, dict) or item.get("wrapperType") != "collection":
            continue
        artist = item.get("artistName")
        title = item.get("collectionName")
        url = item.get("collectionViewUrl")
        if not isinstance(artist, str) or not re.search(r"\bjulia\s+wolf\b", artist, re.I):
            continue
        if not isinstance(title, str) or not title.strip():
            continue
        if not isinstance(url, str) or not re.match(r"^https://music\.apple\.com/", url, re.I):
            continue
        date = item.get("releaseDate", "")
        if not isinstance(date, str):
            date = ""
        try:
            sort_date = datetime.fromisoformat(date.replace("Z", "+00:00")).timestamp()
        except (ValueError, OverflowError):
            date = ""
            sort_date = 0
        artwork = item.get("artworkUrl100", "")
        if not isinstance(artwork, str) or not re.match(r"^https://is\d+-ssl\.mzstatic\.com/", artwork, re.I):
            artwork = ""
        collection_id = item.get("collectionId")
        release_tracks = tracks_by_collection.get(collection_id, []) if isinstance(collection_id, int) else []
        release_tracks.sort(key=lambda track: track["trackNumber"] or 9999)
        explicit = str(item.get("collectionExplicitness", "")).strip().lower() == "explicit"
        releases.append({"title": title, "artist": artist, "date": date, "artwork": artwork, "url": url, "tracks": release_tracks, "_sort": sort_date, "_explicit": explicit})

    if not releases:
        raise ValueError("Apple lookup returned no valid Julia Wolf releases")

    # Apple sometimes lists the same release twice (explicit + cleaned). Keep the
    # explicit/original edition; if neither is explicit, keep the earliest one.
    unique = {}
    for release in releases:
        key = (" ".join(release["title"].casefold().split()), " ".join(release["artist"].casefold().split()))
        current = unique.get(key)
        if current is None or (release["_explicit"], -release["_sort"]) > (current["_explicit"], -current["_sort"]):
            unique[key] = release
    releases = list(unique.values())
    releases.sort(key=lambda release: release["_sort"], reverse=True)
    for release in releases:
        del release["_sort"], release["_explicit"]
    return releases


def main(opener=urlopen, output=OUTPUT):
    try:
        releases = fetch_catalog(opener)
        output = Path(output)
        output.parent.mkdir(parents=True, exist_ok=True)
        snapshot = {"updatedAt": datetime.now(timezone.utc).isoformat(), "releases": releases}
        with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=output.parent, delete=False) as temp:
            json.dump(snapshot, temp, ensure_ascii=False, indent=2)
            temp.write("\n")
            temp_path = Path(temp.name)
        temp_path.replace(output)
        print(f"Saved {len(releases)} Julia Wolf releases to {output}")
        return 0
    except Exception as error:
        print(f"Catalog update failed; keeping the last snapshot: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
