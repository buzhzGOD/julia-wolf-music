"""Fetch and validate Julia Wolf releases from Apple's public catalog."""

import json
import re
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import urlopen


LOOKUP_URL = "https://itunes.apple.com/lookup?id=1482698876&entity=album&limit=200"
OUTPUT = Path(__file__).resolve().parents[1] / "releases.json"


def fetch_catalog(opener=urlopen):
    with opener(LOOKUP_URL, timeout=20) as response:
        payload = json.load(response)

    if not isinstance(payload, dict) or not isinstance(payload.get("results"), list):
        raise ValueError("Apple lookup response has no results array")

    releases = []
    for item in payload["results"]:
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
        releases.append({"title": title, "artist": artist, "date": date, "artwork": artwork, "url": url, "_sort": sort_date})

    if not releases:
        raise ValueError("Apple lookup returned no valid Julia Wolf releases")
    releases.sort(key=lambda release: release["_sort"], reverse=True)
    for release in releases:
        del release["_sort"]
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
