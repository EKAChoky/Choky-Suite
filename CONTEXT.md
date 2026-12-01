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

**Themes** (`THEMES` in `<script id="core">`, so OBS mode and every export get them)
- UI: "Tema" panel with swatch chips (`cfg.tema`: `none` = the original look, `vice` = Vice City, `ocarina` = Ocarina). Any platform works with any theme.
- With a theme the card starts almost black (`card0`). At the subscribe click, `grad` sweeps out in a circle from the button; at the bell, `grad2` sweeps from the bell, plus a white sheen and a flash. The button's "done" state and the bell use `done`/`doneTxt`. The outline (`outline`, neon glow if `neon:true`) lights up.
- Behind the card: `back` effects (`glow`, `rays`, `sun`) and `particles` (`palm`, `sparkle`, `note`, `fairy`) burst at the click and again at the bell. Everything is deterministic (seeded `hr()`), so preview = export.
- Picking a theme sets its `sounds` (except events where the user chose "Mi archivo…") and its optional `font`. Theme sounds are synthesized in `synth()`: `vc_hit`, `vc_chime`, `oc_melody` (own D–G–A–E melody), `oc_chime`. All original: no logos, characters, official fonts or melodies.
- Presets ("Guardar ajustes como preset" / Cargar / Borrar): the whole `cfg` (theme included) in localStorage `subBtnPresets`. The "Probar" button replays the preview from 0.
- Note: theme glows are semi-transparent over a large area, so a themed MOV is ~4× bigger than without a theme (1080p30 5 s ≈ 150 MB; 4K60 ≈ 1.1 GB, tested OK in ~18 s).

### How to add a theme
1. Add one entry to `THEMES` in `src/index.html` (copy `vice` or `ocarina`). Colors are `#RRGGBB`. Fields: `label` (Spanish name in the UI), `swatch` (colors for the chip), `card0`, `grad`/`grad2` (`[[offset,color],…]`), `gradDir` (`'v'` or `'h'`), `sweep` (s), `ink`, `mute`, `flash`, `done`, `doneTxt`, `outline` (list of colors, optional), `neon`, `glow` (2 colors), `sun` (only if `back` has `'sun'`), `back` (list of `FX_BACK` names), `particles` (list of `{type,count,bellCount?,size,life,stagger?,jitter?,colors}`), `sounds` (`{in,click,bell}` names from `synth()`, optional), `font` (optional, one of the 6 fonts).
2. That's all: the chip, the preview, the exports and OBS pick it up automatically.
3. Optional: a new particle type = a function in `FX_PART` (receives `p` with `age`, `life`, `u(j)` random, `G` card geometry); a new background effect = a function in `FX_BACK`; a new sound = a branch in `synth()` + its duration in the `D` table + a Spanish label in `LIB`.
4. `npm test` (build + `tools/test.mjs`: preview screenshots per theme/platform in `test-out/shots`, every export, ffprobe, presets).

## Files
- `src/index.html` — the whole app source (HTML + CSS + 2 scripts: `#core` = shared drawing/sound code that OBS mode also embeds; the main app script). **Edit this.**
- `vendor/fonts.css` — base64 @font-face (latin) for the 6 fonts, so it works offline.
- `vendor/mp4-muxer.js` — mp4-muxer 5.1.3 UMD (global `Mp4Muxer`).
- `tools/test.mjs` — headless test (puppeteer): screenshots + every export + ffprobe.
- `build.mjs` — inlines fonts + muxer → `dist/BotonesSuscripcion.html`, and writes `app/resources/index.html` (adds `/js/neutralino.js`).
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
Automatic: `npm test` (needs Chrome or Edge installed; puppeteer is a dev dependency). Then look at `test-out/shots`.

Run the app (`app/bin` Neutralino in browser mode, or open `dist/BotonesSuscripcion.html` in Chrome/Edge) and export each: PNG still, OBS html, WAV, MOV transparent, MP4 green, ZIP. Check: a file appears with the right size; MOV probes as `qtrle argb` + audio; the OBS html played with `#test` shows the card on a transparent page and clears after; screenshots of the preview at several times look right for every platform and theme.
