# Relevo · Choky Studio

## Lote activo · #82 Timeline Studio · In Progress

`Choky` y `origin/Choky` sincronizados en `33cac0a` al comenzar. Incluyen la etiqueta de la BETA 4.13.13 `a6cbfc430709` y la base protegida del monitor `ff0683a27d72`. El piloto autorizado incluye edición de eventos, cámara, animación, fondos, proyectos y exportación. El resto de recursos documentales sigue en el backlog.

Candidata **4.13.14**, con motor y editor nuevos en `timeline.js` y `tab-timeline.js`. Se reutilizan transporte, transiciones, audio, fondos y entregas del kit. Ejemplo ficticio con ilustraciones originales, sin nuevas dependencias. Pasaron las cuatro comprobaciones aisladas de `tools/timeline-studio.test.mjs`, con edición visual y ventana estrecha, reloj, Biblioteca, persistencia, MOV, ProRes, MP4 y Descargas nativas. Siguiente acción: verificar el mismo binario limpio, superar la puerta Windows e inspeccionar la instalación antes de publicar.

## BETA aprobada · #76 fase 3 · Completed

**BETA 4.13.13 · `a6cbfc430709`**, publicada e instalada desde `Choky`. Base de inicio `ca1d1c5`, con las revisiones `e928ab55d4bd` y `ff0683a27d72` comprobadas. Cambios en `tab-maps.js`, `maps.js`, los componentes compartidos del kit y de fondos, y las pruebas `maps.test.mjs` y `maps-phase3.test.mjs`. Sin dependencias ni recursos de terceros nuevos. [Instalador Windows x64](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-a6cbfc430709/Instalar-Choky-Studio-BETA.exe) · [Manifiesto](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-a6cbfc430709/choky-update.json) · [Cómo actualizar](BETA_UPDATE_GUIDE.md).

- Pasaron la regresión offline de las fases aprobadas, la regresión del fondo compartido en Gráficos y cuatro comprobaciones de Mapas sobre el binario publicado. Cubren resoluciones, halo neón, Biblioteca, presets, borrador y proyecto editable, MOV transparente, ProRes y MP4 con fondo animado, y nombres de descarga independientes.
- La puerta Windows aprobó Descargas MOV y ProRes, proyectos, presets, actualizador, monitor y cambio de pestaña. Segunda reapertura de Explorer con 3,3 % de CPU, 477 MiB de RAM y 3 % de GPU. Tras refrescar, 2,2 % / 489 MiB / 3 %. El acceso habitual abrió la versión gráfica receptiva, con Mapas, Exportar y lecturas 2,9 % / 485 MiB / 0 %.
- Activos descargados y comprobados por tamaño y SHA-256. Instalador `893d5d7e6217b2ce8e66b2f11301eb7e1fd013c2f730469e855b4fa533fd3121`. La prueba del arrastre directo a Premiere en esta revisión queda para el responsable.

## Base aprobada

- El relevo universal [#56](https://github.com/EKAChoky/Choky-Suite/issues/56) quedó **Ready** para revisión documental en `ca1d1c5`. La base del lote de Mapas y rutas es **BETA 4.13.12 · `e928ab55d4bd`**.
- [Instalador Windows x64](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-e928ab55d4bd/Instalar-Choky-Studio-BETA.exe) · [Manifiesto](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-e928ab55d4bd/choky-update.json) · [Cómo actualizar o recuperar](BETA_UPDATE_GUIDE.md).
- [#76 · Mapas y rutas](https://github.com/EKAChoky/Choky-Suite/issues/76). La aprobación del responsable para la fase 2 cubre Vancouver–Whistler sin conexión, una parada por coordenadas y nombre, y la reproducción con seguimiento de cámara y pausa final. El [tablero](ROADMAP.md) registra los estados de las fases y el alcance de las demás aprobaciones.

## Evidencia de la BETA 4.13.12

- La fase 2 partió de `8008277` con BETA 4.13.11 `4552fac5dc28` y la base protegida `ff0683a27d72`. El responsable encontró Vancouver y detectó que faltaba Whistler. Fuentes principales en `src/app/tab-maps.js`, `src/engine/elements/maps.js` y `src/data/route-places.js`, con integración en HTML y transporte. [Procedencia cartográfica](THIRD_PARTY_NOTICES.md).
- Cuatro comprobaciones en Chromium con `tools/maps.test.mjs`, con búsqueda offline, coordenadas, flujos de fase 1, vehículos, estilos, cámara y pausa final. Regresión Windows superada con Descargas MOV y ProRes, proyectos, presets y actualizador. El monitor conservó interfaz, arranque y empaquetado.
- En la segunda apertura aislada desde Explorer se registró 2,5 % de CPU, 472 MiB de RAM y 3 % de GPU. Tras refrescar, 2,3 % / 482 MiB / 3 %. El acceso habitual abrió la revisión correcta y mostró los controles nuevos, con 1,6 % / 489 MiB / 0 %. Instalador y manifiesto descargados y verificados por tamaño y SHA-256.
- #56 consolida AGENTS, CLAUDE, README, PROJECT_CONTEXT, HANDOFF y ROADMAP. CONTEXT y el resumen antiguo identifican su alcance histórico, y el registro previo se conserva en `docs/HANDOFF_HISTORY.md`. Validación documental mediante comprobación de enlaces y anclas locales, revisión del diff y búsqueda de datos privados en lo preparado. Se conserva la BETA existente.

## Siguiente acción

El responsable dio su aprobación general a Mapas y rutas. Las comprobaciones manuales sugeridas, incluido el arrastre en Premiere, conservan su alcance sin nueva evidencia. Los puntos de interés ampliados y el pulido visual final siguen pendientes. Completar las pruebas y la puerta de Windows del lote #82 antes de publicar.

[Restricción de GitHub Projects](PROJECT_CONTEXT.md#github-projects) · [Historial de relevos y evidencia anterior](docs/HANDOFF_HISTORY.md).
