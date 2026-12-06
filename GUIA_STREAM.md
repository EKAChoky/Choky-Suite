# Guía del directo: Alertas, Stream y Streamer.bot (Choky Studio v4.10 y cambios posteriores)

> **Novedades de la 4.3 para el directo**
> - Pestaña Stream: Créditos (tu rollo de siempre, con tus datos), Saludo, Contador de retos (`!muerte`), Top del directo y Barra de hype.
> - Alertas con diseño propio por evento.
> - Los .html entienden tus acciones «Ciri - …» sin contar nada dos veces.
> - Cada exportación abre «Guardar como».
>
> Qué hacer con cada acción de tu Streamer.bot, y cómo evitar alertas dobles: **`STREAMERBOT_INVENTARIO.md`**.

Guía paso a paso para usar en directo las alertas y los elementos de la pestaña Stream: Shoutout, Pregunta al chat, Meta y Último evento.
La guía técnica original de Streamer.bot está en la carpeta `streamerbot` que va junto al programa: `LEEME_Streamerbot.md` y los archivos `.cs`.

---

## 1. ¿Necesito Choky Studio abierto durante el directo?

**No.** En directo solo necesitas:

- **OBS**, con los archivos `.html` que exportaste.
- **Streamer.bot**, abierto, con Twitch / YouTube / Kick conectados y su WebSocket Server encendido.

Cada `.html` lleva los gráficos, sonidos y la configuración de conexión. La fuente se conecta directamente a Streamer.bot. De forma predeterminada, el HTML se guarda con la contraseña vacía.

Para un archivo HTML descargado, vuelve a exportar al cambiar el diseño o los ajustes de conexión y pulsa **«Actualizar la caché de la página actual»** en OBS. La sección 11 explica la opción de enlaces en vivo de escritorio.

---

## 2. Qué archivos exportar, dónde guardarlos y cómo ponerlos en OBS

### 2.1 Elige la carpeta (una sola vez)

1. Crea una carpeta para guardar los HTML de OBS, por ejemplo `Overlays/`.
2. Desde la v4.3, **la edición de escritorio puede abrir «Guardar como» al exportar**. Elige `Overlays/` la primera vez; las siguientes ya te la propone, porque se acuerda de la última carpeta de cada tipo de archivo.
   Si prefieres que todo vaya directo a una carpeta sin preguntar: **Ajustes** → desmarca «Preguntar dónde guardar cada archivo» → **Cambiar carpeta…**.
3. **Excepción: los Créditos.** Guarda su `.html` en `creditos/`, junto a `creditos-data.js`.
4. **No muevas ni renombres** los archivos después de ponerlos en OBS. Al volver a exportar, confirma que OBS apunta al archivo vigente.

### 2.2 Qué exportar

| Para qué | Dónde se exporta en Choky Studio | Archivo que sale |
|---|---|---|
| Alertas (horizontal) | Alertas → **Descargar alertas para OBS (.html)** | `Alertas_OBS.html` |
| Alertas (vertical) | Alertas → elige el lienzo vertical → **Descargar alertas verticales (.html)** | `Alertas_OBS_vertical_1080x1920.html` (o 1440x2560) |
| Shoutout | Stream → tipo **Shoutout** → **Descargar para OBS** | `Shoutout_OBS.html` |
| Meta | Stream → **Meta** → marca **Siempre visible** → Descargar para OBS | `Meta_OBS.html` |
| Último evento | Stream → **Último evento** → marca **Siempre visible** → Descargar para OBS | `UltimoEvento_OBS.html` |
| Pregunta al chat | Stream → **Pregunta al chat** → Descargar para OBS | `…_OBS.html` (con el nombre de la pregunta) |
| Una escena entera | Escenas → **Descargar la escena para OBS (.html)** | `Escena_<nombre>_OBS.html` |
| **Créditos** (v4.3) | Stream → **Créditos** → Descargar para OBS → guárdalo en `creditos/` | `Creditos_OBS.html` |
| **Saludo** (v4.3) | Stream → **Saludo** → Descargar para OBS | `Saludo_OBS.html` |
| **Contador de retos** (v4.3) | Stream → **Contador de retos** → marca **Siempre visible** → Descargar para OBS | `Contador_MUERTES_OBS.html` |
| **Top del directo** (v4.3) | Stream → **Top del directo** → **Siempre visible** → Descargar para OBS | `TopDelDirecto_OBS.html` |
| **Barra de hype** (v4.3) | Stream → **Barra de hype** → **Siempre visible** → Descargar para OBS | `BarraDeHype_OBS.html` |

Ajustes importantes antes de exportar los de la pestaña Stream (sección **Exportar**):

- **Shoutout:** pon **«Repetir cada (min)» = 0**. Así solo sale con `!so` o con un raid. Con 10 (el valor de serie) saldría también cada 10 minutos con el nombre de ejemplo.
- **Meta y Último evento:** marca **«Siempre visible»** para que se queden fijos en pantalla. Si no lo marcas, salen cada X minutos.
- **Pregunta al chat** (y Comandos, Pausa): «Repetir cada (min)» = cada cuánto sale. «Primera vez a los (min)» = cuándo sale la primera. «Salir al hacer visible la fuente» = sale también cuando activas la fuente o la escena en OBS.

### 2.3 Añadir cada archivo en OBS

Haz esto con cada archivo, en la escena donde lo quieras:

1. En **Fuentes**, pulsa **+** → **Navegador** → ponle nombre (por ejemplo «Alertas Choky») → **Aceptar**.
2. Marca **Archivo local** → **Examinar** → elige el `.html` de `Overlays/`.
3. **Ancho y Alto** = el tamaño de tu lienzo de OBS:
   - Lienzo horizontal: **2560 × 1440**.
   - Lienzo vertical: **1080 × 1920** (o **1440 × 2560** si exportaste ese).
   - Para una escena de la pestaña Escenas: el tamaño de esa escena (aparece en el panel Exportar). En su versión vertical, ese tamaño vertical y `#vertical` (mira 5.2).
4. Opcional, para que vaya más suave: marca **«Usar velocidad de fotogramas personalizada»** y pon **60**.
5. Marca **«Controlar audio mediante OBS»**. Así el sonido de las alertas aparece en el **Mezclador de audio** y puedes subirlo o bajarlo.
6. **Desmarca** «Apagar la fuente cuando no sea visible» y «Actualizar el navegador cuando la escena se active».
   **Excepción, los Créditos:** ahí **marca** «Actualizar el navegador cuando la escena se active», para que lean los datos nuevos y empiecen desde el principio cada vez.
7. **Aceptar.** La fuente ocupa todo el lienzo y es transparente: no la muevas ni la estires. La posición de cada cosa se elige en Choky Studio.

Consejo: pon las Alertas y el Shoutout en una **escena aparte** (por ejemplo «Overlays») y añádela como **fuente de escena** en todas tus escenas. Así una sola copia está siempre conectada y no se repiten las alertas.

---

## 3. Qué configurar en Streamer.bot

### 3.1 WebSocket Server (obligatorio, una sola vez)

1. Abre Streamer.bot (versión **1.0 o superior**: lo ves en el menú *About*).
2. Pestaña **Platforms**: conecta **Twitch**, **YouTube** y **Kick** (las que uses).
3. Pestaña **Servers/Clients** → **WebSocket Server**:
   - *Address* `127.0.0.1` · *Port* `8080` · *Endpoint* `/`
   - Marca **Auto Start** y **Enabled** → pulsa **Start Server** (tiene que poner *Listening*).
   - *Authentication* (contraseña): es opcional. Si la activas, configúrala en Choky Studio → Ajustes → Streamer.bot. En la ventana de guardado del HTML de escritorio puedes usar «Copiar enlace con contraseñas» para la URL de OBS o activar «Incluir contraseñas dentro del .html» para futuras exportaciones privadas. Al incrustarlas, quedan sin cifrar en el archivo.
4. Comprueba la conexión: Choky Studio → **Ajustes** → **Streamer.bot** → **Probar conexión**.
   Tiene que salir algo como «Conectado a Streamer.bot 1.0.x … Escuchando: Twitch (8), YouTube (6), Kick (6)».

Con solo esto ya funcionan las **alertas**, la **Meta** (contando sola), el **Último evento** y el **Shoutout al recibir un raid**.

### 3.2 Acciones para pegar (opcionales)

Los archivos están en la carpeta `streamerbot` (junto al programa, por ejemplo `releases\v4.3.2\streamerbot\`). Para crear cada una:

1. Streamer.bot → pestaña **Actions** → en la lista de la izquierda, **clic derecho → Add** → ponle nombre (por ejemplo `Choky · Shoutout`) → **OK**.
2. Con la acción elegida, en **Sub-Actions** (derecha): **clic derecho → Add → Core → C# → Execute C# Code**.
3. En el editor que se abre: **borra todo**, **pega** el contenido del archivo `.cs` correspondiente y pulsa **Compile**. Abajo tiene que poner *Compiled successfully*. Después pulsa **Save and Compile** / **OK**.
4. Crea el comando: pestaña **Commands** → **clic derecho → Add** → en *Command* escribe `!so` (o el que toque) → **OK**. Los permisos están en el apartado 3.3.
5. Vuelve a **Actions** → tu acción → panel **Triggers** → **clic derecho → Add → Core → Commands → Command Triggered** → elige el comando.

| Archivo | Comando sugerido | Para qué sirve | ¿Imprescindible? |
|---|---|---|---|
| `choky_shoutout.cs` | `!so NOMBRE` (también `!so kick NOMBRE` / `!so yt NOMBRE`) | Saca la tarjeta de **Shoutout** con la foto. La plataforma es la del chat donde lo escribes | **Sí, para el Shoutout con comando.** El de raid funciona sin ella |
| `choky_meta.cs` | `!meta 135` o `!meta 135 200` | Pone el número actual (y el objetivo) de la **Meta** | No. La Meta cuenta sola; esto es para corregirla |
| `choky_probar.cs` | `!probar sub` (también `!probar raid kick`…) | Saca una **alerta de prueba** | No (es para probar) |
| `choky_alerta_propia.cs` | p. ej. `!falsofollow` | Manda un **evento falso** (follow por defecto, con tu nombre) | No (es la mejor forma de probar Meta y Último evento) |
| `choky_esquina.cs` | `!esquina derecha` | Cambia la esquina de las alertas | No |
| `choky_retos.cs` | `!muerte`, `!reto` | **Contador de retos** (+1, -1, un número o reset) | Solo si usas el Contador de retos |
| `choky_saltar.cs` | Stream Deck / atajo | Corta la alerta que está saliendo | No |

### 3.3 Permisos: solo tú y tus moderadores

Los comandos `!probar`, `!falsofollow`, `!meta`, `!so`, `!muerte`, `!reto` y `!esquina` solo pueden usarlos **tú (broadcaster) y tus moderadores**. Hay dos capas de protección:

1. **Dentro de las propias acciones (ya hecho).** Los archivos `choky_probar.cs`, `choky_alerta_propia.cs`, `choky_meta.cs`, `choky_shoutout.cs`, `choky_retos.cs` y `choky_esquina.cs` comprueban quién escribió el comando, en Twitch, Kick y YouTube.
   - Si es un espectador normal, **no hacen nada**. En el registro de Streamer.bot (pestaña *Log*) aparece «Choky Studio: NOMBRE no tiene permiso…».
   - Si la acción no viene de un comando del chat (Stream Deck, un atajo de teclado u otra acción, por ejemplo una donación que usa `choky_alerta_propia.cs`), funciona siempre.
   - **Si ya pegaste estas acciones antes, vuelve a pegarlas** con los archivos nuevos de la carpeta `streamerbot` de la v4.3.2. Abre la acción → doble clic en la sub-acción *Execute C# Code* → borra todo → pega → **Compile** → **Save and Compile**.
2. **En Streamer.bot, opcional y recomendado.** Pestaña **Commands** → doble clic en el comando (`!probar`, `!falsofollow`, `!meta`, `!so`, `!muerte`, `!reto`, `!esquina`) → busca la parte de **permisos**. Según la versión de Streamer.bot se llama *Permissions*, *Permitted Users* / *Permitted Groups* o parecido.
   - Si tu versión deja elegir roles, deja solo **Broadcaster** y **Moderators**.
   - Si funciona con grupos, crea un grupo en *Settings → Groups* con tus moderadores y elígelo.
   - Así Streamer.bot ni siquiera lanza la acción para los demás. Aunque no encuentres esa opción, la protección del punto 1 ya funciona.

Para comprobarlo, pide a un amigo sin moderador que escriba `!probar follow` (no debe salir nada) y escríbelo tú (debe salir la alerta).

Notas:

- El **`/shoutout` nativo de Twitch NO saca la tarjeta**. Solo la sacan tu comando `!so` (acción) o un raid (si en el Shoutout está marcado «salir también al recibir un raid»).
- `choky_shoutout.cs` detecta solo la plataforma del chat donde escribes `!so`. Para otra plataforma: `!so kick NOMBRE`, `!so yt NOMBRE` o `!so tw NOMBRE`.
- La foto sale siempre en Twitch, en Kick si su web responde, y en YouTube solo si el evento la trae. Sin foto, la tarjeta pone las iniciales.
- También vale con el disparador **Raid**: saca la tarjeta de quien te hace el raid. En ese caso desmarca en el Shoutout «salir también al recibir un raid», para que no salga dos veces.

---

## 4. Qué hace cada cosa en directo

| Elemento | ¿Reacciona a eventos reales? | Qué hace |
|---|---|---|
| **Alertas** | **Sí** | Saca una alerta por cada evento real, **en cola** (nunca se pisan). Twitch: Follow, Sub, Resub, Sub regalada, Lluvia de subs, Bits, Raid. YouTube: suscriptor nuevo (sale como «follow»), Super Chat, Super Sticker, Miembro, Membresías regaladas. Kick: Follow, Sub, Resub, Sub regalada, Lluvia de subs, Kicks, Propina. Una lluvia de subs regalados sale como **una sola** alerta. |
| **Meta** | **Sí** (con «Siempre visible») | Empieza en el número «Actual» y **suma sola** lo que elegiste en «En OBS, contar sola»: follows, subs/miembros o los dos. Con «No» solo enseña tu número. `!meta` la pone al número exacto. **La cuenta se guarda** en OBS aunque cierres OBS. El próximo directo sigue por donde iba: corrígela con `!meta`, porque volver a exportar con otro «Actual» no la reinicia. |
| **Último evento** | **Sí** | Muestra el último follow, la última sub (incluye regalos y miembros) y el último raid. Se recuerda aunque recargues la fuente. Hasta el primer evento muestra el «texto si aún no hay ninguno». |
| **Shoutout** | **Sí** | Sale con `!so NOMBRE` (acción) y, si está marcado, **al recibir un raid** (con el nombre del que te raidea). |
| **Pregunta al chat** | **No: solo se ve** | Enseña la pregunta y las opciones (A, B, C, D) cada X minutos o al activar la fuente. **No cuenta votos**: el chat contesta y tú lo lees. |
| Comandos, Pausa / Hidratación | No: solo se ven | Salen cada X minutos o al activar la fuente. |
| **Escenas** (pestaña nueva) | **Sí**: alertas, shoutout, Meta y Último evento | Una escena entera en un solo `.html`. La **Meta** y el **Último evento** dentro de una escena usan los datos en vivo igual que los `.html` de Stream (suman solos, se recuerdan al recargar y responden a `!meta`). Los bucles y «cada X minutos» también funcionan. |

---

## 5. Probar todo antes del directo (sin followers reales)

### 5.1 Lista rápida

1. ☐ Streamer.bot abierto, **WebSocket Server: Listening**, plataformas conectadas.
2. ☐ Choky Studio → Ajustes → Streamer.bot → **Probar conexión** → «Conectado…».
3. ☐ En OBS, cada fuente con su archivo de `Overlays/`, el tamaño del lienzo y «Controlar audio mediante OBS».
4. ☐ **Alertas:** escribe `!probar follow`, `!probar sub kick` y `!probar raid` en tu chat (acción `choky_probar.cs`), o usa los «hashes» de abajo. Tienen que salir una detrás de otra, con sonido en el mezclador.
5. ☐ **Shoutout:** escribe `!so` y el nombre de un amigo en el chat → sale la tarjeta con su foto.
6. ☐ **Meta:** `!meta 10 20` → la barra se pone en 10 / 20. Luego `!falsofollow` (acción `choky_alerta_propia.cs`) → la Meta sube a 11, el **Último evento** pone tu nombre y sale también una alerta de follow. Al terminar, vuelve a poner el número real con `!meta`.
7. ☐ **Pregunta al chat:** activa y desactiva la fuente (el ojo de OBS) → tiene que salir.
8. ☐ **Desconexión:** cierra Streamer.bot unos segundos, ábrelo otra vez y repite el paso 4 → tiene que seguir funcionando sin tocar OBS.

### 5.2 Pruebas con «hashes» (sin Streamer.bot)

Un hash es algo que se añade al final de la ruta del archivo. En OBS: propiedades de la fuente → **desmarca «Archivo local»** → en **URL** pon la ruta con `file:///`, barras normales y el hash al final.

Ejemplo:

```
file:///D:/ChokyStream/Overlays/Alertas_OBS.html#test-follow
```

- **Alertas:**
  - `#test-follow`, `#test-sub`, `#test-raid`, `#test-bits`, `#test-superchat`, `#test-giftbomb`… Para varias, únelas con `&`: `#test-follow&test-raid`.
  - Con plataforma: `#test-sub-kick`, `#test-sub-yt`.
  - Posición: `#left`, `#right`, `#center`. Vertical: `#vertical`.
  - Diagnóstico: `#debug` muestra arriba a la izquierda si está conectado a Streamer.bot y qué eventos llegan.
- **Stream** (Shoutout, Pregunta…): `#test` lo saca al momento (el Shoutout con el nombre de ejemplo). `#next` saca el siguiente.
- **Escenas:** `#test` saca todo a la vez (lo de «cada X minutos», «al mostrar la escena» y una alerta y un shoutout de ejemplo). `#vertical` usa la versión vertical.
- **Fiestas:** `#date-2026-12-25` simula una fecha (temas dinámicos).

**Después de probar, quita el hash** (o vuelve a marcar «Archivo local»), para que no salga la prueba cada vez que OBS cargue la fuente.

Sobre el botón **Test** de los disparadores de Streamer.bot: dispara **acciones** de Streamer.bot. No es seguro que mande el evento al WebSocket como uno real. Para probar Choky Studio usa `!probar` y `!falsofollow`, que van seguro.

---

## 6. ¿Qué pasa si Streamer.bot se cierra o se reinicia en pleno directo?

- **OBS no se rompe** y no tienes que tocar nada. Cada `.html` intenta reconectarse **solo, cada 1–5 segundos, sin límite**. En cuanto Streamer.bot vuelve (con el WebSocket en Auto Start), todo sigue funcionando.
- Los eventos que pasen **mientras Streamer.bot está cerrado se pierden**: Streamer.bot no los guarda para después. Esos follows o subs no tendrán alerta ni sumarán a la Meta. Puedes corregir la Meta con `!meta` y sacar alertas a mano con `!probar` o la alerta propia.
- Lo que se está viendo **sigue en pantalla**: la Meta y el Último evento mantienen sus valores (se guardan en OBS). Una alerta que estaba saliendo termina normal.
- Si **recargas una fuente en OBS**, las alertas que estaban esperando en la cola se pierden, pero la Meta y el Último evento conservan sus datos.
- Para saber si está conectado: abre la fuente de alertas con `#debug` (mira 5.2). Pone «conectado», «conectando…» o «sin conexión (reintentando)».


---

## 7. Novedades de la v4.3 en el directo (resumen)

- **Créditos:** el mismo rollo que `creditos/creditos.html`, pero personalizable: textos, secciones y su orden, colores, fuentes, velocidad, fondo y vertical. Usa los datos de «Créditos - Registrar» (no cambies nada en Streamer.bot). Va en la escena final; mira 2.2 y 2.3.
- **Saludo:** el primer «hola» de cada persona. Puede usar tu «Ciri - Saludos» o detectarlo solo con el chat. **Tu overlay viejo también enseña saludos**: usa solo uno (`STREAMERBOT_INVENTARIO.md`, 4.2).
- **Contador de retos:** `!muerte`, `!muerte -1`, `!muerte 7`, `!muerte reset` y `!reto`, solo tú y tus mods (acción `choky_retos.cs`). También tus botones «Ciri - Contador». Se guarda para el próximo directo.
- **Top del directo** y **Barra de hype:** funcionan solos con el chat y los eventos. El Top se reinicia cada día a las 6:00.
- **Alertas con diseño propio:** Alertas → «Diseño propio por evento». Tu imagen, GIF o video, movimiento, texto, colores y sonido. Con «Importar mis alertas» subes muchos archivos de una vez.
- **Sin duplicados con «Ciri - Alertas»:** Ajustes → Streamer.bot → «De dónde salen las alertas…» = **Automático**. Si un follow llega por Streamer.bot y por tu acción, cuenta una vez. Vuelve a descargar los .html de OBS después de cambiarlo.
- **Shoutout:** `!so NOMBRE` usa la plataforma del chat donde lo escribes; también `!so kick NOMBRE` o `!so yt NOMBRE`. Se puede lanzar con el disparador de Raid. **Vuelve a pegar** `choky_shoutout.cs`.
- **Último evento:** ahora también el último apoyo (bits, Super Chat, Kicks) y las cantidades.
- **Si Streamer.bot está cerrado:** Meta, Último evento, Contador de retos y Top enseñan lo último que tenían guardado. Cuando Streamer.bot vuelve, se reconectan solos.

---

## 8. Novedades de la v4.3.2: temas en Saludo y Créditos, y Créditos «de película»

**Antes de nada:** mira `ESTADO_OBS.md`, junto al programa. Tiene la tabla de todos los elementos (qué necesita cada uno de Streamer.bot y de OBS), el orden recomendado para configurarlos y cuántas fuentes de Navegador usar.

### 8.1 Saludo con tema

1. Ve a **Stream → Saludo** y elige un tema en el panel **Tema** (Vice City, Navidad, Arcade…). Con **«Ninguno»** se ve como siempre.
2. Con un tema, lo cambia todo:
   - los colores de la píldora (con su barrido al aterrizar), el borde y la decoración;
   - el nombre, la insignia de plataforma, el icono, las chispas y las partículas;
   - los sonidos;
   - y cómo entra y sale (opción **«Entrada y salida»**: cae, sube, rebote, se desliza o glitch).
3. Si quieres tus colores aunque haya tema, en **Colores** pon **«Siempre los míos»**.
4. **Temas dinámicos:** en Exportar → OBS, marca **«Temas dinámicos»** antes de descargar. En las fechas del calendario (Navidad, Halloween…) se pone el tema de la fiesta. El resto del año, el tuyo.
5. Siguen saliendo hasta 3 a la vez, y ahora **suena cada uno**.

### 8.2 Créditos con tema

Elige un tema en **Stream → Créditos → Tema**. Cambian:
- el fondo y sus luces;
- el color de los textos;
- el estilo de los títulos de sección. Por defecto, el del tema; también puedes elegir **línea**, **píldora**, **neón** o **caja**;
- la fuente de los títulos («Con tema, usar su fuente»);
- las **partículas del tema** que flotan detrás (de 0 a 200 %);
- el **marco** alrededor de tu mascota o tu foto («Marco de la imagen»).

Con **«Ninguno»** es tu rollo de siempre. También vale con **Temas dinámicos**.

### 8.3 Créditos: cada sección rueda o aparece

En la tabla **«Secciones»** hay una fila por sección: Título, Leyenda, Raids, Subs, Regalos, Apoyos, Nuevos, Canjes, **Más activo del chat**, Chat y Cierre.
- **↑ ↓** cambian el orden. Desmarca **Sí** para quitar una sección.
- **Modo «Rodar»:** sube de abajo arriba, como siempre. En «px/s» pones su velocidad (0 = la normal, unos 81 px/s en 1080p). Las secciones seguidas que ruedan forman un solo rollo.
- **Modo «Aparecer y desaparecer»** (estilo película): la sección aparece en el centro, arriba o abajo, se queda unos segundos y se va.
  - **Transición:** la del tema, fundido, fundido + zoom, sube, desenfoque o letra a letra.
  - **Entrada / Quieto / Salida:** los segundos de cada parte.
  - **Nombres por página:** si la lista es larga, sale en varias páginas, una detrás de otra.
- **Se pueden mezclar.** Ejemplo: el título aparece y se va → los subs ruedan → «Más activo del chat» aparece → todo el chat rueda → el cierre aparece y se queda.
- **Tamaño %** de cada fila agranda o achica solo esa sección.

**Opciones generales** (apartado «Ritmo y texto»):
- velocidad general (también acorta los tiempos de «Aparecer»);
- espacio entre secciones;
- tamaño del título, de los títulos de sección y de los nombres;
- espacio entre letras y altura de línea;
- **columnas de nombres** (1, 2 o 3);
- **alineación** (centrado, izquierda o derecha);
- cuánto dura el **desvanecido final**.

Lo que no cabe se hace más pequeño: **nunca se corta**. Pruébalo en la vista previa con **«ver mis datos reales»**, en horizontal y en vertical (Diseño → Formato).

**En OBS no cambia nada:** guarda el .html en `creditos/`, junto a `creditos-data.js`, y marca «Actualizar el navegador cuando la escena se active». Si ya tenías Créditos de la v4.3, sus ajustes se convierten solos. **Vuelve a descargar el .html** para tener lo nuevo.

## 9. Novedades de la v4.7 en el directo
- **La mascota es tu perrita:**
  - En el Saludo sale en el círculo de cada persona y saluda con la pata; también en las Alertas y en las Escenas.
  - Para usar otra: Ajustes → Mi perfil → Mascota. Ahí sigue «Mascota dibujada».
- **Hay que volver a exportar** los .html de Alertas, Saludo y Escenas para que la lleven. En OBS: «Actualizar la caché de la página actual».
- **Directos largos:** probado con 6 horas simuladas. La memoria no crece y no hace falta refrescar nada a mitad del directo.
- **Si Streamer.bot se reinicia:** los .html se reconectan solos, igual que antes.
- **`choky_alerta_propia.cs`:** si la pegaste antes de la v4.7 y no compilaba, pégala otra vez.

## 10. Novedades de la v4.8 en el directo
- **Mascota reactiva:** tu perrita reacciona a tu voz.
  - Activa el servidor WebSocket de OBS (Herramientas → Ajustes del servidor WebSocket, puerto 4455) y pon la contraseña en Ajustes → OBS (WebSocket).
  - Detalles en **GUIA_MASCOTA_REACTIVA.md**.
- **Lluvia de emotes:**
  - Ponla a pantalla completa encima de todo.
  - Para el comando, crea `!lluvia` en Streamer.bot con `choky_lluvia.cs`: solo tú y tus moderadores.
  - Los emotes de Twitch y Kick caen con su imagen. Si alguno no carga, cae una estrella del tema.
- **Lista de eventos:** los últimos follows, subs, regalos, bits, Kicks, Super Chats y raids. Empieza de cero cada día a las 6:00.
- **Jarra de apoyos y Temporizador subathon:** para el subathon, crea `!subathon` con `choky_subathon.cs`. Por ejemplo `!subathon +10`, `!subathon pausa`, `!subathon sigue`.
- **No hace falta marcar «Siempre visible»** en estos cinco: ya sale así.

## 11. Directo desde v4.10

- **Escenas y Mascota reactiva.** En el tag v4.10 puedes crear marcos transparentes de chat o webcam desde las guías y ajustar capas con grupos y transformaciones libres. En Mascota reactiva, «Oscurecer cuando estoy callado» regula cómo cambia la imagen en reposo. Lluvia de emotes ofrece estilos separados para el chat, `!lluvia` y los eventos.
- **Chat en pantalla.** Elige el tipo en Stream o añádelo como capa de Escenas. Usa «Simular chat» para revisar la vista previa. En OBS, el HTML recibe mensajes de las plataformas conectadas a Streamer.bot. Con los cambios posteriores al tag puedes elegir cómo entra cada mensaje: sin animación, deslizar, subir, zoom o fundido.
- **Pared de emojis.** En Stream o Escenas, elige columnas, tamaño y los emojis Unicode que deberían reaccionar a los mensajes. Exporta el HTML y úsalo como fuente de navegador. En una escena puedes combinarla con el Chat en pantalla.
- **Predicción.** En Stream, configura la pregunta, de dos a cuatro opciones y el plazo. Pulsa «Conectar chat» y luego «Abrir». El chat vota con `!1` a `!4` según las opciones disponibles. Cierra la votación o espera a que venza el plazo y elige la ganadora. «Reiniciar» borra la ronda. Para mostrarla en OBS, carga el HTML de Predicción o de una escena que la incluya y pulsa «Conectar OBS».
- **Mensaje destacado.** En Stream, pulsa «Conectar chat» y usa «Destacar» junto al mensaje que quieras mostrar. «Quitar» lo retira antes de que termine su duración. Para mostrarlo en OBS, carga el HTML de Mensaje destacado o de una escena que lo incluya y pulsa «Conectar OBS».
- **Estilos para Social Stream Ninja.** Abre el panel en Stream para ajustar tipografía, colores, burbujas y animación en una vista previa de chat, reacciones y destacado. Copia el CSS a la fuente de navegador de OBS o pega la URL base de SSN en el editor y copia el enlace generado. Prueba el estilo con tu versión de SSN. La URL base solo se usa durante la sesión.
- **Sonando ahora.** Elige el tipo en Stream o añádelo en Escenas. Para ver un ejemplo en OBS, activa «Modo demo en OBS» antes de exportar. Para el directo, desactiva la demo y configura tu reproductor para que Streamer.bot envíe el evento `musica`. Repite el estado periódicamente para las fuentes que se abran después. [Ejemplo de acción en Streamer.bot](streamerbot/LEEME_Streamerbot.md#sonando-ahora-14)
- **Enlaces en vivo.** En Escenas, usa «Publicar como enlace en vivo». En las pestañas que lo ofrecen, usa «Enlace en vivo para OBS». En OBS, pega el enlace que copia «Mis enlaces de OBS» para recibir actualizaciones al guardar. También puedes usar el `index.html` de esa publicación como archivo local. La opción depende de la app de escritorio. El modo ligero con pre-render WebM permanece oculto.
- **Distribuciones.** Para Windows, extrae el ZIP portable y abre `BotonesSuscripcion.exe`. Arch y Fedora tienen recetas de compilación con Neutralino. Si trabajas desde el código, `node build.mjs` genera el HTML de la aplicación en `dist/`, fuera de Git. Para generar la edición de Windows para compartir, usa `npm run share -- --out <carpeta>`. El ZIP sale en `dist/compartir/` por defecto. [Guía de empaquetado](packaging/README.md)

Las comprobaciones con OBS en Windows, Streamer.bot, SSN y un reproductor real están pendientes. [QA_v4.10.md](QA_v4.10.md)

