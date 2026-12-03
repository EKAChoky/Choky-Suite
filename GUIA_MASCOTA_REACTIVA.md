# Mascota reactiva (PNGTuber) — guía (Choky Studio v4.8)

Tu mascota reacciona a tu voz en el directo: rebota, crece un poco, «habla», brilla con los colores del tema, tiembla y suelta
partículas cuando gritas. Callada respira, parpadea y (tu perrita) saluda con la pata de vez en cuando.

## 1. Activar el servidor WebSocket de OBS (una sola vez)
1. En OBS: **Herramientas → Ajustes del servidor WebSocket**.
2. Marca **Habilitar servidor WebSocket**. Puerto: **4455**.
3. **Habilitar autenticación**: recomendado. Pulsa «Mostrar información de conexión» y copia la **contraseña**.
4. Pulsa **Aplicar**.

## 2. Conectar Choky Studio con OBS
1. Choky Studio → **Ajustes → OBS (WebSocket)**: dirección `127.0.0.1`, puerto `4455` y la contraseña.
2. Pulsa **«Conectar y ver mis entradas de audio»** y habla un poco. Sale la lista de tus entradas de audio con su nivel en dB (por ejemplo «Mic/Aux (-18 dB)» o el nombre de tu Shure). La que se mueve al hablar es tu micro.
3. Si dice que **pide contraseña** o que **no es correcta**, cópiala otra vez desde OBS.

## 3. Crear la mascota
1. Pestaña **Stream → «Mascota reactiva (PNGTuber)»**.
2. **Imagen:**
   - «Mi mascota»: tu perrita, o la que elijas en Mi perfil;
   - «La mascota dibujada»;
   - «Otra imagen»: un PNG o GIF transparente. Del GIF se usa el primer cuadro.
3. **Opcional:**
   - imagen **«hablando»** (boca abierta): sale cuando hablas;
   - imagen **«parpadeo»**: sale al parpadear.

   Sin imagen «hablando», la mascota se estira un poco al ritmo de tu voz.
4. **Entrada del micro en OBS:** escribe el nombre exacto (se autocompleta con la lista de Ajustes). Si la dejas vacía, se elige sola la que parezca un micro.
5. **Estilos** (se pueden combinar): rebote, escala/pulso, boca, brillo/aura del tema, temblor al gritar, inclinación, saltito al empezar a hablar y partículas del tema al gritar.
6. **Ajustes de la voz:**
   - **Sensibilidad:** más alta = reacciona con menos volumen.
   - **Umbral (puerta de ruido):** por debajo de esos dB no se mueve. Súbelo si se mueve con el ruido del ventilador o del teclado.
   - **Ataque y caída:** lo rápido que sube y baja (suavizado).
   - **Intensidad máxima:** cuánto se mueve como mucho.
   - **«Desde cuándo es un grito»:** a partir de ese nivel tiembla y salen partículas.
7. **Pruébalo:** pulsa **«🎤 Probar con mi micrófono»** y habla: la vista previa reacciona en vivo. Sin micrófono, la vista previa usa una voz de ejemplo.
8. **Tamaño, posición, marco y sombra:**
   - marco: sin marco, o círculo con el color del tema;
   - tema, y Temas dinámicos: Exportar → OBS.

## 4. Ponerla en OBS
1. Pulsa **«Descargar para OBS (.html)»**. Siempre está visible, no hace falta marcar nada.
2. En OBS: **Fuente → Navegador → Archivo local** → el `.html`, a **1920 × 1080**.
3. Si OBS no está conectado (servidor apagado o contraseña mal), la mascota se queda en reposo: nunca sale un error en pantalla.
4. Si cierras OBS o se reinicia el servidor, se vuelve a conectar sola (cada 1–5 s).

También puedes ponerla como **capa de Escenas**: «Añadir → Mascota reactiva (PNGTuber)». La escena se conecta a OBS igual.

## 5. Videos: «Exportar con mi audio»
1. Pulsa **«Exportar con mi audio…»** y elige tu voz grabada: WAV, MP3 o un MP4 con audio.
2. Sale un video tan largo como tu audio, con la mascota reaccionando fotograma a fotograma. El formato es el de Exportar: MOV con transparencia, ProRes 4444, WebM o MP4.
3. El audio va **dentro** del video.
4. Ponlo en Premiere encima de tu grabación: va sincronizado desde el primer fotograma.
