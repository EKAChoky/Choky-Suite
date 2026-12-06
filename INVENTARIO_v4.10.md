# Inventario de Choky Studio v4.10

Generado con `npm run inventario -- v4.10` y retocado a mano (si se regenera, hay que reaplicar esos retoques) a partir de la rama `feat/8-docs`, que incluye cambios posteriores al tag. Los resultados de las pruebas están en [QA_v4.10.md](QA_v4.10.md).

## Pestañas (17)

- **Suscripción** (`sub`)
- **QR** (`qr`)
- **Redes** (`redes`)
- **Alertas** (`alertas`)
- **Stream** (`stream`)
- **Rótulos** (`rotulos`)
- **Carteles** (`carteles`)
- **Comentarios** (`comentarios`)
- **Intros y escenas** (`intros`)
- **Stingers** (`stingers`)
- **Efectos** (`efectos`)
- **Escenas** (`escenas`)
- **Pantallas finales** (`finales`)
- **Contador** (`contador`)
- **Temas** (`temas`)
- **Packs** (`packs`)
- **Ajustes** (`ajustes`)

## Tipos de elemento (81) y sus opciones

Los formatos y la disponibilidad como capa dependen del elemento y de los controles de su pestaña. Las marcas «en directo», «Siempre visible» y «pantalla completa» proceden del registro del motor.

### Suscripción

- **Suscripción** (`sub`): panel propio de su pestaña (plataforma, textos, colores, tema, cursor, campana, sonidos, Lista, presets…)

### Alertas

- **Alerta** (`alert`): panel propio de su pestaña (plataforma, textos, colores, tema, cursor, campana, sonidos, Lista, presets…)
- **Alerta con diseño propio** (`alertx`): panel propio de su pestaña (plataforma, textos, colores, tema, cursor, campana, sonidos, Lista, presets…)

### Stream

- **Comandos** (`comandos`): Título · Comandos · Tiempo en pantalla
- **Pausa / Hidratación** (`pausa`): Icono · Título · Texto · Tiempo en pantalla
- **Meta** (`meta`) · en directo (Streamer.bot/chat) · «Siempre visible» en OBS: Título · Actual · Objetivo · Unidad · En OBS, contar sola · Texto al conseguirla · Tiempo en pantalla
- **Último evento** (`ultimo`) · en directo (Streamer.bot/chat) · «Siempre visible» en OBS: Qué mostrar · Texto si aún no hay ninguno · Ejemplo · Ejemplo: sub · Ejemplo: raid · Ejemplo: apoyo · Mostrar la cantidad · Tiempo en pantalla
- **Último evento · Cápsula** (`capsula`) · en directo (Streamer.bot/chat) · «Siempre visible» en OBS: Qué enseñar · Cambiar cada · Animación al cambiar · Poner el tipo antes del nombre · Colores · Color 1 · Color 2 · Brillo suave alrededor · Texto si aún no hay ninguno · Ejemplo · Ejemplo: follow · Ejemplo: apoyo · Ejemplo: raid · Tiempo en pantalla
- **Shoutout** (`shoutout`) · en directo (Streamer.bot/chat): Título · Texto · Nombre · Plataforma · En OBS, salir también al recibir un raid · Tiempo en pantalla
- **Pregunta al chat** (`pregunta`) · en directo (Streamer.bot/chat) · «Siempre visible» en OBS: Pregunta · Opciones · Texto de abajo · Contar votos del chat · Tiempo en pantalla
- **Créditos** (`creditos`) · en directo (Streamer.bot/chat) · pantalla completa: Textos · Texto pequeño de arriba · Título · Cierre · Debajo del cierre · Secciones en este orden · Imagen arriba · Marco de la imagen · Ritmo y texto · Velocidad general · Espacio entre secciones · Tamaño del título · Tamaño de los títulos de sección · Tamaño de los nombres · Espacio entre letras · Altura de línea · Columnas de nombres · Alineación · Al terminar, esperar 5 s y desvanecerse · Duración del desvanecido final · Sin desvanecer: segundos quieto al final · Aspecto · Fondo · Colores · Color 1 · Color 2 · Color de los nombres · Color secundario · Títulos de sección · Fuente de los títulos · Con tema, usar su fuente en los títulos · Fuente de los nombres · Partículas del tema de fondo · Tamaño general · Datos · Archivo de datos
- **Saludo** (`saludo`) · en directo (Streamer.bot/chat): De dónde salen · Twitch · YouTube · Kick · Ignorar · Espera mínima entre saludos · Máximo a la vez · Enseñar lo que escribió · Antes del mensaje · Si no se enseña el mensaje · Icono · Colores · Color 1 · Color 2 · Entrada y salida · Partículas y brillo del tema · Nombre · Plataforma · Mensaje · Tiempo en pantalla
- **Contador de retos** (`retos`) · en directo (Streamer.bot/chat) · «Siempre visible» en OBS: Nombre · Número para empezar · Hacer caso a cualquier contador · Icono · Color del número · Colores del fondo · Color 1 · Color 2 · Duración
- **Top del directo** (`top`) · en directo (Streamer.bot/chat) · «Siempre visible» en OBS: Título · Qué mostrar · Cuántos por lista · Segundos por lista · Duración
- **Barra de hype** (`hype`) · en directo (Streamer.bot/chat) · «Siempre visible» en OBS: Título · Texto al llegar arriba · Se enfría · Puntos por mensaje del chat · Fuerza de los eventos · Duración
- **Mascota reactiva (PNGTuber)** (`mascota_rx`) · «Siempre visible» en OBS: Imagen · Imagen · Imagen «hablando» · Imagen «parpadeo» · Entrada del micro en OBS · Rebote · Escala / pulso · Boca · Brillo / aura del tema · Temblor al gritar · Inclinación · Saltito al empezar a hablar · Partículas del tema al gritar · Sensibilidad · Umbral · Ataque · Caída · Intensidad máxima · Desde cuándo es un grito · Oscurecer cuando estoy callado · Cuánto se oscurece callada · Cuánto brilla al hablar · Velocidad del cambio · En reposo: respira, parpadea · Marco · Sombra · Duración
- **Lluvia de emotes** (`emotes`) · en directo (Streamer.bot/chat) · «Siempre visible» en OBS · pantalla completa: El chat · Reaccionar a cada emote o emoji del chat · Estilo de los emotes del chat · También los emoji · Máximo por mensaje · Espera por persona · Twitch · YouTube · Kick · Ignorar · Combo · Ventana del combo · !lluvia y eventos · Estilo de !lluvia · Lluvia grande con los eventos · En los eventos caen · Estilo de los eventos · Cómo se ven · Tamaño · Velocidad · Cuánto duran · Giro · Estela · Brillo · Dónde salen · Caja: X · Caja: Y · Caja: ancho · Caja: alto · Máximo a la vez · Gravedad · Rebote en el suelo · Que choquen entre ellos · Duración
- **Lista de eventos** (`eventos`) · en directo (Streamer.bot/chat) · «Siempre visible» en OBS: Cuántos se ven · Estilo · El más nuevo va · Título · Texto del título · Icono de la plataforma · Duración
- **Jarra de apoyos** (`jarra`) · en directo (Streamer.bot/chat) · «Siempre visible» en OBS: Título · Meta · Solo bits · Cuándo se ve · Cómo entra · Cómo se va · Tiempo en pantalla después de la última moneda · Monedas por sub / regalo · Monedas por cada dólar de Super Chat · Monedas por follow · Duración
- **Temporizador subathon** (`subathon`) · en directo (Streamer.bot/chat) · «Siempre visible» en OBS: Título · Tiempo al empezar · Por cada sub o regalo · Por cada 100 bits o Kicks · Por cada dólar de Super Chat · Por raid · Por follow · Duración
- **Chat en pantalla** (`chatbox`) · en directo (Streamer.bot/chat) · «Siempre visible» en OBS: Estilo · Animación de entrada · Mensajes a la vez · Los mensajes se desvanecen a los · Ancho · Color de los nombres · Twitch · YouTube · Kick · Ignorar · Duración
- **Pared de emojis** (`pared`) · en directo (Streamer.bot/chat) · «Siempre visible» en OBS · pantalla completa: Columnas · Tamaño · Emojis de la pared
- **Sonando ahora** (`musica`) · en directo (evento `musica` de Streamer.bot) · «Siempre visible» en OBS: Mostrar portada · Mostrar barra de progreso · Tamaño · Alineación del texto · Estilo · Modo demo en OBS

### Efectos

- **Destello blanco** (`fx_flash`) · pantalla completa: Forma · Color · Tamaño · Intensidad · Duración
- **Fuga de luz** (`fx_leak`) · pantalla completa: Color · Tamaño · Intensidad · Duración
- **Glitch (RGB y bloques)** (`fx_glitch`) · pantalla completa: Cambios por segundo · Color · Tamaño · Intensidad · Duración
- **Líneas de velocidad (anime)** (`fx_speed`) · pantalla completa: Dónde · Dónde · Hueco en el centro · Color · Tamaño · Intensidad · Duración
- **Impacto (cómic)** (`fx_impact`) · pantalla completa: Texto · Dónde · Dónde · Color · Tamaño · Intensidad · Duración
- **Viñeta que late** (`fx_vignette`) · pantalla completa: Latidos por minuto · Color · Tamaño · Intensidad · Duración
- **Marco de cámara / REC** (`fx_rec`) · pantalla completa: Texto · Color · Tamaño · Intensidad · Duración
- **Lluvia de partículas del tema** (`fx_particles`) · pantalla completa: Color · Tamaño · Intensidad · Duración
- **Explosión de confeti** (`fx_confetti`) · pantalla completa: Dónde · Dónde · Color · Tamaño · Intensidad · Duración
- **Humo** (`fx_smoke`) · pantalla completa: Dónde · Dónde · Color · Tamaño · Intensidad · Duración
- **Polvo / motas** (`fx_dust`) · pantalla completa: Color · Tamaño · Intensidad · Duración
- **Chispas** (`fx_sparks`) · pantalla completa: Dónde · Dónde · Color · Tamaño · Intensidad · Duración
- **Círculo de enfoque** (`fx_focus`) · pantalla completa: Dónde · Dónde · Oscuridad de fuera · Color · Tamaño · Intensidad · Duración
- **Flechas y señales** (`fx_arrows`) · pantalla completa: Señal · La flecha viene de · Dónde · Dónde · Color · Tamaño · Intensidad · Duración
- **Emojis que saltan** (`fx_emojis`) · pantalla completa: Emojis · Color · Tamaño · Intensidad · Duración
- **Texto 3D** (`texto3d`) · pantalla completa: Texto · Grosor de la letra · Material · Color · Profundidad · Bisel · Cámara · Vueltas · Sombras · Tamaño · Duración
- **Logo 3D** (`logo3d`) · pantalla completa: Tu logo · Material · Color · Profundidad · Bisel · Cámara · Vueltas · Sombras · Tamaño · Duración

### Intros y escenas

- **Fondo con parallax** (`parallax`) · «Siempre visible» en OBS · pantalla completa: Cámara · Cuánto se mueve · Capa 1 · Capa 2 · Capa 3 · Capa 4 · Largo del bucle
- **Intro** (`intro`) · pantalla completa: Texto grande · Texto pequeño · Imagen · Fondo · Duración · Cápsula animada detrás del avatar · Final quieto
- **Transición (stinger)** (`stinger`) · pantalla completa: Duración · Dirección · En el medio
- **Empezando pronto** (`empezando`) · «Siempre visible» en OBS · pantalla completa: Título · Texto · Empezamos a las · Cuenta atrás hasta esa hora · Mascota · Fondo · Largo del bucle
- **Vuelvo enseguida** (`vuelvo`) · «Siempre visible» en OBS · pantalla completa: Título · Texto · Mascota · Fondo · Largo del bucle
- **Fin del directo** (`findirecto`) · «Siempre visible» en OBS · pantalla completa: Título · Texto · Mascota · Fondo · Largo del bucle
- **Cuenta regresiva** (`cuenta`): Desde · Título · Texto al final
- **Fondo túnel** (`tunel`) · «Siempre visible» en OBS · pantalla completa: panel propio de su pestaña (plataforma, textos, colores, tema, cursor, campana, sonidos, Lista, presets…)
- **Relleno para vertical** (`tunelv`) · «Siempre visible» en OBS · pantalla completa: Hueco · Tamaño del hueco · Esquinas redondeadas · Marco alrededor del hueco · Color del marco · Sombra alrededor del hueco

### QR

- **QR** (`qr`): Enlace · Enlace propio · Título · Subtítulo · Marco con título · Módulos · Ojos · Colores del QR · Color 1 · Color 2 · Invertido · Imagen en el centro · Imagen del centro · Tamaño de la imagen · Corrección de errores · Aparición de los módulos · Brillo que late · Tamaño del QR · Tiempo en pantalla

### Redes

- **Una red** (`red`): Red · Texto propio · Tiempo abierta · Dirección · Velocidad de entrada y salida · Redondeo de la barra · Sombra · Barra y texto · Largo de la barra · Largo fijo · Largo mínimo · Largo máximo · Margen del texto · Margen del texto · Tamaño del texto · Si un texto largo no cabe
- **Secuencia de redes** (`redes_seq`) · «Siempre visible» en OBS: Redes y orden · Segundos por red · Pausa entre redes · Dirección · Velocidad de entrada y salida · Redondeo de la barra · Sombra · Barra y texto · Largo de la barra · Largo fijo · Largo mínimo · Largo máximo · Margen del texto · Margen del texto · Tamaño del texto · Si un texto largo no cabe
- **Barra de redes** (`redes_barra`) · «Siempre visible» en OBS: Redes y orden · Segundos por red · Duración · Mostrar el usuario de la red iluminada · Sombra · Barra y texto · Largo de la barra · Largo fijo · Largo mínimo · Largo máximo · Margen del texto · Margen del texto · Tamaño del texto · Si un texto largo no cabe
- **Rotador** (`redes_rot`) · «Siempre visible» en OBS: Redes y orden · Segundos por red · Duración · Dirección · Velocidad de entrada y salida · Redondeo de la barra · Sombra · Barra y texto · Largo de la barra · Largo fijo · Largo mínimo · Largo máximo · Margen del texto · Margen del texto · Tamaño del texto · Si un texto largo no cabe

### Rótulos

- **Rótulo inferior** (`inferior`): Nombre / texto grande · Texto pequeño · Tiempo en pantalla
- **Ubicación** (`ubicacion`): Lugar · Región / país · Línea extra · Tiempo en pantalla
- **Noticia** (`noticia`): Etiqueta · Color de la etiqueta · Titular · Fuente · Tiempo en pantalla
- **Ficha de juego** (`ficha`): Título del juego · Plataformas · Fecha de salida · Precio · Género · Portada · Tiempo en pantalla
- **Calificación** (`nota`): Nota · Sobre · Decimales · Texto de arriba · Veredicto · Indicador · Tiempo en pantalla
- **Comparativa** (`comparativa`): Título · Columna A · Columna B · Filas · Tiempo en pantalla
- **Llamada a redes** (`llamada`): Red · Texto pequeño de arriba · Texto propio · Tiempo abierta · Dirección
- **Recordatorio Like / Suscribe** (`recordatorio`): Texto del like · Texto del botón · Texto después del clic · Color del botón · Campana · Tiempo en pantalla
- **Título de capítulo** (`capitulo`): Palabra de arriba · Número · Título · Capítulos para el lote · Tiempo en pantalla

### Contador

- **Contador** (`contador`) · «Siempre visible» en OBS: panel propio de su pestaña (plataforma, textos, colores, tema, cursor, campana, sonidos, Lista, presets…)

### Pantallas finales

- **Pantalla final de YouTube** (`endscreen`) · pantalla completa: Texto sobre el video 1 · Texto sobre el video 2 · Texto junto al círculo · Ver guías en la vista previa · Fondo · Duración
- **Gracias por ver** (`gracias`) · pantalla completa: Título · Texto · Mascota · Fondo · Duración

### Comentarios

- **Comentario** (`comentario`) · «Siempre visible» en OBS: Red social · Nombre de quien comenta · Comentario · Tiempo · Likes · Aspecto · Ancho máximo de la burbuja · Foto de perfil · Sombra · Ajustar ancho al texto · Like marcado desde el principio · Verificado · Animación · Entrada · Los likes cuentan hacia arriba · El like se marca con un pequeño salto · Duración

### Carteles

- **Consejo** (`cartel_consejo`): Texto · Etiqueta · Titular · Estilo · Colores · Caja · Texto · Acento · Borde · Texto sobre el acento · Borde · Grosor del borde · Esquinas · Opacidad de la caja · Sombra · Inclinación · Letra y tamaño · Fuente · …u otra fuente instalada · Grosor de la letra · Tamaño del texto · Ancho máximo · Relleno · Espacio entre letras · Altura de línea · Todo en mayúsculas · Ayuda de lectura · Tiempo · Tiempo en pantalla · Movimiento suave mientras está quieto
- **Capítulo** (`cartel_capitulo`): Texto · Etiqueta · Número · Total · Título · Subrayado discontinuo que se dibuja · Ancho mínimo de la banda · Serie · Estilo · Colores · Caja · Texto · Acento · Borde · Texto sobre el acento · Borde · Grosor del borde · Esquinas · Opacidad de la caja · Sombra · Inclinación · Letra y tamaño · Fuente · …u otra fuente instalada · Grosor de la letra · Tamaño del texto · Ancho máximo · Relleno · Espacio entre letras · Altura de línea · Todo en mayúsculas · Ayuda de lectura · Tiempo · Tiempo en pantalla · Movimiento suave mientras está quieto
- **Dato grande** (`cartel_dato`): Texto · Dato · Texto de abajo · Inclinación de la caja pequeña · Estilo · Colores · Caja · Texto · Acento · Borde · Texto sobre el acento · Borde · Grosor del borde · Esquinas · Opacidad de la caja · Sombra · Inclinación · Letra y tamaño · Fuente · …u otra fuente instalada · Grosor de la letra · Tamaño del texto · Ancho máximo · Relleno · Espacio entre letras · Altura de línea · Todo en mayúsculas · Ayuda de lectura · Tiempo · Tiempo en pantalla · Movimiento suave mientras está quieto
- **Noticia / Foco** (`cartel_noticia`): Texto · Fuente / pie · Imagen · Meter la imagen también en el video · Ancho del marco · Alto del marco · Esquinas que señalan una zona · Zona: X · Zona: Y · Zona: ancho · Zona: alto · Pegatina inclinada · Texto de la pegatina · Inclinación de la pegatina · Oscurecer alrededor del marco · Oscuridad · Estilo · Colores · Caja · Texto · Acento · Borde · Texto sobre el acento · Borde · Grosor del borde · Esquinas · Opacidad de la caja · Sombra · Inclinación · Letra y tamaño · Fuente · …u otra fuente instalada · Grosor de la letra · Tamaño del texto · Ancho máximo · Relleno · Espacio entre letras · Altura de línea · Ayuda de lectura · Tiempo · Tiempo en pantalla · Movimiento suave mientras está quieto
- **Palabra clave** (`cartel_palabra`): Texto · Palabra · Estilo · Colores · Caja · Texto · Acento · Borde · Texto sobre el acento · Borde · Grosor del borde · Esquinas · Opacidad de la caja · Sombra · Inclinación · Letra y tamaño · Fuente · …u otra fuente instalada · Grosor de la letra · Tamaño del texto · Ancho máximo · Relleno · Espacio entre letras · Altura de línea · Todo en mayúsculas · Ayuda de lectura · Tiempo · Tiempo en pantalla · Movimiento suave mientras está quieto
- **Paso / Lista** (`cartel_paso`): Texto · Formato · Palabra antes del número · Número · Texto · Serie · Estilo · Colores · Caja · Texto · Acento · Borde · Texto sobre el acento · Borde · Grosor del borde · Esquinas · Opacidad de la caja · Sombra · Inclinación · Letra y tamaño · Fuente · …u otra fuente instalada · Grosor de la letra · Tamaño del texto · Ancho máximo · Relleno · Espacio entre letras · Altura de línea · Todo en mayúsculas · Ayuda de lectura · Tiempo · Tiempo en pantalla · Movimiento suave mientras está quieto
- **Antes / Después** (`cartel_antes`): Texto · Etiqueta 1 · Antes · Etiqueta 2 · Después · Estilo · Colores · Caja · Texto · Acento · Borde · Texto sobre el acento · Borde · Grosor del borde · Esquinas · Opacidad de la caja · Sombra · Inclinación · Letra y tamaño · Fuente · …u otra fuente instalada · Grosor de la letra · Tamaño del texto · Ancho máximo · Relleno · Espacio entre letras · Altura de línea · Todo en mayúsculas · Ayuda de lectura · Tiempo · Tiempo en pantalla · Movimiento suave mientras está quieto
- **Cita** (`cartel_cita`): Texto · Cita · Autor · Estilo · Colores · Caja · Texto · Acento · Borde · Texto sobre el acento · Borde · Grosor del borde · Esquinas · Opacidad de la caja · Sombra · Inclinación · Letra y tamaño · Fuente · …u otra fuente instalada · Grosor de la letra · Tamaño del texto · Ancho máximo · Relleno · Espacio entre letras · Altura de línea · Ayuda de lectura · Tiempo · Tiempo en pantalla · Movimiento suave mientras está quieto
- **Subtítulo destacado** (`cartel_sub`): Texto · Subtítulo · Placa oscura detrás · Estilo · Colores · Caja · Texto · Acento · Borde · Texto sobre el acento · Esquinas · Opacidad de la caja · Sombra · Inclinación · Letra y tamaño · Fuente · …u otra fuente instalada · Grosor de la letra · Tamaño del texto · Ancho máximo · Relleno · Espacio entre letras · Altura de línea · Todo en mayúsculas · Ayuda de lectura · Tiempo · Tiempo en pantalla · Movimiento suave mientras está quieto

### Stingers

- **Stinger a medida** (`stg`) · pantalla completa: Forma · Tu PNG · Movimiento · Dirección · Cómo descubre la escena nueva · Copias · Tamaño al aparecer · Giro mientras crece · Escalonado · Estela · Color · Relleno · Color 1 · Color 2 · Contorno · Color del contorno · Sombra · Partículas del tema en el corte · En el medio · Mi logo · Tiempo · Duración · Punto de corte · Curva · Vista previa

### Escenas

- **Mi mascota** (`sc_mascot`): Postura
- **Cuenta atrás hasta una hora** (`sc_clock`): Hora de empezar · Texto de arriba · Texto al llegar a cero · Minutos que se ven en la vista previa / video
- **Zona de alertas** (`sc_alertas`) · en directo (Streamer.bot/chat): Alerta de ejemplo
- **Escena** (`scene`) · pantalla completa: panel propio de su pestaña (plataforma, textos, colores, tema, cursor, campana, sonidos, Lista, presets…)

## Temas (33)

`none` Ninguno (—) · `vice` Vice City (juegos) · `ocarina` Ocarina (juegos) · `consola` Verde Consola (juegos) · `bloques` Bloques (juegos) · `terror` Terror (juegos) · `espartano` Espartano (juegos) · `raiders` Raiders (juegos) · `arcade` Arcade Retro (juegos) · `manada` La Manada (marca) · `amarillo` Amarillo (marca) · `hito` Hito del canal (marca) · `navidad` Navidad (fiestas) · `anonuevo` Año Nuevo (fiestas) · `reyes` Día de Reyes (fiestas) · `sanvalentin` San Valentín (fiestas) · `mujer` Día de la Mujer (fiestas) · `patricio` San Patricio (fiestas) · `carnaval` Carnaval (fiestas) · `pascua` Pascua (fiestas) · `nino` Día del Niño (fiestas) · `madre` Día de la Madre (fiestas) · `padre` Día del Padre (fiestas) · `canada` Día de Canadá (fiestas) · `gamer` Día del Gamer (fiestas) · `patrias` Fiestas Patrias (fiestas) · `halloween` Halloween (fiestas) · `muertos` Día de Muertos (fiestas) · `lago` Lago y Montaña (vlog) · `cueva` Cueva (vlog) · `playa` Playa (vlog) · `nieve` Nieve (vlog) · `ciudad` Ciudad (vlog)

## Formatos

- **Video y audio.** MOV con alfa (QuickTime Animation), ProRes 4444 (`.mov`), WebM VP9 con alfa, MP4 y WAV. ProRes y WebM requieren la app de escritorio y FFmpeg. El MP4 puede quedar sin audio si el navegador carece de AAC.
- **Imágenes.** PNG, secuencia PNG en ZIP y SVG en QR. GIF, APNG y WebP animados aparecen como recursos de entrada, por ejemplo en la Jarra de apoyos.
- **OBS y datos.** HTML para fuente de navegador, JSON para presets y listas y ZIP para la copia «Mi setup».
- **Adobe.** Efectos genera `.prfpset` para Premiere. Carteles incluye un flujo con script `.jsx` para generar `.mogrt` desde After Effects.
- **Social Stream Ninja.** El editor de Stream permite copiar el CSS personalizado o un enlace para una fuente de navegador.

## Botones de exportación con nombre propio

- Exportar con mi audio… (WAV, MP3 o MP4)
- PNG del QR (2048 px, fondo blanco)
- PNG del QR (transparente)
- SVG del QR
- Exportar MP4 (bucle del túnel)
- Exportar serie numerada (un archivo por línea)

## Acciones de Streamer.bot (.cs)

- `choky_alerta_propia.cs`
- `choky_esquina.cs`
- `choky_lluvia.cs`
- `choky_meta.cs`
- `choky_probar.cs`
- `choky_retos.cs`
- `choky_saltar.cs`
- `choky_shoutout.cs`
- `choky_subathon.cs`

## Opciones que cambiaron de forma a propósito (siguen funcionando)

- `creditos.chatTop`: v4.3.2: ahora es la fila «Más activo del chat» de las secciones (el ajuste viejo se convierte solo)
- `creditos.legend`: v4.3.2: ahora es la fila «Leyenda Twitch / YouTube / Kick» de las secciones (se convierte sola)
- `creditos.colorMode = tema`: v4.3.2: «tema» cuenta como «Los del tema» (auto)
- `saludo.colorMode = tema`: v4.3.2: «tema» cuenta como «Los del tema» (auto)

## Comparación con el tag v4.10

El generador informó cero pérdidas entre los tipos, campos, valores, temas, pestañas y formatos que compara. La comparación inspecciona el código.
