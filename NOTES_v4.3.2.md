# Notas de la v4.3.2 (2 de diciembre de 2026)

## Copia de la versión anterior
La v4.3.1 está guardada con la etiqueta git `v4.3.1` y en `releases/v4.3.1/`.

**Aviso:** al empezar, una compilación se hizo con el número de versión todavía en 4.3.1 y sobrescribió `releases/v4.3.1/BotonesSuscripcion-v4.3.1.html` con el código a medio hacer.
- Lo regeneré enseguida desde la etiqueta `v4.3.1`, con una copia de trabajo aparte. El `.exe` de la v4.3.1 no se tocó.
- Desde entonces, la versión se sube **antes** de la primera compilación.

## Decisiones

**Saludo:**
- «Colores» tiene dos opciones:
  - **«Los del tema»**, la nueva por defecto: con tema manda el tema y con «Ninguno» se ve como siempre.
  - **«Siempre los míos»**: el tema solo pone efectos.
- El valor viejo `colorMode:'tema'` cuenta como «Los del tema».
- La entrada y la salida van por tema (`SAL_TMOT`), por ejemplo Vice = desliza, Navidad = cae, Arcade = glitch. «Cae» es la de siempre.
- Con varios saludos a la vez, primero se dibujan los efectos de todos y después las píldoras, para que las palmeras de uno no tapen el texto de otro.
- El .html de OBS pone `c._cue` (`cueSnd` en `obs.js`). El Saludo lo llama cada vez que entra otro saludo, así suena cada uno.

**Créditos:**
- Las secciones son filas (`crRows`). Las de la v4.3 se convierten solas: se añaden Título, Leyenda (según el ajuste viejo «Leyenda»), Más activo (según «Destacar») y Cierre.
- La línea de tiempo (`crPlan`) funciona así:
  - Las filas «Rodar» seguidas forman un rollo. La velocidad es la de la sección que pasa por el centro de la pantalla.
  - Una página aparece cuando el rollo de antes ya está por encima del 12 % superior.
  - Un rollo empieza cuando la página de antes empieza a salir.
  - Entre dos páginas hay 0,15 s.
  - La última parte se queda y luego se desvanece si «revelar» está marcado.
- «Aparecer» se puede poner en el centro, arriba o abajo. No hay izquierda ni derecha, porque el texto usa ya casi todo el ancho.
- Una página demasiado alta se encoge para caber en el 84 % de la pantalla. Un nombre más ancho que su columna se hace más pequeño.
- Con tema, el fondo usa `card0` y el brillo del tema. Las partículas de fondo usan las del tema, sin las palmeras ni los colores muy oscuros, y los adornos grandes (regalos, coronas…) al 60 %.
- El estilo de los títulos por defecto es «del tema»: neón si el tema es neón; caja en Espartano, Raiders, Arcade y Bloques; píldora en el resto. Sin tema, línea.
- La caché del plan usa la identidad del objeto de datos (WeakMap), así no se convierte todo `creditos-data.js` a texto en cada fotograma.
- `tabkit`:
  - `K.cfg` llama a `upgrade` del elemento si lo tiene;
  - las casillas numéricas de las tablas aceptan decimales;
  - se expone `window.__kit` para las pruebas.

## Probado
- **`tools/temas432.test.mjs`:**
  - Saludo con «Ninguno», Vice, Navidad y Arcade: colores, entrada y salida, «Siempre los míos», «Temas dinámicos» en OBS con fecha simulada, 3 a la vez y un sonido por saludo.
  - Créditos con los mismos 4 temas, en horizontal y en vertical. Secuencia mezclada: tiempos encadenados, nada se sale de la pantalla, velocidad propia de una sección, se pinta en cada parte.
  - El .html de OBS con `creditos-data.js`. Capturas en `test-out/temas432/capturas`.
- También pasan: stream2, stream, scene-live, scenes, alerts, ciri, layout, edges y smoke.
- Todo con el Streamer.bot simulado, no con el real.

## Pendiente / simple
- En una Escena, el Saludo sale de uno en uno (como en la v4.3.1).
- «Aparecer» no tiene posiciones a izquierda ni a derecha.
