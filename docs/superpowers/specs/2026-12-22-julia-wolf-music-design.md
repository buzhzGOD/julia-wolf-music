# Julia Wolf Music — Design

## Intent

Give listeners one page for Julia Wolf's current releases and verified official profiles. The release catalog should refresh whenever the page opens and when a visitor requests an update.

## Goals

- Show Apple Music releases, artwork, release dates, and links, newest first.
- Include verified music, social, community, tour, and official-site links.
- Embed Spotify playback, keep a local catalog cache, and let listeners save favorite releases.
- Work as a dependency-free static site and adapt to mobile screens.

## Non-goals

- Hosting music or media, user accounts, notifications, or a custom backend.
- Guaranteeing every release on every platform or every region.
- Implying affiliation with Julia Wolf or her label.

## Constraints and calls

- The workspace has no application repository or existing site; keep the deliverable isolated in `julia-wolf/`.
- Use vanilla HTML, CSS, and JavaScript with no build step or runtime dependencies.
- Use Apple's public iTunes Lookup catalog for releases, loaded as JSONP from the browser. Include Apple Music records credited to Julia Wolf, including collaborations; link each item to Apple Music.
- Source other official platform links from the artist's official smartlink and official website. Those platforms control their own catalog and regional availability.
- Present Russian interface copy, editorial typography, a gray paper-like base, violet and acid-lime accents, responsive layout, visible keyboard focus, and reduced-motion support.
- Use Spotify's official embed for playback; keep the page and saved favorites client-side with browser storage.

## Approaches

- Static page with an Apple catalog JSONP lookup: selected for automatic updates without a server or dependencies. It relies on Apple's public endpoint and requires a network connection.
- Custom backend aggregating platforms: rejected because it needs hosting, credentials or service-specific integrations, and ongoing maintenance.
- Manually maintained release list: rejected because new releases would not appear automatically.

## Builder calls

- The catalog source is Apple Music/iTunes; links to Spotify and other verified profiles are provided for listening and updates, but are not queried for a unified cross-platform catalog.
- Keep the page clear about its fan-made, unaffiliated status and catalog limitations.
