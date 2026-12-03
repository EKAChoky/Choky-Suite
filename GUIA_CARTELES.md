# Guía de Carteles (Choky Studio v4.4)

Los **Carteles** son llamadas de texto animadas para tus videos de YouTube: consejo, capítulo, dato grande, noticia, palabra clave, paso, antes/después, cita y subtítulo destacado.

Hay dos formas de usarlos:
1. **La pestaña Carteles de Choky Studio** (la principal). Escribes, eliges el estilo y exportas un video con transparencia para Premiere.
2. **Las plantillas .mogrt** (extra). Sirven para cambiar el texto directamente dentro de Premiere, sin volver a exportar. Se crean con un script de After Effects.

---

## 1. La pestaña Carteles

1. Abre **Carteles** en la barra de la izquierda y elige el tipo arriba (Consejo, Capítulo, Dato grande…).
2. Escribe el texto. **Las palabras entre asteriscos van en el color de acento** y los asteriscos no se ven:
   - `*No actualices* todavía` → «No actualices» en amarillo y «todavía» en blanco.
   - Un salto de línea (Intro) en el texto es un salto de línea en el cartel.
3. **Tamaño dinámico:** la caja, la banda o el marco crecen con el texto. Al llegar al **Ancho máximo** el texto salta de línea. Si una palabra sola no cabe, la letra se hace más pequeña: **nunca se corta**.
4. **Posición:** sale **centrado**. Lo colocas tú en Premiere (Movimiento → Posición/Escala).
5. **Estilo:**
   - **Colores:** «Los del tema» o «Los míos». El tema por defecto es **Amarillo**: negro y amarillo, como en tus videos. Puedes elegir cualquier otro, también los tuyos (pestaña **Temas**).
   - **Borde:** sin borde, fino, grueso, doble, discontinuo, neón, solo esquinas o caja con sombra desplazada. También el grosor del borde y las esquinas (0 = rectas, más = redondeadas).
   - Opacidad de la caja, sombra e inclinación.
   - **Fuente:** Montserrat Black/ExtraBold viene incluida, junto con otras 13. En «…u otra fuente instalada» puedes escribir el nombre de cualquier fuente de tu Windows.
   - Grosor de la letra, tamaño, relleno, espacio entre letras, altura de línea y mayúsculas.
6. **Se lee en menos de 3 segundos:** el aviso amarillo te dice si hay **poco contraste** o si **le falta tiempo en pantalla** para leerlo. «Ayuda de lectura» añade una sombra al texto cuando el contraste es bajo.
7. **Animación:** en Diseño y posición → Animación de entrada y salida:
   - **«La suya»** usa la entrada de cada tipo: Consejo se desliza, Capítulo hace un barrido, Dato hace pop…
   - **Máquina de escribir, palabra a palabra, línea a línea y cascada** van de verdad letra a letra, palabra a palabra y línea a línea.
   - Curva (suave, rápida y seca, con rebote o elástica), intensidad y duración.
8. **Exportar** (abajo):
   - **MOV con transparencia**, **ProRes 4444 con alfa** (más ligero en Premiere; necesita ffmpeg, mira el punto 4), **WebM con alfa** (para OBS), **MP4 con pantalla verde**, **PNG**, **.html para OBS** y **Añadir a la Lista**.
   - FPS: 24, 30, 60 o **120** (para cámara lenta).
   - **Desenfoque de movimiento** y **Nitidez 2×**: en Exportar o en Ajustes → Calidad.
9. **Series numeradas** (Pasos 1–10, Capítulos 1–7…):
   1. En **Paso / Lista** o **Capítulo**, escribe los textos en **«Serie», uno por línea**.
   2. Pulsa **«Exportar serie numerada»**.

   Sale una carpeta con `01_Paso_1_….mov`, `02_Paso_2_….mov`… y un `LEEME.txt`. En Capítulo, «PARTE {n} DE {t}» se rellena solo.
10. **Noticia / Foco:**
    - El interior del marco es un **hueco transparente**: pon tu clip debajo en Premiere.
    - La imagen que subas **solo se ve en la vista previa**, salvo que marques «Meter la imagen también en el video».
    - Opciones: **esquinas** que señalan una zona, **pegatina** inclinada y **oscurecer alrededor**.

---

## 2. Las plantillas .mogrt (Premiere)

### 2.1 Antes de empezar: las fuentes
After Effects y Premiere necesitan **Montserrat** instalada en Windows:
1. Entra en **fonts.google.com** y busca **Montserrat** → «Get font» → «Download all». Es gratis, con licencia OFL.
2. Descomprime el .zip, selecciona **Montserrat-Black.ttf** y **Montserrat-ExtraBold.ttf** (o todos) → clic derecho → **Instalar para todos los usuarios**.
3. Cierra y vuelve a abrir After Effects y Premiere.

### 2.2 Crear los .mogrt con After Effects
El script está en `after-effects/ChokyCarteles.jsx`, junto al programa. Necesita **After Effects 2020 o posterior**.

- **Con After Effects abierto:** Archivo → Scripts → **Ejecutar archivo de script…** → elige `ChokyCarteles.jsx`.
  1. Sale el panel «Choky Carteles».
  2. Marca los carteles y los tamaños: 2560×1440, 1920×1080, 3840×2160 o 1080×1920 vertical.
  3. Pulsa **Crear carteles**.
- **Panel acoplable:** copia el .jsx en `C:\Program Files\Adobe\Adobe After Effects <versión>\Support Files\Scripts\ScriptUI Panels\`, reinicia After Effects y ábrelo desde **Ventana → ChokyCarteles.jsx**.
- **Sin abrir After Effects** (lo crea todo de una vez). En PowerShell:
  ```powershell
  $env:CHOKY_HEADLESS="1"; & "C:\Program Files\Adobe\Adobe After Effects 2026\Support Files\AfterFX.exe" -r "RUTA\after-effects\ChokyCarteles.jsx"
  ```

Cada cartel es una composición a 60 fps, con desenfoque de movimiento y centrada:
- Su caja crece con el texto (sourceRectAtTime).
- Las `*palabras*` van en color de acento gracias a un selector por expresión.
- Tiene regiones protegidas para la entrada y la salida.

Los **.mogrt** se guardan en `after-effects\mogrt\`, con un `informe.txt`.

> En este PC no hay After Effects instalado, así que los .mogrt no se pudieron generar aquí. El script se comprobó con un After Effects simulado: crea las 36 composiciones, sus 1.600 expresiones son válidas y los asteriscos, los saltos de línea y las cajas funcionan. Cuando lo ejecutes en tu PC, mira el `informe.txt`.

### 2.3 Instalar los .mogrt en Premiere
1. **Ventana → Gráficos esenciales** → pestaña **Examinar**.
2. Abajo a la derecha, el icono **«Instalar plantilla de gráficos animados»** → elige los .mogrt. También puedes **arrastrar** el .mogrt a la línea de tiempo.
3. Para tenerlos siempre: en Gráficos esenciales → menú ☰ → **Administrar carpetas adicionales** → añade la carpeta `mogrt`.

### 2.4 Editarlos en Premiere
1. Arrastra el cartel a la línea de tiempo, selecciónalo y ve a **Gráficos esenciales → Editar**.
2. Puedes cambiar:
   - **Textos:** con `*asteriscos*` para el acento.
   - **Tema:** Amarillo, Rojo, Cian, Verde, Blanco o «Mis colores» (con sus 4 colores).
   - **Borde:** estilo y grosor, esquinas, opacidad de la caja y sombra.
   - **Tamaño del texto**, **ancho máximo** y **relleno**.
   - **Mostrar u ocultar partes:** etiqueta, subrayado, pegatina, esquinas…
   - **Entrada:** pop con rebote, deslizar, escalar, elástico, barrido o ninguna, con su **velocidad**, duración e intensidad.
   - **Posición, escala e inclinación.**
3. **Estirar el clip:** alarga o acorta el clip en la línea de tiempo. La entrada y la salida van en regiones protegidas, así que **no cambian de velocidad**; solo dura más o menos el tramo quieto.

### 2.5 Diferencias con la pestaña Carteles
- El salto de línea del .mogrt es aproximado (cuenta letras). La pestaña de Choky Studio mide cada palabra.
- Los bordes «doble» y «solo esquinas» y las animaciones por letra (máquina de escribir, cascada) solo están en la pestaña Carteles. El .mogrt tiene sin borde, fino, grueso, discontinuo y neón.
- En el .mogrt, el «Subtítulo destacado» pone las palabras en color de acento y una placa opcional detrás. El resaltado en caja de cada palabra solo está en la pestaña.
