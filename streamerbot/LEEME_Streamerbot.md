# Choky Studio + Streamer.bot — guía paso a paso

> v4.3: si ya tienes tus acciones «Ciri - …», lee primero `STREAMERBOT_INVENTARIO.md` (junto a la guía `GUIA_STREAM.md` del proyecto): qué mantener, qué cambiar y cómo evitar alertas dobles.

Sirve para la pestaña **Alertas** (y más adelante **Stream**). Necesitas **Streamer.bot 1.0 o superior**
(míralo en Streamer.bot → menú de arriba → *About*). Twitch, YouTube y Kick deben estar conectados dentro de
Streamer.bot (pestaña *Platforms*).

---

## 1. Activar el WebSocket Server en Streamer.bot (una sola vez)

1. Abre Streamer.bot.
2. Arriba, pestaña **Servers/Clients** → **WebSocket Server**.
3. Comprueba: *Address* `127.0.0.1`, *Port* `8080`, *Endpoint* `/`.
4. Marca **Auto Start** y **Enabled**.
5. Pulsa **Start Server**. Debe poner que está escuchando (*Listening*).
6. *Authentication* (contraseña): es opcional. Si la activas, escribe la **misma** contraseña en
   Choky Studio → **Ajustes → Streamer.bot → Contraseña**.

## 2. Probar la conexión desde Choky Studio

1. Choky Studio → **Ajustes** → **Streamer.bot** (dirección `127.0.0.1`, puerto `8080`, ruta `/`).
2. Pulsa **Probar conexión**. Tiene que salir algo como
   *"Conectado a Streamer.bot 1.0.x (TU-PC). Escuchando: Twitch (8), YouTube (6), Kick (6)"*.
3. Si sale *"Sin conexión"*: Streamer.bot no está abierto, el servidor no está en *Enabled* o el puerto no coincide.
4. Mientras está conectado, los eventos reales (un follow, un sub…) aparecen en la vista previa de la pestaña Alertas.

## 3. Poner las alertas en OBS

1. Choky Studio → **Alertas** → elige tema, esquina, tamaño, textos y sonidos.
2. Pulsa **Descargar alertas para OBS (.html)**. Se guarda en tu carpeta (por defecto `Videos\Botones de suscripcion`).
3. En OBS, en tu **escena de alertas**: **+** → **Navegador** → nombre *"Alertas Choky"* → Aceptar.
4. Marca **Archivo local** y elige `Alertas_OBS.html`.
5. **Ancho y alto = tu lienzo** (por ejemplo 2560 × 1440; en vertical 1080 × 1920).
6. Marca **Controlar audio mediante OBS**.
7. **Desmarca** *"Apagar la fuente cuando no sea visible"* y *"Actualizar el navegador cuando la escena se active"*.
8. Aceptar. Ya está: se conecta sola a Streamer.bot y se reconecta si cierras y abres Streamer.bot.

**Si cambias algo en la pestaña Alertas, vuelve a descargar el .html** (con el mismo nombre en OBS, pulsa
*"Actualizar la caché de la página actual"* en las propiedades de la fuente).

### Probar sin esperar a un follow
- Lo más fácil: en Choky Studio, botones de **Probar**.
- En OBS: desmarca *Archivo local* y pega la ruta del archivo con algo al final, por ejemplo
  `file:///C:/Users/TU_USUARIO/Videos/Botones de suscripcion/Alertas_OBS.html#test-follow`
  - `#test-follow`, `#test-sub`, `#test-raid`, `#test-bits`, `#test-superchat`, `#test-giftbomb`… (varias con `&`)
  - `#test-sub-kick` / `#test-sub-yt` → la prueba con el color de Kick o YouTube
  - `#left` o `#right` → esquina
  - `#debug` → muestra la conexión y los eventos que llegan (para buscar fallos)
- Con la acción **"Choky · Probar alerta"** de abajo.

---

## 4. Acciones opcionales (copiar y pegar)

Con estas acciones puedes, desde Streamer.bot (un comando de chat, el Stream Deck o un atajo de teclado):
cambiar la esquina, saltar la alerta que está saliendo, sacar una alerta de prueba o una alerta propia.

### Cómo crear una acción con código (vale para todas)
1. Streamer.bot → pestaña **Actions**.
2. En la lista de acciones (izquierda): clic derecho → **Add** → nombre (por ejemplo `Choky · Esquina`) → **OK**.
3. Con la acción seleccionada, en el panel **Sub-Actions** (derecha): clic derecho → **Add** → **Core** → **C#** → **Execute C# Code**.
4. Se abre el editor: **borra todo** lo que trae y **pega** el código del archivo `.cs` de esta carpeta.
5. Pulsa **Compile** (abajo debe poner *"Compiled successfully"*) y luego **Save and Compile** / **OK**.
6. Dale un disparador: panel **Triggers** → clic derecho → **Add** → por ejemplo **Core → Commands → Command Triggered**
   (antes crea el comando en la pestaña **Commands**, por ejemplo `!esquina`), o **Stream Deck**, o un **Hotkey**.

| Archivo | Qué hace | Ejemplo de uso |
|---|---|---|
| `choky_esquina.cs` | Cambia la esquina de las alertas. Con `!esquina derecha` / `!esquina izquierda`; sin nada, alterna. | Comando `!esquina` (solo moderadores) |
| `choky_saltar.cs` | Corta la alerta que está saliendo y pasa a la siguiente. | Botón del Stream Deck |
| `choky_probar.cs` | Saca una alerta de prueba: `!probar raid`, `!probar sub`… | Comando `!probar` (solo tú) |
| `choky_shoutout.cs` | Pestaña **Stream → Shoutout**: `!so NOMBRE` saca la tarjeta en OBS con su foto. La plataforma sale del chat donde lo escribes; también `!so kick NOMBRE` / `!so yt NOMBRE`. Con el trigger **Raid** saca la tarjeta de quien te hace el raid. | Comando `!so` (tú y moderadores) |
| `choky_retos.cs` | Pestaña **Stream → Contador de retos**: `!muerte` (+1), `!muerte -1`, `!muerte 7`, `!muerte reset`; `!reto` para «RETOS». Misma variable que los botones «Ciri - Contador». | Comandos `!muerte` y `!reto` (tú y moderadores) |
| `choky_meta.cs` | Pestaña **Stream → Meta**: `!meta 135` pone el número actual; `!meta 135 200` también el objetivo. | Comando `!meta` (solo tú) |
| `choky_alerta_propia.cs` | Saca una alerta con el nombre y la cantidad que le pases (por ejemplo desde otra acción). | Argumentos `user`, `type`, `amount` |
| `choky_lluvia.cs` (v4.8) | Pestaña **Stream → Lluvia de emotes**: `!lluvia` (estrellas del tema), `!lluvia 🎉`, `!lluvia Kappa` (si ese emote ya salió en el chat, cae su imagen), `!lluvia Kappa 100` (cuántos). Solo tú y tus moderadores. | Comando `!lluvia` |
| `choky_subathon.cs` (v4.8) | Pestaña **Stream → Temporizador subathon**: `!subathon +10` (suma 10 min), `!subathon -5`, `!subathon pausa`, `!subathon sigue`, `!subathon reinicia 120`. Solo tú y tus moderadores. | Comando `!subathon` |

> Estas acciones mandan un pequeño mensaje JSON por el WebSocket (`CPH.WebsocketBroadcastJson`). Las alertas de
> Choky Studio lo reciben como evento *General → Custom*. No hace falta configurar nada más.

---

## 5. Pestaña Stream en OBS
- **Comandos, Pausa, Pregunta**: "Descargar para OBS" y salen cada X minutos (o al hacer visible la fuente).
- **Meta** y **Último evento**: marca **Siempre visible** para que se queden fijos en pantalla. Se conectan solos a
  Streamer.bot y se actualizan con cada follow / sub / raid (los datos se recuerdan aunque recargues la fuente).
  La Meta empieza en el número "Actual" y suma sola; con `!meta` (acción de arriba) la pones al día cuando quieras.
- **Shoutout**: una fuente aparte con el .html del Shoutout. Sale con `!so NOMBRE` y, si lo marcaste, al recibir un raid.
- Todo esto también se puede meter en la **Lista** junto con los botones de suscripción.

### Sonando ahora (#14)

Añádelo en Stream o como capa de Escenas y exporta el HTML a OBS. La vista previa muestra una canción de ejemplo. Para verla también en la fuente de OBS, activa «Modo demo en OBS» antes de exportar.

En vivo, envía el evento `musica` al iniciar la reproducción, cambiar de canción, pausar, reanudar o saltar a otro punto. Repite el estado periódicamente para que una fuente que se acaba de abrir lo reciba. `title` y `artist` son texto, `position` y `duration` van en segundos (0–86 400) y `playing` es un booleano. Usa `cover` vacío, una URL HTTPS o una URL `data:image/png`, `data:image/jpeg` o `data:image/webp` con hasta 128 KiB de datos. Con `title` y `artist` vacíos se oculta la tarjeta.

Al cargar una portada HTTPS, la fuente de navegador de OBS hace una petición al servidor de la imagen, que puede registrar tu dirección IP. Usa solo URLs de confianza.

```json
{
  "choky": "musica",
  "title": "Luces de medianoche",
  "artist": "Órbita Norte",
  "cover": "https://example.com/portada.webp",
  "position": 42,
  "duration": 216,
  "playing": true
}
```

Para probar el envío, crea una acción en Streamer.bot con una subacción **Execute C# Code** y ejecútala con la fuente de OBS abierta y el modo demo desactivado. Al enlazar tu reproductor, sustituye los valores de ejemplo por sus datos. [Guía de acciones C# de Streamer.bot](https://docs.streamer.bot/api/csharp/guide/intro)

```csharp
using Newtonsoft.Json;

public class CPHInline
{
    public bool Execute()
    {
        var data = new {
            choky = "musica", title = "Luces de medianoche", artist = "Órbita Norte",
            cover = "", position = 42, duration = 216, playing = true
        };
        CPH.WebsocketBroadcastJson(JsonConvert.SerializeObject(data));
        return true;
    }
}
```

## 6. ¿Qué eventos se usan?
- **Twitch**: Follow, Sub, ReSub, GiftSub, GiftBomb, Cheer (bits), Raid.
- **YouTube**: NewSubscriber (suscriptor nuevo = follow), SuperChat, SuperSticker, NewSponsor y MemberMileStone (miembros), MembershipGift.
- **Kick**: Follow, Subscription, Resubscription, GiftSubscription, MassGiftSubscription, KicksGifted y Tip (si tu versión los tiene).
- Choky Studio pregunta a Streamer.bot su versión (**GetInfo**) y qué eventos tiene (**GetEvents**) y solo se suscribe
  a los que existen. Los demás eventos (chat, etc.) se ignoran. Los nombres y mensajes se muestran como texto plano.
- Los subs regalados de una "bomba" no salen uno por uno: sale una sola alerta "¡X regaló N subs!".

## 7. Problemas típicos
- **No sale nada en OBS**: abre la fuente con `#debug` (ver arriba). Si pone *"sin conexión"*, revisa el paso 1.
- **Sale pero sin sonido**: en OBS, *Controlar audio mediante OBS* y sube el volumen de la fuente en el mezclador.
- **La contraseña**: si la pones en Streamer.bot, ponla también en Ajustes y vuelve a descargar el .html.
- **Kick no aparece en "Escuchando"**: actualiza Streamer.bot a 1.0 o superior y conecta Kick en *Platforms*.
