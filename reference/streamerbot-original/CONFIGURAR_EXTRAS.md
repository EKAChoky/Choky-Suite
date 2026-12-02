# Extras de Ciri (7 nov 2026)

Ya creado en Streamer.bot (grupo **Ciri**), compilado y guardado:

| Accion | Que hace | Trigger |
|---|---|---|
| Ciri - Saludos | El primer "hola / buenas / saludos / que tal..." de cada persona sale en pantalla (1 vez por directo) | Twitch, Kick y YouTube Chat Message (ya puestos) |
| Ciri - QR | Codigo QR de Linktree + Discord (20 s) | Boton del Stream Deck |
| Ciri - Suscribete | Tarjeta "Unete a la manada" con Twitch / YouTube / Kick | Boton del Stream Deck |
| Ciri - Clip | Flash de camara + REC + "CLIPEA ESO!" | Boton del Stream Deck |
| Ciri - Contador +1 / -1 / Reset | Contador de muertes abajo a la izquierda | Botones del Stream Deck |

Las cinco acciones de botones usan el MISMO codigo (`Ciri_Botones.cs`); el efecto se elige por el nombre de la accion.
Para otro contador (p. ej. "RAGE QUITS"): duplica las acciones y anade antes del codigo un **Set Argument** `ciriText` = `RAGE QUITS`.

## Lo que te toca a ti
1. **Linktree**: abre `03_Alertas\alertas.html` con el Bloc de notas, busca `linktree: ''` y pega tu enlace entre las comillas. Guarda y pulsa Actualizar en OBS.
2. **Recompensas nuevas** (Twitch y Kick) con estos nombres, y anadelas al trigger *Reward Redemption* de **Ciri - Alertas**:
   - **Mensaje en pantalla** (marca "requiere que el espectador escriba texto") - sugerido 1.500 puntos
   - **Cambio de voz** - sugerido 3.000 puntos, enfriamiento 5 min
   - **Hidratate** - 200 puntos
   - **Postura** - 200 puntos
3. **Cambio de voz real** (Voicemod): en Streamer.bot conecta *Integrations -> Voicemod*. Crea la accion "Voz - Cambio" con trigger = recompensa "Cambio de voz" y estas sub-acciones:
   OBS -> Set Source Mute State (tu micro: Muted) -> OBS -> Set Source Mute State ("Voz Voicemod": Unmuted) -> Voicemod -> Set Random Voice -> Delay 30000 ms -> volver a poner micro Unmuted y "Voz Voicemod" Muted.
   (El overlay ya muestra la cuenta atras de 30 s; si cambias el tiempo, cambia tambien `VOZ_SEG` en alertas.html.)
4. **Stream Deck**: instala el plugin de Streamer.bot y pon un boton "Do Action" para cada accion de la tabla.
5. **OBS vertical**: clic derecho en "Navegador" -> Propiedades -> "Actualizar cache de la pagina actual".
6. **QR automatico** (cuando quieras): anade `&qr=15` al final de la URL de la fuente de alertas = sale cada 15 min.
   Contador siempre visible: anade `&contador`.

## Combos de bits (ya activos)
Si alguien manda **exactamente**: 111 bits -> Ciri ladra · 333 -> Lluvia de Ciris · 666 -> Screamer.
Se cambian en `alertas.html` -> `BITS_COMBOS`.

## Voces de Voicemod (12 nov 2026)
- OBS: nueva fuente **Voz Voicemod** (Micrófono Voicemod) dentro de la escena **[B] Audio**, silenciada por defecto.
- Streamer.bot: Voicemod conectado (auto-conectar ON). Grupo **Voces**, cola **Voces** (bloqueante: si canjean dos voces seguidas, la segunda espera).
  - **Voz - Ciclo** (`Voz_Ciclo.cs`): avisa al overlay, silencia el micro normal, abre "Voz Voicemod" 30 s y luego lo deja todo como estaba.
  - **Voz - Robot** (Bot) · **Voz - Ardilla** (Chipmunk) · **Voz - Demonio** (The Demon) · **Voz - GigaChad** (GigaChad) · **Voz - Payaso** (Crazy Clown) · **Voz - Alien** (Alien)
  - Cada una: Voicemod > Select Voice By Name + Run Action "Voz - Ciclo" (inmediato).
- Recompensas (Twitch y Kick): **Voz: Robot**, **Voz: Ardilla**, **Voz: Demonio**, **Voz: GigaChad**, **Voz: Payaso**, **Voz: Alien**.
  No llevan trigger propio: "Ciri - Alertas" (trigger Reward Redemption = Any) ve que el canje empieza por "Voz:" y lanza la accion "Voz - <nombre>".
  Para una voz nueva: crea la recompensa "Voz: Xxx" en Twitch/Kick y duplica una accion "Voz - ..." llamandola "Voz - Xxx".
- Cambiar duracion: argumento `vozSegundos` o la constante SEGS en Voz_Ciclo.cs.
- Si una voz no suena: en Voicemod gratis solo funcionan las voces gratis de esa semana; cambia el nombre en "Select Voice By Name".

## Stream Deck
- Streamer.bot -> Integrations -> Elgato Stream Deck: servidor encendido (127.0.0.1:8059, Auto Start).
- Pagina 1: LIKE · BOOM (explosion de likes) · QR.  Pagina 3: SIGUEME · CLIP · MUERTE +1 · MUERTE -1 · RESET.

## Recompensas de puntos (12 nov 2026) - iguales en Twitch y Kick
Tarjeta ROJA · Maravillosa jugada · Flashbang · Granada · Disparos · Apagon · Algo te observa · Screamer · Glitch VHS ·
Lluvia de Ciris · Ciri ladra · Bruh · Emotional Damage · GG · Skill Issue · Noob · Rizz · F en el chat ·
Mensaje en pantalla (pide texto) · Hidratate · Postura · Voz: Robot/Ardilla/Demonio/GigaChad/Payaso/Alien.
Las nuevas se saltan la cola de solicitudes (no se acumulan pendientes). En Twitch las voces, Hidratate y Postura tienen 5 min de espera.
Se borraron en Twitch las recompensas viejas que ya estaban desactivadas (horror, Plankton, El Pepe, luces, Vine Boom, etc.).
Las alertas de Kick ya estaban todas: Follow, Sub, Resub, Sub regalada, Lluvia de subs, Kicks y canjes. (Streamer.bot no tiene trigger de raid/host de Kick.)

## Pistas de audio para editar (13 nov 2026)
- OBS -> Ajustes -> Salida -> Grabacion: pistas de audio 1, 2 y 3 activadas (formato MP4 hibrido, guarda las 3).
- **Pista 1 = GENERAL** (todo; es la que va al stream) · **Pista 2 = MICRO** (solo "Captura de entrada audio") · **Pista 3 = JUEGO** ("Captura de juego" + "Dispositivo de captura de video").
- Lo hace la accion **Ciri - Pistas de audio** (`Ciri_PistasAudio.cs`), que se ejecuta sola cada vez que Streamer.bot conecta con OBS. Fuente nueva de juego: ponle "juego" en el nombre y se mete en la pista 3.
- Cambio de voz: ya no silencia el micro; solo lo quita de la pista 1 durante 30 s. La pista 2 graba tu voz limpia siempre; la voz hackeada solo va al stream (pista 1).
- En Premiere: al importar el MP4 salen 3 pistas de audio; usa la 2 para la voz y la 3 para el juego.

## Revision general y optimizacion (13 nov 2026)
- Voces: probado "Voz - Robot" -> overlay "VOZ HACKEADA", Voz Voicemod se abre 30 s y se vuelve a silenciar; sin errores en el log. Canjes reales de Twitch (Payaso, GigaChad) tambien OK.
- Ciri - Pistas de audio: ya no toca fuentes sin audio (quitaba ~15 errores 604 del log en cada conexion).
- OBS: emision pasada de x264 (CPU) a **Hardware AMD H.264, preset Quality** (libera la CPU para el juego). Salida 1080p60, 6000 kbps.
- Bufer de repeticion: 60 s, 1500 MB, se enciende solo al empezar el stream. Vertical (Aitum Backtrack): 60 s.
- Stream Deck, carpeta de Twitch (pagina 1): CLIP 1MIN · MARCA (marcador Twitch) · MIC (silenciar) · JUEGO · PAUSA.
  Los clips se guardan en C:\Users\rafa\Videos.
- Aitum Vertical: salidas "YouTube iChokyTV vertical" y "YouTube ChokyPlay vertical" (servidor de YouTube puesto; falta la clave de cada una).

## Luces Govee (Ciri_Luces.cs)
- Acciones: "Ciri - Luces" (cola Luces, la llama Ciri - Alertas en cada alerta), "Luces - Buscar", "Luces - Normal", "Luces - Apagar". Mismo codigo en las 4 (referencia System.dll).
- Color normal: rojo (DEF_R/G/B al principio del codigo).
- H6076 y H615C: LAN Control (UDP puerto 4003). Si la busqueda no las encuentra, se manda a toda la red (x.x.x.255).
- IPs fijas opcionales: variable global persistida goveeIPsManual = "192.168.1.50,192.168.1.51".
- H6008 (sin LAN): solo si se crea la variable global persistida goveeApiKey (la pega Choky) y se ejecuta "Luces - Buscar".
- Stream Deck pagina 2: LUZ ROJA (Luces - Normal) y LUZ OFF (Luces - Apagar).
- Saludos, voces y contador no mueven las luces.
