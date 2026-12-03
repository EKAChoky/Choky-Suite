# Revisión de Choky Studio v4.8 (3 de diciembre de 2026)

Pasan las 39 pruebas de `npm test`: las 36 de antes más `v48`, la de las `.cs` ampliada y `fuzz`, que ahora cubre también los 5 tipos nuevos (2104 cambios de opciones).

**Capturas** en `test-out/qa48/`:
- `v48_vistas_previas.png`: los 5 elementos nuevos en la vista previa y en una escena;
- `obs_*.png`: cada uno en su `.html` de OBS;
- `mascota_reactiva_con_audio.mov`: el video hecho con el WAV de prueba.

**Leyenda:**
- ✅ = bien.
- 🔧 = arreglado en esta revisión.
- ⚠️ = pendiente (con el motivo).

## Nuevo en la v4.8
| Qué | Resultado |
|---|---|
| Mascota reactiva con un WAV de prueba (silencio, voz y grito) | ✅ Nivel cada 10 ms: silencio 0,001, voz 0,27, grito 0,95. En el MOV (con alfa y con el audio dentro, 4,50 s), callada casi no cambia (0,10) y hablando (21) o gritando (25) cambia mucho |
| Exacto por fotograma | ✅ El mismo instante da la misma imagen, aunque antes se dibujen otros instantes |
| OBS falso (obs-websocket v5 con contraseña) | ✅ Conecta, lista las entradas en Ajustes y usa la elegida («Shure MV7»): otra entrada no la mueve |
| Sin OBS | ✅ Se queda en reposo y sigue dibujando. Sin errores |
| OBS se cierra y vuelve | ✅ Se reconecta sola |
| Contraseña equivocada | ✅ Ajustes lo dice |
| Micrófono en la vista previa | ✅ Con el micrófono falso de Chrome, el nivel llega |
| Lluvia de emotes | ✅ Emotes de Twitch (lista de Streamer.bot) y de Kick (`[emote:id:nombre]`) con su imagen, y emoji. La imagen que falla → estrella del tema. `!lluvia Kappa` usa la imagen de Kappa. La bomba de regalos da una explosión con la mascota |
| Rendimiento | ✅ 600 emotes a la vez en 1920×1080: 2,3 ms de media y 2,7 ms en el peor 5 % por fotograma (60 fps = 16,7 ms) |
| Lista de eventos | ✅ El más nuevo arriba, se guarda al recargar la fuente y empieza de cero en un día nuevo (6:00) |
| Jarra | ✅ 500 bits = 5, una sub = 5, 100 Kicks = 1 |
| Subathon | ✅ Empieza en 2 h, una sub suma 1 min, `pausa` lo para, `+10` suma 600 s, `sigue` vuelve a bajar y se guarda al recargar |
| Escenas | ✅ Las 5 capas nuevas en una escena: el `.html` se conecta a OBS y a Streamer.bot y recibe eventos |
| Acciones `.cs` | ✅ Las 9 compilan. `choky_lluvia.cs` y `choky_subathon.cs` comprueban que seas el broadcaster o un moderador. Sin archivos, procesos ni registro |
| Nada se ha perdido | ✅ `INVENTARIO_v4.8.md`: 16 pestañas, 60 tipos (55 + 5 nuevos), 33 temas, comparados con 25 versiones: 0 cosas perdidas |
| Español latinoamericano | ✅ Los textos nuevos usan «video», «celular», «micro» |

## Arreglado en esta revisión
1. 🔧 **Los 5 elementos nuevos salían vacíos en OBS** si no se marcaba «Siempre visible». Ahora su `.html` sale siempre visible (`alwaysOn`).
2. 🔧 **Prueba del QR:** con la foto de la perrita en el centro, jsQR no lee el SVG dibujado a 2048 px. Ahora la prueba lo lee también a 1024, 800 o 640 px, como lo vería la cámara de un celular. A 400–1500 px se lee directo.

## Queda pendiente
- ⚠️ **GIF animado en la Mascota reactiva:** se usa el primer cuadro. Al subir una imagen, el kit la convierte en PNG.
- ⚠️ **La foto de la perrita no puede abrir la boca ni cerrar los ojos.** Para eso están las imágenes opcionales «hablando» y «parpadeo». Sin ellas, la boca es un estirón al ritmo de la voz.
- ⚠️ **No probé con un OBS ni un Streamer.bot reales.** El OBS y el Streamer.bot de las pruebas son falsos, pero siguen el protocolo oficial (obs-websocket 5 y Streamer.bot 1.0).
  - **Emotes de YouTube:** dependen de lo que mande tu versión de Streamer.bot.
  - **Primer directo:** mira que la mascota se mueva con tu micro (Ajustes → OBS → «Conectar y ver mis entradas de audio»).
- ⚠️ **La jarra y el subathon son sencillos, como se pidió:** monedas en filas y un reloj con +tiempo.
