# Notas de la v4.10 (decisiones tomadas sin preguntar)

## 1 · Mascota reactiva: «Oscurecer cuando estoy callado» (`engine/elements/reactiva.js`)
- **Opciones nuevas:**
  - `rx_dim` (activar);
  - qué tan oscura (0–80 %, por defecto 45 %);
  - brillo extra al hablar (por defecto 15 %);
  - velocidad del cambio (en ms, por defecto 300).
- **Cómo funciona:** «encendida» es una curva propia (`lit`, de 0 a 1) que sigue al nivel de voz con su propia velocidad. Por eso no parpadea con cada sílaba.
  - Se aplica con `ctx.filter = brightness() saturate()` sobre la imagen, no sobre el aura.
- **Dónde funciona:** en la vista previa (micro o ejemplo), en OBS (obs-websocket) y en los videos con tu audio (la curva se calcula exacta por fotograma, igual que la boca).

## 2 · Escenas «mini OBS»
- **Capas nuevas «Marco de chat» y «Marco de webcam»** (`type:'frame'`, en `scFrameDraw` de `engine/scene.js`):
  - estilos neón (con una luz que recorre el borde), doble, liso y esquinas;
  - pestaña con título, adornos del tema y la mascota asomándose;
  - por dentro, **siempre transparente**;
  - «Crear marcos desde las guías» los pone justo encima de las guías de webcam y chat.
- **Capa «Chat en pantalla»** (`chatbox`), también en la pestaña Stream:
  - recibe el chat de Twitch, YouTube y Kick por Streamer.bot;
  - estilos burbujas, panel o simple;
  - emotes y emoji dentro del texto, oculta los bots, desvanece los mensajes viejos.
- **Transformación libre** (`L.tf`, aplicada al componer cada capa): punto de anclaje, inclinación X/Y, espejo H/V, inclinación 3D (con el mismo `gl3dDraw` de la v4.9, perspectiva real) y modo de fusión (`L.blend`).
  - Se suman a mover, escalar, girar y opacidad, que ya existían.
  - Todo tiene campos numéricos.
  - Lo usan igual el editor, el `.html`, el enlace en vivo, el PNG y el video, porque es el mismo `sceneDraw`.
- **Varias capas a la vez:**
  - Mayúsculas + clic para seleccionar varias;
  - agrupar / desagrupar (clic en una del grupo = el grupo entero);
  - alinear y repartir en horizontal o vertical.
  - Bloquear, duplicar y deshacer ya existían y siguen igual.
- **Presets de escena:**
  - la barra «Guardar como…» ofrece Inicio, Pausa, Juego, Charla, Final y Cámara;
  - si ya hay una escena con ese nombre, se actualiza **conservando su id**, así sus contadores en vivo siguen;
  - cada una se exporta como `.html` o se publica como enlace en vivo.

## 2b · Ver cualquier momento (nunca afecta a lo exportado)
- **Por capa, «Ver en el momento…»:**
  - barra de tiempo;
  - botones Inicio, Momento más grande, Reposo, Salida y «Seguir animando»;
  - «Simular evento» (follow, sub, raid, bits, regalos; chat para los emotes y el chat).
  - El momento fijo vive en `SC.freeze` y solo lo lee el editor.
- **Barra global de la escena** (`#scScrub`): toda la escena en ese segundo; ▶ vuelve a animar.
- **«Mostrar todo a la vez (peor caso)»:**
  - cada capa en su momento más grande;
  - su zona máxima en azul semitransparente y los cruces en rojo, también con las guías;
  - una lista de avisos («Alerta tapa la guía «Webcam»»).
- **«Momento más grande» en las demás pestañas:** el botón junto al tiempo de la vista previa.
  - `elPeakT` prueba 48 instantes y elige el de mayor área.
  - Se guarda en caché por ajustes.

## 3 · Enlaces en vivo (`app/enlaces.js`) — opción secundaria; el `.html` descargado sigue siendo lo principal
- **Cada enlace es una carpeta fija** en «Enlaces OBS» (dentro de tu carpeta de guardado, o la que elijas):
  - `index.html`: la página que pones en OBS, que nunca cambia;
  - `content.html`: la escena;
  - `version.txt`;
  - `pre/`: los videos del modo ligero.
- **Cómo se actualiza:** `index.html` mira `version.txt` cada segundo. Si cambia, carga la versión nueva **debajo** y la muestra cuando ya está lista: sin parpadeo y sin recargar OBS.
  - `version.txt` se escribe el último, así nunca se lee una escena a medias.
- **Contadores:** viven en el almacenamiento de la fuente con un id fijo (`chokyLIVE_scene_<id>`, `chokyLIVE_kit_<pestaña>_<tipo>`), así que **no se pierden** al cambiar de versión (comprobado).
- **Servidor:** un script de Windows PowerShell (HttpListener; no hace falta instalar nada ni ser administrador). Sirve solo 127.0.0.1:52750 (configurable):
  - `/escena/inicio/`, `/stream/meta/`, `/redes/rotador/`…;
  - sin la barra final redirige;
  - sin caché;
  - no deja salir de la carpeta.
  - Arranca minimizado y aparte de la app.
- **Si cierras la app:**
  - con «Seguir sirviendo a OBS al cerrar la app» (activado por defecto) el servidor sigue;
  - si no, la fuente abierta se queda con lo último;
  - además, el **archivo local** (`index.html`) funciona siempre, sin servidor y sin app, con la última versión. Nunca sale en blanco.
- **Bandeja del sistema:** Neutralino no tiene icono en la bandeja. En su lugar está «Seguir sirviendo a OBS al cerrar la app», que hace lo mismo.
- **«Iniciar con Windows minimizado»:** pone `ChokyStudio.vbs` en la carpeta Inicio de Windows y lo quita al desmarcar.
- **Cuándo se republica:**
  - Escenas: «Publicar como enlace en vivo»; luego se republica sola al guardar, 1,5 s después del último cambio.
  - Pestañas del kit: «🔗 Enlace en vivo para OBS»; se republica sola al cambiar los ajustes (lo mira cada 2 s).
- **Panel «Mis enlaces de OBS»** (Ajustes): miniatura, nombre y botones «Copiar enlace para OBS», #test, #vertical, «Copiar archivo local» y «Quitar de la lista».
- **En el navegador** (no en el programa de PC): un aviso explica que los enlaces son del programa de PC.

## 4 · Pre-render y modo ligero (ESCONDIDO en esta versión: ver PENDIENTES.md)
- **Medido** en 3 escenas a 1280 × 720 (`tools/v410b.test.mjs`), sin pre-render → con pre-render:
  - Pausa (túnel): 0,38 → 0,54 ms por fotograma;
  - Final (parallax): 0,35 → 0,58 ms;
  - Juego (intro): 0,43 → 0,57 ms.
  - Dibujar estos elementos ya es más barato que decodificar el video, así que no se ofrece hasta que se demuestre una mejora.

- **«Modo ligero para OBS» (Ajustes):** al publicar, las capas pesadas que no son en vivo se renderizan a **WebM VP9 con alfa, 60 fps, en bucle perfecto**:
  - intro, gracias, pantalla final, parallax, túneles, stinger y efectos de pantalla;
  - el fondo de tema / túnel / degradado.
  - Usa `seVideoJob` en modo bucle (el final se funde con el principio) y ffmpeg.
  - En OBS se reproducen como video en vez de dibujarse.
- **Por capa:** `L.pre` = auto, sí o no.
- **Nunca se pre-renderiza:**
  - lo que está en vivo;
  - lo que sale con eventos o «cada X minutos»;
  - lo que depende de la hora (relojes, cuentas atrás).
- **Solo se rehace lo que cambió:** el nombre del archivo lleva un hash de los ajustes de esa capa, su caja, el tamaño y el bucle. Guardar sin cambios no renderiza nada (comprobado).
- **Editor más ligero:**
  - mientras arrastras, las capas se dibujan a media resolución;
  - las vistas previas de pestañas ocultas ya se paraban antes.

## 5 · Lluvia de emotes
- **Por defecto:** emotes del chat activados, con un máximo por mensaje, espera por persona (2 s), sin bots y con Twitch, YouTube y Kick activables por separado.
- **Estilos separados para el chat, !lluvia y los eventos:** Lluvia, Rebote (DVD), Cruzar, Flotar, Aparecer suave, Pop, Globo, Cometa y Al azar.
  - También siguen Explosión, Fuente y Tornado.
- **Ajustes:** tamaño, velocidad, duración, giro, estela, brillo, zona (pantalla, arriba, abajo, caja) y máximo en pantalla.
- **Combo:** el mismo emote de **personas distintas** en X s crece o se multiplica y lleva una etiqueta «x5».
- **«💬 Simular chat»:** mensajes de ejemplo con emotes dibujados aquí y emoji, en la vista previa y en el editor de Escenas.
