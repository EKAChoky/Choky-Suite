# Revisión a fondo de Choky Studio v4.7 (3 de diciembre de 2026)

Revisé todo el programa con pruebas automáticas, la mayoría con la app de verdad en un navegador sin ventana y exportaciones reales con ffmpeg:

- 36 pruebas, entre ellas 5 nuevas: `v47`, `fuzz`, `cs`, `inventario` y la comprobación del `.zip`;
- 100 casos de calidad;
- 1955 cambios de opciones;
- 6 horas de directo simuladas;
- copia de seguridad → restaurar;
- la edición para compartir.

**Capturas** en `test-out/qa47/`:
- `mascota_en_todas_partes.png`: la perrita en cada pestaña, la dibujada y la foto original;
- `directo6h_*.png`: Alertas, Saludo y Escena después de 6 h;
- `compartir_ajustes.png`: la edición para compartir arranca limpia;
- `qa_pestanas.png`, `qa_elementos.png`, `qa_4k.png` y `tab_*.png`: todas las pestañas y elementos, y el detalle a 4K.

**Leyenda:**
- ✅ = bien.
- 🔧 = arreglado en esta revisión.
- ⚠️ = queda pendiente (con el motivo).
- ➖ = no aplica.

## Arreglado en esta revisión
1. 🔧 **Un error de sintaxis rompía toda la app sin aviso.** Un comentario `//` a mitad de línea se tragó el resto del código. El build ahora compila cada `<script>` y se para si algo no compila.
2. 🔧 **`choky_alerta_propia.cs`:** usaba una función local de C# 7, que no compila con el compilador de .NET Framework. Ahora es un método normal. Las 7 acciones compilan y no piden permisos peligrosos.
3. 🔧 **QR con la perrita en el centro:**
   - **Problema:** la foto llenaba el hueco (recortada) y el PNG a 2048 px no se leía con jsQR.
   - **Arreglo:** ahora va entera dentro del hueco.
   - **Prueba:** también se lee reducido a 1024 px, como lo ve la cámara de un celular.
4. 🔧 **Mascota:** el saltito al saludar tenía picos (valor absoluto) y la respiración no cuadraba con el saludo. Ahora todo es suave y la mascota se repite exacta cada 3,6 s.
5. 🔧 **Edición para compartir:** se colaba la invitación de Discord de Mi perfil. Ahora se cambia por discord.gg/tucanal, y el build se para si vuelve a aparecer.

## Comprobaciones generales
| Qué | Resultado |
|---|---|
| Nada se ha perdido (v3.0 → v4.6.1) | ✅ `INVENTARIO_v4.7.md`: 16 pestañas, 55 tipos, 33 temas y todas sus opciones, comparados con las 24 etiquetas de git. Solo 4 cambios hechos a propósito en la v4.3.2, que se convierten solos |
| Todas las pruebas anteriores (`npm test`) | ✅ 31 pruebas OK. `test.mjs` falló una vez al correr seguida de todas las demás (la descarga del MOV de 237 MB tardó más de lo esperado) y pasó sola. Es el mismo caso de tiempos de la v4.6 |
| Cambiar cada opción y volver | ✅ `fuzz`: cada desplegable y casilla de cada tipo de 10 pestañas, ida y vuelta (1955 cambios), más cambiar de tipo ida y vuelta. Nunca queda la vista previa vacía y no hay errores |
| Saltos, fluidez, sonido, escala 4K, bandas (100 casos) | ✅ Igual que en la v4.5. Los avisos que quedan son a propósito (ver abajo) |
| Fluidez de la vista previa | ✅ Media de ~3 ms por fotograma a 1280×720 (60 fps = 16,7 ms) |
| Nitidez 4K | ✅ Texto y formas son vectores. La perrita mide 885 px de alto y en 4K se dibuja a ≤ ~700 px: nunca se agranda |
| Transparencia | ✅ PNG/MOV/ProRes/WebM con alfa (pruebas `test`, `v44`, `v46`). El hueco del Relleno vertical es 100 % transparente |
| Directo de 6 h (reloj ×120, Streamer.bot falso) | ✅ Alertas: 1,8 → 1,9 MB y 22 nodos fijos. Saludo: 2,0 → 2,2 MB y 21 nodos, con 708 saludos. Escena: 2,4 → 3,7 MB y 21 nodos. Sin errores. CPU del 2–3 % de un núcleo (33 % la escena, con el reloj ×120) |
| Streamer.bot | ✅ Eventos, Ciri - Alertas, chat, comandos y reconexión (pruebas `alerts`, `alertx`, `ciri`, `stream`, `stream2`, `scene-live`) con el Streamer.bot falso |
| Acciones .cs | ✅ Las 7 compilan con el csc de .NET Framework 4. Sin archivos, procesos ni registro; solo `choky_shoutout.cs` usa la red, y solo para la API pública de Kick |
| Copia → restaurar en un perfil vacío | ✅ Vuelven el perfil, la mascota elegida, las escenas y los 35 grupos de datos. «Mi setup» (copia completa en carpeta o .zip, y restaurar) sigue OK en la prueba `v45` |
| Español latinoamericano | ✅ Ni «vídeo» ni «móvil» ni «ordenador» en la interfaz, el código ni las guías. Queda «pulsa» en unas guías (se entiende igual en Latinoamérica) |
| Edición para compartir | ✅ Arranca con «TuCanal» y @tucanal, sin la perrita, y todas las pestañas dibujan. El .zip pesa 58,6 MB, abre con doble clic y no lleva datos personales (comprobado también dentro del .exe) |

## Pestaña por pestaña
| Pestaña | Funciona | Mascota | Exportar | OBS | Notas |
|---|---|---|---|---|---|
| Suscripción | ✅ | ➖ | ✅ MOV/ProRes/WebM/MP4/PNG, Lista | ✅ | |
| QR | ✅ | 🔧 | ✅ PNG/SVG/MOV | ✅ | La perrita va entera en el centro |
| Redes (4 tipos) | ✅ | ➖ | ✅ | ✅ | Prueba de cambiar de modo ida y vuelta OK |
| Alertas | ✅ | ✅ | ✅ | ✅ | La perrita asoma y saluda |
| Stream (12 tipos) | ✅ | ✅ | ✅ | ✅ | El Saludo lleva la perrita como icono por defecto; Créditos puede usar «Mi mascota» |
| Rótulos (9) | ✅ | ➖ | ✅ | ✅ | |
| Carteles (9) | ✅ | ➖ | ✅ (y .mogrt) | ✅ | |
| Comentarios | ✅ | ➖ | ✅ | ✅ | |
| Intros y escenas | ✅ | ✅ | ✅ | ✅ | Intro, Empezamos pronto, Vuelvo, Cuenta y Fin de directo con la perrita; Fondo túnel y Relleno vertical OK |
| Stingers | ✅ | ✅ (logo «mascota») | ✅ | ✅ | |
| Escenas | ✅ | ✅ (capa «Mi mascota») | ✅ OBS/MOV/MP4/PNG | ✅ | Capas libres de la v4.6.1 OK |
| Pantallas finales | ✅ | ✅ | ✅ | ✅ | |
| Contador | ✅ | ➖ | ✅ | ✅ | |
| Temas | ✅ | ➖ | ✅ | ➖ | |
| Packs | ✅ | ➖ | ✅ ZIP | ➖ | |
| Ajustes | ✅ | 🔧 selector nuevo | ✅ copia .json / Mi setup | ➖ | Mascota: perrita animada, foto original, dibujada o la tuya |

## Avisos de la revisión que son a propósito (no son fallos)
- **Saltos:**
  - el Contador cambia de cifra cada segundo (existe «Dígitos que ruedan»);
  - la máquina de escribir y el palabra a palabra de Carteles;
  - los brillos de Saludo con Vice City;
  - la caja de Subtítulos, que crece con cada palabra.
- **«Sonido sin movimiento»:** el whoosh suena 0,05 s antes de moverse y la salida de Carteles suena con una salida suave.
- **«Bandas»** en los fondos oscuros y lisos de Créditos y Stinger: en ProRes o WebM no se notan.
- **«Escala 4K» de 1–3 %** en Alertas (la foto de la perrita tiene el borde semitransparente) y en Capítulo con Vice City (partículas sueltas).

## Queda pendiente
- ⚠️ **Fluidez real en OBS:** depende de la tarjeta gráfica (lo medí en Chrome sin pantalla). En las fuentes que no están en pantalla, usa «Apagar fuente cuando no sea visible».
- ⚠️ **Bandas en MP4:** el H.264 a 8 bits puede marcar bandas en fondos muy oscuros. Para Premiere, ProRes o WebM.
- ⚠️ **Edición para compartir sin firmar:** Windows avisa la primera vez («Más información → Ejecutar de todas formas», explicado en el LEEME). Para quitar el aviso hace falta un certificado de firma de código, que es de pago.
- ⚠️ **El directo de 6 horas es una simulación** (reloj acelerado ×120). En el directo real conviene vigilar la primera vez el «Administrador de tareas» de OBS.
