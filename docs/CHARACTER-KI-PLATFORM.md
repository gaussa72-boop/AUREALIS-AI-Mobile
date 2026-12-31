# AUREALIS AI Mobile / Jaufrey — Shared Character Profiles

Status: preparation only. Existing AUREALIS/Jaufrey and CharacterVerse persona profiles remain in the app; the shared registry is not yet connected.

## Intended role
AUREALIS Mobile is the avatar runtime: it loads the owner's saved persona, applies its system prompt to the selected model route, and presents the configured avatar and voice.

## Required next implementation
1. Add a server-side registry adapter using a dedicated AUREALIS service credential.
2. Load profiles from `GET /api/v1/personas`; never embed registry credentials in `public/app.js`.
3. Keep AUREALIS and Jaufrey as built-in profiles. Treat imported profiles as selectable user-owned characters.
4. Apply each profile's system prompt server-side; validate model route against a server allowlist.
5. Apply voice metadata and avatar asset reference independently from prompt text.
6. Add profile version display and refresh; reject stale updates instead of silently overwriting.
7. Preserve current in-memory behavior as an explicit offline/demo fallback until persistence is available.

## Character identity
A saved profile may have its own personality prompt, voice selection, avatar asset, model route and capability allowlist. It is not a separate AI model instance unless an isolated model/runtime is separately provisioned and verified.

## Jaufrey presentation
Keep Jaufrey's designed portrait and warm, low male voice preference as presentation metadata. Browser speech synthesis voice availability varies by device; a particular male voice cannot be guaranteed across all browsers. A configured server voice provider can be added later.

## Security
All provider calls and registry writes run server-side. The app must remain owner-only, with explicit approval for device commands and external actions. Do not store conversation text in the character registry; keep conversation persistence separate and apply retention controls.

## Acceptance
A profile created in CharacterVerse is selectable in AUREALIS Mobile and produces consistent prompt, voice and avatar metadata after reload and across devices. Not implemented by this document alone.
