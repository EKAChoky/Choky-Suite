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
(se completa en M8)

## Lo que quedó simple o sin terminar
(se completa al final)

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
