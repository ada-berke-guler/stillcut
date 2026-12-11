# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary audience is not yet decided; the product should serve all of these without favoring one:

- Content creators and editors picking thumbnail or share-worthy frames.
- Non-technical people pulling photos out of family, travel, or phone videos.
- Data and research users collecting evenly spaced frames in bulk (datasets, analysis, documentation).
- Designers and artists gathering reference frames, storyboards, and moodboards.

Common job: "Give me the exact frames I want from this video, at full quality, and let me keep only the good ones."

## Product Purpose

Stillcut extracts still frames from videos at a user-chosen interval (e.g. every 1 s, every 0.5 s), over the whole video or over specific time ranges, each range with its own interval. Frames land in a temporary in-app folder; the user reviews them, keeps the ones they like, and saves them to their computer. Success means the saved frames are exactly the moments requested, at the source resolution, with no quality loss, and the flow feels effortless for a non-technical user.

## Positioning

- Everything runs in the visitor's browser: no upload, no server, no account, no paid service. Videos and frames never leave the device.
- Frames are decoded straight from the file (not screenshots) at original resolution; PNG is lossless, JPEG is 100% quality with 4:4:4 chroma.
- Frame-exact: each timestamp yields the frame that is on screen at that moment (verified against FFmpeg reference frames).
- Open source; anyone can deploy their own copy (Vercel or any static host).

## Operating Context

Used on desktop browsers in a single session: drop one or more videos, set interval and ranges, extract, review in a gallery, select, save. Videos range from short phone clips to long 4K files; a run can produce a handful to thousands of frames. Chrome/Edge can write a named folder directly to disk; other browsers download a ZIP.

## Capabilities and Constraints

- Inputs: MP4, MOV, WebM, MKV, MPEG-TS and more. Main engine: WebCodecs + Mediabunny (hardware-accelerated). Fallback for formats the browser cannot decode: ffmpeg.wasm (slower, ~30 MB core loaded on demand).
- Settings: interval in seconds (decimal), mode "whole video" or "specific ranges" (start, end, optional per-range interval), format PNG or JPEG, advanced engine choice.
- Native video preview with a "now" button to take the current playhead as a range start or end.
- Gallery: thumbnails with frame number and timestamp, click/Shift-click selection, full-resolution lightbox with keyboard navigation, per-frame download, delete.
- Naming (user requirement): folder `<videoname>_fotograflar`, files `<videoname>_fotograflar_1.png`, `_2`, … Numbers stay tied to the frame even after deletions.
- Temporary frames live in the browser's origin-private file system (OPFS) and are cleared when the session ends.
- Static site built with Vite + React + TypeScript; no backend.
- Interface languages: Turkish and English, auto-selected from the browser language and switchable by the user.

## Brand Commitments

- Name: Stillcut (English name; replaces the earlier working name "Kare Yakala").
- Privacy promise ("everything stays on your device") is a core message and must stay visible.

## Evidence on Hand

No testimonials, usage numbers, or press. Do not fabricate any. Verified technical facts from testing: frame-exact output across MP4, 4K, MKV, AVI, MPEG-TS and rotated videos; 60 frames from a 60 s 4K video in about 21 s in Chrome.

## Product Principles

1. Privacy is structural, not a setting: nothing leaves the device.
2. Exactness over approximation: the frame you asked for, at full quality.
3. Effortless for non-technical users, with depth (ranges, formats, engines) available but never in the way.
4. Review is the point: extraction is fast, choosing the keepers should feel good.
5. Open and self-hostable.

## Accessibility & Inclusion

No specific standard mandated. Keyboard-operable controls and gallery (selection, lightbox navigation) are expected; bilingual UI (TR/EN).
