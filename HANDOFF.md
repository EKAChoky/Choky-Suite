# Relevo · Choky Studio

- [#86](https://github.com/EKAChoky/Choky-Suite/issues/86) implementada en feature/motion-scene-studio, a partir del cierre de #85 ed246639e618. Pendiente de publicar el commit de entrega y la beta.
- Motor en src/engine/elements/motion-scene.js, editor en src/app/tab-motion-scene.js. Modelo versión 1. Contenedores, posición y tamaños editables, texto con color por palabra, tarjetas PNG/JPEG y cifras estáticas. Fondos animados del kit y degradado propio. Clip base de cuatro segundos. Se conserva el exportador de video, PNG y OBS y el flujo de presets.
- Validación enfocada en tools/motion-scene.test.mjs. Pasaron arrastre y jerarquía, imagen y preset con límite 720p, PNG 3840×2160 y paquete OBS. Falta comprobación de arranque del instalador.
- El responsable debe probar el editor con una composición propia y exportar un video. Continuar con #87 solo tras aprobar #86. #88–#93 quedan en Backlog. #85 sigue completada y #57–#62 conservan sus estados previos.
