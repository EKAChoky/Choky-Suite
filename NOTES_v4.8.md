# Notas de la v4.8 (decisiones tomadas en la noche, sin preguntar)

## M1 · Mascota reactiva (PNGTuber) — `engine/elements/reactiva.js`, `engine/obsws.js`, `app/reactiva-ui.js`

### De dónde sale el nivel de la voz
1. **En OBS: obs-websocket v5.**
   - El cliente es propio (`obsConnect`) y va dentro de los `.html`. El SHA-256 de la contraseña está escrito a mano en JS, porque `crypto.subtle` puede no estar en una fuente de navegador de OBS cargada como archivo local.
   - Se suscribe solo a `InputVolumeMeters` (bit 1<<16). Ese evento no va en «All», así que hay que pedirlo aparte.
   - Para cada entrada usa el **pico** (`inputLevelsMul[canal][1]`), el máximo de los canales.
   - Se reconecta siempre: cada 1–5 s, igual que con Streamer.bot.
2. **Elegir el micro:**
   - Campo de texto con autocompletado. La lista sale de Ajustes → OBS («Conectar y ver mis entradas de audio» pide `GetInputList` y muestra el dB de cada una durante 3 s, para ver cuál se mueve).
   - Vacío = se elige sola la que parezca un micro (mic, aux, shure, rode, yeti…); si no hay, la más fuerte.
3. **Vista previa:**
   - con «Probar con mi micrófono», `getUserMedia` (sin cancelación de eco ni control de ganancia), con el pico cada 33 ms;
   - sin micrófono, una «voz de ejemplo» repetible, para ver los ajustes.
4. **Sin OBS:** nivel 0, es decir, reposo (respira, parpadea y saluda con la pata). No sale ningún error en pantalla. El estado queda en `window.__obsws` para las pruebas.

### Del nivel al movimiento
- **Nivel a 0..1:** dB → puerta de ruido (umbral, -45 dB por defecto) → (dB − puerta)/(−puerta) × sensibilidad.
- **Suavizado exponencial:** con ataque (40 ms) al subir y caída (180 ms) al bajar.
- **«Empezó a hablar»:** cuando el nivel pasa de 0,08 (para el saltito). Callada por debajo de 0,03.
- **Grito:** el nivel suavizado ≥ «Desde cuándo es un grito» (80 %).

### Videos exactos («Exportar con mi audio»)
- El audio se decodifica (WAV, MP3, MP4/AAC con el decodificador de Chromium) y se saca el pico cada 10 ms (`c._env`).
- La envolvente suavizada se calcula **una sola vez** por audio y ajustes, así que el fotograma t sale igual se dibuje en el orden que sea (comprobado).
- El video dura lo que el audio y el audio va dentro: `mixAudio(segs, total, extra)` lo mezcla con los sonidos del elemento.

### Imágenes
- Por defecto, «Mi mascota»: la de Mi perfil, es decir, tu perrita por partes (respira y saluda con la pata cada ~11 s cuando está callada).
- Otras opciones: la dibujada, o cualquier imagen subida.
- **GIF:** al subirlo se convierte en PNG (como todas las imágenes del kit), así que **se usa el primer cuadro**. Animar GIF necesitaría `ImageDecoder` y guardar los cuadros: queda pendiente.
- Las imágenes «hablando» y «parpadeo» son opcionales.
  - Sin «hablando», la «boca» es un estirón vertical al ritmo de la voz (para la foto de la perrita no hay boca que abrir).
  - Sin «parpadeo», el parpadeo solo se ve en la mascota dibujada (la foto no puede cerrar los ojos).

### En OBS siempre visible
Los 5 elementos nuevos llevan `alwaysOn`: su `.html` sale ya «Siempre visible». Antes había que acordarse de marcarlo, y si no, la fuente se quedaba vacía. Los elementos anteriores no cambian.

## M2 · Lista de eventos, Lluvia de emotes, Jarra y Subathon — `engine/elements/directo48.js`

### Lluvia de emotes
- **Emotes del chat:** `sbNormalize` ahora busca listas `emotes` en los datos del chat (Twitch, Kick y YouTube: `imageUrl`, `url`…) y los `[emote:id:nombre]` de Kick (`files.kick.com/emotes/id/fullsize`).
  - Solo direcciones **https**. Máximo 30 por mensaje.
  - Los emoji se sacan del texto con `\p{Extended_Pictographic}`.
- **Super Sticker:** si Streamer.bot manda la imagen, cae el sticker.
- **Física:**
  - paso fijo de 1/120 s: igual en la vista previa, en OBS y en los videos;
  - gravedad, rebote abajo y en los lados, giro, vida y desvanecido;
  - choques opcionales con una rejilla (no se comparan todos con todos);
  - tope «Máximo a la vez»: si se pasa, salen primero los más viejos.
- **Modos:** lluvia, explosión desde abajo, fuente y tornado (espiral que sube y luego cae).
- **Eventos:** sub, regalos, bits, Kicks, Super Chat y raid dan una lluvia grande con tu mascota o con las partículas del tema. La cantidad va según el evento (bits/10, raid = espectadores hasta 120…).
- **!lluvia:** `choky_lluvia.cs` comprueba que seas tú (el broadcaster) o un moderador.
  - `!lluvia Kappa` usa la imagen de Kappa si ya salió en el chat: el `.html` recuerda los últimos 500 nombres de emote.
- **Imagen que no carga:** cae una estrella o partícula del tema (en las pruebas, con una dirección que falla a propósito).
- **Rendimiento:** con 600 emotes a la vez en 1920×1080, el dibujo de un fotograma es muy corto. Los emoji se dibujan una sola vez en un lienzo de 96 px, y luego es `drawImage`.

### Lista de eventos
- Se guarda en `LIVE.evl` (localStorage de la fuente) con el día del directo: **empieza de cero a las 6:00**, como el Top. También con `{"choky":"eventos-reset"}`.
- **Estilos:** panel del tema, cápsulas (una por evento, con el borde degradado del tema) o solo texto con sombra.
- Icono de cada tipo (los de la Cápsula), icono genérico de la plataforma (los de Mi perfil, sin logos), nombre, tipo y cantidad.

### Jarra de apoyos (sencilla, como se pidió)
- **Monedas:**
  - 1 por cada 100 bits o Kicks;
  - 5 por sub o regalo;
  - 2 por cada dólar de Super Chat;
  - 0 por follow (todo se puede cambiar).
- Las monedas nuevas caen y rebotan.
- Empieza de cero a las 6:00, o con `{"choky":"jarra-reset"}`.

### Temporizador subathon
- **No** se reinicia solo a las 6:00: un subathon dura varios días. Se reinicia con `!subathon reinicia [min]`.
- **Lo que suma tiempo:** sub y regalo (60 s cada uno), 100 bits o Kicks (30 s), cada dólar de Super Chat (12 s), y raid y follow (0 por defecto).
- **Comandos** (`choky_subathon.cs`, broadcaster o moderadores): `+N`, `-N` (minutos), `pausa`, `sigue`, `reinicia`.

## Pruebas nuevas
- **`tools/v48.test.mjs`:**
  - un WAV de prueba (silencio, voz y grito) y su MOV, con el audio dentro;
  - el fotograma exacto se repite igual;
  - un OBS falso (`tools/fake-obs.mjs`, con contraseña): elige la entrada correcta, se queda en reposo sin OBS, se reconecta y avisa de una contraseña equivocada en Ajustes;
  - el micrófono falso de Chrome;
  - emotes falsos de Twitch y Kick (servidos por la propia prueba), emoji, una imagen que falla, `!lluvia`, una bomba de regalos y 600 emotes;
  - el orden y la recarga de la Lista de eventos, y el día nuevo;
  - las monedas de la Jarra;
  - Subathon: pausa, +10, sigue y recarga;
  - una escena con las 5 capas nuevas, conectada a OBS y a Streamer.bot.
- **`tools/cs.test.mjs`:** ahora comprueba que las acciones de «solo moderadores» tienen de verdad la comprobación.
