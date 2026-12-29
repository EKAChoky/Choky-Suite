# Banco de pruebas de exportación 4.10.5

Base `4c65c32` (BETA 4.10.4). Windows con Ryzen 7 5800XT de 16 hilos, Chromium local y FFmpeg 9.1. Tres composiciones sintéticas a 3840 × 2160, 30 FPS y 2 s. Consejo con titular largo, Noticia / Foco con imagen de líneas finas durante la animación y Motion Scene transparente con entrada y contador.

## Tamaño, tiempo y memoria

Cada celda muestra 4.10.4 → 4.10.5. MB decimales. Para MOV y MP4 se mide render, codificación y descarga local, con memoria residente combinada de procesos Chromium muestreada. Para ProRes y WebM se mide solo la conversión del MOV ya renderizado y el máximo residente de FFmpeg. Los tiempos de ambas fases se suman como aproximación a la exportación completa. Las muestras son corridas individuales en un escritorio compartido y los tiempos fluctúan. No se midieron picos GPU ni CPU nativos.

| Composición | Formato | MB | s | MiB |
|---|---|---:|---:|---:|
| Consejo | MOV QTRLE | 56,15 → 10,05 | 6,73 → 7,33 | 1221 → 1214 |
| Consejo | ProRes 4444 | 55,88 → 55,88 | 5,14 → 11,33 | 3631 → 1212 |
| Consejo | WebM VP9 | 0,28 → 0,36 | 6,94 → 8,24 | 2431 → 2244 |
| Consejo | MP4 H.264 | 0,75 → 0,75 | 7,12 → 7,54 | 1444 → 1279 |
| Noticia / Foco | MOV QTRLE | 200,37 → 67,88 | 9,70 → 8,18 | 1444 → 1393 |
| Noticia / Foco | ProRes 4444 | 154,04 → 154,04 | 5,32 → 11,66 | 3659 → 1227 |
| Noticia / Foco | WebM VP9 | 0,64 → 0,83 | 7,61 → 18,07 | 2440 → 2249 |
| Noticia / Foco | MP4 H.264 | 2,32 → 2,32 | 4,26 → 4,20 | 1454 → 1378 |
| Motion Scene | MOV QTRLE | 334,86 → 13,50 | 4,39 → 3,37 | 1520 → 1078 |
| Motion Scene | ProRes 4444 | 75,10 → 75,10 | 6,30 → 10,50 | 3655 → 1215 |
| Motion Scene | WebM VP9 | 0,50 → 0,57 | 9,38 → 8,83 | 2447 → 2244 |
| Motion Scene | MP4 H.264 | 0,75 → 0,75 | 6,23 → 5,97 | 1547 → 1025 |

## Nitidez, color y alfa

- Los encabezados originales y nuevos indican UHD. El render recibe las dimensiones de exportación y crea su propio lienzo. La vista previa de Carteles mantiene su límite y usa una imagen reducida cuando la fuente nueva es mayor que 1024 px. La fuente completa entra en la salida. Los presets con imágenes reducidas conservan lo guardado. Para recuperar detalle, vuelve a importar el original.
- FFmpeg decodificó los 180 fotogramas QTRLE de los dos conjuntos con hashes ARGB idénticos por fotograma. Se inspeccionaron a 1:1 recortes de glifos, bordes e imagen de los cuatro formatos a los 1,3 s. ProRes conservó el detalle cromático 4:4:4 y su error de alfa máximo fue 1 de 255 en los cuadros comparados.
- Al componer sobre blanco y negro, el error absoluto medio de WebM frente al MOV a los 1,3 s bajó de 1,57 a 1,53 niveles RGB en Consejo, de 2,60 a 2,53 en Noticia / Foco y de 1,11 a 1,10 en Motion Scene. Las diferencias de alfa puntuales fueron de hasta 35 de 255 tras el cambio, frente a 50 antes. VP9 y H.264 pueden suavizar detalle de color fino por el muestreo 4:2:0. La muestra MP4 tiene fondo opaco.
- Se comprobó duración de 2 s y reproducción por decodificación. La regresión del editor cubrió un MOV vertical de 360 × 640 a 60 FPS, cancelación seguida de reintento y alfa de ProRes. Motion Stingers verificó corte, 90 fotogramas QTRLE y PCM de 48 kHz en una salida de 3 s.
- Premiere Pro 2026 importó los MOV UHD a 30 FPS de Consejo en ProRes 4444 y QuickTime Animation. Se reprodujeron ambos clips en una secuencia local y se comprobó el alfa con la cuadrícula de transparencia del monitor de programa. El proyecto de prueba está en `test-out`. Queda por probar la composición sobre metraje del responsable, especialmente a 60 FPS.

## Decisiones de codificación

El MOV anterior comprimía dentro de cada fotograma. Los píxeles de la misma imagen y del texto se escribían repetidamente mientras duraba la composición. Los fotogramas de referencia cada segundo mantienen la búsqueda. Los demás guardan solo los cambios con el mismo códec sin pérdida.

ProRes 4444 y WebM siguen requiriendo FFmpeg. Reciben un único MOV temporal que se escribe en bloques durante el render, evitando conservar juntos en el navegador todos sus bloques. El límite de cuatro hilos reduce el pico de ProRes a alrededor de 1,2 GiB a cambio de tiempo de conversión. El tamaño de ProRes depende del recurso y puede superar al MOV sin pérdida optimizado. WebM sube de calidad con CRF 22, sigue siendo la opción ligera y conserva las limitaciones del color 4:2:0. El sobremuestreo 2× usa un lienzo de trabajo por exportación.

## Repetición

1. Compila la base y conserva el HTML generado fuera de `dist`.
2. Con `APP_HTML` apuntando a ese archivo, ejecuta `node tools/run.mjs tools/export-benchmark.mjs before`.
3. Compila la revisión nueva, quita `APP_HTML` y ejecuta `node tools/run.mjs tools/export-benchmark.mjs after`.

Los clips, el fotograma de comparación de cada formato y los resultados JSON se generan en `test-out/export-before` y `test-out/export-after`. El nombre del tipo se puede pasar como segundo argumento para medir solo esa composición.
