# Changelog — Choky Studio (antes "Botones de suscripción")

## v4.2 — en desarrollo
**Creador de escenas** (pestaña Escenas).
- Copia completa de la v4.1.1 en `versions/v4.1.1/`.

## v4.1.1 — 2026-12-01
- Quick fix: cambiar el Tipo de Redes (Una red ↔ Secuencia/Barra/Rotador) ya no deja la vista previa en blanco en todas las pestañas; si un fotograma falla, la vista previa muestra el error y sigue funcionando.

## v4.1 — 2026-12-01
Ronda de arreglos y mejoras (la pestaña Contador no cambia).
- Copia completa de la v4.0 en `versions/v4.0/`.
- **Lienzo**: 2560 × 1440 por defecto en exportaciones y vista previa (siguen 1080p y 4K) y nuevo **Personalizado** (ancho × alto). Todo sale **centrado** por defecto.
- **Nada se corta nunca**: la app mide la caja real de cada elemento (brillos, auras, sombras, partículas, efectos del tema) y, si no cabe con un margen, lo encoge o lo mueve hacia dentro en vez de recortarlo.
- **Recortar al contenido** (MOV y PNG transparentes): el archivo sale solo del tamaño del elemento y sus efectos (lleva `_recorte` en el nombre).
- **QR**: unos 480 px de ancho en 2560 × 1440, centrado; deslizador **Tamaño del QR**.
- **Tamaño de los efectos** (0 % = sin efectos, 100 % = el aspecto grande de antes; 30 % por defecto) e **Intensidad del brillo/aura**, en todas las pestañas con efectos de tema.
- **Animación en reposo**: tras la entrada y hasta la salida, respiración suave, brillo que recorre el elemento cada pocos segundos, partículas del tema flotando y, en el QR, la línea de escaneo de vez en cuando. Nunca se ve congelado; a 60 fps y sin saltos.
- **Vertical**: Alertas con lienzo vertical 1080 × 1920, 1440 × 2560 o Personalizado y un .html aparte para OBS (`Alertas_OBS_vertical_…html`, también `#vertical` / `#center`), más grande y centrado. Suscripción, QR, Redes, Stream y demás pestañas tienen lienzos **Vertical 1080 × 1920** y **Vertical 1440 × 2560** (además de Personalizado), con la vista previa en vertical.
- **Forma de la foto y de la mascota** (Ajustes → Mi perfil): Círculo, Cuadrado redondeado (con redondeo), Cuadrado, Hexágono, Triángulo, Estrella u Original; borde (color y grosor), zoom, mover X/Y y sombra. La forma de la foto se guarda con esa foto y la sigue a presets, Lista, OBS y todas las pestañas; se recuerda al reiniciar y va en la copia .json.
- Pruebas nuevas: bordes (cada pestaña × temas × 2560 × 1440 y 1080 × 1920 × entrada/mitad/salida, y que el reposo se mueva), recorte y alertas verticales, formas.

## v4.0 — 2026-12-01
**Choky Studio — Botones y plantillas**: la app pasa a ser un kit completo para creador de contenido (ver PLAN.md). El programa sigue llamándose `BotonesSuscripcion.exe` para no perder tus presets y listas.
- Copia completa de la v3.0 en `versions/v3.0/` (código + html + exe).
- Nueva barra lateral con 11 pestañas (Suscripción, QR, Redes, Alertas, Stream, Rótulos, Intros y escenas, Pantallas finales, Contador, Packs, Ajustes). La ventana se llama "Choky Studio — Botones y plantillas".
- Suscripción: formato **vertical 9:16** y **cuadrado 1:1** además de 16:9; posición con 9 anclas (arriba/en medio/abajo × izquierda/centro/derecha) y **mover en X/Y** en píxeles de 1080p (se escalan solos a 1440p y 4K). Los botones horizontales salen idénticos a la v3.0.
- Ajustes → **Mi perfil**: nombre, foto, colores de marca, **mascota** (perrito provisional dibujado en código; sube tu PNG transparente y cambia en todas partes) y **Mis redes** (YouTube, Twitch, Kick, TikTok, Instagram, Linktree, Discord… con colores e iconos genéricos o tu propio icono). Va dentro de la copia .json.
- 5 temas de **vlog**: Lago y Montaña, Cueva, Playa, Nieve y Ciudad (paisajes, partículas y sonidos nuevos).
- En el programa de PC, si el almacenamiento se llena, las fotos y sonidos se guardan junto al programa.
- **Alertas** (nueva pestaña): alerta pequeña y fluida con tu mascota que asoma por la esquina de abajo y un bocadillo con el texto ("¡Gracias por el follow, NOMBRE!"), color de cada plataforma, temas con sus partículas y sonidos, tamaño ajustable (18 % del ancho en horizontal, 60 % en vertical), esquina izquierda/derecha, X/Y, textos, duración, sonido (del tema, de la lista o tu archivo) y volumen por tipo; 13 tipos (follow, sub, resub, sub regalada, lluvia de regalos, bits, raid, Super Chat, Super Sticker, miembro, membresías regaladas, Kicks, propina). Botones de prueba y temas dinámicos.
- **Streamer.bot**: Ajustes → Streamer.bot (dirección, puerto, contraseña, "Probar conexión" con versión y eventos). El .html de alertas para OBS se conecta solo (Streamer.bot 1.0+, Twitch, YouTube y Kick), se reconecta siempre, pone las alertas en cola (nunca se pisan), ignora lo desconocido y acepta #test-…, #left/#right y #debug. Guía en español y acciones C# para pegar (esquina, saltar, probar, alerta propia) en la carpeta `streamerbot`.

## v3.0 — 2026-11-30
**Temas nuevos** (todos dibujados en código, originales, sin logos ni personajes ni melodías copiadas; cada uno con sonidos propios de clic y campana)
- Juegos: Verde Consola, Bloques, Terror, Espartano, Raiders, Arcade Retro (+ Vice City y Ocarina de la v2).
- Festividades: Navidad, Año Nuevo (cuenta atrás 3-2-1 opcional), Día de Reyes, San Valentín, Día de la Mujer, San Patricio, Carnaval, Pascua, Día del Niño, Día de la Madre, Día del Padre, Día de Canadá, Día del Gamer, Fiestas Patrias, Halloween, Día de Muertos.
- Marca: La Manada, Hito del canal (número grande editable, p. ej. "1K").
- Selector de temas agrupado (Juegos / Festividades / Marca). Funcionan con tarjeta oscura o clara. En MP4 con croma, las partículas se apartan del color del croma.

**Lista**
- Panel "Lista": filas con todos los ajustes (foto y sonidos incluidos); añadir los ajustes actuales o un preset, duplicar, borrar, subir/bajar, arrastrar, activar/desactivar, ver una fila, "Probar lista"; listas guardadas con nombre.
- Modos En orden / Aleatorio sin repetir / Aleatorio, intervalo, primera vez, "Solo una vez cada uno", separación entre botones.
- OBS: un solo .html para toda la lista; recuerda por dónde iba; #test, #next y #date-AAAA-MM-DD.
- Premiere: exporta cada fila numerada (01_YouTube_Navidad.mov…) en una carpeta con el nombre de la lista, o un solo video con toda la lista.

**Temas dinámicos (solo OBS)**
- Casilla "Temas dinámicos (festividades)": en las fechas del calendario, el botón de OBS usa el tema de la fiesta; el resto del año, tu tema.
- Calendario editable (fechas fijas, relativas a Pascua y "n-ésimo domingo"), días antes/después, prioridad, fechas propias y "Simular fecha". Pascua, Carnaval, Día del Padre… se calculan solos cada año.

**Mejoras**
- Presets con foto y sonidos; exportar/importar presets, listas y calendario en .json.
- Barra espaciadora = reproducir/pausar.
- MOV a 4K y listas largas sin agotar la memoria (los fotogramas se agrupan en bloques).
- La versión se ve en el título de la ventana y en la interfaz; los builds van a `releases/v3.0/`.

## v2.0
- Sistema de temas (Vice City, Ocarina), presets y botón "Probar". Copia en `versions/v2.0/`.

## v1.0
- Botón animado de suscripción con foto, 6 plataformas, sonidos, MOV/PNG/MP4/WAV y modo OBS.
