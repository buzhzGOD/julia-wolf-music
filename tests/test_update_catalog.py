import io
import json
import tempfile
import unittest
from pathlib import Path

from scripts import update_catalog


def response(payload):
    return io.BytesIO(json.dumps(payload).encode("utf-8"))


class UpdateCatalogTests(unittest.TestCase):
    def test_fetch_catalog_attaches_tracks_and_official_audio_previews(self):
        album = {
            "wrapperType": "collection",
            "artistName": "Julia Wolf",
            "collectionName": "New Single",
            "releaseDate": "2026-01-01T00:00:00Z",
            "collectionId": 42,
            "collectionViewUrl": "https://music.apple.com/us/album/new-single/42",
        }
        track = {
            "wrapperType": "track",
            "artistName": "Julia Wolf",
            "trackName": "In My Room",
            "collectionId": 42,
            "trackViewUrl": "https://music.apple.com/us/album/new-song/42?i=43",
            "previewUrl": "https://audio-ssl.itunes.apple.com/preview.m4a",
            "trackNumber": 1,
        }
        payloads = {"entity=album": {"results": [{"wrapperType": "artist"}, album]}, "entity=song": {"results": [{"wrapperType": "artist"}, track]}}

        result = update_catalog.fetch_catalog(opener=lambda url, **kwargs: response(payloads["entity=song" if "entity=song" in url else "entity=album"]))

        self.assertEqual([{"title": "In My Room", "artist": "Julia Wolf", "url": track["trackViewUrl"], "previewUrl": track["previewUrl"], "trackNumber": 1, "spotifyId": "2Ui2JtVjnbHZuExldryCOA"}], result[0]["tracks"])

    def test_fetch_catalog_keeps_only_safe_julia_wolf_releases_newest_first(self):
        records = [
            {
                "wrapperType": "collection",
                "artistName": "Julia Wolf",
                "collectionName": "Older",
                "releaseDate": "2024-01-01T00:00:00Z",
                "collectionViewUrl": "https://music.apple.com/us/album/older/1",
                "artworkUrl100": "https://is1-ssl.mzstatic.com/image.jpg",
            },
            {
                "wrapperType": "collection",
                "artistName": "Julia Wolf feat. Guest",
                "collectionName": "Newest",
                "releaseDate": "2025-01-01T00:00:00Z",
                "collectionViewUrl": "https://music.apple.com/us/album/newest/2",
            },
            {
                "wrapperType": "collection",
                "artistName": "Another Artist",
                "collectionName": "Exclude",
                "collectionViewUrl": "https://music.apple.com/us/album/no/3",
            },
            {
                "wrapperType": "collection",
                "artistName": "Julia Wolf",
                "collectionName": "Unsafe",
                "collectionViewUrl": "javascript:alert(1)",
            },
        ]
        result = update_catalog.fetch_catalog(opener=lambda *args, **kwargs: response({"results": records}))

        self.assertEqual(["Newest", "Older"], [item["title"] for item in result])
        self.assertEqual("Julia Wolf feat. Guest", result[0]["artist"])
        self.assertEqual("", result[0]["artwork"])

    def test_fetch_catalog_maps_corrected_track_titles_to_spotify(self):
        album = {
            "wrapperType": "collection", "artistName": "Julia Wolf", "collectionName": "Release", "collectionId": 42,
            "releaseDate": "2024-01-01T00:00:00Z", "collectionViewUrl": "https://music.apple.com/us/album/release/42",
        }
        tracks = [
            {"wrapperType": "track", "artistName": "Julia Wolf", "trackName": title, "collectionId": 42, "trackNumber": index,
             "trackViewUrl": f"https://music.apple.com/us/album/t/{42 + index}?i={42 + index}"}
            for index, title in enumerate(("DOG HOUSE", "WITH ME (Crankdat Remix)", "In My Room (Acoustic)"), start=1)
        ]
        result = update_catalog.fetch_catalog(opener=lambda *args, **kwargs: response({"results": [album, *tracks]}))
        self.assertEqual(["47Sa7pC00F7D5Z0i7HC5la", "0CNeSfSqaXGDkTKOG8soRk", "5wht91j4wnPotO8iClHkI3"], [track["spotifyId"] for track in result[0]["tracks"]])

    def test_fetch_catalog_dedupes_cleaned_editions_and_keeps_distinct_collaborations(self):
        def album(name, artist, date, explicitness, url):
            return {"wrapperType": "collection", "artistName": artist, "collectionName": name, "releaseDate": date,
                    "collectionExplicitness": explicitness, "collectionViewUrl": url}
        records = [
            album("DOG HOUSE - Single", "Drake, Julia Wolf & Yeat", "2025-09-10T00:00:00Z", "cleaned", "https://music.apple.com/us/album/dog/2"),
            album("DOG HOUSE - Single", "Drake, Julia Wolf & Yeat", "2025-09-09T00:00:00Z", "explicit", "https://music.apple.com/us/album/dog/1"),
            album("Old Song - Single", "Julia Wolf", "2024-02-01T00:00:00Z", "cleaned", "https://music.apple.com/us/album/old/3"),
            album("Old Song - Single", "Julia Wolf", "2024-01-01T00:00:00Z", "cleaned", "https://music.apple.com/us/album/old/4"),
            album("In My Room - Single", "Julia Wolf & Badger", "2025-06-01T00:00:00Z", "cleaned", "https://music.apple.com/us/album/room/5"),
            album("In My Room - Single", "Julia Wolf", "2024-06-01T00:00:00Z", "cleaned", "https://music.apple.com/us/album/room/6"),
        ]
        result = update_catalog.fetch_catalog(opener=lambda *args, **kwargs: response({"results": records}))
        self.assertEqual(["https://music.apple.com/us/album/dog/1", "https://music.apple.com/us/album/room/5", "https://music.apple.com/us/album/room/6", "https://music.apple.com/us/album/old/4"], [item["url"] for item in result])

    def test_fetch_catalog_rejects_empty_or_malformed_payload(self):
        for payload in ({"results": []}, {"results": "bad"}, {}):
            with self.subTest(payload=payload):
                with self.assertRaises(ValueError):
                    update_catalog.fetch_catalog(opener=lambda *args, **kwargs: response(payload))

    def test_main_preserves_snapshot_when_source_fails(self):
        with tempfile.TemporaryDirectory() as directory:
            snapshot = Path(directory) / "releases.json"
            snapshot.write_text('[{"title":"Last good"}]', encoding="utf-8")

            result = update_catalog.main(opener=lambda *args, **kwargs: (_ for _ in ()).throw(OSError("offline")), output=snapshot)

            self.assertEqual(1, result)
            self.assertEqual('[{"title":"Last good"}]', snapshot.read_text(encoding="utf-8"))
            self.assertEqual(["releases.json"], [path.name for path in Path(directory).iterdir()])


if __name__ == "__main__":
    unittest.main()
