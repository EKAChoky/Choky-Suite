# Relevo · Choky Studio

- [#85 P0](https://github.com/EKAChoky/Choky-Suite/issues/85) lista para pruebas. Rama fix/native-3d-memory publicada. Revisión 6a15c8a5b7bc instalada y publicada como [preliminar Windows](https://github.com/EKAChoky/Choky-Suite/releases/tag/beta-6a15c8a5b7bc).
- src/engine/elements/three3d.js reutiliza sombra y plano. src/app/preview.js libera recursos al salir de Efectos, reserva superficies dentro de 192 MiB y reduce la resolución de caché únicamente en logos PNG cuando hace falta. Límite 720p y ruta de exportación intacta. Indicador bajo el volumen.
- Ensayos nativos completos: Texto 3D a 307 s, 213 MiB residentes privados. PNG complejo cromado de cuatro segundos a 306 s, 238 MiB y 69 vueltas sin redibujos WebGL tras la activación. Comparativa y metodología en el comentario de #85. El ensayo anterior de Texto se detuvo por seguridad a 21 535 MiB.
- Pendiente que el responsable pruebe su PNG, verifique fluidez e inspeccione un video exportado a resolución completa. Roadmap pausado. Esperar aprobación.
