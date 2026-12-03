# Revisión de calidad de Choky Studio v4.5 (2 de diciembre de 2026)

Revisé todas las pestañas y los 45 tipos de elemento, cada uno con su tema por defecto y con Vice City, más las alertas. En total son 94 casos y todos tienen ya su prueba automática.

- **Capturas** en `test-out/qa/`:
  - `qa_pestanas.png`: las 16 pestañas;
  - `qa_elementos.png`: los 90 fotogramas fijos sobre cuadros, para ver la transparencia;
  - `qa_4k.png`: detalle a 4K al 100 %;
  - `tab_<pestaña>.png`: una captura por pestaña.
- **Mediciones** en `test-out/qa/qa.json`.

**Herramientas de la revisión:**
- `tools/qa.mjs` dibuja la animación entera de cada caso a 60 fps y mide:
  - **saltos:** un fotograma que cambia mucho más que sus vecinos, o la caja que salta de sitio;
  - **coste por fotograma** en la vista previa;
  - **sonidos** sin movimiento cerca;
  - **escala** entre 720p y 4K;
  - **bandas** en los degradados grandes.
- `tools/qa-shots.mjs` hace las capturas.
- `tools/nocut.test.mjs` comprueba que nada se corta.

**Leyenda:**
- ✅ = bien.
- 🔧 = arreglado en esta revisión.
- ⚠️ = queda pendiente (motivo indicado).
- ➖ = no aplica.

## Arreglado en esta revisión
1. 🔧 **Todo lo que tiene brillo o sombra salía más pequeño en 4K.**
   - **Causa:** la medida de «nada se corta» dibuja el elemento en un lienzo reducido, pero `shadowBlur`, `shadowOffset` y `filter: blur()` del canvas no se reducen con la escala. Los brillos medían hasta 10 veces más de lo real.
   - **Efecto:** en 4K el elemento se encogía sin necesidad (el Saludo al 93 %, desplazado) y la composición cambiaba según la resolución.
   - **Arreglo:** ahora se dividen por la escala en ese lienzo de medida (`engine/fit.js`). La caja es idéntica en 720p, 1080p y 4K. En el primer pase era la mayoría de los 55 avisos; ahora queda 1 caso, de un 2,8 %, por partículas sueltas.
2. 🔧 **Rótulos (barra, ubicación y demás con «barrido»):** la decoración del tema (sol, palmeras, rayos) desaparecía de golpe 0,3 s antes del final. Ahora se funde.
3. 🔧 **Alertas:** la mascota se iba bajando para esconderse tras el borde, pero con «nada se corta» ya no llega al borde. Se quedaba visible y desaparecía de golpe en el último fotograma. Ahora se funde al entrar y al salir.
4. 🔧 **Créditos:** el sonido «Empieza» sonaba a 0,3 s, con la pantalla aún vacía. Ahora suena cuando entra el primer texto (≈1,0 s con los valores por defecto). Si cambias la velocidad, se recalcula.
5. 🔧 **Textos:** «video» → «vídeo» en la interfaz:
   - botón «Exportar vídeo»;
   - «Vídeo MOV/MP4/WebM» en el aviso de guardado;
   - «Un solo vídeo con toda la lista»;
   - «¡MIRA ESTE VÍDEO!» en la Pantalla final;
   - «los vídeos» en Shoutout;
   - «Vídeo único» al exportar la lista.
6. 🔧 **Stingers:** los ecos se veían grisáceos. Ahora usan el relleno de la forma.
7. 🔧 **Track Matte:** el logo del centro tapaba la escena nueva. En ese modo ya no se dibuja.

## Comprobaciones generales
| Qué | Resultado |
|---|---|
| Nada se corta (2560×1440 y 1080×1920, todas las pestañas y temas) | ✅ `nocut rapido` OK después de los arreglos |
| Saltos (94 casos a 60 fps) | ✅ Quedan solo los que son a propósito: cifras del Contador que cambian cada segundo (para un paso suave está «Dígitos que ruedan»), máquina de escribir y palabra a palabra de Carteles, y brillos que se apagan del todo al final de una alerta |
| Fluidez de la vista previa a 60 fps | ✅ Media de 2,9 ms por fotograma a 1280×720; el peor (Saludo Vice) ~2 ms tras medirse la primera vez (16,7 ms = 60 fps) |
| Exportar a 60/120 fps | ✅ Todas las animaciones van por tiempo (prueba v44: 24 fps = 48 fotogramas exactos) |
| Nitidez 1080p / 1440p / 4K | ✅ Texto y formas son vectores dibujados al tamaño del vídeo (`qa_4k.png`); las imágenes usan remuestreo «high» y avisan si son pequeñas; la nitidez 2× está comprobada |
| Bordes con transparencia (sin borde oscuro) | ✅ Disco blanco con borde suave en normal, 2× y desenfoque de movimiento (WebGL): los píxeles del borde son blancos puros (mín. 255) |
| Bandas en degradados | ✅ Fondos de escenas e intros con tramos de color iguales de 21–39 px como mucho en 1280 (manchas de luz + viñeta). ⚠️ Un MP4 muy comprimido puede marcar bandas en los fondos muy oscuros: para Premiere usa ProRes |
| Sonido sincronizado | ✅ Todos los sonidos dentro de la duración y desplazados con la biblioteca de animaciones. 🔧 Créditos. Los demás avisos son a propósito: el «whoosh» suena 0,05–0,1 s antes de moverse, y el sonido de salida de Carteles suena con una salida suave |
| Textos en español | ✅ Revisados 1.633 textos de la interfaz (todas las pestañas y tipos). 🔧 «video» → «vídeo». Sin palabras sin tilde de una lista de 120 frecuentes, sin palabras en inglés sueltas ni espacios dobles |
| Interfaz coherente | ✅ Las 16 pestañas con la misma estructura (Tipo · Contenido · Tema y presets · Diseño · Sonidos · Exportar) salvo Escenas, Temas, Packs y Ajustes, que son editores propios |

## Pestaña por pestaña
| Pestaña | Animación | Nitidez | Color/alfa | Sonido | Bordes | Textos/UI | Notas |
|---|---|---|---|---|---|---|---|
| Suscripción | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | |
| QR | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | Prueba `qr` OK |
| Redes (4 tipos) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | |
| Alertas | 🔧 | ✅ | ✅ | ✅ | ✅ | ✅ | Mascota con fundido (arreglo 3) |
| Stream (12 tipos) | ✅ | 🔧 | ✅ | 🔧 | ✅ | 🔧 | Saludo idéntico en 4K (arreglo 1); Créditos (arreglo 4) |
| Rótulos (9 tipos) | 🔧 | ✅ | ✅ | ✅ | ✅ | 🔧 | Decoración del tema con fundido (arreglo 2) |
| Carteles (9 tipos) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | Pasos de máquina de escribir y palabra a palabra: a propósito |
| Comentarios | ✅ | 🔧 | ✅ | ✅ | ✅ | ✅ | |
| Intros y escenas (6) | ✅ | ✅ | ✅ | ✅ | ➖ | ✅ | Pantallas completas |
| Stingers (nueva) | ✅ | ✅ | ✅ | ✅ | ➖ | ✅ | Tapa el 100 % en el corte (192 combinaciones), Track Matte sin fugas |
| Escenas | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | Pruebas scenes, scene-live y scene-screens OK |
| Pantallas finales (2) | ✅ | ✅ | ✅ | ✅ | ➖ | 🔧 | «¡MIRA ESTE VÍDEO!» |
| Contador | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | Cada segundo cambia de golpe (normal); para suavizarlo, «Dígitos que ruedan» |
| Temas | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | |
| Packs | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | |
| Ajustes | ➖ | ➖ | ➖ | ➖ | ➖ | ✅ | Nuevo: copia de seguridad completa (Mi setup) |

## Queda pendiente (no lo pude arreglar o no conviene)
- ⚠️ **Contador con tema Vice City:** las palmeras del tema pasan por detrás de los números grandes y en el fotograma fijo se ven algo cargadas. Es el diseño del tema; con «Tamaño de los efectos» al 0–30 % queda limpio.
- ⚠️ **Fluidez real en OBS:** la medí en Chrome sin pantalla. En OBS depende de la tarjeta gráfica y del número de fuentes de navegador. Recomiendo «Apagar fuente cuando no sea visible» en las que no estén en pantalla.
- ⚠️ **Bandas en MP4:** H.264 a 8 bits puede marcar bandas en fondos muy oscuros y lisos. Lo evitan ProRes 4444 o WebM, o subir la calidad en Premiere.
- ✅ **El ffmpeg que va junto al .exe** ya se ha ejecutado aquí (`-version` + ProRes 4444 con alfa y VP9 con alfa, comprobados con ffprobe).
