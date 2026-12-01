# Botones de suscripción — project context

Desktop tool for a Spanish-speaking YouTuber/streamer (Choky). It creates an animated
"subscribe / follow" card (his photo + name + subtitle + button) and exports it for
Adobe Premiere Pro and OBS. UI language: **Spanish**. Target: **Windows 10/11**.

## What already works (do not lose any of it)

**Card & animation** (all drawn on `<canvas>` by `draw(ctx, W, H, t, cfg, alpha)` in `<script id="core">`)
- Platforms: YouTube, Instagram, TikTok, Twitch, Kick, "Mi marca" (custom accent color). Generic styling only — no platform logos are drawn.
- Photo upload (circle crop, remembered), name, subtitle, verified badge, before/after button texts, dark/light card, 6 fonts (Roboto, Inter, Rajdhani, Orbitron, Montserrat, Poppins).
- Timeline (`timeline()`): card pops in → cursor moves in and clicks (~1.6 s) → button morphs to "Suscrito/Siguiendo" with ripple + sparks → optional bell click (~2.5 s) with ring wobble → cursor leaves → card exits. Duration 3–10 s, size 50–220 %, 6 screen positions, toggles for bell/cursor/sparks/shadow.
- Live preview with play/pause + scrubber; settings saved in localStorage.

**Sounds** (Web Audio)
- Three events: Entrada, Clic, Campana. Each has a built-in synthesized sound (`synth()` in core: click, mouse, tick, pop, bell, ding, chime, whoosh, swoosh), a volume, a ▶ test button, or "Mi archivo…" to load the user's own audio (stored as data URL in localStorage).
- `mixAudio()` renders the mix offline (48 kHz stereo); `toWav()` writes WAV.

**Exports** (resolution 1080p / 1440p / 4K, 30 or 60 fps)
- Transparent **MOV, QuickTime Animation (`rle `, 32-bit ARGB)** with PCM (`sowt`) audio — hand-written encoder `rleFrame()` + muxer `movMux()`. Verified with ffprobe: `qtrle, argb` + `pcm_s16le`. This is the main format for Premiere.
- Transparent **PNG sequence .zip** (+ synced .wav) — `makeZip()` (store, CRC32).
- **MP4 H.264 + AAC** on a chroma background (green #00FF00, magenta #FF00FF, blue, or custom) via WebCodecs + `vendor/mp4-muxer.js` (v5.1.3).
- **PNG still** of the final state; **WAV** audio only.
- **OBS mode**: exports a standalone `.html` (fonts + core script + photo + custom sounds baked in) for an OBS Browser Source. It plays every N minutes (first after M minutes), and also when the source becomes visible (`obsSourceVisibleChanged`, for Streamer.bot / Stream Deck). `#test` at the end of the URL plays it immediately. Built by `obsHTML()` from `PLAYER` + the `<script id="core">` text + `<style id="fonts">`.

**Saving**
- In the .exe (Neutralino): files are saved straight into a folder shown in the UI ("Se guarda en", default `Videos\Botones de suscripcion`, "Cambiar carpeta…" uses `os.showFolderDialog`, "Abrir carpeta"). Never overwrites: adds " (2)". A modal shows progress, Cancel, then "Guardado ✓" with the full path + "Abrir carpeta" / "Abrir archivo". Errors are shown in the modal (never fail silently).
- On the web (claude.ai artifact) it uses the `downloads` capability, else an `<a download>` fallback.

**Themes** (`THEMES` in `<script id="core">`, so OBS mode and every export get them) — 26 themes in 3 groups
- Juegos: Vice City, Ocarina, Verde Consola, Bloques, Terror, Espartano, Raiders, Arcade Retro. Festividades: Navidad, Año Nuevo (optional 3-2-1 countdown), Día de Reyes, San Valentín, Día de la Mujer, San Patricio, Carnaval, Pascua, Día del Niño, Día de la Madre, Día del Padre, Día de Canadá, Día del Gamer, Fiestas Patrias, Halloween, Día de Muertos. Marca: La Manada, Hito del canal (editable big number `cfg.hito`).
- The card starts dark (or white with "Tarjeta: Clara"): `card0` / `card0Light`. At the click `grad` sweeps out from the button; at the bell `grad2` sweeps from the bell + sheen + flash. "Done" button and bell use `done`/`doneTxt`. Outline: `outline`, `neon`, `rgb` (rotating), `outlineW`.
- Layers: `back` (behind the card, `FX_BACK`: glow, rays, sun, rings, fog, shield, papel), `particles` (behind the card, burst at click and bell), `deco` (on the card under the text, `FX_DECO`: static, flicker, hud, stripes, lights, scan, pixelgrid), `over` (on top, `FX_OVER`: bignum; `countdown` when `countdown:true`), `shake` (px). Extra colors in `fx` (fog, stripes, lights, papel).
- Particles: a special `type` (`palm`/`sparkle`/`note`/`fairy` in `FX_PART`) or a generic `shape` (function in `SHAPES`: energy, dot, spark, star5, heart, cube, crumb, shard, pixelstar, plusone, paw, snow, gift, bubble, crown, confetti, streamer, flower, egg, pad, bat, pumpkin, petal, candle, trophy, clover, coin, balloon, maple, tie) + `motion` (`burst` from behind the edges, `rise`, `fall`, `pop` peeking over the top edge — or the ends with `where:'ends'` and at the bell — and `self` for `SELF.firework`). Options: `count`, `bellCount`, `size`, `life` (Infinity = stays), `stagger`, `jitter`, `gravity`, `spin`, `colors`.
- Chroma: on MP4 chroma exports `chromaSafe()` rotates the hue of particle/glow/fx colours near the key colour; if the card colours themselves are close, the hint warns.
- Deterministic (seeded `hr()`), so preview = export. Picking a theme sets its `sounds` (not over "Mi archivo…") and optional `font`. Sounds live in `SND` (core): `[duration, factory(rnd)→(t)→sample, Spanish label]`, all original synthesis.
- Themed MOVs are bigger (semi-transparent glows): 1080p30 5 s ≈ 150–180 MB; 4K60 ≈ 1.1 GB. MOV frames are packed into Blobs every ~48 MB so 4K and long lists don't run out of memory.

### How to add a theme
1. Add one entry to `THEMES` in `src/index.html` (copy a similar one). Colors `#RRGGBB`. Required: `label` (Spanish UI name), `group` (`juegos`/`fiestas`/`marca`), `swatch`, `card0`, `grad`, `ink`, `mute`, `flash`, `done`, `doneTxt`. Optional: `grad2`, `gradDir`, `sweep`, `card0Light`, `outline`, `neon`, `rgb`, `outlineW`, `glow`, `sun`, `back`, `deco`, `over`, `fx`, `shake`, `countdown`, `particles`, `sounds` (`{in,click,bell}` = keys of `SND` or basic names), `font`.
2. That's all: the chip (in its group), preview, all exports, lists, OBS and the calendar theme menu pick it up.
3. Optional: new shape = function in `SHAPES(ctx, s, color, p)`; new effect = function in `FX_BACK`/`FX_DECO`/`FX_OVER`; new sound = entry in `SND`.
4. `npm test` (unit tests check every theme's effects/shapes/sounds exist; the headless test makes contact sheets in `test-out/shots`).

**Presets** — store `{cfg, photo, snd}`; photos and own sound files are stored once in localStorage `subBtnAsset_<hash>` and shared by presets and lists (unused ones removed on delete). Old v2 presets (plain cfg) still load. "Probar" replays the preview; **Space** = play/pause.

**Lista** (playlist) — rows = snapshots (all settings + photo + sounds). Add current settings or a preset, duplicate, delete, up/down, drag & drop, enable/disable, ▶ preview a row, "Probar lista" (all rows in the preview with the gap). Named lists in `subBtnLists`, working list in `subBtnListCur`. Mode En orden / Aleatorio sin repetir / Aleatorio; every N min; first after M; "Solo una vez cada uno" (per OBS session); gap (s).
- OBS list: one standalone html (`obsHTML(rows, opts)` + `PLAYER`), rows embedded with photos/sounds. Remembers its position in localStorage (`botonesOBS_<id>`) across refreshes. Hash: `#test` plays now, `#next` plays the next one and restarts the timer, `#date-YYYY-MM-DD` simulates a date, combine with `&` (`#date-2026-12-25&test`); also reacts to `hashchange`. The single-button OBS export uses the same player with one row. `window.__ultimo` = last played {fila, tema, plat} (used by tests).
- Premiere: a new folder named after the list (never overwrites) with `01_YouTube_Navidad.mov`… in MOV / MP4 chroma / PNG zip at the chosen res/fps; or "Un solo video con toda la lista" (transparent gaps). `renderVideo(name, segs, total, fmt, onProg)` is the shared encoder.
- Backup: "Exportar presets y listas (.json)" = presets + lists + calendar + the photos/sounds they use; "Importar .json…" merges.

**Temas dinámicos** (OBS only) — checkbox "Temas dinámicos (festividades)" (`cfg.obsDyn`, mirrored in the Lista OBS box). The html embeds the calendar; at each play it reads the PC's local date and, inside an enabled holiday window, applies `applyHoliday()` (holiday theme + its sounds, own files kept; platform, photo, texts, size, position, duration unchanged). Premiere exports never change.
- Calendar: `CAL_DEFAULT` in core, user copy in localStorage `subBtnCal`. Row `{name, tema, rule, before, after, on, prio}`. Rules: `fija` (m/d, optional m2/d2, crosses the year if the end is earlier), `pascua` (days from Easter Sunday, Computus), `nth` (n-th weekday of a month, -1 = last). Overlaps: higher `prio`, then the shorter window. Editor in "Calendario de festividades" (Editar / Añadir fecha propia / Restaurar); "Simular fecha" previews.
- Unit tests: `tools/calendar.test.mjs` (`npm run test:unit`).

**Versions** — `package.json` `appVersion` (window title + UI label). `npm run build` → also `releases/v<ver>/BotonesSuscripcion-v<ver>.html`; `npm run exe` → also `releases/v<ver>/BotonesSuscripcion-v<ver>.exe`. Before a new version: copy project + built files to `versions/v<old>/`, git commit + tag, bump `appVersion`, add a CHANGELOG.md entry. Never delete old `versions/` or `releases/`.

## Files
- `src/index.html` — the whole app source (HTML + CSS + 2 scripts: `#core` = shared drawing/sound code that OBS mode also embeds; the main app script). **Edit this.**
- `vendor/fonts.css` — base64 @font-face (latin) for the 6 fonts, so it works offline.
- `vendor/mp4-muxer.js` — mp4-muxer 5.1.3 UMD (global `Mp4Muxer`).
- `tools/test.mjs` — headless test (puppeteer): contact sheets of every theme, every export, list batch/combined, OBS list order, dynamic dates, presets/.json, ffprobe (`--4k` adds a 4K60 MOV).
- `tools/calendar.test.mjs` — unit tests (calendar logic, theme data, sounds).
- `CHANGELOG.md`; `versions/` = snapshots of old versions; `releases/` = built html + exe per version.
- `build.mjs` — replaces `__VERSION__`, inlines fonts + muxer → `dist/BotonesSuscripcion.html` + `releases/v<ver>/`, writes `app/resources/index.html` (adds `/js/neutralino.js`) and the window title/version in `app/neutralino.config.json`.
- `app/` — Neutralino 6.9.0 project (`neutralino.config.json`: fixed port 52733 so localStorage persists, `exitProcessOnClose`, window 1300×920, logging off). `app/icon.ico` is put into the exe by `tools/set-icon.mjs`.
- `npm run build` → HTML only. `npm run exe` → full `dist/BotonesSuscripcion.exe` (downloads Neutralino binaries from GitHub).

## Gotchas learned the hard way
- A previous edit accidentally deleted `makeZip/rleFrame/movMux/dims/slug` and every export silently did nothing. After any edit, **run every export once** (see checklist).
- Neutralino `os.getPath` names: `video`, `documents`, `downloads`… (not `videos`). Use backslashes for Windows paths shown to the user / passed to `explorer /select,`.
- Wrap all native calls in try/catch and show the error in the modal.
- An MP4 cannot carry alpha that Premiere reads → transparency = MOV (QuickTime Animation) or PNG sequence.
- On claude.ai a self-encoded `.mov` download is refused (`not_signed`); it only works in the .exe.
- Chroma magenta eats purple buttons — warn the user to use green with purple themes.

## Test checklist (do it after every change)
Automatic: `npm test` (build + unit tests + headless test; needs Chrome or Edge; puppeteer is a dev dependency). Then look at `test-out/shots`. Gotcha: in puppeteer a background tab throttles requestAnimationFrame — bring the tab to the front before waiting on it.

Run the app (`app/bin` Neutralino in browser mode, or open `dist/BotonesSuscripcion.html` in Chrome/Edge) and export each: PNG still, OBS html, WAV, MOV transparent, MP4 green, ZIP. Check: a file appears with the right size; MOV probes as `qtrle argb` + audio; the OBS html played with `#test` shows the card on a transparent page and clears after; screenshots of the preview at several times look right for every platform and theme.
