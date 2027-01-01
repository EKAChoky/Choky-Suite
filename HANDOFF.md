# Relevo · Choky Studio

## Estado vigente

- Desarrollo en `Choky` con upstream `origin/Choky`. El lote documental [#56](https://github.com/EKAChoky/Choky-Suite/issues/56) parte de `94c8066` y queda **Ready** para revisión del responsable. Identifica el commit documental con `git log -1 --oneline`. La revisión de aplicación publicada e instalada es **BETA 4.13.12 · `e928ab55d4bd`**.
- [Instalador Windows x64](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-e928ab55d4bd/Instalar-Choky-Studio-BETA.exe) · [Manifiesto](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-e928ab55d4bd/choky-update.json) · [Cómo actualizar o recuperar](BETA_UPDATE_GUIDE.md).
- [#76 · Mapas y rutas](https://github.com/EKAChoky/Choky-Suite/issues/76). La aprobación del responsable para la fase 2 cubre Vancouver–Whistler sin conexión, una parada por coordenadas y nombre, y la reproducción con seguimiento de cámara y pausa final. El [tablero](ROADMAP.md) registra los estados de las fases y el alcance de las demás aprobaciones.

## Evidencia de la BETA 4.13.12

- La fase 2 partió de `8008277` con BETA 4.13.11 `4552fac5dc28` y la base protegida `ff0683a27d72`. El responsable encontró Vancouver y detectó que faltaba Whistler. Fuentes principales en `src/app/tab-maps.js`, `src/engine/elements/maps.js` y `src/data/route-places.js`, con integración en HTML y transporte. [Procedencia cartográfica](THIRD_PARTY_NOTICES.md).
- Cuatro comprobaciones en Chromium con `tools/maps.test.mjs`, con búsqueda offline, coordenadas, flujos de fase 1, vehículos, estilos, cámara y pausa final. Regresión Windows superada con Descargas MOV y ProRes, proyectos, presets y actualizador. El monitor conservó interfaz, arranque y empaquetado.
- En la segunda apertura aislada desde Explorer se registró 2,5 % de CPU, 472 MiB de RAM y 3 % de GPU. Tras refrescar, 2,3 % / 482 MiB / 3 %. El acceso habitual abrió la revisión correcta y mostró los controles nuevos, con 1,6 % / 489 MiB / 0 %. Instalador y manifiesto descargados y verificados por tamaño y SHA-256.
- #56 consolida AGENTS, CLAUDE, README, PROJECT_CONTEXT, HANDOFF y ROADMAP. CONTEXT y el resumen antiguo identifican su alcance histórico, y el registro previo se conserva en `docs/HANDOFF_HISTORY.md`. Validación documental mediante comprobación de enlaces y anclas locales, revisión del diff y búsqueda de datos privados en lo preparado. Se conserva la BETA existente.

## Siguiente acción

Esperar autorización del responsable. Cuando autorice retomar #76, consultar sus comentarios, verificar la base y revisar `tab-maps.js`, `maps.js` y `maps.test.mjs` junto con la exportación de `tabkit.js`. Si se selecciona la exportación para el siguiente lote, acordar primero formato y criterios de aceptación para inicio, paradas, destino y duración. Usar el recorrido offline aprobado como caso de regresión. [Pendientes de fase 3 y pulido posterior](ROADMAP.md#beta-41312--mapas-y-rutas-fase-2).

[Restricción de GitHub Projects](PROJECT_CONTEXT.md#github-projects) · [Historial de relevos y evidencia anterior](docs/HANDOFF_HISTORY.md).
