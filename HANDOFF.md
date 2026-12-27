# Relevo · Choky Studio

- [#86](https://github.com/EKAChoky/Choky-Suite/issues/86) implementada en feature/motion-scene-studio, a partir del cierre de #85 ed246639e618. Lista para pruebas. La [beta 1d6d4b372c41](https://github.com/EKAChoky/Choky-Suite/releases/tag/beta-1d6d4b372c41) está publicada e instalada. Rama publicada y sincronizada.
- Motor en src/engine/elements/motion-scene.js, editor en src/app/tab-motion-scene.js. Modelo versión 1. Contenedores, posición y tamaños editables, texto con color por palabra, tarjetas PNG/JPEG y cifras estáticas. Fondos animados del kit y degradado propio. Clip base de cuatro segundos. Se conserva el exportador de video, PNG y OBS y el flujo de presets.
- Validación enfocada en tools/motion-scene.test.mjs. Pasaron arrastre y jerarquía, imagen y preset con límite 720p, PNG 3840×2160 y paquete OBS. También se verificó el arranque nativo desde el acceso directo con la revisión correcta.
- El responsable debe probar el editor con una composición propia y exportar un video. Continuar con #87 solo tras aprobar #86. #88–#93 quedan en Backlog. #85 sigue completada y #57–#62 conservan sus estados previos.
