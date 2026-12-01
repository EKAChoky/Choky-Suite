# PLAN — v4.0 "Choky Studio — Botones y plantillas"

Status: **in progress** (GO on 2026-12-01). Done: M0–M9 (see git log). Open: end-screen video zones test (glow under the frames covers the zones), M10 Packs, M11 final (full test run, exe, docs). See §4 for decisions and `git log` for finished milestones.

## 0. What I found (starting point)

- Project: `D:\ChokyStream\Programas\botones-suscripcion-proyecto\botones-suscripcion`, git repo, clean tree, tags `v2.0`, `v3.0`. `appVersion` = 3.0.
- The whole app is one file, `src/index.html` (1 719 lines, 164 KB): CSS, the UI markup, `<script id="core">` (PLAT, 26 THEMES, FX_BACK/FX_DECO/FX_OVER, SHAPES, particles, `timeline()`, `draw()`, SND + `synth()`, calendar) and the main script (UI, presets, Lista, calendar editor, backup .json, OBS `PLAYER` + `obsHTML()`, Neutralino saving, `makeZip`, `rleFrame`, `movMux`, `renderVideo`).
- `draw()` is the only renderer and is **card-specific**: the themes hook into the card's own timeline (`tl.click`, `tl.bellT`) and geometry (`cardW`, `cardH`, button/bell x).
- `versions/` has only `v2.0` (the v3.0 snapshot is missing); `releases/v3.0/` exists. `versions/` and `releases/` are git-ignored, so they're only on disk.
- Tools: Node 26, npm, ffprobe/ffmpeg 9.1, puppeteer. 98 GB free. `test-out/` already takes 1.1 GB per full run.
- Libraries I checked: `@streamerbot/client` 2.0.2 (MIT, has a browser UMD build), `qrcode-generator` 2.0.4 (MIT), `jsqr` 1.4.0 (Apache-2.0, **dev/test only**), `ws` 8 (MIT, dev only, for the fake Streamer.bot server).

## 1. Architecture: how the app becomes tabs

### 1.1 Source split (the build still makes ONE offline html)
One 600+ KB file would be too hard to edit safely, so I'll split `src/` into files. `build.mjs` joins them in a fixed order back into the same single `dist/…html` + `app/resources/index.html`, so the exe, OBS mode and offline use work as they do now.

```
src/
  index.html            shell: <head>, CSS, sidebar, tab containers, modal (placeholders for the scripts)
  styles.css
  engine/               ← becomes <script id="core"> (embedded into every OBS/alert html)
    util.js             clamp/lerp/ease/hex/mix/hr/lum…  (moved verbatim)
    themes.js           THEMES (+5 new vlog themes) + THEME_GROUPS + chromaSafe
    fx.js               FX_BACK / FX_DECO / FX_OVER / SHAPES / particles, generalized (see 1.3)
    sound.js            SND + synth() (moved verbatim + new sounds)
    calendar.js         CAL_DEFAULT, easter, holidayFor, applyHoliday (generalized per event)
    layout.js           canvas size (16:9 / 9:16 × 1080p/1440p/4K), anchor + X/Y offset, safe margins
    profile.js          Mi perfil defaults (networks, colors, handles) + platform shape icons
    elements/           one file per element type: sub.js (current card, untouched drawing),
                        qr.js, redes.js, alert.js, stream_*.js, rotulo_*.js, intro.js, stinger.js,
                        scenes.js, countdown.js, endscreen.js, outro.js, counter.js (tab 11)
  app/                  ← the main (non-embedded) script
    state.js storage.js (localStorage + assets) save.js (Neutralino / downloads / modal)
    encode.js (makeZip, rleFrame, movMux, renderVideo, MP4) obs.js (PLAYER, obsHTML)
    ui-form.js (builds a tab's form from its field schema) tabs/*.js presets.js lista.js
    calendar-ui.js packs.js settings.js
vendor/ fonts.css, mp4-muxer.js, qrcode.js (new), streamerbot-client.js (new),
        fonts/<Family>.css (new: ~30 OFL/Apache Google fonts, base64 latin subset, one file per family)
```
Fonts: the app embeds all of them; an exported OBS/alert html only embeds the fonts its rows actually use (plus the user's uploaded font file, if any), so the OBS files stay small.
`#core` code is moved **verbatim** first (Milestone 1) and only then generalized, so any regression shows up in the existing tests straight away.

### 1.2 One element registry = one shared engine
Each tab only registers element types:
```js
ELEMENTS.qr = { tab:'qr', label:'QR', fields:[…schema…], defaults:{…},
  timeline(c) → {D, beats:[t…], events:[{e:'in',t},{e:'scan',t}…]},   // duration, theme "hits", sound cues
  draw(ctx, W, H, t, c, alpha),                                    // one frame
  stillT(c), loop?:true, cutFrame?(c) }                             // PNG still moment, seamless loop, stinger cut point
```
Everything else is shared and only written once, keyed on `kind`:
- **Preview** (rAF loop), play/scrub/Space, "Probar".
- **Exports**: MOV qtrle+alpha+PCM (default), MP4 chroma (green/magenta/custom), PNG zip, PNG still, WAV, OBS single, OBS list, Premiere batch (single video or numbered files). `renderVideo(segs)` already takes jobs, so it just calls `ELEMENTS[kind].draw` instead of `draw`.
- **Presets** (per tab: filtered by `kind`), **Lista** rows (`snap.cfg.kind`, default `'sub'` so old lists still load; rows from different tabs can be mixed), **Temas dinámicos**, **backup .json**.
- **Sounds**: generalized from fixed `s_in/s_click/s_bell` to per-element event lists (`snd:{evt:{name,vol}}`). Each tab shows its own events (QR: Entrada/Escaneo/Final; Redes: Pop/Deslizar/Salida…). Built-in synth or "Mi archivo…" per event. Old `s_*`/`v_*` keys are migrated when read.
- **Layout** (all elements): canvas 16:9 / 9:16 / 1:1 (1:1 = 1080×1080, 1440×1440, 2160×2160), anchor H left/center/right × V top/middle/bottom, X/Y offset in px, size %, direction left/right where it makes sense. The old `pos` (c, bc, bl…) maps onto anchors, so old presets look the same.
- **Never fail silently**: every export goes through the existing `run()` + modal; per-element errors are caught and shown.

### 1.3 Making themes work for every element (the key design change)
Today the theme FX read `tl.click`/`tl.bellT` and the card's rectangle. I'll generalize the geometry object `G` that FX already receive:
`G = {x,y,w,h, r (corner radius), cx,cy, k, op, t, beats:[t0,t1…], hot:{x,y}}`.
- `beats[0]` replaces `click` and `beats[1]` replaces `bellT` (particle waves, glow intensity, sweeps, rings, shield…).
- The card passes exactly its old values, so **Suscripción frames stay identical** (I'll add a pixel-diff test against v3.0 frames to prove it).
- Other elements pass their own box and beats (e.g. QR: frame pop = beat 0, scan finish = beat 1; Redes: icon land = beat 0).
- Helpers for every element: `themeBack/themeCard/themeOutline/themeLayer(G)` and a new `themePalette(T)` (bg, accent, ink, mute, flash) so a lower third or end screen can be "themed" without a card.
- Static layers (gradient plates, mountain silhouettes, QR modules, icon rows) are pre-rendered once per job to OffscreenCanvases and cached by config hash, so they aren't redrawn every frame. Particles stay capped (the current counts, ≤ ~60 live) and deterministic (`hr()`), so preview = export.

### 1.4 UI layout
Left sidebar with 11 tabs (Suscripción, QR, Redes, Alertas, Stream, Rótulos, Intros y escenas, Pantallas finales, **Contador**, Packs, Ajustes). Each tab has:
- the same **monitor** on top (16:9 or 9:16 frame, checkerboard/chroma), transport, and toggle guides (safe area, YouTube end-screen zones, my webcam box);
- the tab's **own fields** + "Tipo" selector (e.g. Rótulos → 9 types);
- shared collapsible panels: **Tema**, **Sonidos**, **Diseño y posición**, **Exportar**, **Presets de esta pestaña**.
**Lista** and **Calendario de festividades** become drawers available from every tab ("Añadir a la lista" on every tab). In the sidebar footer: version + save folder.

### 1.5 Mi perfil (Ajustes tab)
Global `profile` object (localStorage `chokyProfile`, included in the backup .json): display name, photo, mascot (transparent PNG kept with alpha, downscaled to max 768 px), brand colors `#6B3FA0 / #7B5EF8`, networks list (id, platform type, handle, URL, bar color, text color, optional uploaded icon, on/off). Pre-filled with: YouTube @iChokyTV, Twitch ichokytv, Kick kick.com/ichokytv, TikTok @ichokytv, Instagram @ichokytv_clips, Linktree https://linktr.ee/ELChoky, Discord https://discord.gg/JMsqCVeQXm. You can add/remove networks. Every tab reads from it (QR defaults, Redes, Fin del directo, end screens, alerts).
Platform "icons" = simple original generic shapes in platform colors (play-triangle-in-rounded-rect, chat-bubble, K-ish block letter in a plain font, note glyph, camera-outline square, tree/link, controller-ish bubble). No logos copied. You can upload your own icon per network.

### 1.6 Streamer.bot layer (shared by Alertas + Stream)
`engine/sb.js` wraps the vendored `@streamerbot/client` (inlined, offline): connects to host/port/endpoint/password from Ajustes (default `ws://127.0.0.1:8080/`), auto-reconnects forever (backoff capped at 5 s), subscribes to Twitch/YouTube/Kick/General events and normalizes them into one shape `{kind:'follow'|'sub'|'resub'|'gift'|'giftbomb'|'bits'|'raid'|'superchat'|'supersticker'|'member'|'giftmember'|'kicks'|'tip'|'shoutout'|'corner'|'skip', platform, user, amount, months, message, avatar?}`. Unknown events are ignored safely. All user text is drawn on canvas as plain text (it's never put into HTML), trimmed, and long names are shortened with "…".
Exported html files: **Alertas OBS** (queue player) and **Stream** elements that use live data. The app has a "Probar conexión" button in Ajustes and "Probar" buttons for every alert type.

## 2. Milestones (each one ends with: tests + build + commit, plus a tag at the end)

| # | Milestone | Done when |
|---|-----------|-----------|
| **M0** | **Versioning**: copy the current source + built html/exe into `versions/v3.0/` (`src`, `tools`, `vendor`, `app` config, `build.mjs`, `package*.json`, `CONTEXT.md`, `CHANGELOG.md` + `build/BotonesSuscripcion-v3.0.{html,exe}`), check tag `v3.0` points to HEAD, bump `appVersion` → **4.0**, start the CHANGELOG v4.0 entry. Build goes to `releases/v4.0/`. | `versions/v3.0` complete, `releases/v3.0` untouched, commit "v4.0: start" |
| **M1** | **Split + shell, no new features**: split the source (verbatim moves), build joins it again, left sidebar with 11 tabs in this order: Suscripción, QR, Redes, Alertas, Stream, Rótulos, Intros y escenas, Pantallas finales, Contador, Packs, Ajustes (only Suscripción + Ajustes filled in), title "Choky Studio — Botones y plantillas v4.0", exe still `BotonesSuscripcion.exe`. All existing tests pass unchanged. Add a **frame-identity test**: render N frames × several themes with v3.0 html and v4.0 html, require pixel-equal. | old test suite 100 % OK + identity test OK |
| **M2** | **Shared engine**: element registry, generalized `G`/beats for themes, generic sounds per event (+ migration), layout (16:9/9:16/1:1, anchors, X/Y offsets in **1080p px scaled to 1440p/4K**), presets per tab, Lista rows with `kind`, OBS player/list + Temas dinámicos via the registry, Mi perfil + Ajustes (save folder, profile, backup/import includes profile + packs). **Code-drawn placeholder mascot** (original cartoon dog, shown wherever the mascot is used) + placeholder photo (initials); Ajustes has big "Cambiar mascota (PNG transparente)" / "Cambiar foto" buttons with live preview and "Volver al dibujo" — every tab reads the profile at draw time, so replacing them updates everything (presets/lists that use "foto/mascota del perfil" follow automatically). **5 new vlog themes**: Lago y Montaña, Cueva, Playa, Nieve, Ciudad (new shapes: bird, leaf, drip, dust, shell, wave, snowflake+pine, bokeh; new FX: mountains, cave walls/torch glow, waves, pines, city lights; new sounds — all synthesized). Suscripción gets vertical/square + anchors + offsets. | all old tests + identity test + new unit tests; screenshots 16:9/9:16/1:1 × anchors |
| **M3** | **Streamer.bot layer + Alertas tab** (moved up: you go live soon). `sb.js` for **Streamer.bot 1.0+**: on connect it calls **GetInfo**, reads the version and picks the event map for it (older/unknown → tolerant fallback + warning in Ajustes); Ajustes: host/port/endpoint/password + "Probar conexión" (shows version + connected platforms). Alert: compact Rubius-style (placeholder/your mascot pops from the bottom corner, short text "¡Gracias por el follow, NAME!", platform accent, theme particles + sounds), horizontal small / vertical bigger; corner via setting, `#left/#right`, or a custom event. Events for Twitch, YouTube and Kick (follow, sub, resub, gift/gift bomb, bits, raid, super chat/sticker, membership/gift membership, Kicks/tips…), unknown ones ignored. Queue (never overlaps), duration/sound/volume per event type, skip event. Test buttons in the app; `#test-follow`, `#test-sub`, `#test-raid`… and `#debug` in the html. Temas dinámicos applies. **Streamer.bot guide + actions**: C# files to paste (`streamerbot/choky_*.cs`: more reliable than a generated import string) and `streamerbot/LEEME_Streamerbot.md` in Spanish, step by step (Servers/Clients → WebSocket Server → Enabled + Auto Start, port 8080; Import → paste → which triggers to tick; how to add the OBS browser source; how to test). | **fake Streamer.bot WebSocket server** (`tools/fake-sb.mjs`, answers GetInfo with 1.0.x): sends follow, sub, raid, YT membership, Kick gift, custom shoutout/corner/skip → html shows them in order, never overlapping (sampling `window.__alerts` + canvas), then server restart → reconnects and shows the next one; unknown event → nothing breaks |
| **M4** | **Stream tab**: Comandos card, Pausa/Hidratación, Meta (manual start + counts live events; or real totals from the Streamer.bot action), Último evento (live + fallback), Shoutout (`!so NAME` action sends name + platform + avatar URL as a custom event; optional on raid; initials if no avatar), Pregunta al chat (2–4 options). Mixable with other tabs in Lista and Temas dinámicos. The Streamer.bot actions (meta totals, shoutout) are added to the same import file + Spanish guide. | fake-WS tests for meta / último evento / shoutout |
| **M5** | **QR tab**: vendor qrcode-generator (inlined), EC H with center image else Q (M option), quiet zone 4 modules, square/rounded/dots modules, styled eyes, theme gradient, frame with title/subtitle, center image ≤ 20 % area (enforced), contrast check + warning, "invertido" with warning. Animation: frame pop, wave/random build, scan sweep, glow pulse, particles from behind; sounds Entrada/Escaneo/Final; 5–30 s on screen. Extra exports: PNG del QR 2048 px (transparent/white) and SVG. | **jsQR decodes the exact URL** for every theme × style × center image on/off × normal/inverted (at the export size and at the final frame of the MOV) |
| **M6** | **Redes tab**: icon pop (bounce) → slides left/right → pill grows the other way with handle; per-network colors (IG white bar + dark text, YT red, TikTok black, Twitch purple, Kick green, Discord blurple, editable), anchor l/c/r so it grows inside your frame, X/Y, size, radius, font, shadow, custom text, hold, in/out speed. **Sequence** (order table drag/up/down, seconds each, gap, loop) as one export or batch per network. Variants **Barra de redes** and **Rotador**. OBS (loop forever or every N min) + Premiere. | screenshots: both directions × 3 anchors × 16:9/9:16; sequence MOV duration check; batch file names |
| **M7** | **Rótulos tab**: Rótulo inferior, Ubicación (pin + place + region + optional altitude/temperature/date line), Noticia (ÚLTIMA HORA banner + Fuente), Ficha de juego (optional cover upload, no logos), Calificación (count-up + stars/bar), Comparativa (2 columns, ≤ 6 rows), Llamada a redes (reuses Redes data), Recordatorio Like/Suscribe/Campana mini, Título de capítulo (number + title; batch "Capítulo 1–5"). | screenshots + every export once |
| **M8** | **Contador tab (tab 11, MrBeast-style counters)** — see §2.1 for the full spec. **Step 1: read `reference/contador-animado.html`** and keep every option, sound, effect and its look and feel (§2.2). Rebuilds every feature of it on the shared engine (exports, presets, Lista, OBS, sounds, save folder) + "Modo MrBeast", end effects, icon/label, distance track, ~30 embedded fonts + your own font. | parser unit tests (every input format), formatter tests, screenshots at several moments for Tiempo / Distancia (0 → 1000 yd) / Número, MOV = qtrle argb + pcm, **ticks in the right places** (WAV onset detection vs the expected value-change times) |
| **M9** | **Intros y escenas + Pantallas finales**: Intro 3–6 s (ends on a clean frame), Stinger 0.8–1.5 s with full-cover middle frame and the **cut frame in the file name** (`Stinger_Vice_cut18_60fps.mov`), seamless loops for Empezando pronto (countdown to a chosen time using the **Contador engine**; in OBS it uses the real clock), Vuelvo enseguida, Fin del directo (socials from Mi perfil), standalone Cuenta regresiva mm:ss (= a Contador preset). End screen 20 s with YouTube zones (guides only in preview), subscribe circle area, "Mira este video"; "Gracias por ver" 5–8 s with socials row. | loop seam test (frame 0 ≈ frame N), stinger cut frame fully opaque, end screen zones not covered |
| **M10** | **Packs tab**: Pack = theme + checklist of items from any tab (Contador included) with their texts; "Exportar pack" → `<save folder>/Packs/<name> - <YYYY-MM-DD>/01_Intro.mov, 02_Suscribete_YouTube.mov, …` + `README.txt` (Spanish: what each file is, duration, res/fps, stinger cut point). Example packs: Gaming (Vice City), Halloween, Navidad, Vlog Lago y Montaña, Vlog Cueva, Noticias gaming. Memory freed between items (already done for lists, same pattern). | export one pack, verify every file + README |
| **M11** | **Final**: full test run (all tabs × several themes × dark/light × YT/Twitch × 16:9/9:16/1:1 × anchors × Redes directions, several moments), every export of every tab, ffprobe (qtrle argb + pcm), 4K60 MOV check (memory), build exe → `releases/v4.0/BotonesSuscripcion-v4.0.exe` (+ `dist/BotonesSuscripcion.exe`), confirm `versions/v3.0` + `releases/v3.0` still there, update CONTEXT.md (how to add a theme / a tab (element type) / a pack, Streamer.bot setup) and CHANGELOG.md, tag `v4.0`. | everything green; exe opens and saves to the folder |

Commit at the end of every milestone (and in between for big ones) with the `Co-Authored-By` line. I won't push anywhere (there's no remote).

**Test speed**: the full suite already writes 1.1 GB. I'll split it into `npm test` (fast: unit, identity, screenshots, 1080p30 short exports, QR decode, fake-WS) for each milestone, and `npm run test:full` (every export of every tab + 4K) for M11. Big files get deleted right after they're probed.

### 2.1 Tab 11 — Contador (detail for M8)

**Element `counter`** registered like every other tab, so it gets for free: MOV alpha + sound (default), MP4 chroma, PNG zip, PNG still, WAV, OBS single/list, Lista rows, presets, Temas dinámicos, Packs, save folder, modal errors.

- **Types**
  - *Tiempo*: countdown or count-up. Formats: Auto, MM:SS, HH:MM:SS, solo segundos, MM:SS.cc, HH:MM:SS.cc, días + HH:MM:SS, "1h 05m 03s". Input parser accepts `1:30:00`, `05:00`, `90`, `1.5h`, `2h 30m`, `45m`, `30s` (and mixes like `1h 5m 3s`); an invalid input shows a red hint and never breaks the preview.
  - *Distancia*: units km, m, mi, ft, yd, ninguna; decimals.
  - *Número*: any value, decimals, thousands separator (`.` / `,` / espacio / ninguno), decimal mark.
  - From / To (up or down), **Invertir** button, prefix/suffix (`$`, `pts`), title above ("DISTANCIA", "EMPIEZA EN"), end text ("¡YA!", "¡1000 YARDAS!").
- **Animation**: "Tiempo real" (time only: 05:00 really lasts 5 min) or custom duration; easing lineal / frena al final / suave / acelera / rebote al final; delay; loop; pop on each change; warning zone (last N units or %) with warning color + blink; end shake.
- **Modo MrBeast** (one switch that sets the professional defaults, each still editable): strong ease-out (fast race → slow crawl to the target); a tick for **every displayed value change** (merged when > ~8/s, so they speed up and slow down with the number); tick pitch rises slightly near the end; final hit = big synthesized "TIN/ding" + flash + scale punch + shake + optional confetti/sparks; then the end text slams in (overshoot + motion blur feel).
- **End effects** (multi-select): glitch burst, flash, light sweep across the text, confetti, sparks, scale punch, color change.
- **Text**: ~30 fonts embedded offline (Bebas Neue, Anton, Oswald, Teko, Big Shoulders Display, Orbitron, Russo One, Audiowide, Rajdhani, Bungee, Black Ops One, Luckiest Guy, Bangers, Titan One, Lilita One, Archivo Black, Rubik Mono One, Righteous, Permanent Marker, Monoton, Press Start 2P, Silkscreen, VT323, Share Tech Mono, Roboto Mono, Montserrat, Poppins, Barlow Condensed, + Inter/Roboto already there) + **upload your own font** (.ttf/.otf/.woff2, stored as an asset, embedded in exports/OBS). Weight, size, letter spacing, italic skew, **fixed-width digits** (every digit drawn in a cell as wide as the widest digit → no jitter even in proportional fonts), solid color or gradient.
- **Effects**: shadow (color, opacity, blur, X/Y), outline, glow (+ pulse on change), 3D extrusion (stacked offset layers, pre-rendered per glyph run), RGB glitch (+ jump on change), box behind (color, opacity, radius), progress bar or ring.
- **Extras**: optional icon/label next to the number — generic code-drawn ball, target, flag, trophy, clock, or your PNG; optional **distance track** (line with a moving marker from start to finish, follows the same easing).
- **Themes**: optional, default "Ninguno"; when one is chosen it only tints glow/flash/particles/confetti (using `themePalette` + the theme particle shapes).
- **Sounds** (all synthesized, original): tick = click, beep, reloj tic-tac, wood block, gota, burbuja/pop, moneda, blip 8 bits, láser, máquina de escribir, latido, mi archivo; separate tick for the warning zone; "cada N unidades" or Auto (max ~8 ticks/s); end = boom, bocina de aire, campana, campana de boxeo, alarma, claxon, silbato de árbitro, ta-da, victoria 8 bits, power-up, trombón triste, explosión, whoosh, mi archivo; volume per sound. Ticks are scheduled from the same value function the drawing uses, so preview, WAV, MOV and MP4 match exactly.
- **Canvas** 16:9 / 9:16 / 1:1; backgrounds transparente / verde / azul / negro / otro color (black = MP4 for Screen/Add blending).
- **OBS live mode**: "Hasta una hora" (e.g. "Empezamos a las 20:00") counts down to the PC's real clock, survives refreshes, shows the end text at 0; plus the usual "duration" mode with `#test`.
- **Sound quality**: all synthesized, but must sound **good and punchy** (layered transients, sub-bass on boom/explosion, short room reverb, limiter) — each one is checked by ear-proxy tests (peak/RMS/length) and listened to in the preview.

### 2.2 Reference: your "Contador animado" (`reference/contador-animado.html`)
Saved in the project on 2026-12-01. In M8 I read it first; the tab must keep **everything** in it, with the same names, defaults and behaviour:
- **Valores**: Tipo (Tiempo / Distancia / Número), Desde `00:10`, Hasta `0`, Formato (Auto, HH:MM:SS, MM:SS, Solo segundos, MM:SS.cc, HH:MM:SS.cc, Días + HH:MM:SS, 1h 05m 03s), Unidad (km, m, mi, ft, yd, ninguna), Decimales 0–4 (default 1, Spanish locale grouping), Prefijo, Sufijo, Título arriba ("EMPIEZA EN"), Texto al final. Same `parseTime` rules (`:` groups; `d/h/m/min/s/seg` units; comma as decimal) and the same rounding (counting down rounds up, so 00:01 is still shown until the end).
- **Animación**: Tiempo real (default on), Duración 5 s, Curva (Lineal / Frena al final / Suave inicio y fin / Acelera / Rebote al final — same formulas), Retraso, Repetir (1.2 s pause before restarting), Pop al cambiar 0–30 % (default 6), Parpadeo aviso, Sacudida final 0–60.
- **Texto**: its 30 fonts incl. **Impact** and **Arial Black** (Windows system fonts, used as-is, not embedded) + **Barlow** for the UI feel, Subir fuente, Grosor 400/700/900, Tamaño 5–70 % (auto-shrinks to 90 % width), Espaciado −20…60, Inclinación ±25°, Dígitos fijos (on), Color #ffffff, Degradado (#ffb199), Aviso final (on, #ff3b2f, 3 unidades).
- **Efectos**: Sombra (on, #000, 70 %, blur 18, X 8, Y 10), Contorno (#000, 8), Brillo (#e8402a, 40, pulso al cambiar), Extrusión 3D (#7a1408, 14), Glitch RGB (separación 6, salto al cambiar), Caja detrás (#000, 60 %, esquinas 20 %), Progreso (Ninguno / Barra / Anillo). Same drawing order (box → glow → extrusion → RGB → outline → fill).
- **Sonido**: Tic (12 options incl. Mi archivo), Tic en aviso ("igual que el tic" or another), Sonar cada (0 = auto ≤ ~8/s, rounded to 1-2-5 steps, min 50 ms apart), Archivo tic, Al terminar (14 options incl. Mi archivo), Volumen 60 %. Same synth recipes (oscillator/noise graphs), ported so they render identically in preview (AudioContext) and export (OfflineAudioContext), then improved only where they sound weak.
- **Fondo y formato**: Transparente / Verde / Azul / Negro / Personalizado (#1b1b1b), 16:9 / 9:16 / 1:1, resolutions **720p**, 1080p, 1440p, 4K, 30/60 fps, **Mantener al final** (hold, default 2 s).
- **Controls**: ▶ Iniciar / ❚❚ Pausa / ▶ Seguir, ↺ Reiniciar, ⇅ Invertir, ⛶ Pantalla completa; keys **Espacio** (start/pause), **R** (reset), **F** (fullscreen) inside the Contador tab; "auto: cada N" hint next to "Sonar cada".
- **Exports**: everything it had (MP4 H.264 + AAC, PNG of the current moment) + the engine's MOV alpha with sound (default), PNG zip, WAV, OBS, Lista, presets.
- **Look and feel**: the counter itself renders the same (same layout math, title at 0.3× above, effect order); the tab's controls keep its groups (Valores, Animación, Texto, Efectos, Sonido, Fondo y formato) and labels, styled with the app's shared look. **A pixel test** renders the same settings with the reference file and the new tab and compares them (allowing tiny font-hinting differences).
- Its saved settings (localStorage `contador-animado-v2`) live under a different web address, so they can't be read automatically; the default values match it, and presets replace it.
- **New on top**: Modo MrBeast, end effects, icon/label, distance track, themes (optional), OBS "hasta una hora" (§2.1).

## 3. Risks and how I'll handle them

1. **Regression in the working app** (biggest risk). Mitigation: verbatim moves first, the existing test suite + a v3.0-vs-v4.0 **pixel-identity test** for Suscripción, old localStorage keys (`subBtnCfg`, `subBtnPresets`, `subBtnLists`, `subBtnCal`, `subBtnAsset_*`, `subBtnDir2`) kept and migrated, never renamed.
2. **Losing your saved data when the exe changes**: Neutralino's WebView2 storage depends on the port (52733), the app id and the exe name. I keep all three (decided: keep `BotonesSuscripcion.exe`). Only the window title changes.
3. **localStorage quota (~5–10 MB)**: mascot + photos + your own sounds + packs could fill it. Mitigation: downscale images (photo 512 px JPEG as now, mascot ≤ 768 px PNG), assets de-duplicated by hash (already done), and a clear "no queda espacio" error. If it becomes a problem, in the exe I'd move assets to files with Neutralino `storage` (open question A).
4. **Themes were made for the card**: some FX (papel picado, lights on the card edge, bell sweep) look odd on other shapes. Mitigation: per-element "theme fit" (each element says which FX layers it supports; e.g. lower thirds use palette + particles + glow, not bell sweeps), and visual review of the contact sheets.
5. **Streamer.bot event names / payloads differ by version** (especially **Kick**, which only exists natively in newer Streamer.bot, and YouTube gift memberships). Mitigation: normalizer with tolerant field lookup, unknown events ignored, a debug overlay `#debug` in the alerts html that lists raw events, and the fake server tests the shapes from the official docs. Target = **Streamer.bot 1.0+**; the version is read with **GetInfo** on every connect and selects the event map (shown in Ajustes).
6. **Live goal numbers and shoutout avatars aren't sent in the standard events**. Mitigation: the goal counts from a manual start value + live events (remembered in the OBS source), plus the Streamer.bot actions I write (real totals, shoutout avatar) with a Spanish step-by-step import guide.
7. **Performance at 4K60**: more layers per element. Mitigation: pre-rendered static layers, particle caps, MOV frames packed into Blobs (already done), `gc` pause between batch items, and a 4K60 test of the heaviest element (end screen + theme).
8. **QR scannability with styling** (dots, gradients, inverted, center image). Mitigation: EC H whenever there's an image, image ≤ 20 % hard cap, finder eyes always solid, contrast ratio check, and the jsQR matrix test as a hard gate; the style that fails gets fixed, not shipped.
9. **Scope/time**: it's roughly 7–9× the current app (12 milestones). Each milestone is committed and usable on its own, so if the session stops, nothing is lost and the next session continues from PLAN.md + git log.
10. **Original art only**: all icons/shapes/sounds are synthesized in code; I won't copy logos, characters, melodies or brand fonts (the 6 Google OFL fonts stay).
11. **Copying the Rubius alert style**: I'll copy the *feel* (small, compact, mascot pops from the corner, short text) with your mascot and colors, not any of his graphics.
12. **Contador "Tiempo real" exports can be huge**: a 5-min countdown is 18 000 frames at 60 fps (MOV 1080p ≈ 1–3 GB, 4K much more, plus long render times). Mitigation: show the estimated size/time before exporting, warn above ~10 min, MOV frames already stream into Blobs, and suggest 30 fps or OBS live mode for long ones. (A text-only counter compresses very well with RLE, so it's much smaller than the themed cards.)
13. **30 embedded fonts make the app bigger** (~2–4 MB of base64). Mitigation: latin subset only, fonts loaded lazily in the app (`FontFace` from the embedded data when first chosen), and OBS/alert html files only embed the fonts they use. All fonts are SIL OFL / Apache 2.0 (allowed to embed); license texts go in `vendor/fonts/LICENSES.txt`. Downloading them needs internet once, at build-prep time.
14. **Tick timing accuracy**: tested by rendering the WAV and detecting onsets, comparing them with the expected value-change times (tolerance ±1 frame).

## 4. Decisions (your answers, 2026-12-01)

1. Exe name stays **`BotonesSuscripcion.exe`**; window title "Choky Studio — Botones y plantillas v4.0".
2. Version **4.0**.
3. **Left sidebar**.
4. X/Y offsets in **1080p pixels**, scaled automatically to 1440p and 4K.
5. Twitch, Kick and YouTube are all connected **inside Streamer.bot**; exact version unknown → support **Streamer.bot 1.0+**, read the version with **GetInfo** and adapt.
6. Yes to the Streamer.bot actions (meta totals + shoutout avatar), with a **step-by-step import guide in Spanish** (where to click, what to paste).
7. **Code-drawn placeholder mascot** (and initials instead of the photo) for now; you'll upload the dog PNG and your photo later in Ajustes, so replacing them must be one click and must update every tab, preset and export.
8. **Alertas right after M2** (new order: M3 Streamer.bot + Alertas, M4 Stream, then QR, Redes, Rótulos, Contador, Intros/Pantallas, Packs, Final).
9. **Contador**: 9th in the sidebar, before Packs and Ajustes; must keep every option/sound/effect and the look and feel of `reference/contador-animado.html` (§2.2) + the MrBeast features.
10. **Sounds**: synthesized is fine as long as they sound good and punchy; your own files are always available.
11. **Storage**: if the browser storage is not enough, assets are saved as files next to the .exe (exe version).
12. **End screen**: 2 video boxes + subscribe circle centered below + "Mira este video".
13. **Alertas size**: default **18 %** of the canvas width in horizontal (small) and **60 %** in vertical, adjustable with a **slider** in Alertas.
14. **Git**: `versions/` and `releases/` stay out of git (on disk, never deleted); `reference/` is committed.

Status: **GO given on 2026-12-01.** Progress is tracked in the commits (one or more per milestone).
