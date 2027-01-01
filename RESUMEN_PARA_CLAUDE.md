# Referencia histórica de Choky Studio v4.10 y cambios posteriores

Para retomar el desarrollo, usa [AGENTS.md](AGENTS.md). Esta referencia conserva el inventario histórico de funciones e integraciones.

Resumen para ayudar a configurar OBS y Streamer.bot. La interfaz y las indicaciones para el directo están en español.

## La aplicación

- **Escritorio con Neutralino.** Windows portable (`BotonesSuscripcion.exe` dentro del ZIP) y recetas para Arch Linux y Fedora. Usa `npm run dist -- <arch|fedora|windows>` con el binario local de Neutralino. [packaging/README.md](packaging/README.md)
- **Código y salidas.** `node build.mjs` genera el HTML web en `dist/BotonesSuscripcion.html` y los recursos nativos bajo `dist/`. Son artefactos de compilación ignorados por Git. `npm run share -- --out <carpeta>` genera el ZIP para compartir destinado a Windows. La salida por defecto es `dist/compartir/`.
- **Exportaciones.** MOV con alfa, ProRes 4444, WebM VP9 con alfa, MP4, PNG y HTML autónomo para OBS. ProRes y WebM necesitan la app de escritorio y FFmpeg. En Ajustes está «Comprobar ffmpeg».
- **Directo.** La fuente HTML se conecta al WebSocket de Streamer.bot. Los contadores se guardan en el navegador de OBS. Consulta la configuración, dependencias y evidencia en [GUIA_STREAM.md](GUIA_STREAM.md) y [ESTADO_OBS.md](ESTADO_OBS.md).

## v4.10 y cambios posteriores al tag

- **En el tag.** Mascota reactiva con oscurecimiento en reposo, más estilos de Lluvia de emotes, Chat en pantalla y mejoras de Escenas, como marcos de chat y webcam, transformaciones libres, selección múltiple, grupos y controles para revisar distintos momentos de la animación. Los enlaces en vivo de escritorio permiten republicar en OBS al guardar. El modo ligero de pre-render sigue oculto. Su rendimiento con GPU real queda pendiente.
- **Después del tag.** Chat en pantalla permite elegir la animación de cada mensaje. Pared de emojis reacciona a los emojis Unicode del chat. Estilos para Social Stream Ninja previsualiza chat, reacciones y destacados y copia el CSS o enlace de OBS. Sonando ahora recibe canción, artista, portada y progreso por el evento `musica` de Streamer.bot y permite una demo en OBS. La Jarra ofrece «Solo bits».
- **Validación.** Las pruebas locales y los casos reservados a OBS en Windows, GPU, SSN y reproductor real están en [QA_v4.10.md](QA_v4.10.md). Los presets de fábrica de Adobe para comparar los `.prfpset` se obtienen localmente. [reference/README.md](reference/README.md)

## What changed in 4.9 (2026-12-03)
- **New «Efectos» tab:**
  - **Premiere effect presets (.prfpset):** zoom punches, slow zoom, shakes, hit + flash, bounce, dramatic tilt, motion-blur in/out, slides, freeze zoom; an adjustment-layer file and an import test file.
    - Import: Efectos panel → right-click «Ajustes preestablecidos» → Importar ajustes preestablecidos.
  - **15 transparent overlay effects** for Premiere: flash, light leak, glitch, speed lines, comic impact, vignette, REC frame, particles, confetti, smoke, dust, sparks, focus circle, arrows, emojis.
  - **A pack of 24 transitions:** each with an alpha clip, a matte, the cut point in the file name, and a LEEME.
  - Live preview over a sample image or a frame of the user's video.
  - Guide: GUIA_EFECTOS.md.
- **Real 3D:**
  - **Texto 3D** and **Logo 3D** (three.js, offline): metal, plastic, neon, chrome and glass, with shadows, reflections and camera moves.
  - A **«3D»** option in Diseño for every kit tab (flip in, tilt with thickness, film-credits perspective, slow spin, floating), plus 3D flips for Suscripción and Alertas.
  - **Parallax backgrounds** for Intros and Escenas.

## What changed in 4.8 (2026-12-03)
- **Mascota reactiva (PNGTuber)**, in the Stream tab and as an Escenas layer: the dog (or the drawn mascot, or any image) reacts to the voice.
  - Styles: bounce, pulse, mouth image, glow, shake and particles on a shout, tilt, hop.
  - Settings: sensitivity, noise gate, attack/release, max intensity, shout threshold.
  - In OBS it reads the mic level through **obs-websocket v5**. In OBS: Herramientas → Ajustes del servidor WebSocket → enable, port 4455, password. In Choky Studio: Ajustes → OBS (WebSocket), where «Conectar y ver mis entradas de audio» lists the inputs.
  - Without OBS it stays idle.
  - «Exportar con mi audio» makes a video that reacts to a WAV/MP3/MP4 recording (the audio is included).
  - Guide: GUIA_MASCOTA_REACTIVA.md.
- **Lluvia de emotes:** chat emotes (images from Streamer.bot) and emoji fall with physics; `!lluvia` command (`choky_lluvia.cs`, mods only); events trigger a big rain.
- **Lista de eventos** (last N events, resets at 6:00), **Jarra de apoyos** (coins) and **Temporizador subathon** (`!subathon +10 / -5 / pausa / sigue / reinicia`, `choky_subathon.cs`).
- These 5 new elements are always visible in OBS (no checkbox needed).

## What changed in 4.7 (2026-12-03)
- **The mascot is Choky's real dog** (a photo), in every tab and every OBS .html.
  - It is split into body + paw: it waves the paw every 3.6 s and breathes.
  - Selector in Ajustes → Mi perfil: animated dog, original still photo, the drawn dog (old cartoon), or an uploaded image.
  - Saludo now shows the mascot as its icon by default.
  - The OBS .html files are ~1 MB bigger because the photo is inside.
- **Share edition** for friends: `ChokyStudio-v4.7.zip`. Unzip it and double-click `BotonesSuscripcion.exe`. It has neutral example data (TuCanal) and the drawn mascot, and does not share saved data with the regular edition.
- **Deep QA:**
  - a 6-hour live session simulated against a fake Streamer.bot (no memory leaks; heap ~2–4 MB);
  - backup → restore tested;
  - all the .cs actions compile;
  - nothing from older versions was lost (see INVENTARIO_v4.7.md).

## What changed in 4.6 (2026-12-02)
- **Fondo túnel (infinite zoom background)**, in Intros y escenas: nested copies of a shape (star, circle, heart, hexagon, square, diamond, triangle, rounded star, or the user's PNG silhouette) with 2–4 alternating colours, growing out of a centre forever.
  - The colours come from the theme automatically; each one can be overridden.
  - The centre can be dragged on the preview, even off-screen.
  - Options: speed, direction, slow spin, spiral, beat pulse (BPM or ms), glow, gradient, depth, vignette, grain.
  - It always loops perfectly. Exports MOV/ProRes/WebM/MP4 at 60 fps (4K OK), plus an OBS .html with «Siempre visible».
- **Relleno para vertical:** the tunnel on the sides with a transparent 9:16 hole (a vertical clip in a 16:9 video), or a 16:9 hole in a 9:16 Short. Export with alpha (WebM/ProRes) and put the clip under it.
- **The tunnel as a background everywhere:** Exportar → Fondo → «Túnel animado» in any tab (also in the OBS .html); a «Túnel animado» background in Intro, loop screens, Pantallas finales and Escenas; a «Túnel animado» fill in Stingers.

## What changed in 4.5 (2026-12-02)
- **Stingers tab:** custom scene transitions made of shapes (circle, star, hexagon, heart, wipes, bars, zigzag, liquid blob, particle burst, or the user's own PNG silhouette). The shape fully covers the screen at the cut point.
  - **OBS classic stinger:** WebM/MOV with alpha. The file name holds the cut point, e.g. `_corte600ms_f36`.
    - Transition «Stinger» → Transition Point Type «Time (milliseconds)» → that number.
    - Audio fade style: «Fade out to transition point then fade in».
  - **OBS Track Matte stinger:** one file with colour and matte side by side, 3840×1080 (or 5120×1440).
    - Tick «Use a Track Matte», layout «Same file (side-by-side)», «Invert matte channels» unticked.
    - The new scene appears inside the shape.
  - **Premiere:** a folder with the classic clip, the colour clip and a B/W matte MP4. Use Track Matte Key → Matte: the matte track, Composite using: Matte Luma.
  - Full Spanish guide: `GUIA_STINGERS.md`.
- **Full backup «Mi setup»** (Ajustes → «Copia de seguridad completa»):
  - One .zip or folder with all the app data, plus (from the PC app, read-only):
    - OBS scene collections and profiles (the stream key, `service.json`, is never copied);
    - user-installed fonts;
    - Streamer.bot .cs files and guides;
    - alerts, overlays, credits and the exported .html files.
  - «Restaurar copia» brings it all back.
  - Reinstalling Windows: `restaurar/RESTAURAR_TODO.md` (ordered steps: OBS → Streamer.bot portable → Voicemod → fonts → Choky Studio → OBS scenes) and `restaurar/RESTAURAR.bat`.
- **Quality review** (`QA_v4.5.md`):
  - Elements with glows no longer shrink at 4K.
  - Lower-third theme decoration fades out instead of popping.
  - The alert mascot fades.
  - The credits' «Empieza» sound now plays when the first text appears.
  - «video» spelling everywhere.
  - Re-download the OBS .html files to get the fixes.

## What changed in 4.4 (2026-12-02)
- **Nothing is ever cut:**
  - Every element, in every tab and in the OBS .html files, is measured over its whole animation and kept inside a safety margin: 5 % of the short side by default, adjustable in Ajustes → «Calidad, márgenes y video».
  - Elements that used to slide in from off-screen (Saludo, alerts) now enter from inside the margin with a fade.
  - The Contador's camera zoom and punch are limited so their peak fits.
  - Re-download the OBS .html files to get this.
- **Animation library:** in every tab (Diseño y posición → Animación), with curves, intensity, direction and length. «La suya» keeps the old animation.
- **Carteles tab:** text callouts for YouTube videos.
  - 9 types; `*asterisks*` mark the accent words; the box grows with the text.
  - Theme «Amarillo» (black + yellow) by default.
  - Export: MOV, ProRes, WebM, MP4, PNG or OBS .html, plus numbered series.
  - A .mogrt version for Premiere is generated by `after-effects\ChokyCarteles.jsx` (needs After Effects 2020+; see `GUIA_CARTELES.md`). After Effects is not installed on the user's PC, so the .mogrt files have not been generated yet.
- **Temas tab:** the user's own themes (palette, border, font, particles from a library or their own PNG, glow, animated background, sounds, entry motion), with a live preview. They appear in every theme selector, in «Temas dinámicos» and inside OBS files.
- **Status file:** `ESTADO_OBS.md`, section 6.

## What changed in 4.3.2 (2026-12-02)
1. **Saludo + themes:**
   - With a theme chosen (or applied by «Temas dinámicos»), everything uses that theme: pill gradient with the theme sweep on landing, neon or plain outline, decoration, name, text and badge colors, icon ring, sparks and particles, and the theme sounds.
   - «Entrada y salida» is set by the theme by default (cae / sube / rebote / desliza / glitch) or chosen by hand.
   - «Colores»: «Los del tema» (default) or «Siempre los míos». With theme «Ninguno» it looks exactly as before.
   - Stacking up to 3 is kept; theme effects are drawn behind all pills, and every greeting in a stack plays its sound.
2. **Créditos + themes:**
   - Background colors and glow, text colors, section-title style (línea, píldora, neón, caja con esquinas) and the theme font for titles.
   - Floating theme particles («Partículas del tema de fondo», 0–200 %) and a theme ring around the mascot or photo («Marco de la imagen»).
   - Works with «Temas dinámicos». With «Ninguno» it is the classic roll.
3. **Créditos per-section modes:**
   - Every section has its own row: Título, Leyenda, Raids, Subs, Regalos, Apoyos, Nuevos, Canjes, Más activo del chat, Chat, Cierre. Rows can be reordered (↑ ↓) and switched off.
   - **Rodar:** bottom to top, with its own speed in px/s at 1080p (0 = normal). Consecutive «Rodar» rows form one continuous roll; the speed follows the section crossing the middle of the screen.
   - **Aparecer y desaparecer:** movie style.
     - Transición: del tema, fundido, fundido + zoom, sube, desenfoque, letra a letra.
     - Entrada / Quieto / Salida in seconds; position centro, arriba or abajo.
     - «Nombres por página» splits long lists into pages.
   - Modes can be mixed freely: a page appears when the roll above has left, and the next roll starts when a page starts leaving.
   - Global options: speed multiplier (also shortens the «Aparecer» times), gap, title / section-title / names sizes, per-row size %, letter spacing, line height, name columns (auto / 1 / 2 / 3), alignment (center / left / right) and the length of the final fade.
   - Text that does not fit is shrunk, never cut. The OBS `.html` still reads `creditos-data.js`. Old 4.3 settings convert automatically.
4. Already in 4.3.1: Saludo up to 3 at once, «Pregunta al chat» counts votes, `choky_esquina.cs` checks permissions.

## What changed in 4.3 (released 2026-12-02; 4.2.1 is backed up in `versions/`)
1. **Layout:** the preview is fixed at the top and the settings scroll below in 2–3 columns. There is a size toggle and a draggable splitter.
2. **Save As:** every export opens the Windows «Guardar como» dialog and remembers the last folder per file type. If the dialog fails it falls back to the save folder. It can be turned off in Ajustes.
3. **Redes:** «Largo de la barra» (Dinámico / Fijo / Dinámico con límites), text padding, text size, and shrink or ellipsis for long text. The rotator animates the bar length.
4. **Escenas:** the app's ready-made screens (Empezando pronto, Vuelvo enseguida, Fin del directo, Intro, Stinger, End screen, Gracias) can be the background (with or without their texts) or resizable layers.
5. **Streamer.bot bridge:**
   - The `.html` files also understand the user's own «Ciri - …» actions (`overlay:'ciri-alertas'` broadcasts).
   - Ajustes → Streamer.bot → source = Automático (both paths, deduplicated within 10 s), Solo Streamer.bot, or Solo «Ciri - Alertas».
   - Último evento can show the last support (bits, Super Chat, Kicks) and amounts.
   - Shoutout detects the platform and supports a Raid trigger.
6. **Alertas → «Diseño propio por evento»:**
   - Media: own PNG, GIF, WebM or the mascot.
   - Motion: pop, bounce, slide left/right/bottom, spin, wobble, float, shake, zoom, drop.
   - Times, text template `{name} {amount} {months} {message}`, font, colors, position, size, sound, theme particles.
   - Bulk import guesses the event from each file name.
7. **Contador «MrBeast Pro»:** 3D bevel, inner glow, sweep, motion blur, rolling digits, camera zoom, shockwave. Presets: MrBeast distance (0→1000 yd), 10 s countdown, money counter, record.
8. **Stream tab, new elements:**
   - **Créditos:** a canvas port of the user's own credits; it reads `creditos/creditos-data.js`.
   - **Saludo:** first «hola» per viewer per stream.
   - **Contador de retos**: `!muerte` / `!reto`.
   - **Top del directo**: most messages, subs, support and raids; resets daily at 6:00.
   - **Barra de hype**.
9. **Comentarios tab:** the user's fake-comment generator (YouTube, TikTok, Instagram, X), now animated: likes count up and the like gets marked.

## Streamer.bot 1.0.7: the user's 30 existing actions (read-only inventory; nothing was changed)
| Group / action | Purpose | Triggers | Advice |
|---|---|---|---|
| Ciri / **Ciri - Alertas** | One C# action for all platforms. It broadcasts `{overlay:'ciri-alertas',type,platform,user,amount,months,message,…}` to the old overlay `alertas.html`. «Voz: X» redeems run «Voz - X»; every alert runs «Ciri - Luces» (Govee). | 21: Twitch follow, cheer, sub, resub, gift, gift bomb, raid, rewards; YouTube sponsor, gift, milestone, Super Chat, Super Sticker, new subscriber; Kick follow, sub, resub, gift, mass gift, Kicks, rewards. | Keep. Choky Studio consumes its broadcasts, deduplicated. |
| Ciri / **Ciri - Saludos** | First greeting per viewer per day (6:00 reset); ignores bots and `!`. Broadcasts `type:'saludo'`. | Twitch and Kick Chat Message, YouTube Message | Keep, or disable it if you switch the new Saludo to «Detectarlo aquí» (avoids double greetings with the old overlay). |
| Ciri / **Ciri - QR**, **Ciri - Suscribete**, **Ciri - Clip** | Stream Deck buttons; they show cards in the old overlay (shared code `Ciri_Botones.cs`, chosen by action name). | none (Stream Deck) | Keep. |
| Ciri / **Ciri - Contador +1 / -1 / Reset** | Death counter, global var `ciriContador_muertes` (persisted). Broadcasts `type:'contador'`. | none (Stream Deck) | Keep. The new «Contador de retos» listens to it and shares the same variable. |
| Ciri / **Ciri - Pedir like**, **Ciri - Explosion de likes** | Old-overlay effects. | 1 Core trigger each | Keep. |
| Ciri / **Ciri - Otros canales** | Polls the YouTube API every 60 s (global `ytApiKey`) for the configured channels and fires alerts. | Timed Action (60 s) | Keep. It is the only timer. |
| Ciri / **Ciri - Pistas de audio** | Sets OBS recording tracks: 1 general, 2 mic, 3 game. | On OBS connect | Keep. |
| Ciri / **Ciri - Luces**, **Luces - Buscar / Normal / Apagar** | Govee lights: LAN for H6076/H615C, cloud for H6008 with `goveeApiKey`. Normal color is red. | Run by Ciri - Alertas / Stream Deck | Keep. |
| Créditos / **Créditos - Registrar** (concurrent) | Logs chat and events to `creditos/sesion.txt` and rebuilds `creditos-data.js` (`window.CREDITOS={fecha,raids,subs,regalos,apoyos,seguidores,canjes,chat}`). | 26: chat on all 3 platforms + rewards + the same events as Ciri - Alertas | Keep unchanged. The new Créditos reads this file. |
| Créditos / **Créditos - Reiniciar** | At stream start, archives an old session (more than 45 min idle) into `historial\` and resets the data. | Twitch and Kick Stream Online, YouTube Broadcast Started | Keep. |
| Stream / **Clip 1 min, Marcador, Mute micro, Escena Juego, Escena Pausa** | OBS replay buffer, Twitch marker, mic mute, scene switches (shared `Stream_Botones.cs`). | Stream Deck | Keep. |
| Voces / **Voz - Ciclo** + **Voz - Robot / Ardilla / Demonio / GigaChad / Payaso / Alien** | Voicemod voice for 30 s; mutes the normal mic only on track 1; the overlay shows «VOZ HACKEADA». | Run by Ciri - Alertas on «Voz: …» redeems | Keep. |

- **Commands:** none exist yet. They must be created: `!so`, `!meta`, `!probar`, `!muerte`, `!reto`.
- **Timers:** 1.
- **Duplicates rule:** the old overlay (`03_Alertas\alertas.html`) and the new `Alertas_OBS.html` both react to the same events. Only ONE may be in OBS.
- **Current recommendation:** keep the old overlay for alerts. It also handles channel-point redeem effects, bits combos 111/333/666, voice, QR, clip and like cards, which the new alerts do not.

## Choky Studio C# actions (folder `streamerbot\` next to the exe)
How to install one: **Actions → Add → Sub-Actions → Core → C# → Execute C# Code**, paste, **Compile**, **Save and Compile**. Then add a **Core → Commands → Command Triggered** trigger. The commands are created first in the **Commands** tab, with sources Twitch, YouTube and Kick.

| File | Purpose | Trigger / command | Permission |
|---|---|---|---|
| `choky_shoutout.cs` (updated, re-paste) | Shoutout card with avatar. Platform comes from the chat source; `!so kick NAME` / `!so yt NAME` override it. Twitch avatar via `TwitchGetExtendedUserInfoByLogin`; Kick avatar via kick.com API (4 s timeout). Also works with a Raid trigger. | `!so` (+ optional Twitch Raid trigger) | Broadcaster and mods checked in code |
| `choky_meta.cs` | `!meta 135` or `!meta 135 200` sets the goal. | `!meta` | Broadcaster and mods |
| `choky_probar.cs` | Test alert, e.g. `!probar raid`. | `!probar` | Broadcaster and mods |
| `choky_alerta_propia.cs` | Custom alert from args `user`, `type`, `amount`. | from another action | Broadcaster and mods if it is a command |
| `choky_retos.cs` (new) | `!muerte` (+1), `!muerte -1`, `!muerte 7`, `!muerte reset`; `!reto` = «RETOS» counter. Uses the same global `ciriContador_<label>` as the Ciri buttons. Broadcasts `{choky:'reto',label,value}`. If the constant `AvisarOverlayViejo=true`, it also updates the old overlay. Stream Deck: arg `retoAccion` = +1 / -1 / reset. | `!muerte`, `!reto` | Broadcaster and mods |
| `choky_esquina.cs` | Alert corner. | `!esquina` | Broadcaster and mods (since 4.3.1) |
| `choky_saltar.cs` | Skip the current alert. | Stream Deck | No code check: restrict in Streamer.bot |

Other broadcasts the .html files understand:
- `{choky:'top-reset'}`
- `{choky:'goal',current,target}`
- `{choky:'shoutout',user,platform,avatar}`
- `{choky:'test',type,platform}`
- `{choky:'corner',side}`
- `{choky:'skip'}`
- `{choky:'clear'}`
- `{choky:'poll-reset'}` (Pregunta al chat: votes back to zero)

## OBS files (Browser Source)
All sources: **Local file**, width/height = canvas (horizontal **2560×1440**, vertical **1080×1920** or 1440×2560), «Control audio via OBS» on, «Shutdown source when not visible» off, «Refresh browser when scene becomes active» off (except Créditos). Re-download after changing settings.

| Export (tab → button) | File name | Notes |
|---|---|---|
| Alertas → Descargar alertas para OBS | `Alertas_OBS.html` | Only if replacing the old overlay. `#test-follow`, `#test-sub-kick`, `#debug`, `#left` / `#right` can be appended to the URL. |
| Alertas → Descargar alertas verticales | `Alertas_OBS_vertical_1080x1920.html` | Vertical canvas |
| Stream → Créditos | `Creditos_OBS.html` | Save it in `creditos/` next to `creditos-data.js`. Final scene. **Turn ON** «Refresh browser when scene becomes active». Starts by itself. |
| Stream → Saludo | `Saludo_OBS.html` | Not together with the old overlay, unless «Ciri - Saludos» is disabled and the source is set to «Detectarlo aquí». Pick a theme and/or tick «Temas dinámicos» before downloading. |
| Stream → Contador de retos («Siempre visible») | `Contador_MUERTES_OBS.html` | The label must match MUERTES / RETOS. |
| Stream → Top del directo / Barra de hype («Siempre visible») | `TopDelDirecto_OBS.html`, `BarraDeHype_OBS.html` | Need chat events (the .html subscribes automatically) |
| Stream → Meta / Último evento («Siempre visible») | `Meta_OBS.html`, `UltimoEvento_OBS.html` | |
| Stream → Shoutout («Repetir cada (min)» = 0) | `Shoutout_OBS.html` | Untick «salir también al recibir un raid» if the .cs has a Raid trigger. |
| Escenas → Descargar la escena para OBS | `Escena_<name>_OBS.html` | Use the scene's own size; `#vertical` for the vertical version. |
| Other tabs → Descargar para OBS | `<name>_OBS.html` | «Repetir cada (min)» / «Salir al hacer visible la fuente» |

The old files keep working:
- `alertas.html?obs` (or `?obs&v` for vertical)
- `creditos/creditos.html?revelar=1&transparente=1`

## Unfinished or simplified (see NOTES_v4.3.md and NOTES_v4.3.2.md)
- New Alertas do not show channel-point redeem effects, bits combos or the voice overlay. That is why the old overlay stays.
- Saludo stacks up to 3 only in its own `.html`. Inside an Escena it shows one at a time.
- WebM alerts are not frame-synced in MOV exports (fine in OBS).
- «Pregunta al chat»: one vote per user per platform; votes live only in that OBS source.
- Créditos «Aparecer» positions are centro / arriba / abajo only (no left / right).
- YouTube shoutout avatar only when the event carries it.
- Comentarios width may differ 1–3 % from the original exe because of the font files.
- The Streamer.bot permission UI labels were not verifiable; the code-level checks are the real protection.

## Key decisions
- Default alert source: «Automático».
- `choky_retos.cs` does not notify the old overlay by default.
- Credits `.html` loads `creditos-data.js` from its own folder and from the configured absolute path.
- Save As remembers folders per extension.
- Redes rotator is now dynamic by default (choose «Fijo» for the old fixed width).
