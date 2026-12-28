# Relevo · Choky Studio

- #87 y primera versión de #88 en feature/motion-scene-animation desde la beta 1d6d4b372c41. Incluye la corrección de carga solicitada en #86. Motor #87–88 aprobado. [Beta 1b5fe0294fb3](https://github.com/EKAChoky/Choky-Suite/releases/tag/beta-1b5fe0294fb3) instalada, publicada y abierta desde el acceso directo existente.
- Las tarjetas aceptan PNG, JPEG y WebP con selector y arrastre. Cada capa puede tener retraso y entrada. Las cifras reutilizan el valor final de los presets anteriores, con inicio y tiempo opcionales. Se conserva el acceso directo existente del instalador.
- Código en src/app/tab-motion-scene.js, src/engine/elements/motion-scene.js y src/engine/anim.js. Vista previa 720p y salida independiente.
- Verificados carga y arrastre, edición, presets, sincronía visual, MOV, PNG 4K y OBS. En cuatro muestras de reproducción a 1280×720, grupo WebView2 y Neutralino en 221–225 MiB residentes, hasta 3,94 % CPU del sistema y 2 % en el motor GPU más ocupado. Mediciones de fase 2.

- En curso #89–91 en feature/motion-scene-timeline desde 2fcdc3c. Motor, editor, transporte, estilos, fondos de créditos y tools/motion-timeline.test.mjs. Pasaron tres escenarios (tiempos y arrastre, fondos, paridad y MOV alfa). Pendiente desplegar, verificar Windows y publicar. #94 solo tras aprobación.
