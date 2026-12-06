# Notas de la v4.9 (decisiones tomadas en la noche, sin preguntar)

## M1 · Efectos en un clic (pestaña nueva «Efectos»)

### Presets de Premiere (.prfpset) — `app/premiere.js`, comprobados con `tools/prfpset-check.mjs`
- **Ejemplos de Adobe.** El análisis de v4.9 usó los siguientes archivos de fábrica de Premiere Pro 2026. Los presets se conservan como referencia local en `reference/premiere/` y se excluyen del árbol actual de Git. Consulta [reference/README.md](reference/README.md).
  - `LocalizedPresets/en_US` y `es_ES/Effect Presets/Factory Presets.prfpset`;
  - las 3 plantillas de proyecto en inglés, descomprimidas en XML.
- **Qué traen esos ejemplos:**
  - solo 5 efectos: Movimiento, Desenfoque rápido, Bisel, Solarizar y Convolución;
  - solo fotogramas clave **lineales** (código 2);
  - un efecto por preset.
- **Qué no traen:** ningún ejemplo de **Transformar** (AE.ADBE Geometry2), **Desenfoque gaussiano** ni **Lumetri** con fotogramas clave, y tampoco curvas Bézier. Busqué en internet y tampoco encontré un archivo público con Transformar.
- **Decisión:** no inventar a ciegas lo que no puedo comprobar.
  - **Zoom, sacudida, rebote, inclinación, deslizar y congelado:** Movimiento (escala, posición, rotación), que es lo que usan los presets PiP de Adobe.
  - **Desenfoque de movimiento:** Desenfoque rápido horizontal, como los «Fast Blur In/Out» de Adobe.
  - **Flash:** Convolución con «Offset» (0→200→0). Es el único sitio donde los fotogramas clave van en un parámetro **entero**: copié la forma de su StartKeyframe (código 0), pero no hay un ejemplo de fábrica animado. Por eso está el archivo de prueba y la guía.
  - **«Con fotogramas clave suavizados»:** curvas suaves muestreadas con fotogramas clave lineales cada 1/30 s. Se ven igual de suaves y usan el único tipo comprobado.
  - **«Golpe + flash»:** dos presets (golpe y flash), porque en los ejemplos cada preset lleva un solo efecto.
  - **Capa de ajuste:** Movimiento no actúa sobre lo de debajo de una capa de ajuste, y sin un ejemplo de Transformar no lo escribo. Así que el archivo de capa de ajuste trae lo que sí funciona (flash y desenfoques). Para zoom o sacudida a varios clips, la guía explica Anidar.
- **Cómo se genera:** el generador escribe exactamente la misma estructura que los de fábrica (Tree → Root → «Presets» con PresetsBin → carpetas → TreeItem → FilterPresetItem → FilterPreset → VideoFilterComponent → parámetros), con los mismos ClassID, versiones, límites, tipos de control y orden de elementos.
- **El comprobador** (`tools/prfpset-check.mjs`), dentro de la prueba `v49`:
  - acepta el archivo de fábrica entero (54 presets);
  - compara cada parámetro de los nuestros con el de fábrica del mismo efecto y nombre;
  - revisa las referencias, la sintaxis de los fotogramas clave, los tiempos y los límites.
- **Archivo de prueba de importación:** `PRUEBA_importar_primero.prfpset`.

### Efectos con transparencia — `engine/elements/efectos.js`
- Son 15 tipos, todos `full:true`, dibujados en código. Todos llevan color (vacío = el del tema), tamaño, intensidad y duración, y algunos posición X / Y.
- Los emoji reutilizan `emojiCv` de la Lluvia de emotes.

### Transiciones — motor de Stingers ampliado (`engine/elements/stingers.js`)
- **Formas nuevas:**
  - **tinta** (mancha con salpicaduras, centrada);
  - **cuadrado con zoom** (centrado);
  - **píxeles** (cuadros al azar);
  - **glitch** (franjas desplazadas);
  - **deslizamiento con desenfoque** (borde con degradado);
  - **reloj** (barrido circular);
  - **cortinas**;
  - **persianas**.
- Las 8 aparecen también en la pestaña Stingers: no se quita nada.
- **Pack:** `FX_PACK` en `app/tab-efectos.js`, con 24 configuraciones. Exporta el clip con alfa más la máscara en MP4, el corte en el nombre (ms y fotograma), la hoja `00_Vista_del_pack.png` y `LEEME.txt`.
- **Tu PNG:** es el de la pestaña Stingers. Si no hay, el pack trae 23.

### Vista previa sobre tu material
- Es un fondo CSS solo en la pestaña Efectos: imagen de ejemplo dibujada en código, tu imagen, o un fotograma de tu video (a 1 s, o a la mitad si es más corto).
- Los videos salen siempre con transparencia.

## M2 · 3D de verdad
- **three.js r170 (MIT):** va copiado en `vendor/three.js` como script normal (`tools/vendor-three.mjs`, con RoomEnvironment para los reflejos), dentro del programa, sin internet. La licencia está en `vendor/three-LICENSE.txt` y en el `.zip` para compartir. Ocupa ~680 KB.
- **Texto y Logo 3D** (`engine/elements/three3d.js`):
  - **Fuentes:** el texto se dibuja grande con la fuente de la app y su borde se sigue con «marching squares» con precisión de subpíxel. Después se simplifica (Douglas-Peucker), se separan contornos y agujeros, y se hace `ExtrudeGeometry` con bisel.
    - Funciona con **cualquier fuente** (las de la app van incrustadas en woff2, que no se puede leer como TTF sin otra librería) y con tu logo PNG/SVG.
    - Es una decisión distinta de «convertir el TTF», pero con el mismo resultado, y más general.
  - **Materiales:**
    - metal: Standard;
    - plástico: Physical con clearcoat;
    - neón: emisivo, más un brillo 2D en modo «lighter»;
    - cromo: metalness 1 y roughness 0,06;
    - vidrio: transmission.
  - **Luz y sombras:** luz principal con sombras PCF suaves sobre un suelo que solo recoge la sombra (ShadowMaterial), luz de contorno con el color del tema, y entorno para los reflejos.
  - **Cámara:** encuadra la esfera que envuelve el objeto, así que **nunca se corta** (comprobado a 4K en 4 instantes por caso).
  - **Render:** al tamaño exacto del video, con MSAA y fondo transparente. Sin halo oscuro, comprobado sin sombra; con sombra, el borde oscuro es la propia sombra.
- **3D en los elementos de siempre** (`engine/gl3d.js`):
  - Es un renderizador WebGL propio y pequeño: un cuadrado con la imagen del elemento, perspectiva real y grosor (capas por detrás más oscuras).
  - Lo usan:
    - la opción **«3D (perspectiva real)»** de Diseño de todas las pestañas del kit;
    - el **«Giro 3D»** de la biblioteca de animaciones, que ahora tiene perspectiva de verdad (antes era un estirón 2D);
    - los selectores **«3D»** nuevos de Suscripción y Alertas.
  - Sin WebGL, se dibuja plano.
- **Fondo con parallax:** proyección en perspectiva por capas (cuanto más lejos, menos se mueve). Las capas se agrandan lo justo para que nunca se vea un borde: comprobado con las 3 cámaras al 250 %. Bucle exacto.
- **OBS:** el `.html` del Texto/Logo 3D lleva three.js (~0,7 MB) gracias a `obsHead`. El 3D de los elementos y el parallax no necesitan three.js: son ligeros.
