# Efectos en un clic — guía (Choky Studio v4.9)

Pestaña **Efectos**. Hay cuatro cosas:
1. presets de Premiere;
2. efectos con transparencia para poner encima de tu video;
3. un pack de 24 transiciones;
4. 3D de verdad.

## 1. Presets de Premiere (.prfpset)
1. Pulsa **«⬇ Presets de Premiere (.prfpset) + archivo de prueba»**. Se guarda una carpeta con tres archivos:
   - `PRUEBA_importar_primero.prfpset`: un solo preset, para comprobar que la importación funciona.
   - `Choky_Efectos.prfpset`: los efectos para clips.
   - `Choky_Capa_de_ajuste.prfpset`: los que funcionan en una capa de ajuste.
2. **Importar en Premiere:**
   - Panel **Efectos** → clic derecho en **Ajustes preestablecidos** → **Importar ajustes preestablecidos…** → elige el archivo.
   - Primero importa **PRUEBA_importar_primero**. Si aparece la carpeta «Choky Studio · PRUEBA», importa los otros dos.
3. **Usar:** arrastra el preset al clip.
   - Los de **entrada** se pegan al principio del clip (Premiere los ancla al punto de entrada).
   - Los de **salida**, al final.

### Qué trae `Choky_Efectos.prfpset`
| Carpeta | Presets | Efecto de Premiere |
|---|---|---|
| Zooms | Zoom de golpe 110 %, 120 % y 140 % · Zoom lento (4 s) · Congelado con zoom | Movimiento (Escala, Rotación) |
| Sacudidas | Sacudida suave · Sacudida fuerte · Terremoto (la escala sube un poco para que no se vean los bordes) | Movimiento (Posición, Escala) |
| Golpes | Golpe de escala · Rebote de escala · Inclinación dramática | Movimiento |
| Entradas y salidas | Entrada/Salida con desenfoque de movimiento · Entrada/Salida deslizando | Desenfoque rápido (horizontal) · Movimiento |

- **Congelado con zoom:** en Premiere, clic derecho en el clip → **Añadir fotograma congelado** y ponle este preset al trozo congelado.

### En una capa de ajuste
Premiere **no** aplica el efecto «Movimiento» de una capa de ajuste a lo que hay debajo. Por eso `Choky_Capa_de_ajuste.prfpset` solo trae efectos que sí funcionan en una capa de ajuste:
- Golpe de desenfoque.
- Entrada y salida con desenfoque.
- Desenfoque de movimiento horizontal.

Para hacer **zoom o sacudida a varios clips a la vez**: selecciónalos → clic derecho → **Anidar** y ponle el preset al anidado.

### Cómo están hechos
- **Estructura:** la prueba automática valida el XML, las referencias entre objetos, los efectos y los fotogramas clave de los archivos exportados.
- **Movimiento suave:** son fotogramas clave seguidos (30 por segundo) que siguen una curva suave. Es el tipo de fotograma clave que usan los ejemplos de Adobe.
- **No probado:** la importación dentro de Premiere no la pude probar aquí. Por eso está el archivo de prueba: importa primero ese.

## 2. Efectos con transparencia (MOV con alfa / ProRes 4444 / WebM)
- **Los 15 efectos:**
  - destello blanco;
  - fuga de luz;
  - glitch (RGB y bloques);
  - líneas de velocidad (anime);
  - impacto de cómic (con tu texto);
  - viñeta que late;
  - marco de cámara / REC;
  - lluvia de partículas del tema;
  - explosión de confeti;
  - humo;
  - polvo;
  - chispas;
  - círculo de enfoque;
  - flechas y señales;
  - emojis que saltan.
- **Ajustes:** cada uno tiene color (del tema o el tuyo), tamaño, intensidad y duración; algunos también la posición (X / Y).
- **Exportar:** a 60 fps (o 30, 120…), en 1080p, 1440p o 4K. ProRes y WebM necesitan el programa de PC.
- **En Premiere:** ponlo en la pista de encima. Para la fuga de luz, prueba el modo de fusión **«Pantalla»**.
- **Ver el efecto sobre tu material:**
  - **«Vista previa sobre una imagen de ejemplo»**;
  - **«…sobre mi imagen o un fotograma de mi video»** (elige un video y se toma un fotograma).

  El fondo solo se ve en la vista previa: el archivo sale con transparencia.

### Efectos cinematográficos

En **Efectos**, elige destello anamórfico, onda expansiva, interferencia VHS/CRT, grano de cine y rayas, haces de luz o arcos eléctricos. Los controles se adaptan a cada efecto. Elige **Bucle continuo** donde esté disponible o ajusta la entrada, la salida y sus tiempos. La onda expansiva es un pulso individual.

Con un perfil **MOV con transparencia** o **ProRes 4444 con alfa**, exporta el efecto y colócalo sobre tu clip en Premiere. VHS/CRT en **Superposición transparente** añade escaneo y estática. La onda expansiva añade anillos luminosos. Un clip alfa encima de una pista no puede deformar por sí solo el video de la pista inferior.

En **VHS/CRT → Composición con mi imagen fija**, selecciona la imagen que se incluirá en la salida. Choky desplaza bandas de sus propios píxeles antes de exportar. Usa MP4 para un clip opaco o un perfil alfa si necesitas conservar transparencia del material. Los botones de imagen de ejemplo o fotograma de referencia siguen siendo solo para la vista previa.

## 3. Pack de transiciones
- **Exportar:** **«⬇ Pack de 24 transiciones»** hace una carpeta con, de cada transición:
  - el **clip con alfa** (MOV, ProRes o WebM, según Exportar);
  - la **máscara** en blanco y negro (MP4) para «Mate de seguimiento».
- **El punto de corte va en el nombre** (`_corte600ms_f36`): en ese instante la pantalla está tapada, así que corta ahí tus dos clips.
- **También trae** `00_Vista_del_pack.png` (todas de un vistazo) y `LEEME.txt` con el uso.
- **Las 24 transiciones:**
  - formas: círculo, estrella, hexágono, corazón, mancha, tinta, cuadrado;
  - barridos: diagonal, vertical, barras, zigzag, cortinas, persianas;
  - partículas, píxeles y glitch;
  - deslizamiento con desenfoque;
  - giro de reloj;
  - salidas que siguen o encogen;
  - ecos;
  - **tu PNG**: el que pusiste en la pestaña Stingers.
- **Una sola transición a medida:** pestaña **Stingers**, que ahora tiene también las formas nuevas (tinta, cuadrado, píxeles, glitch, deslizamiento, reloj, cortinas, persianas).

## 4. 3D de verdad
- **Texto 3D y Logo 3D** (pestaña Efectos):
  - letras o tu logo (PNG/SVG transparente) extruidos con bisel;
  - materiales: metal, plástico, neón, cromo y vidrio;
  - luces con sombras y reflejos;
  - cámara: giro, acercamiento, órbita o quieto.
  - Se dibuja al tamaño del video (4K incluido) con bordes suaves y fondo transparente.
  - En OBS funciona sin internet: three.js va dentro del `.html`.
- **3D en los elementos de siempre:**
  - en Diseño, **«3D (perspectiva real)»**: gira al entrar, inclinación con grosor, perspectiva tipo créditos de película, giro suave o flotando.
  - El **«Giro 3D»** de la animación de entrada ahora tiene perspectiva de verdad.
  - En **Suscripción** y en **Alertas** hay un selector **«3D»** para que el botón o la tarjeta giren en 3D.
- **Fondo con parallax** (Intros y escenas, y como fondo de Escenas → «Una pantalla de la app»):
  - capas a distintas profundidades (las del tema o hasta 4 imágenes tuyas);
  - la cámara se mueve de lado a lado, se acerca o va en círculo;
  - bucle sin saltos.
