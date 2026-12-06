# Estado de los elementos para OBS (Choky Studio v4.10 y cambios posteriores)

La sección 12 recoge el estado actual. Las secciones anteriores conservan las pruebas y notas de sus respectivas versiones. Los resultados de esta revisión están en [QA_v4.10.md](QA_v4.10.md).

> **Cómo se probó:** todo con un **Streamer.bot simulado**. Es un servidor WebSocket de pruebas que manda los mismos mensajes que el tuyo: eventos, «Ciri - Alertas», «Ciri - Saludos», chat y comandos `{"choky":…}`. Los `.cs` se compilaron con .NET contra un Streamer.bot falso y se probaron los permisos.
> **Nada se probó con tu Streamer.bot real**, porque no lo toco. Lo primero que tienes que hacer en directo es una prueba corta con `#test` y con tus botones.

---

## 1. ¿Está aplicado el quick fix v4.3.1?

**Sí.** Está en la v4.3.1 (etiqueta `v4.3.1`) y sigue en la v4.3.2:

- **Saludo:** hasta 3 a la vez («Máximo a la vez», de 1 a 3).
- **Pregunta al chat:** cuenta los votos A/B/C/D, 1–4 o !a. Vale un voto por persona (el último). Los porcentajes se animan, se puede quitar con «Contar votos» y se pone a cero con `poll-reset` o al recargar la fuente.
- **choky_esquina.cs:** ahora solo lo podéis usar tú y tus mods.
- **GUIA_STREAM.md:** corregido el apartado 3.3.

---

## 2. Tabla de todos los elementos

**Leyenda de las columnas:**
- **.html OBS:** si se puede descargar como fuente de navegador.
- **¿SB?:** si necesita Streamer.bot.
- **Temas:** «completo» = colores de la tarjeta, borde, decoración, partículas y sonidos del tema; «parcial» = algo de eso; «no» = nada.
- **Probado:** cómo se probó (*sim.* = con el Streamer.bot simulado).

| Elemento | .html OBS | ¿SB? | Qué necesita de Streamer.bot | Temas | Probado | Limitaciones conocidas |
|---|---|---|---|---|---|---|
| **Alertas** (pestaña Alertas) | Sí | Sí | Eventos nativos (Follow, Sub, Cheer, Raid… de Twitch, YouTube y Kick) y/o **«Ciri - Alertas»** (ya la tienes). En Ajustes → Streamer.bot, «Automático» para que no se repitan. | Completo. La «alerta con diseño propio» lleva su diseño y solo toma los efectos del tema. | sim. (alerts, alertx, ciri) | Tu overlay viejo también enseña las alertas: usa **uno** de los dos. Los canjes especiales (Flashbang, VOZ HACKEADA…) siguen solo en el viejo. |
| **Saludo** | Sí | Sí | **«Ciri - Saludos»** (ya la tienes) **o** los mensajes del chat (opción «Detectarlo aquí»; Streamer.bot tiene que mandar los eventos de chat, que es lo normal). | **Completo desde la v4.3.2** (colores, insignia, icono, partículas, entrada y salida del tema, sonidos y temas dinámicos). Sin tema se ve como siempre. | sim. (stream2) | Tu overlay viejo también enseña los saludos: usa **uno**. En una Escena salen de uno en uno (los 3 a la vez solo en su propio .html). |
| **Créditos** | Sí | No hace falta el WebSocket | **«Créditos - Registrar»** (escribe `creditos-data.js`) y **«Créditos - Reiniciar»**. Ya las tienes; no hay que cambiar nada. | **Completo desde la v4.3.2** (fondo, colores, títulos, fuentes, partículas, marco de la mascota y temas dinámicos), más modos por sección. | Con un `creditos-data.js` de prueba en el mismo formato que el tuyo | El .html tiene que estar en `creditos/` (junto a `creditos-data.js`) y la fuente con «Actualizar al activar la escena». |
| **Shoutout** | Sí | Sí | **Nuevo:** `choky_shoutout.cs` + comando **`!so`** (y si quieres, el disparador **Raid**). | Completo | sim. + C# compilado (permisos, plataforma, `!so kick`, `!so yt`, raid) | La foto sale de Twitch. En Kick y YouTube sale la inicial si no hay foto. |
| **Meta** | Sí | Sí | Cuenta sola con los eventos o con «Ciri - Alertas». Para poner el objetivo: **nuevo** `choky_meta.cs` + **`!meta`** (opcional). | Completo | sim. | Recuerda el número en el navegador de OBS. Si borras la caché de OBS, empieza de cero. |
| **Último evento** | Sí | Sí | Eventos nativos o «Ciri - Alertas». | Completo | sim. | — |
| **Contador de retos** | Sí | Sí | **Nuevo:** `choky_retos.cs` + **`!muerte`** / **`!reto`**, **o** tus botones **«Ciri - Contador +1/-1/Reset»** (ya los tienes). | Parcial: colores con «Los del tema» y efectos cuando sube. | sim. + C# compilado | El nombre del contador (MUERTES, RETOS) tiene que ser el mismo en la acción y en el elemento. |
| **Top del directo** | Sí | Sí | Chat + eventos (o «Ciri - Alertas»). No hace falta ninguna acción nueva. | Completo | sim. | Se pone a cero a las 6:00. Si la fuente está apagada (escena no activa con «Apagar la fuente…»), no cuenta. |
| **Barra de hype** | Sí | Sí | Eventos o «Ciri - Alertas». | Completo | sim. | Lo mismo que el Top: tiene que estar cargada para contar. |
| **Pregunta al chat** | Sí | Sí (para votar) | Solo los mensajes del chat. No hace falta ninguna acción. | Completo | sim. (votos, reset, recarga) | Un voto por persona y plataforma. Para que se quede fija, marca «Siempre visible». |
| **Comandos** | Sí | No | — (sale cada X minutos) | Completo | Vista previa + smoke | Es un cartel informativo: no lee los comandos reales. |
| **Pausa / Hidratación** | Sí | No | — (cada X minutos) | Completo | Vista previa + smoke | — |
| **QR** | Sí | No | — | Completo | qr | Para que salga con un botón, usa «Salir al hacer visible la fuente» y la muestras u ocultas desde el Stream Deck. |
| **Redes** (una, secuencia, barra, rotador) | Sí | No | — | Completo | redes, redes-len, redes-switch | — |
| **Suscripción** (botón) | Sí | No | — (cada X minutos o al hacer visible la fuente) | Completo (es el original de los temas) | identity, crop, calendar | — |
| **Escenas** (Creador de escenas) | Sí | Solo si dentro hay elementos en vivo | Lo que necesite cada elemento que metas | Completo (fondo del tema + cada capa con el suyo) y temas dinámicos propios | scenes, scene-live, scene-screens | Muchas capas animadas en una escena 2560 × 1440 a 60 fps gastan GPU (ver el punto 5). |
| **Contador** (MrBeast Pro) | Sí | No | — | Parcial: el diseño tiene sus colores y el tema pone efectos y partículas | contador, mrbeast | — |
| **Comentarios** | Sí | No | — | Parcial: imita un comentario de YouTube; el tema solo pone efectos | comentarios | Es un gráfico fijo o animado, no lee comentarios reales. |

---

## 3. ¿Qué está listo hoy y qué te falta? (en orden de prioridad)

**Listos sin tocar Streamer.bot:** Créditos, Comandos, Pausa, QR, Redes, Suscripción, Contador, Comentarios, Escenas sin elementos en vivo, Meta, Último evento, Top, Hype, Pregunta y Saludo (con «Ciri - Saludos» o detectando el chat). En todos, lo único que falta es **poner la fuente en OBS**.

**Necesitan algo en Streamer.bot:** Shoutout (`!so`), Contador de retos con `!muerte` / `!reto` (con los botones ya funciona), poner la Meta con `!meta` y las pruebas con `!probar`.

### Paso a paso (de lo más importante a lo menos)

1. **Comprobar la conexión** (5 min)
   1. Streamer.bot → **Servers/Clients → WebSocket Server**: activado, puerto **8080**, dirección 127.0.0.1.
   2. Choky Studio → **Ajustes → Streamer.bot** → «Probar conexión» → tiene que decir *conectado*. Deja **Automático**.
2. **Créditos** (10 min, sin Streamer.bot)
   1. Stream → Créditos → ajústalo → **Descargar para OBS** → guárdalo en `creditos/`.
   2. OBS, escena final: **Navegador** → Archivo local → ese .html → 2560 × 1440 → marca **«Actualizar el navegador cuando la escena se active»**.
   3. Quita u oculta la fuente vieja `creditos.html`.
3. **Elegir quién enseña las alertas y los saludos** (lo más delicado)
   - **Opción A (lo más seguro hoy):** el overlay viejo sigue con las alertas y los saludos. Usa Choky Studio para todo lo demás.
   - **Opción B (saludos nuevos):**
     1. Streamer.bot: clic derecho en **«Ciri - Saludos»** → **Disable**.
     2. Choky Studio → Saludo → «De dónde salen» = **Detectarlo aquí con el chat**.
     3. **Descargar para OBS** → Navegador en la escena del directo.
4. **Contador de retos** (5–10 min)
   - **Con tus botones** (ya funciona):
     1. Stream → Contador de retos → nombre **MUERTES** → marca «Siempre visible» → Descargar para OBS.
     2. Navegador en la escena del juego.
   - **Con `!muerte` / `!reto`:**
     1. Actions → Add «Choky - Retos» → Sub-Action **Execute C# Code** → pega `choky_retos.cs` → Compile → Save.
     2. Commands → Add **`!muerte`** y **`!reto`** (Twitch, YouTube y Kick).
     3. En la acción → Triggers → **Command Triggered** → `!muerte` y otro con `!reto`.
5. **Shoutout** (10 min)
   1. Actions → Add «Choky - Shoutout» → Execute C# Code → pega `choky_shoutout.cs` → Compile → Save.
   2. Commands → Add **`!so`** → trigger *Command Triggered*.
   3. Opcional: trigger **Twitch → Raid** en la misma acción.
   4. Choky Studio → Shoutout → Descargar para OBS → Navegador.
6. **Meta, Último evento, Top y Hype** (5 min cada uno, sin Streamer.bot)
   1. Descargar para OBS → Navegador.
   2. Marca «Siempre visible» si los quieres fijos.
   3. Opcional: `choky_meta.cs` + `!meta`, igual que en el punto 5.
7. **Pregunta al chat** (cuando la uses)
   1. Escribe la pregunta → marca «Siempre visible» si quieres que se quede → Descargar para OBS.
   2. Al terminar, recarga la fuente (o manda `poll-reset`) para empezar de cero.
8. **`!probar`** (opcional, para probar alertas): `choky_probar.cs` + comando `!probar`.
9. **Prueba general antes del directo.** En cada fuente, añade `#test` al final de la ruta (Propiedades) para ver un ejemplo. Después quítalo.

---

## 4. Temas en Saludo y Créditos

**Antes de la v4.3.2:**
- **Saludo:** el tema solo ponía sus efectos detrás (brillo y partículas al aterrizar). Con «Colores: los del tema» cambiaban los dos colores de la píldora. El nombre, la insignia, el icono, la entrada y las chispas eran siempre los mismos.
- **Créditos:** solo el fondo («Animado del tema») y los colores de los textos («Los del tema»). Nada de estilo de títulos, partículas, transiciones ni marco.
- «Temas dinámicos» cambiaba el tema, pero con «Los míos» casi no se notaba.

**Desde la v4.3.2** (ver NOTES y CHANGELOG):
- **Saludo:**
  - Con un tema elegido se usa todo el tema: píldora con su degradado y su barrido al aterrizar, borde (neón si el tema lo tiene), decoración, nombre y textos con sus colores, insignia de plataforma, icono, chispas y partículas del tema.
  - La entrada y la salida van según el tema: cae, sube, pop, se desliza o glitch. También se pueden elegir a mano.
  - Suenan los sonidos del tema, ahora **en cada saludo** aunque salgan 3 a la vez.
  - Funciona con «Temas dinámicos».
  - Con «Ninguno» se ve exactamente como siempre.
- **Créditos:**
  - Con un tema elegido: fondo con los colores y el brillo del tema, colores de los textos, estilo de los títulos de sección (línea, píldora, neón o caja), fuente del tema, partículas de fondo del tema y marco del tema alrededor de la mascota o tu foto.
  - Transiciones del tema en las secciones que «aparecen y desaparecen».
  - Funciona con «Temas dinámicos».
  - Con «Ninguno» se ve igual que tu rollo de siempre.

---

## 5. Lo que podría fallar en directo y mi recomendación

**Rendimiento (2560 × 1440 a 60 fps):**
- **Cada fuente de Navegador es un Chromium aparte.** Gasta unos 80–150 MB de RAM y algo de GPU aunque no se vea nada.
- Un elemento **esperando un evento** (alertas, saludo, shoutout) casi no gasta: no dibuja hasta que pasa algo.
- Un elemento **«Siempre visible»** (Meta, Top, Hype, Retos, Pregunta, Redes) se dibuja **60 veces por segundo** a 2560 × 1440. Los efectos de tema con capas (brillo, partículas) son lo más caro.
- El **Saludo** que deja 3 a la vez se queda dibujando aunque no haya nadie: es como un «siempre visible» ligero.
- Los **Créditos** se dibujan todo el rato mientras se ven. Es normal y solo pasa al final.

**Memoria:**
- Los datos en vivo se guardan en el navegador de OBS (localStorage) y se limitan solos (por ejemplo, el Saludo recuerda 3000 nombres como mucho).
- No hay fugas conocidas, pero en directos de más de 6 h con muchas fuentes conviene vigilar la RAM de OBS.

**Reconexión:**
- Si Streamer.bot se cierra o se reinicia, cada .html **reintenta solo** cada 1–5 s, sin límite. Lo que pase mientras está desconectado **se pierde**: Streamer.bot no lo reenvía.
- Cada fuente con Streamer.bot abre **su propia conexión**: 8 fuentes = 8 clientes. Funciona, pero cuantas menos, mejor.

**Riesgos concretos:**
1. **Alertas o saludos duplicados** si el overlay viejo y el nuevo están a la vez (el más probable).
2. Si una fuente tiene marcado **«Apagar la fuente cuando no es visible»** y está en una escena que no se ve, **no cuenta** (Top, Hype, Meta).
3. Si borras la caché del navegador de OBS, los contadores guardados en OBS (Meta, Top, Hype) empiezan de cero. El de retos no, porque también lo guarda Streamer.bot.

**Mi recomendación (cuántas fuentes):**
- **Juntar en UNA Escena (Creador de escenas)** todo lo que está **siempre visible** en la escena del juego: Meta + Top + Hype + Retos + Redes. Es un solo Chromium, una sola conexión y un solo dibujo por fotograma, en vez de 5.
- **Dejar sueltos (1 .html cada uno)** los que salen **por eventos**: Alertas, Saludo y Shoutout. Así no se tapan ni esperan unos a otros, y casi no gastan cuando no hay nada.
- **Créditos:** solo en la escena final.
- **En total, unas 4–6 fuentes de Navegador** en la escena del directo. Más de 8 con «siempre visible» a 1440p ya se nota en la GPU.
- En las fuentes que no necesitan 60 fps (Redes, Top, Meta), puedes poner en OBS **«Usar velocidad de fotogramas personalizada» = 30**.
- **No** marques «Apagar la fuente cuando no es visible» en Top, Hype ni Meta. **Sí** puedes marcarlo en Créditos y en las escenas de Pausa.

---

## 6. Novedades de la v4.4 para OBS

- **Nada se corta.** Todos los .html que descargues desde la v4.4 dejan cada elemento dentro del **margen de seguridad**: el 5 % por defecto, que se cambia en Ajustes → «Calidad, márgenes y video».
  - El Saludo y las alertas ya no entran desde fuera de la pantalla: aparecen desde dentro, con un fundido.
  - El final del Contador (zoom, golpe, ondas, confeti) se queda dentro.
  - **Vuelve a descargar los .html** para tenerlo.
- **WebM VP9 con alfa:** para clips fijos en OBS (Fuente multimedia → marca «Repetir»). Necesita el programa de PC con ffmpeg (Ajustes → «Comprobar ffmpeg»).
  - Para lo que reacciona a Streamer.bot (alertas, saludos, contadores) sigue usando el **.html**.
- **Carteles** (pestaña nueva): también se pueden descargar como .html para OBS. Salen centrados; los mueves y escalas en OBS.
- **Tus temas** (pestaña Temas) viajan dentro del .html, con sus imágenes de partículas, y funcionan con «Temas dinámicos» si los pones en el calendario.
- **Rendimiento:**
  - Un tema propio con muchas partículas PNG (más de 40) o con fondo «bokeh» cuesta algo más en una fuente «Siempre visible». Si notas tirones a 2560 × 1440, baja la cantidad.
  - El desenfoque de movimiento y la nitidez 2× **solo se aplican a los videos exportados**. En OBS no gastan nada.

## 7. Novedades de la v4.5 para OBS
- **Stingers a medida** (pestaña Stingers). Para cada tipo hay ajustes exactos en `GUIA_STINGERS.md`.
  - **Clásico:** Transiciones de escena → **+** → **Stinger** → el .webm → *Tipo de punto de transición: Tiempo (milisegundos)* → el número de `corteNNNms` del nombre del archivo.
  - **Track Matte** (la escena nueva aparece dentro de la forma): el .webm `…_TrackMatte_…` → marca «Usar una máscara de pista» → «Mismo archivo (lado a lado)».
  - Los stingers son videos: no necesitan Streamer.bot.
- **Arreglos que se notan en OBS.** Hay que **volver a descargar los .html** para tenerlos.
  - A 1440p y 4K, los elementos con brillo (Saludo, alertas, Stream…) ya no salen más pequeños ni movidos respecto a 1080p.
  - Los Rótulos con tema funden su decoración al salir.
  - La mascota de las alertas se funde al salir.
  - El sonido de entrada de los Créditos coincide con el primer texto.
- **Copia de tu OBS:** Ajustes → «Copia de seguridad completa» guarda tus colecciones de escenas y perfiles (sin la clave de emisión). Para reinstalar Windows: `restaurar/RESTAURAR_TODO.md`.

## 8. Novedades de la v4.6 para OBS
- **Fondo túnel** (Intros y escenas → «Fondo túnel»): «Descargar para OBS (.html)» con **«Siempre visible»** marcado → Fuente de navegador a pantalla completa. Se repite sin fin y sin saltos. No necesita Streamer.bot.
  - Como video (Fuente multimedia en bucle): exporta en **WebM** (el más ligero) y marca «Repetir».
- **Relleno para vertical:** exporta en WebM o ProRes con transparencia y pon la fuente **encima** de tu clip vertical (el hueco del medio es transparente).
- **Cualquier elemento con el túnel detrás:** Exportar → Fondo → «Túnel animado». También sale así en su .html de OBS.

## 9. Novedades de la v4.7 para OBS
- **Tu perrita en los .html:**
  - **Qué cambia:** Alertas, Saludo, Escenas, Intros y todo lo que usa la mascota llevan dentro la foto de tu perrita, por partes. Respira y saluda con la pata.
  - **Qué tienes que hacer:** volver a exportar cada .html y, en OBS, pulsar «Actualizar la caché de la página actual».
  - **Tamaño:** cada .html pesa ~1 MB más (≈1,9 MB). En OBS no se nota.
- **Directo largo:** se simularon 6 horas de directo con el Streamer.bot de prueba: un mensaje cada 6 s, un evento cada minuto y saludos.
  - **Memoria estable:** Alertas 1,8 → 1,9 MB; Saludo 2,0 → 2,2 MB; Escena 2,4 → 3,7 MB.
  - **Nodos:** ni uno de más.
  - **CPU:** baja, del 2 al 3 % de un núcleo. La escena con todo, con el reloj acelerado ×120, llega al 33 %.
  - **Conclusión:** no hace falta refrescar las fuentes a mitad del directo.
- **Acciones de Streamer.bot:** todas compilan. Si pegaste `choky_alerta_propia.cs` antes y te daba error al compilar, vuelve a pegarla.

## 10. Novedades de la v4.8 para OBS
| Elemento | En OBS | Necesita | Probado |
|---|---|---|---|
| Mascota reactiva | Fuente de navegador 1920×1080. Siempre visible | obs-websocket de OBS (Herramientas → Ajustes del servidor WebSocket, puerto 4455). Sin él, se queda en reposo | OBS falso con contraseña: elige el micro, reacciona, sin OBS se queda en reposo y se reconecta sola |
| Lluvia de emotes | A pantalla completa, encima de todo. Siempre visible | Streamer.bot (chat y eventos). `!lluvia` con `choky_lluvia.cs` | Emotes falsos de Twitch y Kick, emoji, imagen rota → estrella, 600 a la vez |
| Lista de eventos | Una esquina. Siempre visible | Streamer.bot | Orden, recarga de la fuente, día nuevo a las 6:00 |
| Jarra de apoyos | Una esquina. Siempre visible | Streamer.bot | Monedas por bits, subs y Kicks |
| Temporizador subathon | Una esquina. Siempre visible | Streamer.bot. `!subathon` con `choky_subathon.cs` | Suma tiempo, pausa, sigue, +10, se guarda al recargar |

## 11. Novedades de la v4.9 para OBS
- **Texto 3D y Logo 3D:**
  - Su `.html` lleva three.js dentro (~2,5 MB en total) y funciona sin internet.
  - En OBS, usa la fuente de navegador a 1920×1080 y deja activada la aceleración por hardware del navegador (OBS → Ajustes → Avanzado).
- **Opción «3D»** (Diseño, Suscripción, Alertas): sale igual en OBS, en perspectiva real con WebGL. Si el PC no tuviera WebGL, se ve plano, sin errores.
- **Fondo con parallax:** fuente de navegador con «Siempre visible» o como fondo de una Escena. Es ligero.
- **Los efectos de la pestaña Efectos y el pack de transiciones** son para Premiere, pero los clips con alfa también sirven en OBS como fuente multimedia o stinger.

## 12. Estado desde v4.10

| Función | Uso en OBS | Pendiente de comprobar |
|---|---|---|
| Chat en pantalla | HTML de Stream o capa de Escenas. Recibe mensajes de Twitch, YouTube y Kick por Streamer.bot. Después del tag permite elegir deslizamiento, subida, zoom, fundido o mensajes sin animación. | Conexión, emotes y animaciones con Streamer.bot y OBS reales. |
| Pared de emojis | HTML de Stream o capa de Escenas. Los emojis Unicode configurados saltan y se iluminan cuando aparecen en el chat. Disponible después del tag. | Mensajes de las plataformas conectadas con Streamer.bot real. |
| Estilos para Social Stream Ninja | En Stream se previsualizan chat, reacciones y destacado. Copia el CSS a la fuente de navegador o usa el enlace generado. Disponible después del tag. | Selectores y enlace con la versión de SSN instalada. |
| Sonando ahora | HTML de Stream o capa de Escenas. Usa el evento `musica` que envía Streamer.bot con canción, artista, portada y progreso. Hay modo demo en OBS. Disponible después del tag. | Reproductor real y sus cambios de reproducción en OBS. |
| Mascota, Lluvia de emotes y Escenas | El tag añadió oscurecimiento en reposo, más estilos de lluvia y marcos transparentes, transformaciones, grupos y controles de previsualización en Escenas. | Micrófono, eventos y composición con transparencia en OBS real. |
| Enlaces en vivo | La app de escritorio permite republicar al guardar. El `index.html` de la publicación también se puede cargar como archivo local. | Validar arranque, actualización, contadores y recuperación en Windows con OBS real. |
| Modo ligero | El pre-render a WebM con alfa sigue oculto y forzado a apagado. En Chromium por software, tres de cuatro casos medidos empeoraron. | Medir con GPU real en OBS antes de habilitarlo. |

La edición de escritorio usa Neutralino. Windows tiene distribución portable y hay recetas para Arch y Fedora. El HTML compilado de la aplicación se genera en `dist/` y se excluye de Git. Los HTML para OBS se exportan desde la aplicación. Para generar el ZIP de Windows para compartir en otra carpeta, usa `npm run share -- --out <carpeta>`. [packaging/README.md](packaging/README.md)

