# Relevo · Choky Studio

## Lote activo · #76 fase 3

Autorizado en `Choky` desde `ca1d1c5`, sincronizado con `origin/Choky` y con las bases `e928ab55d4bd` y `ff0683a27d72` comprobadas. **In Progress**. Candidata **4.13.13**. Cambios en `tab-maps.js`, `maps.js`, los componentes compartidos del kit y de fondos, y las pruebas `maps.test.mjs` y `maps-phase3.test.mjs`. Sin dependencias ni recursos de terceros nuevos.

Pasaron la regresión offline de las fases aprobadas y cuatro comprobaciones del candidato aislado de Windows. Cubren resoluciones, halo neón, Biblioteca, presets, borrador y proyecto editable, MOV transparente, ProRes y MP4 con fondo animado y nombres de descarga independientes. La puerta obligatoria y el arranque instalado deben verificarse para la revisión limpia que se publique.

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

Verificar la puerta Windows y la aplicación instalada antes de publicar la 4.13.13. Tras la entrega, esperar validación del responsable de #76. Los puntos de interés ampliados y el pulido visual final siguen pendientes.

[Restricción de GitHub Projects](PROJECT_CONTEXT.md#github-projects) · [Historial de relevos y evidencia anterior](docs/HANDOFF_HISTORY.md).
