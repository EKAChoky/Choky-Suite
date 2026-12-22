# Choky Studio 4.10 — AI project context

- [EKAChoky/Choky-Suite](https://github.com/EKAChoky/Choky-Suite). Local root `D:\ChokyStream\Programas\botones-suscripcion-proyecto\botones-suscripcion`. Spanish-language desktop toolkit for animated overlays, live stream graphics, and transparent assets for video editors. Portable executable retains legacy name `BotonesSuscripcion.exe`.
- Inventory and audit results refer to `0247349`, the live GitHub `origin/master` tip verified by fetch during development setup. Use `C:\Users\rafa\Documents\Codex\ChokyStudio-dev` on `development`, initially based on `02473491699d5a72bf91bade115497d1af1e0ae5`. Audit docs and this context live on `docs/technical-audit` in `C:\Users\rafa\Documents\Codex\ChokyStudio-docs`. The original checkout remains on `master` at `1f250c6` with its two modified generated files and untracked docs intact.

## Architecture and launch

- Plain JavaScript, HTML, CSS, Node ESM build. Neutralino desktop bridge for local files and subprocesses, Windows WebView2 and Arch/Fedora build targets. Standalone offline browser build also available, with native-only features restricted. C# integrations in `streamerbot/`, Adobe scripts in `after-effects/`. No server required for editing. OBS browser sources can run standalone or through local scene publication. Streamer.bot WebSocket handles live events.
- `build.mjs` and `tools/assemble.mjs` assemble `src/index.html` and ordered JS/CSS with `assets/` and vendored fonts/muxers into `dist/BotonesSuscripcion.html` and generated Neutralino resources. Edit `src/`, preserve assembly order. Dev dependencies `@neutralinojs/neu` 11.8.0, Puppeteer, pe-library and resedit. FFmpeg/FFprobe external.
- From repo root, preferably an isolated clean copy because build rewrites generated resources: `npm ci` if dependencies absent, then `npm run build`, then PowerShell `Start-Process -FilePath .\dist\BotonesSuscripcion.html`. Desktop build via `npm run exe` per repository guidance, or run `BotonesSuscripcion.exe` from an extracted portable release. Native desktop launch was not tested.
- `src/app/main.js` initializes controls, presets and assets, `tabs.js` routes UI, `preview.js` and `life.js` manage preview and visible-tab frame lifecycle. `src/engine/elements/` registers `ELEMENTS` descriptors for fields, drawing, duration, sounds and capabilities. Reuse `tabkit.js` / `makeKit` for editors, presets, preview and export, `layout.js` / `canvasDims` for dimensions, `encode.js` / `renderVideo` and `run` for export, `quality.js` for supersampling, blur and native conversion, `save.js` for delivery, `obs.js` for standalone sources. `state.js` uses `subBtnCfg`, kit storage uses `chokyTab_` and `chokyPresets_`. Preserve keys, element IDs and existing output contracts.
- Primary references `docs/PROJECT_OVERVIEW.md`, `docs/TECHNICAL_AUDIT.md`, `docs/KNOWN_ISSUES.md`, `docs/DEVELOPMENT_ROADMAP.md`. See `INVENTARIO_v4.10.md` for 81 element types and detailed fields, `QA_v4.10.md`, `CLAUDE.md`, `CONTEXT.md`, `PENDIENTES.md` and the corresponding `GUIA_*.md`. No tracked AGENTS.md at audited revision. Proposal prepared separately during audit.

## Existing product inventory

All 17 tabs opened in smoke. Inventory below reflects source and repository documentation. Individual live integrations, outputs and templates were sampled. Kit editors generally share animated Canvas monitor, layout, theme, presets, still/video outputs, sound and OBS controls where enabled. Full-frame, live-only and opaque elements have different output rules.

|Tab|Tools, templates, customization and outputs|
|---|---|
|Suscripción|YouTube, Instagram, TikTok, Twitch, Kick and Mi marca. Labels, palette, photo/logo, theme, cursor, click/bell, animation timing, sounds and presets. Animated preview, Lista for queued clips, still and transparent video outputs.|
|QR|URL, title/subtitle/frame, modules and eyes, one/two colors, inversion, center logo, error correction, timed reveal and pulse. White 2048 px PNG, transparent PNG and SVG, plus animated kit outputs.|
|Redes|Single network, sequence, bar and rotator. Network/handle, direction, hold and speed, rounding/shadow, fit to text and width constraints. Preview and kit exports.|
|Alertas|Standard and custom layouts. Follow, sub/resub/gift/gift bomb, bits, raid, Super Chat/Sticker, membership/gift membership, Kicks and tips. Sample events, text/theme/position/sound, dynamic themes. Landscape/vertical OBS browser HTML. Streamer.bot reconnect and sequential alert queue.|
|Stream|Commands, hydration, goal, latest event and capsule, shoutout, chat question, credits, greeting, challenge counter, top supporters, hype bar, reactive PNGTuber, emote rain, event list, tips jar, subathon timer, on-screen chat, emoji wall, now playing. Template-specific text, timing, event values, sound and live triggers. Some persist in OBS. Tips jar supports animated GIF/APNG/WebP inputs. Social Stream Ninja style editor copies CSS or browser-source link. Includes live controls for predictions, pinned item and links.|
|Rótulos|Lower third, location, news, game card, rating, comparison, social callout, like/subscribe reminder, chapter title. Template fields, layout, colors/themes and timing. Preview and kit exports.|
|Carteles|Tip, chapter, big fact, news/focus, keyword, step/list, before/after, quote and highlighted subtitle. Emphasis markup, themes, animation and numbered series. Editor exports plus After Effects JSX workflow to generate MOGRT.|
|Comentarios|Simulated YouTube, TikTok, Instagram and X comments. Name, avatar, text, timestamp, verification, likes, width/shadow, entrance and animated like count/bounce. PNG, animated MOV and OBS.|
|Intros y escenas|Parallax background, intro, themed stinger, starting soon, BRB, end of stream, countdown, tunnel and vertical fill. Titles, images/mascot, theme, timing/loops. Full-screen preview, video/OBS as applicable, dedicated tunnel loop MP4.|
|Stingers|Custom shape/PNG editor and cut timeline. Classic, matte color, mask and side-by-side preview/output. See Transitions.|
|Efectos|White flash, light leak, RGB/block glitch, speed lines, comic impact, pulsing vignette, camera/REC, themed particles, confetti, smoke, dust, sparks, focus circle, arrows/signals and bouncing emoji, plus 3D text/logo. Preview over example/user image or video frame. Transparent effects, Premiere PRFPSET, transition batch.|
|Escenas|Layered composition with image/video, text, shapes and engine elements including mascot, clock countdown and alert zone. Starting soon, BRB, end stream, Just Chatting frame and base QR/networks/alerts overlay templates. Drag, resize, rotate, lock/hide, opacity, layer animations, undo/redo and editor/runtime views. Scene JSON, OBS HTML/local publication, MOV/PNG.|
|Pantallas finales|YouTube end screen with two video areas and circle, preview guides, labels/background/timing, plus Gracias por ver. Full-frame preview and kit exports.|
|Contador|Numeric/time, MrBeast style, start/end values, text, icon, final effects, animation, audio and track. Preview, rendered output and persistent OBS use.|
|Temas|33 built-in entries including None across gaming, branding, holidays and vlogs. Custom palette, background and particles including user image. Reuse across editors. Custom themes/assets import/export JSON.|
|Packs|Gaming Vice City, Halloween, Navidad, Vlog Lago y Montaña, Vlog Cueva, Carteles de video Amarillo, Noticias gaming. Editable themed element lists, toggles, filenames/text, resolution/FPS and MOV/ProRes/WebM/green-screen MP4 batch export.|
|Ajustes|Profile/mascot/photos/social links, local OBS links, Streamer.bot, quality and FFmpeg detection, setup backup/restore. Cross-cutting tools include presets, Lista, calendar/dynamic themes, OBS browser sources and external audio input. Live desktop interoperability remains unverified.|

## Transitions

- Two dedicated editing paths plus a batch entry. **Intros y escenas** `ELEMENTS.stinger`, `src/engine/elements/escenas.js`: themed horizontal wipe both directions, 0.8–1.5 s, mascot/name/none, whoosh and hit, midpoint cut, generic kit `_cut` frame suffix.
- **Stingers** `ELEMENTS.stg`, `src/engine/elements/stingers.js`, `src/app/tab-stingers.js`: circle, star, hexagon, heart, diagonal, bars, zigzag, liquid blob, particle burst, PNG, ink, square, pixels, glitch, blurred slide, clock wipe, curtains and blinds. Grow/sweep, iris/shrink/continue, direction, copies, rotation, stagger, trail, bounce, fill/outline/shadow/particles, logo, easing and adjustable cut with ms/frame markers. Classic alpha video, OBS double-width Track Matte, Premiere classic + color + opaque MP4 mask + guide. Premiere switches WebM selection to ProRes.
- **Efectos** `src/app/tab-efectos.js` `FX_PACK` reuses `stg`. 23 presets plus optional Stingers PNG, including directional/shape variants. Classic alpha + mask for each, guide and contact sheet. Uses Efectos export settings.
- Future common Transiciones entry with Rápida, Personalizada and Lote. Preserve renderers and storage IDs. Share preview/output controls and centralize duplicate cut rounding, naming, format selection and mask muting. Keep unrelated intros and effects where they are. Validate historical presets, filenames, output dimensions, masks, audio and cut before changing navigation.

## Rendering and export

- Canvas 2D preview uses requestAnimationFrame. Export samples `i/fps` in OffscreenCanvas from UI JS flow. Shared element drawing, with possible differences from supersampling, motion blur, crop, transparency, media seeking and OBS live events. Main quality controls include 1×/2× supersampling and up to 16 temporal blur samples.
- 720p, 1080p, 1440p, 4K, explicit 1080×1920 and 1440×2560, 16:9/9:16/1:1 where offered, custom even dimensions minimum 64. Square uses short side. Track Matte doubles width. FPS 24/30/60/120 where offered, with browser/codec and hardware limits unverified at extremes.
- Alpha MOV QTRLE ARGB + PCM, desktop FFmpeg conversion via temporary MOV to ProRes 4444 `yuva444p10le` or VP9 WebM `yuva420p` + Opus. MP4 H.264 WebCodecs for opaque/chroma, AAC capability-dependent. PNG, PNG sequence ZIP, WAV, SVG QR, OBS HTML, JSON and backup ZIP. No verified hardware encoding path or explicit hardware selection. WebCodecs behavior depends on browser/device.
- Candidate costs are synchronous draw/read/compression, supersampling and blur, retained frame data, temporary MOV disk I/O and second encode. UI yields periodically. No phase-level profiling yet.

## Issues and priorities

|Severity / evidence|Finding and recommended action|
|---|---|
|Medium / code-confirmed|Silent subscription storage failures in `state.js:6,10`. Test quota/corrupt data, show recoverable errors. Low complexity.|
|Medium / code-confirmed|Exceptional paths skip explicit resource close in `encode.js:112–126`. Test failure/retry and use finally. Medium.|
|Medium / code-confirmed|Crop can produce dimensions different from filename canvas size, `tabkit.js:193–202`, `encode.js:75`. Verify headers and preserve automation compatibility. Medium.|
|High / suspected|Desktop export stalls and memory spikes. `encode.js:61–92`, `quality.js`, `layout.js:5–8`. Profile phase timings, long tasks, cancellation, memory and temp disk with fixed quality. Medium to high.|
|Medium / suspected|Custom PNG geometry retained by `STG_GEO` in `stingers.js:37–54`. Measure repeated replacements, cap cache if needed. Low.|
|Medium / suspected|Alpha fringes and extreme resolution failures. Validate decoded frames over dark/light backgrounds, 4K, vertical, square, custom and double-width output. Medium.|

First establish reproducible diagnostics, then address independent storage/cleanup defects and dimension/alpha regressions. Optimize the measured dominant phase while preserving quality. Worker rendering or incremental output requires architectural validation. Consolidate transitions after compatibility coverage. Review visual assets with real OBS/Premiere examples before proposing replacements. No critical issue reproduced.

## Completed work and limits

- Inspected guidance, startup/build, element and tab definitions, rendering, export, transitions and tests. Built isolated Git snapshot using copied existing node_modules. No dependency installation. Added four Spanish audit docs to local repo. This handoff adds only the root context file.
- `node build.mjs` passed, standalone HTML 5,731,318 B. `node tools/run.mjs tools/smoke.test.mjs` passed in 23 s, 17 tabs, PNG 2560×1440 RGBA8, 154,763 B, 0.9 s. `node tools/run.mjs tools/v45.test.mjs` passed in 125 s, 312 classic combinations, masks, decoded VP9 alpha, Premiere package and simulated backup/restore. 310/312 showed partial coverage at intermediate sample.
- Circle 1280×720 QTRLE ARGB, 60 fps, 72 frames with PCM, 2.2 s and 100,413,964 B. Hexagon WebM 1920×1080 971,512 B, Track Matte 3840×1080 1,296,692 B. Single cases with differing settings.
- Windows 10.0.26300 x64, Node 26.14.0, headless Chrome 159.0.8154.110. Single 1300×1000 run, browser load 306.9 ms, 180 Stingers callbacks at ~120/s, p50 8.3 ms, p95 8.4 ms, heap estimate 123 MB. Actual drawn FPS, desktop startup, input delay, CPU/GPU and total memory unmeasured. Native Neutralino, OBS, Premiere, complete test suite and broad asset fidelity unverified. README documents Linux CI large-Blob and long-duration test failures from earlier runs.
- Development setup independently rebuilt the HTML on development and passed the 17-tab Chromium smoke test in 22 s, including PNG export. Native desktop launch remains unverified.
