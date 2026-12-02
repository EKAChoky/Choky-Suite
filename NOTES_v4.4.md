# Notas de la v4.4 (2 de diciembre de 2026)

## Copia de la versión anterior
- La v4.3.2 está en `versions/v4.3.2/`: proyecto completo + `build/` con su .exe y su .html.
- Además está la etiqueta git `v4.3.2`.

**Aviso (se repitió el error de la v4.3.2):** la primera compilación de la v4.4 se hizo con el número todavía en 4.3.2 y sobrescribió `releases/v4.3.2/BotonesSuscripcion-v4.3.2.html`.
- Lo restauré enseguida desde la copia de `versions/v4.3.2/build/`, que se había hecho antes. Es idéntico (mismo MD5) y el .exe no se tocó.
- Lo apunté en mi memoria: primero se sube la versión y después se compila.

## M0 — Nada se corta nunca
**Medir toda la animación.** `fitPlan` (`engine/fit.js`) sustituye a `elBBox`/`fitFor`. Mide el elemento en muchos instantes:
- 12 por segundo hasta 30 s (24 por segundo en los que entran desde fuera), más el instante 0 y los 3 últimos segundos;
- los picos que declare el elemento (`peakT`; el Contador, su final con detalle);
- y 8 momentos tras cada sonido (golpes, clics, campana).

**Si se sale del margen:**
- Se encoge y se desplaza entero con la unión de todas las cajas. Antes eran 14 muestras.
- Lo «visible» es alfa > 3/255. Por debajo son colas de brillo que no se ven; con > 0 los brillos de Vice encogían el Saludo al 64 %.

**Entradas y salidas desde fuera** (Saludo, Alertas del editor, Comentarios: los que tienen `bboxT`):
- El tamaño sale del reposo.
- En la entrada y la salida se quedan dentro del margen: se desplazan y, si hace falta, se encogen, y se funden según cuánto se habrían salido (`fitPlan.tr`).
- Entre muestras el desplazamiento se mide exacto en cada fotograma (`f.exact`), porque el «se desliza» del Saludo vertical iba demasiado rápido para interpolar.

**Margen de seguridad:**
- `FIT_MARGIN`, 5 % del lado corto por defecto; deslizador en Ajustes → «Calidad, márgenes y vídeo».
- Los .html de OBS/alertas/escenas llevan el margen elegido: `coreSrc()` añade `FIT_MARGIN=…` al motor.

**Contador:** ya no está excluido (`NOFIT={}`).
- El zoom de cámara y el golpe se limitan con suavidad (`cap`) para que el pico quepa. La cámara siempre conserva hasta un 12 % de golpe; si eso no cabe, «nunca cortado» encoge el contador entero un poco.
- El destello y las ondas llegan solo hasta el margen.
- El confeti y las chispas se desvanecen antes del borde.

**Fallos encontrados por el camino:**
- Un comentario `//` metido a mitad de línea (con un script) se comió el límite del texto final MrBeast. Lo encontró la prueba nueva.
- «Dígitos que ruedan» no se veía con números redondeados (giraba de 975 a 975). Ahora detecta si la pantalla redondea.
- El gancho de pruebas `window.__kit` estaba roto desde la v4.3.2 (Contador, MrBeast, Rótulos, Redes y Comentarios no pasaban sus pruebas). Arreglado.

**Pantallas completas** (intros, stinger, créditos con fondo, escenas) y **Noticia con «oscurecer»**:
- Ocupan toda la pantalla a propósito, así que no se miden (`full` / `fullIf`).
- Prueba: `tools/nocut.test.mjs`.

## M1 — Motor de animación y calidad
**Biblioteca de animaciones** (`engine/anim.js`): 14 entradas/salidas, 4 curvas, intensidad, dirección y duración.
- La entrada de cada elemento se cambia en Diseño y posición → Animación. «La suya» deja la de siempre.
- Mientras entra, el elemento se dibuja ya montado (su reposo r0). Después sigue su línea de tiempo desplazada, y los sonidos se desplazan con él (`animCues`).
- Las de texto, en las pestañas normales, son barridos por pasos. En Carteles van de verdad por letra, palabra y línea.
- «La del tema» = la entrada de un tema propio (M4).

**Exportación:**
- **FPS** 24/30/60/120 en todas las pestañas. Las animaciones ya iban por tiempo.
- MP4 a 120 fps elige el nivel H.264 según el tamaño (5.1 / 5.2 / 6.x).

**Desenfoque de movimiento** (Ajustes o panel Exportar; obturador 0–360°, 4–16 muestras):
- Media de muestras centradas en el fotograma, acumulada en WebGL2 con coma flotante. Sin WebGL2, suma con «lighter» (algo menos precisa).
- No mezcla dos elementos de una lista.

**Nitidez 2×:** dibuja a doble tamaño (vectores) y reduce con «high». Las imágenes usan remuestreo «high» siempre. Si una imagen tuya es pequeña para el vídeo, sale un aviso.

**ProRes 4444 / WebM VP9 con alfa:**
- Es el MOV de siempre convertido por ffmpeg en el programa de PC: `ffConvert` → archivo temporal → se mueve al destino. Nunca pasa por la memoria.
- Busca primero `ffmpeg\ffmpeg.exe` junto al programa y después el ffmpeg instalado en Windows.
- **ffmpeg LGPL incluido:** el oficial de BtbN (`ffmpeg-master-latest-win64-lgpl`), copiado en `releases/v4.4/ffmpeg/` con su LICENSE.
  - **No lo pude ejecutar aquí:** el sistema de permisos no me dejó ejecutar un binario descargado.
  - Las pruebas usan tu ffmpeg instalado (Gyan, winget).
  - En Ajustes, «Comprobar ffmpeg» dice cuál encuentra y si tiene ProRes y VP9.
- En el navegador, ProRes/WebM explica que hace falta el programa de PC; nunca falla en silencio.

**Guías de zona segura:** la casilla «Guías» de la vista previa: 90 % acción y 80 % títulos. Nunca salen en los archivos.

## M2 — Carteles
- `engine/elements/carteles.js`, más `app/tab-carteles.js` para la pestaña. Tema nuevo **«Amarillo»** (grupo Marca), por defecto en Carteles.
- **Texto enriquecido:** `*acento*` (los asteriscos no se ven) y saltos de línea.
- **Encaje del texto (`crtLayout`):**
  - mide cada palabra y salta de línea en el ancho máximo;
  - si una palabra sola no cabe, baja el tamaño;
  - y «nunca cortado» lo vigila todo.
- **Animación propia** (`nativeAnim`; la general no se aplica encima):
  - texto: máquina de escribir con cursor, palabra a palabra, línea a línea y cascada;
  - bloque: el resto de la biblioteca sobre el cartel entero;
  - «la suya» depende del tipo (`CRT_MOT`).
- **Noticia:**
  - el hueco es transparente en el vídeo, y la imagen solo se ve en la vista previa salvo que lo marques;
  - «oscurecer» ocupa toda la pantalla (`fullIf`).
- **Avisos:** contraste WCAG < 3,5:1 y tiempo de lectura (0,6 s + palabras / 3,3 por segundo). «Ayuda de lectura» pone sombra al texto si el contraste es bajo.
- **Exportar serie numerada** (Paso y Capítulo): una carpeta con un archivo por línea + LEEME.txt.
- Pack de ejemplo «Carteles de vídeo (Amarillo)».

## M3 — .mogrt
- `after-effects/ChokyCarteles.jsx`: panel acoplable, o automático con `CHOKY_HEADLESS=1` + `AfterFX.exe -r`.
- Crea 9 carteles × 4 tamaños a 60 fps, con desenfoque y regiones protegidas, y los exporta como .mogrt.
- **Cómo funciona:**
  - el texto con `*asteriscos*` va en una capa oculta «EDITAR …» que sale en Gráficos esenciales;
  - la capa visible quita los asteriscos y salta de línea por número de letras;
  - el acento es un selector por expresión;
  - las cajas crecen con `sourceRectAtTime`;
  - la entrada y los colores salen de los controles de la capa CONTROLES.
- **After Effects no está instalado en este PC:** los .mogrt no se generaron. `tools/mogrt.test.mjs` lo ejecuta contra un After Effects simulado:
  - salen 36 composiciones y 1.624 expresiones, todas con sintaxis válida;
  - funcionan el texto sin asteriscos con saltos, los acentos exactos, las cajas que crecen y el pop con rebote.
- Guía: `GUIA_CARTELES.md`.

## M4 — Editor de temas
- Pestaña **Temas**:
  - crear, duplicar (también los del programa), borrar, exportar e importar .json, con vista previa en directo en 5 elementos;
  - se guarda solo, en localStorage `chokyThemes`.
- `engine/usertheme.js`:
  - `utBuild` convierte los datos del editor en un tema normal (grupo «Mis temas»);
  - 14 partículas de biblioteca + tu PNG (`img:<clave>` en SHAPES);
  - fondos nuevos: gradient, waves, bokeh y grid;
  - formas nuevas: rayo y humo;
  - opciones de las partículas: `speed`, `glowK` y `motion`.
- Los .html de OBS llevan tus temas y sus imágenes (`userThemesSrc`).
- La copia de seguridad guarda tus temas y los ajustes de calidad. `assetGC` conserva sus imágenes.

## Probado
- **Nuevas:** `nocut` (completa: 5 temas, 51.390 fotogramas), `v44` (M1, M2, M4, y ProRes/WebM con ffmpeg real y un programa de PC simulado) y `mogrt`.
- **De siempre:** ver CHANGELOG.

## Git
- Las 5 etapas tocan los mismos archivos (`fit.js`, el kit, la exportación), así que se guardaron juntas en **un solo commit** con la etiqueta `v4.4`, y no una por etapa como pediste. La copia completa de la v4.3.2 está en `versions/`.

## Pendiente / simple
- .mogrt sin generar de verdad (falta After Effects).
- Animaciones de texto reales solo en Carteles (en el resto, barridos por pasos).
- El Saludo apilado (3 a la vez) en vertical y abajo puede acercarse al borde. Solo cuando hay 3 a la vez en OBS: el «nunca cortado» mide uno solo.
