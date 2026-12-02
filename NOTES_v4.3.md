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
