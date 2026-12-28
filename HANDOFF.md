# Relevo · Choky Studio

- Fase 3 (#89–91) aprobada. #94 **Ready for Beta Testing**. Rama feature/motion-scene-stingers publicada sobre 5aab91a. [BETA Windows cdb7d4cfa114](https://github.com/EKAChoky/Choky-Suite/releases/tag/beta-cdb7d4cfa114) instalada y publicada como preliminar. El commit de relevo posterior solo cambia documentación.
- src/app/tab-motion-scene.js, tabkit.js, src/engine/elements/motion-scene.js y src/styles.css. Selector independiente, paneles, encuadre y stingers por extremo. Herramientas en tools/motion-*.test.mjs. Los dos accesos de escritorio permanecen separados.
- Cuatro escenarios. Editor y temas con retorno a Stingers. Imagen 3:1, zoom y preset. Secuencia de 3 s con entrada de barras, pausa y salida invertida, MOV QTRLE ARGB a 30 fps con 90 fotogramas, extremos transparentes y centro opaco verificados por decodificación. Apertura nativa con 33 opciones, 1280×720 y una muestra de CPU 6,1 %, RAM 333 MiB y GPU 3 %.
- Esperar comentarios sobre #94. Falta la prueba manual sobre metraje en Premiere Pro con y sin fondo. Corregir en esta rama si procede. Tras aprobación, proponer #104 (adopción por módulo con #96 y #67). Sin cambios en master.
