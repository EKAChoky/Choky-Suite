# Auditoría técnica de Choky Studio
El flujo básico y las pruebas dirigidas de transiciones pasaron en 0247349. La prioridad es localizar las pausas durante la exportación con calidad fija. El tiempo de un MOV por sí solo no separa dibujo, compresión y escritura. Consulte [arquitectura e inventario](PROJECT_OVERVIEW.md), [hallazgos con evidencia](KNOWN_ISSUES.md) y [plan](DEVELOPMENT_ROADMAP.md).

## Línea base exploratoria
Windows NT 10.0.26300 x64, AMD Family 25 Model 33, Node 26.14.0, Chrome headless 159.0.8154.110, 1300×1000. Archivo aislado de Git, node_modules local reutilizado. Una muestra por caso, equipo compartido con otras pruebas. No comparar códecs con escenas distintas.

|Caso|Resultado|
|---|---|
|node build.mjs|HTML de 5 731 318 bytes y recursos de tres plataformas|
|node tools/run.mjs tools/smoke.test.mjs|23 s, 17 pestañas, PNG de suscripción de 154 763 bytes en 0,9 s. IHDR 2560×1440 RGBA de 8 bits|
|node tools/run.mjs tools/v45.test.mjs|125 s, sin errores de página. Pasaron transiciones y respaldo/restauración simulados|
|Círculo MOV de 1,2 s, corte 480 ms|2,2 s para 100 413 964 bytes. ffprobe confirmó 1280×720 ARGB QTRLE, 72 cuadros a 60 fps y PCM 48 kHz|
|Hexágono WebM a 60 fps|1920×1080, 971 512 bytes. VP9 con alfa y Opus. Al decodificar, cobertura superior al 99,5 % al corte e inferior al 30 % en cuadro 1. Track Matte 3840×1080, 1 296 692 bytes|
|Premiere|Clásico y color ProRes 4444, máscara H.264 sin audio y guía|
|Navegación HTML y Stingers|loadEventEnd 306,9 ms. Tras abrir con tools/kit-helpers.mjs openApp, seleccionar Stingers, esperar 900 ms y medir 180 intervalos requestAnimationFrame, se obtuvieron 120 callbacks/s, mediana 8,3 ms, p95 8,4 ms, máximo 8,5 ms. Heap JS estimado al final 123 MB. No mide cuadros únicos, memoria total ni arranque nativo.|

La prueba v45 verifica cobertura inicial, corte y final en 312 combinaciones a 2560×1440 y 1080×1920. En la muestra intermedia 310 de 312 mostraron cobertura parcial. Revisar corazón y PNG con hueco, barrido, cinco copias y giro de 270° antes de catalogar como defecto. Las pruebas de escritorio usan un puente simulado y FFmpeg real. No se ejecutó la suite completa ni se abrió OBS, Premiere o Neutralino nativo.

## Medición pendiente
1. Registrar CPU, GPU, driver, WebView2, FFmpeg, energía y frecuencia de pantalla. Hacer cinco arranques fríos y cinco calientes desde el proceso hasta el primer dibujo que responde a un clic.
2. Fijar círculo de 1,2 s, 60 fps y corte a 480 ms. Probar 1080p, 1440p, 4K, vertical, cuadrado y personalizado. Registrar fondo, recorte, escala, muestras y obturador. Separar calidad base de 2× con desenfoque.
3. Capturar 30 s de reproducción y luego exportación en DevTools y Windows Performance Recorder. Contar dibujos reales, cuadros perdidos, p50/p95/p99, tareas mayores de 50 ms y demora de entrada y cancelación. Muestrear CPU, GPU por motor, memoria privada del árbol de procesos y espacio temporal cada segundo. Repetir diez veces para detectar retención.
4. Cronometrar dibujo, lectura, codificación, conversión y entrega. Guardar mediana y rango de cinco exportaciones por formato. Verificar con ffprobe dimensiones, fps, audio y duración. Decodificar alfa con libvpx-vp9 para WebM y comparar inicio, bordes, corte y final contra PNG. Validar la composición en los editores reales. Registrar también los fallos.
