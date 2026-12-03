# Notas de la v4.5 (2 de diciembre de 2026)

## Copia de la versión anterior
- La v4.4 está en `versions/v4.4/`: proyecto completo + `build/` con su .exe y su .html (mismo MD5 que `releases/v4.4`). Además está la etiqueta git `v4.4`.
- Esta vez subí el número de versión **antes** de compilar: la `releases/v4.4` no se tocó.

## M1 — Stingers (etiqueta `v4.5-m1`)
**Una sola geometría para todo.** «región(k)» es la zona tapada cuando la forma va por k (0 = nada, 1 = pantalla entera). De ella salen:
- el stinger clásico (tapa hasta el corte y después destapa);
- la máscara del Track Matte;
- el clip de color.

Así, el stinger clásico y el Track Matte siempre coinciden.

**Que tape siempre el 100 % en el corte:**
- **Formas con centro (también tu PNG):**
  - Crecen desde el centro de su **círculo inscrito**. Se mide una vez en una rejilla de 128 px (transformada de distancia y, después, el radio euclídeo exacto en ese punto).
  - Su tamaño final se calcula para que ese círculo llegue a la esquina más lejana.
  - Con una palmera, por ejemplo, el zoom entra en la copa (lo más grueso) hasta que lo tapa todo.
- **Barridos y barras:** el borde de ataque pasa del lado contrario.
- **Explosión:** puntos en rejilla con radio suficiente para cubrir su celda.
- La prueba cubre 192 combinaciones (10 formas × 3 salidas × crecer/cruzar × copias/giro/estela/escalonado/rebote, en 2560×1440 y 1080×1920).

**Decisiones:**
- **Exportar** (el botón de siempre) = stinger clásico. Las dos maneras nuevas van en botones extra.
  - La vista previa enseña lo que elijas en «Vista previa». Las exportaciones nunca dependen de eso.
- **Track Matte:** la máscara crece del 0 al 90 % de la duración y se queda blanca.
  - El vídeo de color lleva el contorno, los ecos y las partículas, pero no el relleno (taparía la escena nueva) ni el logo del centro.
  - El nombre lleva igualmente el punto de corte, porque OBS lo usa para cambiar el audio.
- **Formatos:**
  - Por defecto, **WebM VP9 con alfa** (el que mejor va en OBS).
  - El Track Matte usa siempre un formato con alfa. Si tenías elegido MP4 o PNG, usa WebM.
  - En **Premiere**, si tenías WebM elegido, usa **ProRes 4444**. La máscara va en **MP4 sin sonido**.
- **Archivos:** el nombre lleva el corte en ms y en fotogramas: `_corte600ms_f36`.
- **Tiempo:** 0,6–3 s y corte en el 20–80 %. Fuera de eso no queda bien como transición.
- **Desenfoque de movimiento y nitidez:** se usan los de siempre (panel Exportar o Ajustes).
- **Tu PNG sin transparencia:** se ve como un rectángulo y la pestaña avisa.

## M2 — Copia completa «Mi setup» (etiqueta `v4.5-m2`)
**Qué se guarda:**
- **Todo lo del programa:** todo el almacén y los archivos guardados junto al .exe, más la copia `.json` de siempre por compatibilidad.
- **Desde el programa de PC, solo lectura:**
  - los `.cs`/`.md` de `05_StreamerBot`;
  - los `.html`/`.js` de `03_Alertas`, `Overlay Alertas ETC`, `Overlays` y `creditos`;
  - los `.html` de tu carpeta de guardado;
  - las colecciones de escenas y los perfiles de OBS;
  - las fuentes de `%LOCALAPPDATA%\Microsoft\Windows\Fonts`.

**Qué no se guarda, a propósito:**
- `service.json` de OBS: tu clave de emisión.
- La carpeta del Streamer.bot portable: `auth.db` tiene los accesos a tus cuentas, ya vive en D: y tiene sus propias copias en `backup\`.
- Los sonidos y vídeos grandes de `D:\ChokyStream`: siguen en el disco D: al reinstalar Windows.
- Tope de 400 MB de archivos de fuera, con aviso en el manifiesto.

**Restaurar:**
- Nunca escribe en OBS, Streamer.bot ni en tus carpetas.
- Los archivos de fuera se guardan en una carpeta **nueva** que eliges, con una copia de cómo estaba todo antes de restaurar. Los pones tú donde dice la guía.

**Archivos que creé en `D:\ChokyStream` (los pediste; no existían):**
- `RESTAURAR_TODO.md` y `RESTAURAR.bat`.
- No toqué nada más de esa carpeta.
- El .bat lo ejecuté **solo en modo `/prueba`**, que no cambia nada. No instalé fuentes ni creé accesos directos.

**Lo que vi en tu PC al preparar la guía (solo lectura):**
- OBS tiene instalados Aitum Multistream, Shadertastic y Vertical Canvas.
- `iniciar_stream.bat` busca los `.py` en `C:\Users\rafav\Desktop\NO BORRAR`. Esa ruta está en C:, así que se pierde al formatear: lo aviso en la guía.
- **Fuentes:** solo tienes Lato y Rajdhani instaladas por tu usuario. Las de `FUENTES OBS.txt` (ND Astroneer, Barlow, Minecraft) no están instaladas ahora.

## M3 — Revisión de calidad (etiqueta `v4.5`)
Todo está en `QA_v4.5.md`, con las capturas en `test-out/qa/`. Lo importante:
- **Fallo de fondo arreglado:** la medida de «nada se corta» no escalaba los brillos y sombras del canvas.
  - Efecto: a 1440p y 4K los elementos con brillo salían más pequeños y movidos que a 1080p.
  - Ahora son idénticos en todas las resoluciones.
  - Hay que volver a descargar los .html de OBS.
- **Saltos visibles:** la decoración del Rótulo y la mascota de las alertas desaparecían de golpe. Ahora se funden.
- **Sonido:** «Empieza» de los Créditos, que sonaba con la pantalla vacía.
- **Textos:** «vídeo» con tilde.

## Pendiente o simplificado
- **El ffmpeg que va junto al .exe** ya se ejecutó: ProRes 4444 y VP9 con alfa correctos. Las exportaciones completas WebM/ProRes/Track Matte se probaron con tu ffmpeg instalado y un programa de PC simulado.
- **Stingers:**
  - Sin «PNG con varias capas» ni texto propio en la forma (sí logo/mascota/nombre en el medio).
  - El Track Matte usa una sola forma de máscara (no el estilo «pincelada»).
- **Copia completa:**
  - No restaura tu perfil de OBS ni las fuentes por sí sola. Las deja en una carpeta para que las importes tú (OBS) o las instale `RESTAURAR.bat`.
  - Es a propósito: nunca escribir fuera del programa.
- **QA:** las mediciones son de Chrome sin pantalla. En OBS el rendimiento depende de la gráfica.
