# Streamer.bot: qué tienes y cómo se conecta con Choky Studio 4.3

Este documento es del 2 de diciembre de 2026 y vale para Streamer.bot 1.0.7.
Lo hice **leyendo** tu configuración (`D:\ChokyStream\05_StreamerBot\Streamer.bot-x64-1.0.7\data`) y tus archivos `.cs`, sin tocar nada.
**No cambié, desactivé ni borré nada en Streamer.bot.** Todo lo de aquí lo haces tú, cuando quieras.

---

## 0. Lo más importante (léelo primero)

1. **Una sola fuente de alertas en OBS.** Tu overlay de siempre (`D:\ChokyStream\03_Alertas\alertas.html`) y el nuevo `Alertas_OBS.html` de Choky Studio reaccionan a lo mismo. Si los dos están en la escena, cada follow sale **dos veces**.
2. **Mi recomendación para ya mismo:**
   - Deja tus alertas como están, con el overlay viejo más «Ciri - Alertas». Hacen cosas que las de Choky Studio no hacen: canjes de puntos (Flashbang, Screamer, Lluvia de Ciris…), combos de bits 111/333/666, «VOZ HACKEADA», QR, Clip, «Únete a la manada», «Dale like» y la explosión de likes.
   - Usa Choky Studio para lo nuevo: Créditos, Contador de retos, Top del directo, Barra de hype, Meta, Último evento, Shoutout, Escenas, Contador MrBeast y Comentarios.
3. En Choky Studio → **Ajustes → Streamer.bot → «De dónde salen las alertas, la Meta y el Último evento»** deja **Automático**. Así Choky Studio escucha a Streamer.bot y a tu acción «Ciri - Alertas» a la vez, y nunca cuenta dos veces el mismo follow, sub o raid.
4. **Todavía no tienes comandos de chat** en Streamer.bot (la lista de *Commands* está vacía). Para `!so`, `!meta`, `!probar`, `!muerte` y `!reto` hay que crearlos (pasos en el apartado 3).

---

## 1. Tus 30 acciones (qué hacen y qué hacer con cada una)

**Mantener** = déjala tal cual. **Combinar** = sigue igual y Choky Studio la usa también. **Opcional** = puedes cambiarla por lo nuevo si quieres.

### Grupo «Ciri» (14 acciones)

| Acción | Qué hace hoy | Disparadores | Con Choky Studio 4.3 |
|---|---|---|---|
| **Ciri - Alertas** | Una sola acción para Twitch, YouTube y Kick. Convierte cada evento en un mensaje para tu overlay (`overlay: ciri-alertas`): follows, subs, regalos, lluvias, bits, raids, Super Chats/Stickers, Kicks, canjes. Los canjes «Voz: …» lanzan la acción de voz. En cada alerta lanza **Ciri - Luces** (Govee). | 21: follows, subs, resubs, regalos, lluvias, bits, raid, membresías y Super Chat de YouTube, Kicks y canjes de Twitch y Kick (Reward Redemption = cualquiera). | **Mantener y combinar.** Choky Studio entiende sus mensajes: la Meta, el Último evento, el Top, la Barra de hype y las Alertas nuevas los usan sin contar dos veces. Las luces y las voces siguen igual. |
| **Ciri - Saludos** | Primer «hola» de cada persona en el directo (se reinicia a las 6:00). Ignora bots, a ti y los mensajes con `!`. Manda `type: saludo` al overlay. | Chat Message de Twitch y Kick, Message de YouTube. | **Combinar.** El nuevo **Saludo** de Choky Studio la escucha tal cual. Pero tu overlay viejo también enseña los saludos: lee el apartado 4.2. |
| **Ciri - QR**, **Ciri - Suscribete**, **Ciri - Clip** | Botones del Stream Deck: QR (Linktree y Discord), «Únete a la manada» y «¡Clipea eso!» en tu overlay viejo. | Ninguno (se lanzan desde el Stream Deck). | **Mantener.** Choky Studio no los sustituye. Si algún día quieres el QR de Choky Studio, se hace con su .html para OBS («Salir al hacer visible la fuente»). |
| **Ciri - Contador +1 / -1 / Reset** | Contador de muertes (variable `ciriContador_muertes`, se guarda entre directos). Lo enseña tu overlay viejo 6 s abajo a la izquierda. | Ninguno (Stream Deck). | **Combinar.** El nuevo **Contador de retos** escucha estos botones y usa el mismo número. Lee el apartado 4.6. |
| **Ciri - Pedir like** | Tarjeta «¡DALE LIKE!» en el overlay. | 1 de tipo Core (botón o prueba). | **Mantener.** |
| **Ciri - Explosion de likes** | Manita gigante y explosión de likes. | 1 de tipo Core. | **Mantener.** |
| **Ciri - Otros canales** | Cada 60 s mira los suscriptores de @ChokyPlay, @chokyvlogs y @CosasdeOtrosGames (API de YouTube, variable `ytApiKey`) y lanza su alerta si suben. | Timed Action (cada 60 s). | **Mantener.** Es tu único temporizador. |
| **Ciri - Pistas de audio** | Ordena las 3 pistas de grabación de OBS (general, micro y juego). | Al conectar con OBS. | **Mantener.** No tiene que ver con Choky Studio. |
| **Ciri - Luces**, **Luces - Buscar**, **Luces - Normal**, **Luces - Apagar** | Luces Govee: animación en cada alerta, buscarlas, color normal (rojo) y apagar. Usa `goveeApiKey` / `goveeIPsManual`. | «Ciri - Luces» la lanza «Ciri - Alertas»; las demás, el Stream Deck. | **Mantener.** Siguen funcionando aunque cambies de overlay, porque las lanza «Ciri - Alertas». |

### Grupo «Créditos» (2 acciones)

| Acción | Qué hace hoy | Disparadores | Con Choky Studio 4.3 |
|---|---|---|---|
| **Créditos - Registrar** (Concurrent) | Guarda cada mensaje, follow, sub, regalo, apoyo, raid y canje en `D:\ChokyStream\creditos\sesion.txt` y rehace `creditos-data.js`. | 26: chat de las 3 plataformas, canjes y los mismos que «Ciri - Alertas». | **Mantener, sin cambiar nada.** Los **Créditos** nuevos leen ese mismo `creditos-data.js`. |
| **Créditos - Reiniciar** | Al empezar el directo guarda la sesión anterior en `historial` (si lleva más de 45 min parada) y empieza de cero. | Stream Online de Twitch y Kick, Broadcast Started de YouTube. | **Mantener.** |

### Grupo «Stream» (5 acciones, Stream Deck)

| Acción | Qué hace hoy | Con Choky Studio |
|---|---|---|
| **Stream - Clip 1 min** | Guarda el último minuto (búfer de repetición de OBS). | Mantener. |
| **Stream - Marcador** | Marcador en Twitch. | Mantener. |
| **Stream - Mute micro** | Silencia o activa el micro. | Mantener. |
| **Stream - Escena Juego** / **Escena Pausa** | Cambian a «3. Juego» / «5. Pausa». | Mantener. Si haces una escena con el Creador de escenas, su .html va como fuente de Navegador dentro de esas escenas. |

### Grupo «Voces» (7 acciones, cola «Voces»)

**Voz - Ciclo** abre «Voz Voicemod» 30 s y avisa al overlay. **Voz - Robot / Ardilla / Demonio / GigaChad / Payaso / Alien** eligen la voz y llaman a Voz - Ciclo. Las lanza «Ciri - Alertas» cuando alguien canjea «Voz: …».
→ **Mantener.** El aviso «VOZ HACKEADA» lo enseña tu overlay viejo.

### Comandos y temporizadores
- **Comandos de chat:** ninguno todavía.
- **Temporizadores:** 1 (el de «Ciri - Otros canales», cada 60 s).

---

## 2. Acciones nuevas de Choky Studio (carpeta `streamerbot` junto al .exe)

| Archivo | Para qué | Comando sugerido | Quién puede |
|---|---|---|---|
| `choky_shoutout.cs` | Tarjeta de **Shoutout** con foto. La plataforma sale del chat donde lo escribes; también `!so kick NOMBRE` o `!so yt NOMBRE`. Vale también con el disparador de **Raid**. | `!so` | Tú y tus mods (lo comprueba el código) |
| `choky_meta.cs` | Pone la **Meta**: `!meta 135` o `!meta 135 200`. | `!meta` | Tú y tus mods |
| `choky_probar.cs` | Alerta de prueba: `!probar raid`, `!probar sub`… | `!probar` | Tú y tus mods |
| `choky_alerta_propia.cs` | Alerta con el nombre y la cantidad que le pases (argumentos `user`, `type`, `amount`). | (desde otra acción) | Tú y tus mods si es comando |
| `choky_retos.cs` **(nuevo)** | **Contador de retos**: `!muerte` (+1), `!muerte -1`, `!muerte 7`, `!muerte reset`; `!reto` igual para «RETOS». Usa la misma variable que tus botones «Ciri - Contador». | `!muerte`, `!reto` | Tú y tus mods |
| `choky_esquina.cs` | Cambia la esquina de las alertas de Choky Studio. **No** comprueba permisos. | `!esquina` | Ponle permisos en Streamer.bot |
| `choky_saltar.cs` | Corta la alerta de Choky Studio que está saliendo. | Stream Deck | — |

**Cómo se crea cualquiera de estas acciones** (Streamer.bot 1.0.7):
1. Pestaña **Actions** → en la lista de la izquierda, clic derecho → **Add**. Ponle nombre (por ejemplo `Choky - Retos`) → **OK**.
2. Con la acción elegida, en el panel **Sub-Actions** → clic derecho → **Add** → **Core** → **C#** → **Execute C# Code**.
3. Borra lo que trae, pega el `.cs` entero → **Compile** (abajo debe decir *Compiled successfully*) → **Save and Compile**.
4. Si ya la tenías de antes (`choky_shoutout`, `choky_meta`, `choky_probar`, `choky_alerta_propia`), **vuelve a pegar el código nuevo**: haz doble clic en *Execute C# Code* → borra → pega → Compile → Save and Compile.

---

## 3. Crear los comandos del chat (no tienes ninguno)

Haz esto para cada comando: `!so`, `!meta`, `!probar`, `!muerte` y `!reto`.

1. Pestaña **Commands** → clic derecho en la lista → **Add**.
2. **Command:** `!muerte` (para `!reto` crea otro). Marca **Enabled**.
3. En las fuentes, marca **Twitch**, **YouTube** y **Kick** (o las que uses). Se llaman *Sources*, o *Platforms* según la versión.
4. **Permisos (opcional, el código ya lo comprueba):** busca la parte de permisos (*Permitted Users* o *Groups*, depende de la versión) y deja solo **Broadcaster** y **Moderators**. Si no lo encuentras, no pasa nada: las acciones de Choky Studio ya ignoran a los espectadores normales.
5. **OK.**
6. Ve a la acción (por ejemplo `Choky - Retos`) → panel **Triggers** → clic derecho → **Add** → **Core** → **Commands** → **Command Triggered** → elige `!muerte` → **OK**. Para `!reto`, añade otro *Command Triggered* a la misma acción.

---

## 4. Paso a paso por función

### 4.1 Créditos
- **Streamer.bot:** nada. «Créditos - Registrar» y «Créditos - Reiniciar» se quedan como están.
- **Choky Studio:**
  1. **Stream → Créditos.** Ajusta textos, secciones (orden y títulos), colores, fuentes, tamaño, velocidad, fondo (oscuro como siempre, transparente o del tema), mascota o foto, y horizontal o vertical (Diseño → Formato).
  2. Para ver tus datos reales en la vista previa, pulsa **«Créditos: ver mis datos reales en la vista previa»**.
  3. **Descargar para OBS (.html).** En la ventana «Guardar como», guárdalo en **`D:\ChokyStream\creditos`**, junto a `creditos-data.js`.
- **OBS** (escena final):
  1. Fuente **Navegador** → **Archivo local** → ese `.html`.
  2. Tamaño: 2560 × 1440, o 1080 × 1920 en vertical.
  3. Marca **«Actualizar el navegador cuando la escena se active»**. Así lee los datos nuevos y empieza desde el principio cada vez.
  4. Puedes quitar la fuente vieja de `creditos.html` o dejarla oculta. **No pongas las dos a la vez.**

### 4.2 Saludo
Tu overlay viejo **ya enseña** los saludos de «Ciri - Saludos». Elige **una** de estas dos opciones:

- **A (no cambiar nada):** sigue con el overlay viejo y no pongas el Saludo de Choky Studio en OBS.
- **B (Saludo nuevo, con más ajustes):**
  1. En Streamer.bot: clic derecho en **«Ciri - Saludos»** → **Disable**. El overlay viejo deja de recibir saludos.
  2. Choky Studio → **Stream → Saludo** → «De dónde salen» = **«Detectarlo aquí con el chat»**. Mismas palabras, bots fuera y una vez por persona y directo. Elige las plataformas, la espera mínima, la lista de bots, los colores y el icono.
  3. **Descargar para OBS** → fuente Navegador (Archivo local, tamaño del lienzo) en tu escena del directo.

  Si prefieres que «Ciri - Saludos» siga mandando los saludos, deja «De dónde salen» = «Mi acción "Ciri - Saludos"». Entonces quita el overlay viejo de la escena, o tendrás saludos dobles.

### 4.3 Alertas
- **Recomendado ahora:** no cambiar. El overlay viejo y «Ciri - Alertas» siguen como siempre. El `Alertas_OBS.html` de Choky Studio no va en OBS.
- **Si quieres pasarte a las alertas de Choky Studio** (diseño propio por evento, imágenes, GIF, vídeos y sonidos tuyos):
  1. Choky Studio → **Alertas**. Haz tus diseños («Diseño propio por evento»; puedes importar tus archivos de golpe con «Importar mis alertas»).
  2. Pulsa **Descargar alertas para OBS** (y la vertical si la usas).
  3. En OBS, **oculta o borra la fuente del overlay viejo** y pon la nueva: Navegador, Archivo local, tamaño del lienzo, «Controlar audio mediante OBS».
  4. En Streamer.bot **no cambies nada**: «Ciri - Alertas» sigue moviendo las luces y las voces, y Choky Studio entiende sus mensajes.
  5. **Pierdes**, porque solo los enseña el overlay viejo: canjes de puntos con efecto (Flashbang, Screamer…), combos 111/333/666, «VOZ HACKEADA», QR, Clip y «Dale like». Si los quieres, quédate con la recomendación de arriba.

### 4.4 Meta
1. Crea la acción `choky_meta.cs` y el comando `!meta` (apartados 2 y 3).
2. Choky Studio → **Stream → Meta**: título, actual, objetivo y «En OBS, contar sola» (follows, subs o los dos).
3. **Descargar para OBS** → fuente Navegador. Cuenta sola con los eventos (de Streamer.bot y de «Ciri - Alertas», sin contar dos veces). `!meta 140 200` la corrige. Si Streamer.bot está cerrado, enseña el último número que tenía.

### 4.5 Shoutout
1. Pega `choky_shoutout.cs` en una acción y crea el comando `!so` (apartados 2 y 3).
2. **Con raid (opcional):** en esa misma acción → Triggers → Add → **Twitch** → **Raid** → **Raid**. Saca la tarjeta de quien te hace el raid, con su foto.
3. Choky Studio → **Stream → Shoutout**. Si añadiste el raid en Streamer.bot, **desmarca** «En OBS, salir también al recibir un raid», o saldrá dos veces.
4. **Descargar para OBS** → fuente Navegador.

### 4.6 Contador de retos (muertes)
1. Crea la acción con `choky_retos.cs` y los comandos `!muerte` y `!reto`.
2. Choky Studio → **Stream → Contador de retos** → Nombre `MUERTES` (o `RETOS`) → marca **«Siempre visible»** → **Descargar para OBS**.
3. Tus botones del Stream Deck («Ciri - Contador +1 / -1 / Reset») también lo cambian. Usan la misma variable, así que el número siempre coincide.
4. **Ojo, duplicado:** esos botones también hacen salir 6 s el contador del overlay viejo. Para que salga solo el nuevo:
   - Cambia los botones del Stream Deck a la acción de `choky_retos.cs`. En el Stream Deck, cada botón «Do Action» puede pasar argumentos: `retoAccion` = `+1`, `-1` o `reset`. Si no te deja, crea tres acciones con una sub-acción **Set Argument** (`retoAccion`) antes del código.
   - `choky_retos.cs` no avisa al overlay viejo (en el código, `AvisarOverlayViejo = false`). Ponlo en `true` si quieres que también salga allí.

### 4.7 Top del directo y Barra de hype
- **Streamer.bot:** nada. Usan los mensajes del chat y los eventos que ya llegan.
- **Choky Studio:** **Stream → Top del directo** y **Stream → Barra de hype** → «Siempre visible» → **Descargar para OBS** → fuente Navegador.
- El Top se reinicia solo cada día a las 6:00. Para reiniciarlo a mano, crea una acción que mande `{"choky":"top-reset"}`: una sub-acción C# con `CPH.WebsocketBroadcastJson("{\"choky\":\"top-reset\"}");`.

### 4.8 Último evento
**Stream → Último evento** → «Qué mostrar». Puede ser follow, sub y raid, o también el último apoyo (bits, Super Chat, Kicks), con la cantidad. «Siempre visible» → **Descargar para OBS**. Sin Streamer.bot enseña lo último que llegó, o tu texto de reserva.

---

## 5. Comprobar que todo va
1. Choky Studio → **Ajustes → Streamer.bot → Probar conexión**. Debe decir *Conectado a Streamer.bot 1.0.7*.
2. En Streamer.bot, clic derecho en un disparador de «Ciri - Alertas» → **Test Trigger**. Debe moverse la Meta, el Último evento, el Top o la Hype que tengas en OBS.
3. Escribe `!muerte` en tu chat: el contador sube. Si lo escribe un amigo que no es moderador, no pasa nada, y en el log de Streamer.bot aparece «no tiene permiso».
