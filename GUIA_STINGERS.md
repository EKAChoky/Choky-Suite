# Guía de Stingers (Choky Studio v4.5)

Un stinger es una transición: una forma tapa la pantalla y, al destaparla, ya está la escena nueva.
En la pestaña **Stingers** eliges la forma, cómo se mueve, los colores y el sonido. Después lo exportas de tres maneras.

## 1. Crear el stinger
1. **Forma:** círculo, estrella, hexágono, corazón, barrido diagonal, barras, zigzag, mancha líquida, explosión de partículas o **Mi PNG**.
   - Con Mi PNG, sube una silueta **con fondo transparente** (por ejemplo, una palmera). Se agranda desde su parte más gruesa hasta tapar la pantalla entera.
   - Si tu imagen no tiene transparencia, la pestaña te avisa.
2. **Movimiento:**
   - *Crece desde el centro*: hace zoom.
   - *Cruza la pantalla*: entra por un lado.
   - Además puedes poner copias, tamaño al aparecer, giro, escalonado y estela (ecos).
3. **Cómo descubre la escena nueva:**
   - *hueco con la misma forma* (iris);
   - *vuelve hacia atrás*;
   - *sigue y sale por el otro lado*.
4. **Color:**
   - del tema, un color o un degradado propio;
   - contorno, sombra, partículas del tema en el corte;
   - en el medio: tu mascota, tu nombre o tu logo.
5. **Tiempo:**
   - Elige la duración (0,6–3 s), el **punto de corte** y la curva.
   - La **línea de tiempo** muestra el corte (en ms y en fotogramas) y los sonidos.
   - En el punto de corte la pantalla queda tapada al 100 %. Está comprobado en todas las formas.
6. **Sonidos:** entrada, corte y salida (del tema, de la biblioteca o tu propio archivo).
7. **Exportar → FPS:** déjalo en **60**.
   - Para un movimiento más suave activa «Desenfoque de movimiento» (obturador 180°).

Con «Vista previa» puedes ver el stinger clásico, el video de color del Track Matte, la máscara o los dos lado a lado.

### Seis estilos procedurales profesionales

Elige tinta orgánica, quemado fílmico, máscaras geométricas, disgregación digital, olas líquidas u obturador iris. Ajusta el ritmo y el aspecto del estilo. Puedes conservar el tema o elegir un relleno y un acento propios. El logo y los sonidos se eligen con los controles existentes.

La línea de tiempo separa **Entrada**, **Pausa de cobertura** y **Salida**. La pausa admite desde 0,20 s y el corte se puede desplazar dentro de ella. **Ver el corte** detiene la vista previa en el punto exacto. Usa los milisegundos del nombre del archivo en OBS. En Premiere, alinea el fotograma indicado con el corte del montaje.

Elige el lienzo horizontal, vertical o cuadrado en **Diseño y posición**. El ajuste de resolución de vista previa es independiente del tamaño exportado. En Track Matte, el archivo sigue siendo del doble de ancho. El logo se dibuja en el clip clásico, como en los estilos anteriores.

## 2. Stinger clásico para OBS («Exportar»)
- Formato transparente: **WebM VP9 con alfa** (el más ligero para OBS) o MOV.
  - WebM y ProRes necesitan el programa de PC con ffmpeg. Puedes comprobarlo en Ajustes → «Comprobar ffmpeg».
- El nombre del archivo lleva el corte. Por ejemplo, `Stinger_Circulo_corte600ms_f36_2560x1440_60fps_alfa.webm` significa 600 ms, fotograma 36.

**En OBS:**
1. Escenas → engranaje de **Transiciones de escena** → **+** → **Stinger**.
2. **Archivo de video:** el .webm.
3. **Tipo de punto de transición:** *Tiempo (milisegundos)*.
4. **Punto de transición:** el número de `corteNNNms`. En el ejemplo, **600**.
5. **Monitorización de audio:** «Solo salida» (o «Monitorizar y salida» si quieres oírlo).
6. **Estilo de fundido del audio:** «Desvanecer hasta el punto de transición y luego aparecer».
7. Si tu OBS tiene la casilla «Precargar video en RAM», actívala: así no se traba la primera vez.

## 3. Stinger Track Matte para OBS («Track Matte para OBS (lado a lado)»)
- La escena nueva aparece **dentro** de la forma mientras crece.
- Sale un solo video del doble de ancho:
  - a la izquierda, el color (contorno, ecos, partículas);
  - a la derecha, la máscara: blanco = escena nueva, negro = escena anterior.
- Tamaño: 3840×1080 si exportas a 1080p, o 5120×1440 a 1440p.

**En OBS** (Transición Stinger):
1. **Archivo de video:** el .webm `…_TrackMatte_…`.
2. Marca **«Usar una máscara de pista» (Track Matte)**.
3. **Diseño de la máscara:** «Mismo archivo (lado a lado)».
4. **«Invertir canales de la máscara»:** desmarcado.
5. **Punto de transición:** el número de `corteNNNms` del nombre. OBS lo usa para cambiar el audio de escena.

## 4. Para Premiere («Clip para Premiere (+ máscara)»)
Se crea una carpeta con:
- `01_…_clasico_corte…` — la transición normal, con alfa (ProRes 4444 o MOV).
- `02_…_mate_color…` — el color del Track Matte, con alfa.
- `03_…_mate_mascara….mp4` — la máscara en blanco y negro, sin sonido.
- `LEEME.txt` — el corte en ms y en fotogramas.

**A) Transición normal:**
1. Pon `01` en una pista encima de los dos clips.
2. Colócalo de modo que el fotograma de corte caiga justo en el corte del montaje.

**B) Con mate de seguimiento** (la escena nueva dentro de la forma):
1. Coloca las pistas:
   - V1 = clip anterior;
   - V2 = clip nuevo, empezando donde empieza la transición;
   - V3 = `03` (máscara);
   - V4 = `02` (color).
2. En V2: Efectos → Claves → **Mate de seguimiento** (Track Matte Key).
   - **Mate:** Video 3.
   - **Composición con:** Luma del mate.
3. Oculta el ojo de V3.

## Problemas típicos
- **Se ve un rectángulo en vez de mi silueta:** tu PNG no tiene fondo transparente.
- **OBS cambia de escena antes o después de tiempo:** revisa el punto de transición. Usa los milisegundos del nombre del archivo, no los fotogramas.
- **WebM no se exporta en el navegador:** WebM y ProRes necesitan el programa de PC (BotonesSuscripcion.exe) con ffmpeg. En el navegador usa MOV.
