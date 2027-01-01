# Contexto de Choky Studio — Botones y plantillas

Aplicación de escritorio en **español** para crear elementos animados, alertas, rótulos, intros, contadores y escenas. Exporta video con alfa para edición y HTML autónomo para OBS. Usa Neutralino en Windows 10/11, Arch Linux y Fedora. La edición portable de Windows conserva el nombre `BotonesSuscripcion.exe` y usa WebView2. El plan histórico está en `PLAN.md`.

El flujo vigente está en [AGENTS.md](AGENTS.md) y [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md). Este archivo amplía la arquitectura y conserva procedimientos históricos.

## Language rule (user, 2026-12-02, v4.5.2)
The user's audience is Latin American. Every UI string, on-screen text and user guide uses **Latin American Spanish** spelling and vocabulary:
- «video», never «vídeo»;
- «celular», never «móvil»;
- «mouse», never «ratón»;
- «tomar», never «coger»;
- «ve por algo», never «ve a por algo»;
- no vosotros forms.

Do not "correct" these into Spain Spanish. The v4.5 QA pass did that and had to be reverted.

## Modos históricos de publicación

Estos modos describen el flujo de las versiones anteriores. La BETA actual de Windows sigue [BETA_UPDATE_GUIDE.md](BETA_UPDATE_GUIDE.md) y la política de [AGENTS.md](AGENTS.md).
**QUICK FIX MODE** — when the user says "quick fix":
- No full copy into `versions/`. Just a git commit + tag (e.g. `v4.1.1`) so we can go back anytime.
- Run only the tests related to the change plus a short smoke test: `npm run smoke` (app opens, every tab preview renders, one export works). Skip the full screenshot/export suite.
- Build the exe once at the end into `releases/v<new>/` (`npm run exe`; bump the version first), and add one line to CHANGELOG.md.

**FULL PROCESS** (`versions/` snapshot + bump + all tests (`npm test`) + exe + CHANGELOG/CONTEXT) only for NEW FEATURES or when the user says "full release".

## v4 architecture (read this first)

**Source is split, the build joins it.** `src/index.html` is a shell with `//@include path` / `/*@include path*/`
lines; `tools/assemble.mjs` replaces them with the files (relative to `src/`). `/*@vendor file*/` (only in build.mjs)
inlines `vendor/<file>`. The build writes `dist/BotonesSuscripcion.html` and prepares native HTML under each distribution target in `dist/`.
- `src/engine/*` → `<script id="core">` = the shared engine. It is **embedded verbatim in every exported OBS/alert
  html**, so it must not touch the DOM or app state. Order matters (see the include list in `src/index.html`).
  - `base.js` (utils, PLAT), `layout.js` (canvas formats, anchors, offsets), `registry.js` (ELEMENTS),
    `profile.js` (network types, generic icons, mascot), `themes.js`, `fx.js`, `elements/*.js` (one per element
    type), `sound.js` (SND + synth), `vlog.js` (vlog themes), `calendar.js`, `sb.js` (Streamer.bot).
- `src/app/*` → the main script, wrapped in one `{ … }` block (all files share that scope).
- `src/styles.css`; `vendor/` (fonts, mp4-muxer, @streamerbot/client 2.0.2 MIT).

**Element registry** (`engine/registry.js`). Every animated thing is `ELEMENTS[kind]` with
`label, tab, sounds:[[event,label,themeRole]], dur(c), cues(c)→[[event,sec]], draw(ctx,W,H,t,c,alpha), still(c), name(c)`.
A config `c` has `kind` (default `'sub'` = the v3 card). Preview, `renderVideo` (MOV/ZIP/MP4), WAV (`mixAudio`),
OBS player, Lista and Temas dinámicos all go through `elDur/elDraw/elCues`. Sounds per event live in
`c['s_'+event]` (SND name, basic name, `'file'`, `'none'`) and `c['v_'+event]`.

**Layout** (`engine/layout.js`): `cfg.aspect` `'16:9'|'9:16'|'1:1'`, `canvasDims(res,aspect)` (res = 16:9 width:
1920/2560/3840). Design unit `unitOf(W,H)` = W/1920 landscape, W/1080 portrait/square, so **X/Y offsets are
1080p pixels** and scale to 1440p/4K. `cfg.pos` = 2 letters (t|m|b + l|c|r; `'c'` = centre; v3 values still valid).
`place(W,H,c,w,h)` positions a box. Landscape output is bit-identical to v3.0 (guarded by `tools/identity.test.mjs`).

**Tabs** (`app/tabs.js`): `TAB_INFO`, `TAB_READY`, `TAB_PREVIEW`, `TAB_LISTA`/`TAB_CAL`
(shared panels), `TAB_HOOKS[id]()` runs on entering a tab. `curJob()` (sound-ui.js) returns the preview job of the
active tab.

**Mi perfil** (`app/profile-ui.js`, localStorage `chokyProfile`): name, colors, mascot (asset key; `mascotImg` in
core, placeholder dog drawn by `drawMascot`), networks (`NET_TYPES`, `drawNetIcon`, own icon = asset). Photo = the
Suscripción photo (`subBtnPhoto`).

**Assets** (`app/assets.js`): photos/sounds/icons stored once by hash in localStorage `subBtnAsset_<hash>`; in the exe,
when localStorage is full they go to Neutralino storage (`.storage/` next to the exe, key `a_<hash>`), loaded at start
by `assetLoadFiles()`. `assetGC()` keeps refs from presets, lists, profile and alert sounds.

### v4.1 systems (canvas, effects, never-cut, idle, crop, shapes)
- **Canvas**: `canvasDims(res,aspect,cw,ch)`; res `'custom'` uses `cw/ch` (even, ≥ 64). Default res `'2560'` everywhere except Contador ('1920'). Default `pos:'c'` (forced by `defOf` except Contador).
- **Effect size** (`engine/fx.js`): `themeBack` = wrapper over `themeBackRaw` driven by `c.fxSize` (0–100) and `c.fxGlow` (0–150). Undefined = legacy v4.0 look (keeps identity test). Draws into an OffscreenCanvas layer, scales it and applies a soft radial mask. Uses `ctx.__devSet` to reset the matrix inside a fit transform.
- **Never cut** (`engine/fit.js`): `elDraw` measures the element bbox (`elBBox`: 14 low-res samples on a 2× area, cached by `fitKey`) and `fitFor` shrinks/shifts it inside a 2 % margin. `withMatrix` patches setTransform so element code that resets the matrix still gets the fit. Skipped for `NOFIT` (contador), `el.full` scenes and `c._nofit`.
- **Idle loop**: `idleWin(c)` = `el.idle(c)` or [min(1.8,D), D-0.6]; inside it: breathing scale around the bbox centre, light sweep every 4.5 s (source-atop) and floating theme particles (destination-over). `c._idle=false` disables it (PNG stills). `tools/edges.test.mjs` checks no visible border pixel and that idle frames 2 s apart differ.
- **Crop**: `cropRect(c,W,H)` = bbox + margin (even px). `renderVideo(...,{crop})` crops mov/zip; PNG crops after drawing.
- **Vertical alerts**: `alertPlayer` reads `DATA.vert` or `#vertical`; `c._vert` forces the vertical layout; `corner:'c'` centres.
- **Shapes** (`engine/shapes.js`): `SHAPE_DEF`, `shapePath`, `drawShaped(ctx,img,cx,cy,d,sh,fill)`, `shapeShadow` (outside-only). Photo shape is `c._photoShape` (set by curJob/jobFrom/kitResolve/packs/OBS export); only drawn when set, so old jobs look identical. Stored in localStorage `chokyShapes` keyed by the photo's asset hash (`hashStr(photoURL)`). Mascot shape = `profile.mascotShape` → core `MASCOT_SHAPE` (also sent as `mascotShape` in OBS/alert DATA); `drawMascot` wraps `drawMascotRaw`. Test hook `window.__shapes`.

### v4.2 Scene Builder (tab "Escenas")
- **Engine** `engine/scene.js` (core, embedded in OBS files). Scene `S={id,name,W,H,res,tema,dyn,dur,loopL,bg,layers,guides,v}`; layer `L={id,name,type:'el'|'text'|'image'|'shape',vis,lock,op,snd,idle,box:{x,y,w,h,rot},vbox,c|p,beh,anim}`.
  Keys starting with "_" are runtime only (`L._c` resolved cfg, `L._items` Lista cfgs, `L._img`) and are stripped by `seJSON` when saving.
- **Element layers**: any `ELEMENTS[kind]` is drawn at its design canvas (1920×1080, or 1080×1920 in vertical scenes) into an offscreen the size of its box, mapped by its measured bbox
  (`scLayerBBox` → `elBBox` on `c._bbc`, a stable copy without `_now/_ev` so the cache hits). `scPrepC(L,c)` sets `bg:'alpha'`, `pos:'c'` and `_persist` (persistable kinds in Loop, or Fijo without idle window).
  Scene-only kinds: `sc_mascot`, `sc_clock` (countdown to HH:MM, uses `c._now` = real clock in editor/OBS, `sample` minutes minus scene time in exports), `sc_alertas` (uses the Alertas tab config `c._A` via `alertFlat`), and `scene` (the whole scene as one element, used by `renderVideo`/`mixAudio`).
- **Behaviors** (`scInst`): fixed (intro then `scHoldTime`: loops the idle window with a 0.4 s crossfade), loop (persist kinds cycle themselves; others repeat D+gap), every (first+k·every min; Lista via `beh.list`, `scPick`), show (`o.showT0`),
  timeline (start/dur, hold stretched), events (`o.trig[L.id]=[{t0,ev}]`; editor shows demos). Editor "Editar (todo visible)" = `o.allVisible`. Fixed layers get `scIdleFx` (sweep + particles + breathing). Periods use `scPer` so they fit `o.loopL`.
- **Backgrounds** `scBackdrop`: none/color/grad/image/video (`SC_VIDEOS[key]`)/theme (`scThemeBack`: theme gradient + light blobs + `themeBackRaw` around a big virtual card + deco + endlessly respawned theme particles), plus speed/intensity/blur/dark/vignette.
- **Guides** live in `S.guides` (and `S.v.guides`), drawn only when `o.editor`. «Mi distribución» = localStorage `chokySceneLayout` {h,v}; new scenes use it (`seGuidesFor`).
- **App**: `app/escenas-ed.js` (store `chokyScenes`, undo = JSON snapshots, canvas interactions, forms with `data-sc` scopes S|bg|L|box|beh|anim|c|p|sh|g|exp), `app/escenas-tpl.js` (templates made with the editor data), `app/escenas-exp.js`
  (OBS: `sceneObsHTML` + `scenePlayer` toString'd; video: `seVideoJob` → kind 'scene' job; loop mode renders from T0=60 s and crossfades the last `_cf` seconds into F(T0−dt) so frame N = frame 0; PNG; crop = `sceneContentBox`).
  `renderVideo(...,{before})` awaits a per-frame hook (video background seeking). The editor loop pauses while `busy`. Test hooks: `window.__sc`.
- Tests: `tools/scenes.test.mjs` (3 scenes, behaviors, guides, exports, seamless loop, crop, robustness, backup). Assets used by scenes are kept by `assetGC` (`sceneRefsAll`) and go into the backup (`scenes`, `sceneLayout`).

### v4.3 systems (layout, Save As, alerts editor, Ciri bridge, new stream elements)
- **Layout** (`app/layout-ui.js`): at start it rebuilds `main.wrap` into four parts:
  - the header;
  - `#pvTop`: holds `#monitor` and `#scTop` (the Escenas toolbar, stage and help, moved up);
  - `#pvSplit`: drag handle + «Vista previa pequeña/grande»; the height is a fraction of the window, stored in localStorage `chokyPvH`;
  - `#setArea`: all pages, with their own scroll.

  `layFit()` sizes `#stage` to the biggest box with the canvas aspect; it wraps `setPreviewAspect` and `showTab`. Escenas uses `layScAvail()` in `seFitStage`. Test: `tools/layout.test.mjs`.
- **Save As** (`app/save.js`):
  - `pick(name)` → `Neutralino.os.showSaveDialog`. Default path = `chokyLastDirs[ext]` (or the save folder) + the name.
  - `pickFolder(base)` → `showFolderDialog` (key `folder`); the batch folder is created inside.
  - Cancel → `run()` closes the modal. Dialog error → `fellBack` message + the old automatic path.
  - `chokySaveAs`='0' (Ajustes checkbox) = old behaviour. `run()` has no 10 s timeout while the dialog is on.
  - Test: `tools/saveas.test.mjs` (mocked Neutralino that writes real files).
- **Redes bar length** (`engine/elements/redes.js`):
  - `REDES_BAR` fields: `barLen` dyn|fixed|lim, `barW`, `barMin`, `barMax`, `padL` (14), `padR` (34), `txtSize` (%), `overflow` shrink|ellipsis.
  - `pillW` → `pillNat` + `barLenW`; the rotator lerps the width between nets.
  - The defaults reproduce the v4.2 pixels.
- **Screens in scenes** (`engine/scene.js`, `app/escenas-ed.js`):
  - Full elements get a full-canvas bbox; `c.scBgOnly` draws only `sceneBg`.
  - Background type `screen` = a locked bottom layer `L.bgScreen`, always full canvas in `scDrawLayer`, synced by `seSyncBgScreen()`.
  - The list of screens is `SC_SCREENS`.
- **Ciri bridge** (`engine/sb.js`):
  - `ciriMsg()` turns `overlay:'ciri-alertas'` broadcasts (from the user's own «Ciri - …» actions) into events (follow/sub/resub/gift/giftbomb/bits/raid/superchat/kicks…) or commands (`saludo`, `reto`, `ciri`).
  - `sbConnect(o)` takes `o.src` auto|native|ciri. `sbDedupe()` drops an event when the same group+platform+user came from the other origin within 10 s.
  - Chat messages arrive as kind `chat` (Twitch/Kick ChatMessage, YouTube Message).
  - The exported html carry `sb.src`. The OBS player forwards every command to `live()`.
- **Alerts editor** (`engine/elements/alertx.js`, `app/alertas-ed.js`):
  - `A.types[kind].cx` (ALX_DEF) → `alertFlat` returns kind `alertx` with `_cx`.
  - Media: images in `ASSET_IMGS`, data URLs in `ALX_SRC`, GIF frames via `ImageDecoder` (`alxGif`), WebM via a hidden `<video>` (`alxVid`).
  - `obsAlertHTML` adds `DATA.media`. Test hook `window.__alx`. Test: `tools/alertx.test.mjs`.
- **Never-cut sampling**: an element may define `bboxT(c)` (rest-pose times), so entries and exits from off-canvas do not shrink it (saludo, alertx, comentario).
- **Contador Pro** (`engine/elements/contador.js`, `app/tab-contador.js`):
  - New options: `pro3d`, `innerGlow`/`igColor` (the face is drawn on an offscreen `cntFaceOff`), `sweepIdle`, `mblur` (`S.rate`), `roll` (`S.roll` = next string + eased fraction), `camZoom`, `fx_wave`.
  - All off by default, so the pixel test against the reference still passes.
  - Presets: `CNT_PRESETS`, shown as kit tools. Test: `tools/mrbeast.test.mjs`.
- **Stream elements** (`engine/elements/stream2.js`):
  - `creditos`: canvas port of `reference/creditos/creditos.html`. Data comes from `window.CREDITOS`, `CR_DATA` or the demo. `crParse` reads creditos-data.js without eval; `obsHead()` adds the data `<script>`s; `autoplay` plays on load; dur = Infinity in OBS.
  - `saludo`: the onLive filter sets `ev._sal`; `LIVE.sal` resets each stream day (6:00).
  - `retos`: `LIVE.retos[label]`.
  - `top`: `LIVE.top`, reset per day or by `{choky:'top-reset'}`.
  - `hype`: `LIVE.hype` decays over time; `LIVE.hypeMax` marks the celebration.
  - Tests: `tools/stream2.test.mjs`, `tools/ciri.test.mjs`.
- **Comentarios tab** (`engine/elements/comentario.js`, `app/tab-comentarios.js`): `comLayout` is the reference generator's `layout()`. Likes count up and keep their format (`comLikesAt`). Test: `tools/comentarios.test.mjs` (compares sizes with the original page).
- **Streamer.bot inventory**: `STREAMERBOT_INVENTARIO.md` (Spanish, for the user) and `RESUMEN_PARA_CLAUDE.md` (English).
  - The originals are copied read-only into `reference/` (creditos, saludo, generador-comentarios, streamerbot-original).

### Cambios del tag v4.10 y posteriores

- **v4.10.** Mascota reactiva con oscurecimiento en reposo, más estilos y combinaciones para Lluvia de emotes y Chat en pantalla en Stream y Escenas. Escenas incorpora marcos transparentes, transformaciones libres, grupos, presets y controles para revisar momentos de la animación. Los enlaces en vivo sirven una publicación local de OBS y actualizan el contenido al guardar. [NOTES_v4.10.md](NOTES_v4.10.md)
- **Directo después del tag.** Chat en pantalla permite elegir sin animación, deslizamiento, subida, zoom o fundido. Pared de emojis responde a emojis Unicode del chat de Streamer.bot. El editor de Estilos para Social Stream Ninja (SSN) previsualiza chat, reacciones y un mensaje destacado, y copia CSS o el enlace para OBS. La URL base permanece en memoria durante la sesión. Sonando ahora muestra canción, artista, portada y progreso con el evento `musica` de Streamer.bot, con una demo para OBS. La Jarra de apoyos ofrece «Solo bits».
- **Modo ligero.** El pre-render de capas usa WebM VP9 con alfa. El control sigue oculto y `lkCfg.light` se fuerza a `false`. La medición con Chromium y renderizado por software empeoró tres de los cuatro casos de prueba. Falta medir con GPU en OBS real.
- **Empaquetado y CI.** `npm run dist -- <arch|fedora|windows>` usa un binario local de Neutralino 6.9.0 para preparar la distribución x86_64. Windows genera un ZIP portable. Las recetas de Arch y Fedora generan `.pkg.tar.zst` y RPM, respectivamente. CI ejecuta compilación, pruebas unitarias y de navegador, y análisis de seguridad. [Empaquetado](packaging/README.md) y [QA_v4.10.md](QA_v4.10.md)
- **Artefactos después del tag.** Se versiona `src/`. El build genera `dist/BotonesSuscripcion.html` y el HTML nativo en `dist/<destino>/resources/index.html`. `app/resources/index.html` y los artefactos de `dist/` están ignorados por Git. La edición para compartir tiene su propia configuración de Neutralino y genera el ZIP en `dist/compartir/` por defecto. `npm run share -- --out <carpeta>` elige otra salida y tiene prioridad sobre `CHOKY_SHARE_OUT`.

### v4.9 systems (Efectos tab, Premiere presets, 3D)
- **`app/premiere.js`** genera tres archivos .prfpset en XML mediante `prAll()` (`clips`, `adj` y `test`).
  - El árbol contiene Tree → Root → carpeta «Presets» con `HandlerEffects.EffectItemTree.PresetsBin` → carpetas → TreeItem → FilterPresetItem → FilterPreset → VideoFilterComponent → parámetros.
  - Los efectos exportados son AE.ADBE Motion y AE.ADBE Fast Blur.
  - Los fotogramas clave usan `ticks,value,0,2,…` (los puntos llevan `x:y` y `5,4,…`), con 254016000000 ticks/s y ancla 914456685542400. Las curvas se muestrean a 30 fotogramas clave por segundo.
  - `tools/prfpset-check.mjs` valida el XML generado mediante una tabla de parámetros. Al ejecutarlo con Node, compara también con un archivo Factory local si está disponible en `reference/premiere/`. [reference/README.md](reference/README.md)
- **`engine/elements/efectos.js`:** 15 `fx_*` kinds via `fxDef()`, all `full:true`. The list is `FX_KINDS`.
- **`app/tab-efectos.js`:** `makeKit({tab:'efectos'})` with extras for the presets folder, `fxPack` (24 `FX_PACK` stinger configs; the PNG comes from the Stingers kit) and a preview CSS background (`fxBg`).
  - Test hooks: `window.__fx` and `window.__t49`.
- **Stingers:** new forms. `rect` and `tinta` are centered unit paths (`STG_CENTER`); `pixeles`, `reloj`, `glitch`, `desliz`, `cortinas` and `persiana` live in `stgRegion`.
- **`engine/gl3d.js`:** a tiny WebGL perspective quad with layered thickness.
  - `gl3dDraw(ctx,srcCanvas,W,H,rect,{rx,ry,rz,depth,alpha})` returns false when WebGL is missing (the caller draws flat).
  - `d3Angles(c,t)` handles the `c.d3` modes `flip|tilt|persp|spin|float`. They are applied at the top of `elDraw` (element → offscreen `fitOff(W,H,'d3')` → gl3d).
  - The anim library's `flip` uses gl3d.
  - Kit LAY fields `d3` and `d3Int`; `alertFlat` takes `A.d3`; sub `DEF.d3`, with selects `#alD3` and `#d3`.
- **`vendor/three.js`:** three r170, converted by `tools/vendor-three.mjs` into a non-module `window.THREE` (plus `THREE.RoomEnvironment`). It is inlined as `<script id="three">`.
- **`engine/elements/three3d.js`:**
  - `texto3d` and `logo3d` (`full:true`, tab efectos). Their `obsHead` injects three.js into the OBS .html.
  - Contours come from `t3Contours` (subpixel marching squares, Douglas-Peucker, hole nesting by containment), extruded with `ExtrudeGeometry` and cached in `T3.geo`.
  - One shared `WebGLRenderer` on an OffscreenCanvas (alpha, MSAA, PCF soft shadows, ACES, PMREM env).
  - The camera distance comes from the bounding sphere, so the object is never cut.
- **`ELEMENTS.parallax`** (tab intros, also in `SC_SCREENS`): perspective-projected layers (theme or `img_p1..4`), loop-exact.

### v4.8 systems (Mascota reactiva, Lluvia de emotes, Lista de eventos, Jarra, Subathon)
- **`engine/obsws.js`:** `obsConnect(o,{onLevels,onStatus})` is an obs-websocket v5 client.
  - Hello → Identify (SHA-256 auth in pure JS: `obsSha256B64`) → subscribes to InputVolumeMeters (1<<16).
  - It reconnects forever and exposes `request` and `inputs()` (GetInputList).
  - `obsPickInput(ins,name)` picks the mic input.
- **`engine/elements/reactiva.js`:** `ELEMENTS.mascota_rx` (`obsAudio:true`, `alwaysOn:true`).
  - Level sources: `RX_LIVE` (fed by `rxFeed(mul,src)` from OBS or the mic) or `c._env={r:100,v:[peaks]}` for videos (smoothed once per audio and settings in `rxSmoothEnv`: frame-exact). Without either, `rxDemoMul(t)` in the preview and 0 in OBS.
  - `rxAt(c,t)` returns `{lvl, raw, talk, shout}`. The styles are `rx_*` checkboxes.
  - The dog's paw waves on its own every ~11 s while silent (`rxPaw`); blinking is `rxBlink`.
- **OBS players:**
  - `obsHTML` adds `OBS.obsws=obsCfg` when any row is `obsAudio`, and `obsPlayer` connects with it.
  - `sceneObsHTML` adds `DATA.obsws`, and `scenePlayer` connects with it.
  - The status is in `window.__obsws`.
- **App side** (`app/reactiva-ui.js`):
  - Ajustes → «OBS (WebSocket)» (`chokyOBSWS` in localStorage), with a test that lists the inputs plus their dB (`#obsInputsDL` datalist; kit text fields accept `list`).
  - The mic preview is `rxMicToggle`.
  - `rxExportFile(K,file)` decodes the audio, builds the envelope and calls `renderVideo` with `o.extraAudio` (`mixAudio(segs,total,extra)` mixes it in).
- **`engine/elements/directo48.js`:**
  - `emotes`: `full:true`. Physics in H units, fixed step 1/120. The sim is keyed by settings in `EMO_SIMS`. Live requests go into the `EMO_Q` queue (filled by `onLive`). `EMO_IMG` caches the images (ok −1 means the fallback star); `EMO_NAMES` maps emote name to url for `!lluvia Kappa`. `window.__emoN` is the live count.
  - `eventos`: `LIVE.evl` with the day, resets at 6:00 (`evlItems`).
  - `jarra`: `LIVE.jar`.
  - `subathon`: `LIVE.sbt` `{end, paused, rem, last}`; commands `{choky:'subathon', op:'suma'|'pausa'|'sigue'|'reinicia', min}`.
- **`sbNormalize`:** chat events now carry `emotes` (`sbEmotes`: arrays named emote/emotes, plus Kick `[emote:id:name]` tokens; https only, max 30). `supersticker` events carry `image`.
- **Kit:** an element with `alwaysOn:true` exports its OBS .html as persistent («Siempre visible»).
- **New .cs actions:** `choky_lluvia.cs` and `choky_subathon.cs` (both broadcaster/moderators only).
- **Tests:** `tools/fake-obs.mjs` (fake OBS) and `tools/v48.test.mjs`.

### v4.7 systems (real mascot, share edition, QA tools)
- **Mascot** (`engine/profile.js` + `app/mascot.js`):
  - Globals `mascotImg` (static image) and `mascotParts` `{body, paw, px, py, w, h}`. `mascotLoad(D)` takes `{mascot}`, `{mascotParts:{body,paw,piv}}` or `{}` (the drawn dog). Every OBS runtime calls it with its DATA/EXTRA.
  - `drawMascotRaw` with parts draws:
    - breathing: period 3.6 s, anchored at the bottom;
    - the paw rotated by `mascotWave(t)` around the joint: a 1.5 s burst every 3.6 s, with a small hop.
    - The whole mascot loops every 3.6 s.
  - `MASCOT_BUILTIN` is filled in by build.mjs from `assets/mascota/` (prepared by `tools/mascota-prep.mjs` from local source images).
    - The body has the old paw erased.
    - All layers are cropped to the same 694×885 rectangle; joint (228,888).
  - `mascotSrc()` returns `perrita` (default), `perrita_foto`, `dibujada` or `propia`. `mascotExport()` gives what goes into the .html files. The selector is `#pfMascotSrc`.
  - Uploads are trimmed (`trimAlpha`) and capped at 1600 px.
- **Share edition** (`npm run share`):
  - `build.mjs --share` applies `tools/share-subs.mjs` (TuCanal/@tucanal…, no MASCOT_BUILTIN, other applicationId/port) and fails if anything in `SHARE_FORBIDDEN` is left.
  - `tools/package-share.mjs` genera `ChokyStudio-v<versión>.zip` en `dist/compartir/` por defecto. Cambia la carpeta con `npm run share -- --out <carpeta>`.
  - `npm run share` builds the share executable in a temporary project. The script checks the staged files before creating the ZIP and runs an 8-second launch test on Windows.
- **build.mjs** compiles every `<script>` with `vm.Script` (syntax errors stop the build).
- **QA tools:**
  - `tools/inventario.mjs`: INVENTARIO_v<ver>.md, plus a comparison with every git tag.
  - `tools/fuzz.test.mjs`: every select/checkbox of every kind, there and back.
  - `tools/cs.test.mjs`: csc + stub CPH, plus a permissions check.
  - `tools/v47.test.mjs`: mascot; 6-hour live session with the clock ×120 (CDP heap/nodes/CPU); backup → restore into an empty profile; share edition.
  - `window.__mascot` is a test hook.

### v4.6 systems (Fondo túnel)
- **Engine** `engine/tunnel.js`: `tnDraw(x,W,H,t,c,L)` paints an opaque full-frame tunnel in the context's own coordinates. Settings are `tn_*` keys (+ `img_tn` for the PNG); defaults in `TN_DEF`, which is merged into `KIT_COMMON`, so every kit cfg has them.
  - Ring at position p has scale `s0·g^p`. Ring k sits at `p = k + phase`, and its colour is `k mod n`.
  - `tnPlan(c,L)` rounds the values so the loop is exact: rings per loop `m` = a multiple of the colour count; rotation per loop = a multiple of `TN_SYM[shape]` (otherwise a sin sway); beats per loop = an integer. `t` is taken mod L, so frame L is bit-identical to frame 0.
  - The beat envelope `tnBeat` is 0 at both ends. The spiral depends on position. Grain is a 128 px noise tile offset per 1/24 s frame.
  - `tnGeo` measures rho/rout by ray-marching `isPointInPath` (PNG: `stgGeo` + `tnTint` cache). Colours come from `tnColsOf(c)`: empty = `tnAuto` (theme swatch/outline/flash/grad, greedily ordered for contrast; no theme = brand + white). `tnInfo` gives the real values shown in the panel.
- **Where:** 
  - kinds `tunel`/`tunelv` (`engine/elements/tunel.js`, tab intros, `el.tunnel=true`). `tunelv`'s `upgrade` forces the aspect from `hueco`; `tnHole` gives the centred 9:16/16:9 hole, which is punched in a `tnLayer` canvas.
  - Export bg `'tunnel'` (kit select, not in stingers): `elDraw` draws the element with bg alpha, then the tunnel behind (`destination-over`, from its own layer). The OBS snapshot sets `cfg.bg='tunnel'`.
  - `sceneBg` bgMode `'tunnel'` (SCENE_BG); `scBackdrop` type `'tunnel'` (BG_FIELDS spreads `TN_FIELDS` minus `noScene`; drag on empty canvas = `seTnDrag`); stinger `relleno:'tunel'` (`stgFill` returns a pattern from a tnLayer).
  - **UI:** tabkit fieldset `#<tab>_tnset`, shown when `tnActive(cfg+exp.bg)`. Field type `'tcol'` (empty = theme colour, ↺ `data-tcreset`; in Escenas `data-clear`). Extra buttons may have `show(c)`. `app/tunnel-ui.js` = drag on the kit preview `#cv` (−50…150 %).
  - **Test:** `tools/v46.test.mjs`. `openPC`/`waitModal` now also live in `tools/kit-helpers.mjs` (they take `C`).

### v4.5 systems (Stingers, full backup «Mi setup», QA)
- **Stingers** (`engine/elements/stingers.js`, `app/tab-stingers.js`, kind `stg`, tab `stingers`). Everything comes from one geometry, `stgRegion(x,W,H,c,k,t,ex)`: it paints in white the area covered at progress k (0 = nothing, 1 = whole screen).
  - **Centred shapes** (circle, star, hex, heart, blob, PNG):
    - They grow around the centre of their inscribed circle. `stgGeo` measures it once on a 128 px raster with a chamfer distance transform and then takes the exact Euclidean radius.
    - At k=1 the size is `Rneed/rho` (Rneed = farthest corner from the copy position), so the screen is always fully covered, rotated or not, with the user's PNG too.
    - `pts` (boundary points) + `stgExt` give the directional reach used for the "sweep" start and the "sigue" exit.
  - **Wipes** (diag, bars, zigzag) are drawn in local left→right coordinates with a transform per direction. **Burst** = a grid of growing dots.
  - **Masks:** `stgMask` builds classic (cover until `stgCut`, then hueco = full minus region(q) / encoge / sigue) or tm (Track Matte: region(E(t/0.9D))).
  - **Outputs** (`stgFrame`):
    - `classic`: fill + raster outline (24-offset dilation) + echoes + shadow + particles + logo;
    - `tmColor`: outline/echoes only, with the region punched out, no logo;
    - `matte`: opaque B/W;
    - `sbs`: tmColor on the left + matte on the right, in a 2W×H canvas.
  - **Choosing the output:** `c.stgOut` forces it. The preview (`c._live`) uses `c.vista`. Every other export is classic.
  - **Exports:**
    - the kit button gives the classic one, with `el.cutName` → `_corte600ms_f36`;
    - `stgTrackMatte` gives 2W×H in an alpha format;
    - `stgPremiere` gives a folder with classic + tmColor (ProRes/MOV) + matte MP4 (muted with `stgMute`) + LEEME.
  - **Timeline:** canvas `#stingers_tl`, wrapped around `K.render`, with the playhead from the preview's `tt`. tabkit now accepts `o.exp` (default export state per tab) and `el.cutName`.
  - **Test:** `tools/v45.test.mjs stingers`.
- **Full backup «Mi setup»** (`app/setup-backup.js`, Ajustes fieldset `#setupSet`, config in localStorage `chokySetup`):
  - **Zip layout:**
    - `manifest.json`;
    - `app/almacen.json`: the whole localStorage + `fileAssets` (.storage);
    - `app/copia_presets.json`: `bkData()`, the old .json backup, refactored out of backup.js;
    - PC only: `Stream/…`, `Exportados/…`, `OBS/escenas`, `OBS/perfiles` (never `service*.json`) and `Fuentes/…`;
    - `LEEME.txt`.
  - **External files are read-only:** Neutralino `readDirectory`/`readBinaryFile`/`os.getEnv`, with a 400 MB cap.
  - **Restore:**
    - `setupUnzip` handles stored and deflate entries (DecompressionStream) and strips the folder prefix of Windows-made zips. A folder can be read with `setupReadDir`.
    - `setupApply` asks for confirmation. On the PC it first writes the external files plus `antes_de_restaurar/app/almacen.json` into a new folder with `run({folder:true})`.
    - Then it writes the storage, puts a summary in `sessionStorage.chokyRestored` and reloads.
  - **Guides:** `restaurar/RESTAURAR_TODO.md` + `restaurar/RESTAURAR.bat` are copied to the local release.
    - The .bat runs its own tail as PowerShell after the `#INICIO-POWERSHELL` marker.
    - `/prueba` = dry run.
  - **Test:** `tools/v45.test.mjs backup`. It uses a fake OBS/fonts/Streamer.bot tree and checks it is unchanged.
- **QA** (`tools/qa.mjs`, `tools/qa-shots.mjs`, `QA_v4.5.md`). Fix learned there: `fitPlan` measures on a 1/q canvas, but `shadowBlur`, `shadowOffset*` and `filter: blur()` ignore the CTM. They are now divided by q on that measuring context; before, glows made elements shrink at 4K.

### v4.4 systems (never-cut everywhere, animation/quality engine, Carteles, .mogrt, theme editor)
- **Never cut** (`engine/fit.js`):
  - `fitPlan(c,W,H)` replaces the old 14-sample bbox. It samples the whole animation:
    - 12/s up to 30 s (24/s for `bboxT` elements), t=0 and the last 3 s;
    - `el.peakT(c)`;
    - 8 times after each cue.
  - It keeps a static fit (`s,dx,dy`) from the union inside `FIT_MARGIN` (default 5 % of the short side; Ajustes slider → `QUAL.margin`).
  - Visible = alpha > 3/255.
  - Elements that enter or leave from off-canvas (`bboxT`) keep their rest size and get `tr` / `exact` (per frame: shift, shrink and fade inside the margin).
  - `elBBox`/`fitFor` remain as wrappers (scenes use `elBBox`).
  - `NOFIT` is empty now: the Contador fits too. It caps its own camera zoom and punch with `cap()` (camera keeps ≥ 12 %), and confetti, sparks, flash and waves stop at the margin.
  - `el.fullIf(c)` = full screen only with some options (Noticia «oscurecer»).
  - OBS files get the margin through `coreSrc()` (app/quality.js), which appends `FIT_MARGIN=…` and the user themes to the core text.
  - Test: `tools/nocut.test.mjs` (every kind, Contador presets plus extreme endings, Saludo motions, 2560×1440 + 1080×1920: no border pixel).
- **Animation library** (`engine/anim.js`):
  - Config: `aIn`/`aOut` (`ANIM_IN` keys, 'own' = element's own, 'theme' = `THEMES[tema].motion`), `aEase` smooth|snappy|bouncy|elastic, `aInt` %, `aDir`, `aLen` s.
  - `animTime` freezes the element at its rest time r0 (`el.restT` | `bboxT` | default) during the library entry and at r1 during the exit, shifting its timeline. `animCues` shifts the cues the same way.
  - `animComposite` draws the element's offscreen with the motion; `animPad` inflates the fit box.
  - Elements with `nativeAnim` (Carteles) skip it.
  - Kit layout panel fields: `L_aIn`… (`KIT_COMMON` includes `ANIM_DEF`).
- **Quality** (`app/quality.js`, localStorage `chokyQuality` = `QUAL`):
  - `renderVideo` draws each frame through `ssDraw` (supersampling 1×/2×) and, with `QUAL.mblur`, averages `QUAL.samples` sub-frame draws inside the shutter (`mbTimes`). The average uses `mbMaker`: WebGL2 RGBA16F accumulation, else a 'lighter' fallback.
  - FPS options: `FPS_OPTS` (24/30/60/120). MP4 picks the H.264 level from macroblocks/s.
  - `fmt` 'prores'|'webm' = render the qtrle MOV, then `ffConvert` (Neutralino):
    1. writes a temp file;
    2. runs `ffmpeg` (`ffFind`: `<NL_PATH>/ffmpeg/ffmpeg.exe`, then PATH; `FF_ARGS`);
    3. returns `{__file,size}`, which `deliver`/`deliverInto` move to the destination.
  - Browser = clear error.
  - The build copies `vendor-bin/ffmpeg/*` (git-ignored, LGPL BtbN build) to `releases/v<ver>/ffmpeg/`.
  - Preview guides: `#guides` / `QUAL.guides` → `drawSafeGuides`. Small-image warning: `imgSmall`.
  - Test hooks: `window.__q`.
- **Carteles** (`engine/elements/carteles.js`, `app/tab-carteles.js`):
  - 9 kinds `cartel_*`.
  - `crtRich` (`*accent*`), `crtLayout` (measure, wrap at `maxW`, shrink a long word), `crtText` (reveal modes: all|type|word|line|cascade, plus `under` callback for highlights), `crtFrame` (8 border styles).
  - Each kind in `CRT_KINDS` draws its rest pose with reveal `R` and returns its canvas box. `crtDraw` does the native animation (text modes inside; block modes via `animComposite`).
  - Palette: `crtPal` (theme or own colours; new theme `amarillo`). Warnings: `crtWarn`. Batch: `crtSerie` (field `serie`).
- **After Effects / .mogrt:**
  - `after-effects/ChokyCarteles.jsx` is ES3 ExtendScript. Panel, or headless with env `CHOKY_HEADLESS=1` + `AfterFX.exe -r`.
  - Each comp has a CONTROLES null (expression controls exposed in Essential Graphics), a MAESTRO null (entry scale/position), hidden «EDITAR X» text layers (the editable text with asterisks) and visible text layers (asterisks removed, wrap by characters, accent via an Expressible Selector, size via `style.setFontSize`). Boxes use `sourceRectAtTime`.
  - Test without AE: `tools/mogrt.test.mjs` (Proxy-mocked AE runs the script; every expression is parsed and the key ones are evaluated).
- **User themes** (`engine/usertheme.js` core + `app/user-themes.js` + `app/tab-temas.js`):
  - Storage: editor data in localStorage `chokyThemes` {id:'u_…' → u}.
  - `utBuild(u)` → normal THEMES entry (group 'mios', `user:true`), with:
    - `glowK`, `motion`, `borde`;
    - particles from `UT_PARTS` or a PNG asset (`utImgShape` → `SHAPES['img:<key>']` drawing `ASSET_IMGS[key]`);
    - backgrounds in `UT_BACKS` (new `FX_BACK` entries gradient/waves/bokeh/grid; new shapes bolt/smoke).
  - `utRegister(list)` runs at app start before any theme selector is built. `refreshThemeUIs()` rebuilds every selector.
  - Exports: `userThemesSrc()` embeds themes + images in OBS files. Backup keys `userThemes`, `quality`; `utRefs` for `assetGC`.

### Tab kit (`app/tabkit.js`) — every tab except Suscripción, Alertas, Packs and Ajustes
`makeKit({tab, kinds:[…], extra:[{label, run(K,c)}], tools:[{label, run(K)}], warn(c), info(c)})` builds the whole page in
`<section data-page="TAB">`: Tipo chips, Contenido (from `ELEMENTS[kind].fields`), Tema + presets of the tab
(`chokyPresets_TAB`), Diseño y posición (aspect, anchors, X/Y, size, card, font; hide with `noLayout`), Sonidos (from
`sounds`; hide with `noSoundPanel`), Exportar (MOV/ZIP/MP4/PNG/WAV, OBS, Añadir a la Lista, `extra` buttons). State:
`chokyTab_TAB` = {kind, cfgs:{kind:cfg}, exp}. Field types: text, area, number, range, select, color, check, rows
(table, `cols`, `max`), image (asset in `img_*`), audio (asset in `f_*`, `sets` = select switched to 'custom'), fontfile,
h (heading). `show:c=>bool` hides a field, `rerender:true` redraws the form on change.
`kitResolve(c)`: 'auto' sounds → theme sound by role (or the element default), brand colours, `_prof` (name + active networks),
then `ELEMENTS[kind].resolve(c)` if present. Preview jobs get `c._live=true` (live clocks, guides); the OBS player too.
Element extras: `defaults`, `fields`, `hint`, `obsHint`, `persistable` ("Siempre visible": dur → Infinity with
`c._persist`), `live` (OBS file gets the Streamer.bot client; `onLive(c,ev,LIVE)`, `trigger(c,ev)`, `sample` for #test),
`opaque(c)` (own full-screen background → exported as MP4, never MOV: a full-screen MOV is hundreds of MB),
`cut(c)` (stinger cut time → `_cutNN` in the file name), `usesPhoto(c)`.
Engine helpers (`engine/kit.js` and friends): `palOf`, `themeFor`, `kitClear`, `kitG` (geometry for theme FX), `kitPanel`,
`fitText`, `kitIn/kitOut`, `KIT_ICONS`, `streamFrame` (pop-in card, stream.js), `wipeFrame` (side reveal, rotulos.js),
`sceneBg` (looping full-screen background, escenas.js), `drawPill`/`netFor` (Redes), `ASSET_IMGS`/`imgOf`, `LIVE`.
Test hooks: `window.__kit` (KIT) and `window.__kitResolve`.

### Elements per tab
- Stream (`stream.js`): comandos, pausa, meta (live), ultimo (live), shoutout (live, trigger), pregunta.
- QR (`qr.js`, `vendor/qrcode.js` inlined in core): qr; `qrColors` (contrast ≥ 4.5 for theme colours; own colours respected +
  warning), `qrStill` (PNG 2048), `qrSVG`. EC H with a centre image (≤ ~9 % of the area), quiet zone 4 modules.
- Redes (`redes.js`): red, redes_seq, redes_barra, redes_rot. Batch "cada red en su archivo" in `tab-redes.js`.
- Rótulos (`rotulos.js`): inferior, ubicacion, noticia, ficha, nota, comparativa, llamada, recordatorio, capitulo (batch).
- Contador (`contador.js`, `contador-snd.js`; fonts `vendor/fonts/*.css` from `tools/fetch-fonts.mjs` → `<style id="cfonts">`,
  OBS files keep only the families they use): a port of `reference/contador-animado.html` — same field ids, defaults and formulas
  (`cntParseTime`, `cntFmtTime`, `cntDisplay`, `CNT_EASE`, `cntTickStep`, `cntLayout`/`cntDrawText`/`cntRender`); its sounds are the
  same oscillator/noise recipes rendered as samples (`cOsc`, `cNoise`). Cues may carry a 3rd value = playback rate (MrBeast pitch).
  `clock` = count down to a real time of day (OBS / preview).
- Intros y escenas / Pantallas finales (`escenas.js`): intro, stinger, empezando, vuelvo, findirecto, cuenta, endscreen, gracias.
  Loops are periodic in `loopLen` (seamless); end-screen zones = `endZones(W,H)`.

### How to add a tab / element type
1. `src/engine/elements/NAME.js`: draw function + `ELEMENTS.KIND = {label, tab, defaults, fields, sounds, dur, cues, draw, still, name}`;
   include it in `src/index.html` (core list, after `kit.js`). It must not use app variables (it also runs inside OBS files).
2. Kit tab: `src/app/tab-TAB.js` with `makeKit({tab:'TAB', kinds:[…]})`, include it in `src/index.html`. New tab: add it to
   `TAB_INFO` (`app/tabs.js`), the sidebar list and a placeholder `<section data-page="TAB">` in `src/index.html`.
3. Assets and backup are automatic for kit tabs (`K.refs`, backup `kits`). Custom tabs: add their state to `backup.js` and `assetGC`.
4. Review: a group in `tools/sheets.mjs` (`G.kit([...kinds], title, extra)`); tests: `tools/TAB.test.mjs` (helpers in
   `tools/kit-helpers.mjs`), added to `npm test`.

### How to add a pack
- Example pack: add an entry to `PACK_EXAMPLES` in `src/app/packs.js`: `'Nombre':{tema, items:[pi(kind, fileName, {field:value…})…]}`.
  `kind` = any element kind or `'sub'` (Suscripción, `{plat}`). `PACK_TEXTS[kind]` = the fields edited in the "Textos" column.
- In the app: Packs → "Pack vacío" → theme → "Añadir" → texts → "Guardar pack". Export = `Packs/NAME - DATE/NN_file.ext` + README.txt
  (scenes with their own background as MP4, everything else MOV with alpha or MP4 green screen).

## Streamer.bot (Alertas, Stream)
- User guide (Spanish) + C# actions: `streamerbot/` (copied by the build next to the exe and to `dist/`).
- Setup: Streamer.bot ≥ 1.0 → **Servers/Clients → WebSocket Server → Enabled + Auto Start**, 127.0.0.1, port 8080,
  endpoint `/` → Start Server. In Choky Studio: **Ajustes → Streamer.bot → Probar conexión**. Then **Alertas →
  Descargar alertas para OBS** and add it as a Browser Source (Local file, canvas size, "Control audio via OBS",
  untick "Shutdown source when not visible") to the alerts scene.
- `engine/sb.js`: `sbConnect(cfg, {onEvent, onCommand, onStatus, onRaw})` uses `StreamerbotClient` with its own
  reconnect loop (1–5 s, forever), `GetInfo` (version; <1.0 = warning), `GetEvents` → subscribes only to supported
  events in `SB_EVENTS`; `SB_MAP` maps `Source.Type` → alert kind; `sbNormalize` finds user/amount/months/message
  with `sbPick` (priority order, case-insensitive, nested). Gift subs that belong to a gift bomb are dropped.
- Custom messages (`CPH.WebsocketBroadcastJson`, arrive as General.Custom or raw): `{choky:'alert',type,user,amount,…}`,
  `{choky:'corner',side}`, `{choky:'skip'}`, `{choky:'clear'}`, `{choky:'test',type,platform}`.
- Alert OBS html (`app/alertas.js` → `obsAlertHTML()`): `alertPlayer` function embedded via `toString()` (only uses
  core + `DATA` + `CAL` + `StreamerbotClient`). Queue (one at a time, 0.5 s gap), skip, corner, dynamic themes.
  Hash: `#test-<kind>[-tw|yt|kick]`, `#left`, `#right`, `#debug`, `#date-YYYY-MM-DD`. `window.__alerts` / `window.__sb`
  for tests.
- Test: `tools/fake-sb.mjs` (fake Streamer.bot 1.0 on any port, also usable by hand: `npm run fake-sb -- 8080`),
  `tools/alerts.test.mjs` (port 18080).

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
(v4.4: users can now make their own themes without code in the Temas tab; this section is for BUILT-IN themes.)
1. Add one entry to `THEMES` in `src/engine/themes.js` (copy a similar one, e.g. `amarillo`). v4.4 optional keys: `motion` (an `ANIM_IN` key, used by «La del tema»), `glowK` (glow intensity 0–2), `borde` (Carteles border style), particle `speed`, backgrounds `gradient`/`waves`/`bokeh`/`grid`, shapes `bolt`/`smoke`. Colors `#RRGGBB`. Required: `label` (Spanish UI name), `group` (`juegos`/`fiestas`/`marca`), `swatch`, `card0`, `grad`, `ink`, `mute`, `flash`, `done`, `doneTxt`. Optional: `grad2`, `gradDir`, `sweep`, `card0Light`, `outline`, `neon`, `rgb`, `outlineW`, `glow`, `sun`, `back`, `deco`, `over`, `fx`, `shake`, `countdown`, `particles`, `sounds` (`{in,click,bell}` = keys of `SND` or basic names), `font`.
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

**Versiones.** `appVersion` en `package.json` sigue en `4.10`. Los cambios posteriores al tag figuran en «Sin publicar» de [CHANGELOG.md](CHANGELOG.md). El build también deja una copia HTML en `releases/v<versión>/`. `npm run exe` prepara el ejecutable de Windows. `versions/` y `releases/` se conservan como copias locales.

## Files
- `src/index.html` — shell (markup + include list). `src/engine/*` = core (embedded in OBS files), `src/app/*` = app script, `src/styles.css`. **Edit these.**
- `tools/assemble.mjs` — joins `src/` (used by build and unit tests).
- `vendor/fonts.css` — base64 @font-face (latin) for the 6 fonts. `vendor/mp4-muxer.js` — mp4-muxer 5.1.3 UMD (global `Mp4Muxer`). `vendor/streamerbot-client.js` — @streamerbot/client 2.0.2 UMD (global `StreamerbotClient`, MIT, license next to it).
- `streamerbot/` — Spanish Streamer.bot guide + C# actions (copied by the build to `dist/` and `releases/v<ver>/`).
- `reference/contador-animado.html` — the user's original counter tool (spec for the Contador tab).
- Tests: `tools/calendar.test.mjs` (unit), `tools/identity.test.mjs` (card pixels = v3.0), `tools/alerts.test.mjs` (fake Streamer.bot), `tools/test.mjs` (every export, lists, OBS, dynamic themes; `--4k`). Review tools: `tools/sheets.mjs <dir> [group]` (engine contact sheets), `tools/ui-shots.mjs <dir> [tabs]` (UI screenshots).
- `CHANGELOG.md`; `PLAN.md`; `versions/` = snapshots of old versions; `releases/` = built html + exe per version (both git-ignored, never delete).
- `build.mjs` — assembles src, replaces `__VERSION__`, inlines fonts, muxer and vendor files, and writes the web HTML to `dist/` and `releases/v<ver>/`. Each native build writes its HTML (with `/js/neutralino.js`) and config to `dist/<target>/`. `--share` uses `dist/compartir/`.
- `app/` — Neutralino 6.9.0 project (`neutralino.config.json`: fixed port 52733 so localStorage persists, `exitProcessOnClose`, window 1300×920, logging off, `storage.*` allowed). `app/icon.ico` is put into the exe by `tools/set-icon.mjs`.
- `npm run build` ensambla el HTML y los recursos de cada destino. `npm run exe` empaqueta el ejecutable de Windows. `npm run dist -- <destino>` prepara una distribución. `npm test` ejecuta la suite general, `npm run test:ci` resume todos sus pasos y `npm run test:full` incluye pruebas adicionales.

## Gotchas learned the hard way
- v4.3: a function declared in the app block can be wrapped by reassigning it (`showTab`, `setPreviewAspect`, `renderAlRows`, `alertRefs`); `typeof X` on a `const` that is not initialised yet throws (TDZ): use try/catch.
- v4.3: shell heredocs mangle backslashes and backticks: write edit scripts with the Write tool, then run them.
- v4.2: element code clears its whole canvas (`kitClear`), so scene layers must each draw into their own offscreen, never straight onto the scene canvas.
- v4.2: `elBBox` caches by the JSON of the cfg: never measure a cfg holding per-frame values (`_now`, `_ev`) — use `c._bbc`.
- v4.1: a `//` comment inserted mid-line swallows the rest of the line ("missing ) after argument list"); check every file with `new Function(src)` after scripted edits.
- v4.1: element code calls `ctx.setTransform` itself; the fit transform survives only through `withMatrix` / `ctx.__devSet`.
- v4: core (engine) code cannot see app-scope names (`plain`, `profile`, `cfg`…): the core is a separate script and is embedded in OBS files.
- Full-screen opaque scenes as QuickTime Animation are huge (≈ 870 MB for 4.5 s 1080p30): they export as MP4 (`opaque`).
- QR: a rounded finder ring with a square hole, or SVG modules without overlap, stop jsQR at some sizes — keep the hole rounded and
  modules overlapping slightly; `tools/qr.test.mjs` decodes the SVG at 6 sizes.
- Puppeteer: closing a second page resets `Browser.setDownloadBehavior`; set it again on the main page afterwards.
- Spanish `toLocaleString('es')` does not group 4-digit numbers (1000, but 12.345) — same as the reference counter.
- Shell one-liners with quotes/backticks broke several edits: write longer edit scripts to a file.
- A previous edit accidentally deleted `makeZip/rleFrame/movMux/dims/slug` and every export silently did nothing. After any edit, **run every export once** (see checklist).
- Neutralino `os.getPath` names: `video`, `documents`, `downloads`… (not `videos`). Use backslashes for Windows paths shown to the user / passed to `explorer /select,`.
- Wrap all native calls in try/catch and show the error in the modal.
- An MP4 cannot carry alpha that Premiere reads → transparency = MOV (QuickTime Animation) or PNG sequence.
- On claude.ai a self-encoded `.mov` download is refused (`not_signed`); it only works in the .exe.
- Chroma magenta eats purple buttons — warn the user to use green with purple themes.

## Test checklist (do it after every change)
`npm test` = build + unit (`calendar.test.mjs`) + (v4.3) layout, saveas, redes-len, scene-screens, alertx, ciri, mrbeast, stream2, comentarios + identity (v3.0 pixels) + alerts (fake Streamer.bot) + stream + qr (jsQR) + redes +
rotulos + contador (pixel diff vs reference, tick onsets) + escenas + packs + shapes + crop/vertical + scenes + redes-switch + edges (never cut, idle moves; `node tools/edges.test.mjs rapido` = 2 themes) + the v3 suite (`test.mjs`). `npm run test:full` also makes a
4K60 MOV, every engine contact sheet (`test-out/sheets`) and UI screenshots of every tab (`test-out/ui`): look at them.
Automatic: `npm test` (build + unit tests + headless test; needs Chrome or Edge; puppeteer is a dev dependency). Then look at `test-out/shots`. Gotcha: in puppeteer a background tab throttles requestAnimationFrame — bring the tab to the front before waiting on it.

Run the app (`app/bin` Neutralino in browser mode, or open `dist/BotonesSuscripcion.html` in Chrome/Edge) and export each: PNG still, OBS html, WAV, MOV transparent, MP4 green, ZIP. Check: a file appears with the right size; MOV probes as `qtrle argb` + audio; the OBS html played with `#test` shows the card on a transparent page and clears after; screenshots of the preview at several times look right for every platform and theme.
