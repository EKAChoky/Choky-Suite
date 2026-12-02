# NOTES v4.3 — decisiones y pendientes (noche del 1 al 2 de diciembre de 2026)

Trabajo autónomo. Aquí apunto cada decisión que tomé sin preguntar, lo que quedó simple y el inventario de tus herramientas.

## Decisiones

### General
- Copia completa de la v4.2.1 en `versions/v4.2.1/` (código, herramientas, referencia, Streamer.bot, exe y html). Versión nueva: **4.3**.
- Cada hito se guarda con commit + etiqueta `v4.3-mN` para poder volver atrás.

### M1 — Vista previa siempre visible
- El diseño se monta por código al arrancar (`app/layout-ui.js`): la cabecera, la vista previa y un tirador quedan fijos arriba; todas las pestañas van en una zona de ajustes con su propio scroll. Así no toqué el html de ninguna pestaña.
- Tamaño por defecto: la vista previa ocupa el 50 % de la altura de la ventana. Botón «Vista previa pequeña / grande» (30 % / 62 %) y tirador arrastrable (15 %–80 %); se recuerda en `chokyPvH`.
- En Escenas suben arriba la barra de herramientas, el lienzo y la ayuda; la lista de capas y los paneles quedan abajo con scroll.
- Packs y Ajustes no tienen vista previa: los ajustes usan toda la altura.
- Ajustes en columnas automáticas (mín. 400 px cada una; 480 px a partir de 1700 px de ancho): 2–3 columnas en pantallas anchas, 1 en estrechas.

### M2 — Guardar como
- Todas las exportaciones pasan por `run()` → `pick()` / `pickFolder()`, así que el «Guardar como» nativo de Windows sale en todas (PNG, MOV, MP4, ZIP, WAV, SVG, OBS .html, .json, escenas…). Packs, «cada red en su archivo», capítulos y listas en archivos sueltos abren el selector de carpeta y crean dentro su carpeta (nunca sobrescribe: añade « (2)»).
- Última carpeta recordada **por tipo de archivo** (`chokyLastDirs`: png, mov, mp4, zip, wav, svg, html, json, y `folder` para lotes). La primera vez propone la carpeta de siempre.
- Si el diálogo falla, se guarda en la carpeta de siempre y el aviso «Guardado ✓» dice que el diálogo falló y enseña la ruta.
- Añadí en Ajustes la casilla «Preguntar dónde guardar cada archivo («Guardar como»)», activada por defecto, por si algún día prefieres que todo vaya directo a la carpeta.
- El diálogo de Windows ya avisa si eliges un archivo que existe (sobrescribir es decisión tuya en ese diálogo).
- Cancelar el diálogo cierra el aviso sin error.

### M3 — Redes: largo de la barra
- Nuevo bloque «Barra y texto» en Una red, Secuencia, Barra y Rotador: Largo (Dinámico / Fijo / Dinámico con límites), deslizadores de largo fijo, mínimo y máximo, márgenes del texto (lado del icono y final), tamaño del texto y «Si un texto largo no cabe» (encoger un poco la letra o cortarlo con «…»).
- Los valores por defecto reproducen exactamente el aspecto anterior (márgenes 14 / 34 px, texto 100 %), así que tus presets se ven igual.
- **Cambio de comportamiento:** el Rotador antes usaba siempre el largo de la red más larga; ahora, en «Dinámico», cada red tiene su largo y la barra se estira o encoge con suavidad al cambiar. Si prefieres lo de antes, elige «Fijo».
- En la Barra de redes, el largo se aplica a la etiqueta con el usuario de la red iluminada.

### M4 — Escenas: pantallas de la app como fondo o capa
- Nuevo tipo de fondo «Una pantalla de la app (animada)»: Empezando pronto, Vuelvo enseguida, Fin del directo, Intro, Transición, Pantalla final de YouTube y Gracias por ver; casilla «Con sus textos». Por dentro es una capa «Fondo: …» abajo del todo, bloqueada y siempre a pantalla completa (también en vertical). Sus textos, tema y bucle se editan en esa capa.
- Los fondos animados de cada tema ya existían («Animado del tema»).
- También se añaden como capa normal (grupo «Pantallas listas» en «Añadir»): empiezan a la mitad del lienzo y se pueden mover y redimensionar; casilla «Solo el fondo animado (sin textos)». Las que duran poco (Intro, Transición, Pantalla final, Gracias) van en «Loop» por defecto.
- A esas capas no les pongo la respiración ni el brillo del reposo (son pantallas enteras).

## Inventario de D:\ChokyStream (solo lectura)
Está en el apartado M8 de abajo y, con todo detalle, en `STREAMERBOT_INVENTARIO.md`.

## Lo que quedó simple o sin terminar
- **Alertas nuevas:** no enseñan los efectos de canjes de puntos (Flashbang, Screamer…), los combos de bits 111/333/666 ni «VOZ HACKEADA». Por eso recomiendo seguir con tu overlay viejo para las alertas.
- **Saludo:** sale de uno en uno en fila; tu overlay viejo apilaba hasta 3.
- **Alertas con vídeo WebM:** en los MOV exportados el vídeo no va fotograma a fotograma (en OBS sí va bien).
- **Pregunta al chat:** solo se muestra; no cuenta los votos.
- **Shoutout de YouTube:** solo tiene foto si el evento la trae; si no, salen las iniciales.
- **Comentarios:** el ancho puede variar 1–3 % respecto a tu exe original (archivos de fuente distintos).
- **Permisos en Streamer.bot:** no pude ver cómo se llaman las opciones en tu versión, así que los pasos son aproximados. La protección de verdad es el código de cada .cs.
- **Créditos en Escenas:** no se pueden poner como capa de una escena, porque necesitan su archivo de datos. Usa su propio .html en la escena final.
- **Pruebas con Streamer.bot:** todo lo de Streamer.bot está probado con un servidor simulado y las acciones .cs con un Streamer.bot simulado en C#. No lo pude probar con tu Streamer.bot de verdad (no lo toqué).

### M6 — Editor de alertas con diseño propio
- Nuevo bloque «Diseño propio por evento» en Alertas (debajo de la tabla). Cada evento puede usar: tu imagen PNG/WebP, un GIF animado (se reproduce fotograma a fotograma, también en OBS), un vídeo WebM/MP4 (en bucle y sin sonido; el sonido es el de la alerta) o la mascota.
- 11 movimientos (pop, rebote, deslizar desde izquierda/derecha/abajo, giro, bamboleo, flotar, temblor, zoom, cae con rebote), con tiempos de entrada / en pantalla / salida. En reposo nunca se queda congelado (cada movimiento tiene su vaivén o una respiración suave).
- Texto con {name} (también vale {user}), {amount}, {months}, {message}; título; fuente; tamaño; colores del título, del texto y del nombre (el de la plataforma o el tuyo); debajo / encima / sin texto; placa oscura opcional; partículas del tema sí/no.
- El sonido es el mismo de la tabla (del tema, integrado o tu archivo): se puede cambiar desde la tabla o desde el editor.
- «Importar mis alertas»: eliges varios archivos a la vez y el evento se adivina por el nombre (follow, sub, resub, regalo/gift, lluvia/bomb, bits/cheer, raid, superchat, sticker, miembro, kicks, propina/donación). Las imágenes/vídeos van al diseño de ese evento; los audios a su sonido. Lo que no se reconoce se avisa.
- Límite de 40 MB por archivo (los vídeos van dentro del .html de OBS). Aviso si pasa de 8 MB.
- «Restaurar textos y sonidos por defecto» ya no borra los diseños propios.
- El .html de OBS (horizontal y vertical) lleva las imágenes/GIF/vídeos. Las pruebas #test-follow… y los eventos reales usan el diseño propio cuando está activado.
- Decisión: la posición X/Y es en % del lienzo y el tamaño en % del lado corto, así el mismo diseño vale en horizontal y en vertical.
- Simplificación: en las exportaciones a vídeo (MOV) de un diseño con WebM, el vídeo no va sincronizado fotograma a fotograma (en OBS sí se ve bien). Las alertas son para OBS, así que lo dejo así.

### M5 — Lo que estaba a medias (lista) y cómo queda
| Qué | Estado antes (v4.2.1) | Ahora (v4.3) |
|---|---|---|
| Meta en vivo | Funcionaba con los eventos de Streamer.bot y `!meta`; no entendía tu acción «Ciri - Alertas» | También cuenta con los mensajes de «Ciri - Alertas» (sin contar dos veces). Sin Streamer.bot sigue en el último número guardado. |
| Último evento | Solo follow, sub y raid, sin cantidades | Nuevo «Follow, sub, raid y apoyo» y «Solo el último apoyo» (bits, Super Chat/Sticker, Kicks, propinas) + casilla «Mostrar la cantidad». Sobrevive a recargar la fuente y a tener Streamer.bot cerrado (muestra lo último que llegó; si nunca llegó nada, tu texto de reserva). |
| Foto del shoutout | Solo Twitch; plataforma fija «tw»; si la web de la foto no permitía CORS, no salía | `choky_shoutout.cs` detecta la plataforma del chat donde escribes `!so`, admite `!so kick NOMBRE` / `!so yt NOMBRE`, pide la foto a Kick (web pública, 4 s máx.) y vale con el trigger **Raid** (tarjeta de quien te hace el raid). La tarjeta reintenta la foto sin CORS. YouTube: solo si el evento trae la foto; si no, iniciales. |
| Shoutout nativo de Twitch (/shoutout) | Suscrito pero sin uso | Sigue sin usarse a propósito: para que no salga dos veces usa `!so` (o el trigger de Raid). |
| Tus acciones «Ciri - …» | Choky Studio no las entendía | Los .html entienden `overlay:'ciri-alertas'`: alertas (follow, sub, regalo, lluvia, bits, raid, Super Chat/Sticker, Kicks), saludos (para «Saludo») y el contador (para «Contador de retos»). Ajustes → Streamer.bot → «De dónde salen las alertas…»: Automático (los dos caminos sin duplicados: mismo tipo + usuario + plataforma en 10 s = una vez), Solo Streamer.bot, Solo «Ciri - Alertas». |
| Comandos solo broadcaster/mods | En `choky_probar/alerta_propia/meta/shoutout.cs` | Igual, y también en el nuevo `choky_retos.cs`. Compilado y probado con un Streamer.bot simulado (6 casos de permisos por acción). |
| Pregunta al chat | Solo para mostrar | Se queda así (no cuenta votos). Anotado en «sin terminar». |
- Decisión: el .html de OBS reenvía **todos** los comandos de Choky Studio a sus elementos (antes solo shoutout/goal/last/question), así los elementos nuevos (Saludo, Contador de retos…) los reciben.

### M7 — Contador «MrBeast Pro»
- Todas las opciones de antes siguen igual (la prueba de píxeles contra tu «Contador animado» sigue pasando). Lo nuevo va apagado por defecto en el bloque «Premium (MrBeast Pro)»:
  3D pro (extrusión con degradado de luz y bisel), brillo interior, brillo que recorre los dígitos cada 2,6 s, desenfoque de movimiento cuando los dígitos corren, dígitos que ruedan (tragaperras / cuentakilómetros, también al bajar), zoom de cámara (se acerca poco a poco y golpe al terminar) y «Final: onda de choque».
  Ya existían y siguen: destello, confeti, chispas, glitch final, golpe de escala, sacudida, el ¡TIN!, tics que se aceleran y suben de tono, y el texto final que entra de golpe.
- 4 ajustes rápidos (botones ★ arriba del formulario): «MrBeast distancia (0 → 1000 yd)», «Cuenta atrás 10 s», «Contador de dinero $», «Récord». Cambian valores, letra, colores y efectos; luego puedes tocar lo que quieras.
- Decisión: el ajuste «MrBeast distancia» suena un tic cada 10 yardas (con el automático salían muy pocos).
- Ojo: igual que en tu contador original, en español «10000» no lleva punto de miles hasta 5 cifras (10.000 sí). Es como lo hace el navegador.

### M8 — Tus herramientas integradas
**Inventario de D:\ChokyStream** (todo leído sin tocar; copias en `reference/`):
- `creditos\` → `creditos.html` (rollo en HTML/CSS), `creditos-data.js` (lo escribe «Créditos - Registrar»), `sesion.txt`, `historial\`. Copiados `creditos.html`, `creditos-data.js` y los dos `.cs` en `reference/creditos/` (no copié `sesion.txt` ni `historial`).
- `03_Alertas\alertas.html` → tu overlay de alertas «Ciri»: alertas, saludos, QR, botones, contador, mensajes, voz, canjes y combos. El trozo del saludo (CSS + JS) está en `reference/saludo/saludo-de-alertas.html.txt` y la acción en `reference/saludo/Ciri_Saludos.cs`.
- `05_StreamerBot\` → tus 14 `.cs` y las guías (`CONFIGURAR*.md`), copiados en `reference/streamerbot-original/`, más `acciones-resumen.txt` (las 30 acciones con sus disparadores, sacado de `actions.json`). No hay claves ni contraseñas en ellos: las claves de Govee y YouTube están en variables de Streamer.bot que no leí.
- `Programas\GeneradorComentarios\` → solo el exe y `resources.neu`. Saqué su código de `resources.neu` (`reference/generador-comentarios/extraido/`).
- No entré en la carpeta «NO ACCEDAS AQUI CLAUDE». Tampoco abrí «NO BORRAR (Seguidores)» (no hacía falta).

**Créditos (pestaña Stream):**
- Es el mismo rollo hecho en canvas: mismos textos, orden, tamaños en vmin (1,6 vmin en vertical), colores, contorno en modo transparente, velocidad (7,5 % de la pantalla por segundo), cierre centrado y «revelar».
- Lee el mismo `creditos-data.js`, así que «Créditos - Registrar» no cambia. El .html para OBS carga `creditos-data.js` de su carpeta y también de la ruta completa del campo «Archivo de datos». Decisión: lo mejor es guardarlo en `D:\ChokyStream\creditos`.
- Empieza solo al cargar la fuente.
- Se puede cambiar: textos, secciones (orden, títulos, quitar), «Más activo del chat», leyenda, mascota o foto, fondo (oscuro, transparente o del tema), colores propios o del tema, fuentes, tamaño, espacio, velocidad, desvanecer o quedarse quieto. Tiene vista previa con datos de ejemplo o los tuyos (botón), y horizontal / vertical.
- Para que nada se corte nunca, en OBS dura lo que mida el rollo en esa pantalla.

**Saludo (pestaña Stream):** el diseño de tu overlay (cápsula morada, mano que saluda, nombre en Orbitron con su plataforma, cae con rebote, chispas, se va a la izquierda).
- Origen: tu «Ciri - Saludos», detectarlo aquí con el chat (mismas palabras, normalización y bots, una vez por directo con reinicio a las 6:00) o las dos.
- Ajustes: plataformas sí/no, lista de bots, espera mínima, mensaje sí/no, icono (mano, mascota o nada), colores.
- Simplificación: sale de uno en uno (en fila), no 3 a la vez como en tu overlay.

**Comentarios (pestaña nueva):**
- Tu generador con el mismo dibujo (las mismas funciones de maqueta): las 4 redes, oscuro/claro, ancho, ajustar, like, verificado, foto y sombra.
- Más: animación de entrada, likes que cuentan hacia arriba con el mismo formato («1,2 K», «12.400»), like que se marca con un salto, temas, presets, Lista, PNG transparente (con «Recortar al contenido» sale del tamaño del comentario), MOV con alfa, MP4, OBS y «Copiar imagen».
- Diferencia: el ancho puede variar 1–3 % respecto a tu exe porque las fuentes Roboto/Inter de la app son otros archivos. El alto es idéntico.

**Streamer.bot:** el inventario completo y los pasos están en `STREAMERBOT_INVENTARIO.md`.
- Decisión: recomiendo **mantener tu overlay de alertas viejo** de momento, porque hace cosas que las alertas de Choky Studio no hacen (canjes con efecto, combos de bits, voz hackeada, QR, clip, dale like). Explico cómo pasarse sin duplicados.

### M9 — Nuevos elementos del directo (pestaña Stream)
- **Contador de retos:** siempre visible (calavera, enfado, estrella, trofeo o #) con salto, temblor y partículas del tema al subir.
  - Lo cambian `choky_retos.cs` (`!muerte`, `!muerte -1`, `!muerte 7`, `!muerte reset`, `!reto`; solo tú y tus mods) y tus botones «Ciri - Contador» (misma variable de Streamer.bot).
  - El número se guarda en el .html de OBS y en Streamer.bot.
  - Decisión: `choky_retos.cs` no avisa al overlay viejo (`AvisarOverlayViejo = false`) para que no salga dos veces.
- **Top del directo:** más mensajes, subs y regalos, apoyos (bits, Kicks, Super Chats, propinas) y raids. Va pasando de lista cada X s, con 1–5 por lista. Se reinicia a las 6:00 o con `{"choky":"top-reset"}`.
- **Barra de hype:** se llena con el chat (puntos por mensaje) y los eventos (fuerza ajustable), se enfría sola, tiene llamitas cuando está caliente y al llegar al 100 % celebra (confeti, destello y partículas del tema).
- Para todo esto, los .html escuchan también los mensajes del chat de Twitch, YouTube y Kick (las alertas no les hacen caso).
- Decisión: en el editor, Saludo, Retos, Top y Hype enseñan datos de ejemplo; en OBS, los de verdad.
