# Relevo · Choky Studio

- [#85 P0](https://github.com/EKAChoky/Choky-Suite/issues/85) completada y aprobada por el responsable. Rama fix/native-3d-memory. La implementación validada es 6a15c8a5b7bc. La [preliminar de cierre](https://github.com/EKAChoky/Choky-Suite/releases) se construye desde el commit que registra este relevo.
- src/engine/elements/three3d.js reutiliza sombra y plano. src/app/preview.js libera recursos al salir de Efectos, reserva superficies dentro de 192 MiB y reduce la resolución de caché únicamente en logos PNG cuando hace falta. Límite 720p y ruta de exportación intacta. Indicador bajo el volumen.
- Ensayos nativos completos: Texto 3D a 307 s, 213 MiB residentes privados. PNG complejo cromado de cuatro segundos a 306 s, 238 MiB y 69 vueltas sin redibujos WebGL tras la activación. Comparativa y metodología en el comentario de #85. El ensayo anterior de Texto se detuvo por seguridad a 21 535 MiB.
- El responsable validó su PNG complejo y reportó unos 500 MB. Cierre sin cambios de código ni pruebas adicionales. Próxima acción, cuando se autorice continuar: confirmar la validación pendiente de #57 y retomar #58. #59 queda después.
