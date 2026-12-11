**English** · [Türkçe](README.tr.md)

# Stillcut

A web app that extracts still frames from your videos at any interval you choose (every second, every half second, every 5 seconds…) **at the original resolution and without quality loss**.

**Everything runs in your browser.** There is no upload, no server, no account and no paid service. Your videos and frames never leave your computer.

## Features

- **You choose how often a frame is taken:** 0.25 s, 0.5 s, 1 s, 5 s or any other value.
- **The whole video or specific ranges:** for example, one frame per second between 0:30 and 1:00, and four per second between 2:10 and 2:20. Each range can have its own interval. The "now" button takes the moment where you paused the video.
- **Top quality:** frames are decoded straight from the video file at the original resolution (they are not screenshots). PNG is lossless. JPEG is saved at 100% quality without chroma subsampling (4:4:4).
- **Exact frames:** for every timestamp you get the frame that is on screen at that exact moment.
- **Temporary gallery:** extracted frames stay in the in-app `videoname_fotograflar` folder. You can open them full size and select the ones you like (Shift-click selects a range).
- **Saving:** in Chrome/Edge, a `videoname_fotograflar` folder is created directly in the location you choose. Other browsers download a ZIP. Files are named `videoname_fotograflar_1.png`, `videoname_fotograflar_2.png`…
- **Multiple videos:** each video is extracted into its own folder.
- **Two languages:** Turkish and English, picked from your browser language and switchable in the app.
- MP4, MOV, WebM, MKV and more. Formats the browser cannot open (AVI, MPEG-2, ProRes…) are handled by a fallback engine.

## How it works

| Engine | When | Description |
|---|---|---|
| **WebCodecs + [Mediabunny](https://mediabunny.dev)** | Default | The browser's hardware-accelerated decoder. Fast, with exact frames. |
| **[ffmpeg.wasm](https://ffmpegwasm.netlify.app)** | Formats the browser cannot decode | The WebAssembly build of FFmpeg. Slower but the same quality. The ~30 MB core is downloaded only when needed, once. |

Extracted full-resolution frames are kept in the browser's private file storage ([OPFS](https://developer.mozilla.org/docs/Web/API/File_System_API/Origin_private_file_system)), so thousands of 4K frames do not fill up your RAM. These temporary frames are deleted when the page is closed.

## Deploy your own copy (Vercel)

1. **Fork** this repository on GitHub.
2. Import it at [vercel.com/new](https://vercel.com/new). No settings are needed: Vite is detected automatically (`vercel.json` is included).
3. Press **Deploy**. No environment variables, database or server are required.

Because the app is fully static, it also works on any static host such as Netlify, Cloudflare Pages and GitHub Pages.

If you like, put your own repository URL in `REPO_URL` in `src/config.ts`. A source code link then appears at the bottom of the page.

## Run it on your computer

Requires [Node.js](https://nodejs.org) 22 or later.

```bash
npm install
npm run dev       # development server: http://localhost:5173
npm run build     # production build: dist/
npm run preview   # try the production build
```

## Browser support

- **Chrome / Edge (recommended):** all features, including saving straight to a folder.
- **Firefox, Safari:** works. Frames are downloaded as a ZIP.

## Limitations

- For HDR videos, the browser engine converts colours to SDR (using the browser's own tone mapping).
- The ZIP format is limited to 4 GB, so very large selections are downloaded in parts (`_parca1.zip`, `_parca2.zip`…). Saving to a folder in Chrome/Edge has no such limit.
- A very short interval on a very long video (e.g. 0.25 s on a 2-hour video) means tens of thousands of frames. Keep your disk space in mind. The app asks for confirmation for jobs over 2000 frames.

## Licenses

The app code is licensed under [MIT](LICENSE). Libraries used:

- [Mediabunny](https://github.com/Vanilagy/mediabunny): MPL-2.0
- [ffmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm): `@ffmpeg/ffmpeg` MIT, `@ffmpeg/core` (the WebAssembly build of FFmpeg) **GPL-2.0-or-later**. The published app includes this core unmodified. Its source code is at the link above.
- [fflate](https://github.com/101arrowz/fflate), [React](https://react.dev): MIT
