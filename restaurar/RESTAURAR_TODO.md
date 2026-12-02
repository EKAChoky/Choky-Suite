# Reinstalar todo el stream después de formatear Windows

Todo lo del stream vive en **D:\ChokyStream**. El disco D: no se borra al reinstalar Windows; lo que sí se pierde es lo que vive en C:, es decir, los programas instalados y sus ajustes.
Por eso, **antes de formatear**:

1. Abre Choky Studio → **Ajustes** → **Copia de seguridad completa (Mi setup)** → **Crear copia completa (.zip)**.
   - Guárdala en `D:\ChokyStream\Copia de seguridad\`.
   - Lleva todo el programa, tus escenas y perfiles de OBS (sin la clave de emisión), tus fuentes, los `.cs` de Streamer.bot y los `.html` de OBS.
2. En OBS: **Colección de escenas → Exportar** y **Perfil → Exportar**. Guárdalos también en `D:\ChokyStream\Copia de seguridad\`.
3. Apunta en papel (no en un archivo) tus claves de emisión de Twitch, YouTube y Kick. Se pueden volver a sacar de sus paneles.

## Después de reinstalar Windows, en este orden

### 1. OBS Studio
1. Descárgalo de obsproject.com e instálalo (la versión 33 o posterior).
2. Instala los plugins de `D:\ChokyStream\Plugins OBS\`:
   - `obs-advanced-masks-1.6.1-windows-x64.msi`;
   - `obs-retro-effects-1.1.1-windows-x64.msi`.
3. Vuelve a instalar desde su web los otros plugins que usabas: **Aitum Multistream**, **Shadertastic** y **Vertical Canvas**.
4. Abre OBS y cancela el asistente de configuración.

### 2. Streamer.bot (portable: no se instala)
1. Abre `D:\ChokyStream\05_StreamerBot\Streamer.bot-x64-1.0.7\Streamer.bot.exe`. Sigue ahí con todas tus acciones, porque es portable y vive en D:.
2. Si Windows pide **.NET Framework 4.8** o **WebView2**, acepta instalarlos.
3. **Platforms** → vuelve a conectar Twitch, YouTube y Kick si salen desconectadas.
4. **Servers/Clients → WebSocket Server**: 127.0.0.1, puerto 8080, Auto Start, **Start Server**.
5. Si faltara alguna acción:
   - Pega el código del `.cs` correspondiente de `05_StreamerBot\` siguiendo `05_StreamerBot\CONFIGURAR.md`.
   - O, en Streamer.bot, **Actions → clic derecho → Import** con un export que tengas.
   - Último recurso: en su carpeta `backup\` hay copias automáticas (.zip). Cierra Streamer.bot, **copia antes** la carpeta `data` y descomprime la copia más reciente.

### 3. Voicemod
1. Descárgalo de voicemod.net, instálalo e inicia sesión con tu cuenta.
2. Tus sonidos propios están en `D:\ChokyStream\04_Sonidos\` y `D:\ChokyStream\Leitmotiv\`, para volver a añadirlos al soundboard.
3. En OBS, añade el micrófono de Voicemod como fuente de audio si lo usabas así.

### 4. Fuentes
1. Haz doble clic en **`D:\ChokyStream\RESTAURAR.bat`**.
2. Instala solo para tu usuario las fuentes que encuentre:
   - en `D:\ChokyStream\Fuentes\`;
   - o en la carpeta `Fuentes` de tu copia completa (si está en .zip, la descomprime en una carpeta nueva).
3. Crea en el escritorio accesos directos a Choky Studio, a Streamer.bot y a la carpeta ChokyStream.
4. Abre esta guía. Nunca borra nada.
5. Tus overlays de OBS usan también **ND Astroneer**, **Barlow** y **Minecraft** (ver `NO BORRAR (Seguidores)\FUENTES OBS.txt`). Si no estaban instaladas, descárgalas y ponlas en `D:\ChokyStream\Fuentes\` antes de ejecutar el .bat.

### 5. Choky Studio
1. Abre `D:\ChokyStream\Programas\BotonesSuscripcion-PC\BotonesSuscripcion.exe`, o la última versión de `botones-suscripcion-proyecto\botones-suscripcion\releases\`.
2. **Ajustes → Restaurar copia (.zip)…** y elige tu copia completa.
   - Vuelven los ajustes, presets, listas, escenas, temas (con tus PNG y sonidos) y Mi perfil.
   - Los archivos de OBS, las fuentes y los de Streamer.bot se guardan en una carpeta nueva que eliges.
   - Además se guarda una copia de cómo estaba todo antes de restaurar.
3. **Ajustes → Comprobar ffmpeg**. Si no lo encuentra, el programa trae el suyo en la carpeta `ffmpeg` junto al .exe.

### 6. Tus escenas de OBS
1. **Colección de escenas → Importar** → el `.json` de tu copia: `OBS\escenas\` de la copia completa, o lo que exportaste en el paso 2 de antes de formatear.
2. **Perfil → Importar** → la carpeta del perfil (`OBS\perfiles\<nombre>`).
3. **Ajustes → Emisión**: vuelve a poner tu clave de emisión, que nunca se copia.
4. Las fuentes de navegador con `file:///D:/ChokyStream/...` funcionan sin tocar nada porque la ruta es la misma.
5. Si alguna sale en blanco, añádela de nuevo con las URLs de `D:\ChokyStream\LEEME.md`:
   - alertas;
   - créditos;
   - los `.html` de `Overlays`, `Overlay Alertas ETC` y los exportados por Choky Studio.

### 7. Otros
- **Python** (para los contadores de `NO BORRAR (Seguidores)`): instálalo de python.org marcando «Add to PATH».
  - Ojo: `iniciar_stream.bat` busca los `.py` en `C:\Users\rafav\Desktop\NO BORRAR`. Cópialos ahí desde `D:\ChokyStream\NO BORRAR (Seguidores)` o cambia la ruta.
- **Social Stream Ninja**: importa `D:\ChokyStream\Social Stream Ninja Settings\social-stream-settings-….data` desde sus ajustes.

## Comprobar que todo funciona
1. OBS abre tu colección y no salen fuentes en rojo ni en blanco.
2. Abre `D:\ChokyStream\03_Alertas\alertas.html` con doble clic. Abajo debe decir **STREAMER.BOT: CONECTADO**.
3. En OBS, añade `#test` al final de la ruta de una fuente de alertas. La alerta tiene que salir y sonar con «Controlar audio mediante OBS».
4. Comprueba la voz de Voicemod en el mezclador de OBS.
5. En Choky Studio:
   - pulsa **Ajustes → Streamer.bot → Probar conexión**;
   - las pestañas tienen tus presets y temas;
   - un stinger se exporta bien.
6. Haz un directo de prueba sin publicar (YouTube «Privado» o Twitch con «Probar»).
