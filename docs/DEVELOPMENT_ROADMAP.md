# Plan incremental
1. **Alta, media.** Añadir primero una prueba de rendimiento reproducible fuera del producto para los riesgos 03 y 04. Reutilizar tools/kit-helpers.mjs y tools/v45.test.mjs. Registrar en JSON configuración, duración por fase, demora de entrada, memoria y dimensiones decodificadas. Exigir cinco repeticiones y paridad de alfa, corte y audio. Fijar umbrales tras medir la dispersión.
2. **Media, baja a media.** Probar errores de almacenamiento y cierre de codificadores por separado (01 y 02). Validar recuperación tras cancelar y volver a exportar.
3. **Alta, alta.** Según la traza, probar una sola mejora reversible en la fase dominante. Si domina el dibujo, comparar cesión por presupuesto de tiempo y trabajo en worker. Si domina escritura, estudiar salida incremental. Mantener la ruta actual como referencia. No alterar perfiles, alfa ni calidad.
4. **Media, media.** Cubrir dimensiones y recorte, caché de imágenes y composición visual (04–07). Incluir 7680×2160 para Track Matte de 4K cuando el equipo lo admita.
5. **Media, alta.** Consolidar transiciones solo tras aprobar el diseño y las pruebas de compatibilidad.

## Propuesta de Transiciones
|Acceso actual|Capacidades que deben conservarse|
|---|---|
|Intros y escenas, src/engine/elements/escenas.js:54–59|ELEMENTS.stinger, barrido temático izquierdo o derecho de 0,8 a 1,5 s, mascota, nombre o nada, dos sonidos y corte central. Exportación del kit con sufijo _cut en fotogramas. Mantener intros y pantallas de espera en su lugar.|
|Stingers, src/app/tab-stingers.js:5–41 y src/engine/elements/stingers.js|ELEMENTS.stg, formas y PNG, crecer o cruzar, iris, encoger o seguir, giro, copias, estela, escalonado, rebote, línea de tiempo y corte ajustable. Vistas clásico, color, máscara y lado a lado. WebM por defecto, Track Matte de doble ancho y paquete Premiere con tres videos y guía. Premiere cambia WebM a ProRes.|
|Efectos, src/app/tab-efectos.js:5–20|FX_PACK reutiliza stg con barridos, barras, tinta, píxeles, glitch, reloj, cortinas y otras variantes. 23 entradas más Mi PNG si existe en Stingers. Exporta clásico y máscara por variante, hoja y guía. Conservar fondos de prueba, presets de Premiere, efectos transparentes y 3D en Efectos.|

Proponer una entrada con modos Rápida, Personalizada y Lote. Compartir monitor, resolución, fps y panel de salida. Mostrar corte fijo o editable según el motor. Mantener separados los dos renderizadores y centralizar gradualmente la generación de nombres, redondeo de corte, silenciamiento de máscaras y selección de formatos hoy repetidos entre tabkit.js:193–198, tab-stingers.js y tab-efectos.js.

Primero enlazar desde los accesos actuales sin mover datos. Mantener identificadores, claves chokyTab_ y chokyPresets_, imágenes y trabajos guardados. Probar ida y vuelta con proyectos previos, 23/24 variantes, cortes y nombres exactos, anchos dobles, máscaras y pistas de audio. Revisar la expectativa de 17 pestañas en tools/smoke.test.mjs si cambia la navegación. Retirar accesos solo con aprobación y restauración comprobada.
