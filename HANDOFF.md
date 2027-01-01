# Relevo · Choky Studio

## #68 Barra lateral y ayuda de Timeline Studio · Ready for Beta Testing

Base `370dc2a686f3` sincronizada en Choky, BETA instalada 4.13.17 `d22e69583446` verificada por huella y monitor protegido `ff0683a27d72`. El recorte de Meme Studio permanece en Backlog. El lote añade navegación y ayuda sin extender el editor Timeline. #60, #82, #117 y #118 conservan su aceptación manual pendiente.

**BETA 4.13.18 · `7330908b256a`** publicada e instalada. [Instalador Windows x64](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-7330908b256a/Instalar-Choky-Studio-BETA.exe) · [Manifiesto](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-7330908b256a/choky-update.json) · [Cómo actualizar](BETA_UPDATE_GUIDE.md).

- Cuatro comprobaciones en dos arranques de WebView2 aislado. Orden original y 27 accesos, pie independiente, feedback y categorías a 1280×800, 1920×1080, 1280×480, 860×1180 y 550×780. La ayuda se abre a demanda. El tirador de puntero y teclado y la barra compacta conservaron el transporte y el lienzo de Timeline. Se verificaron los tres órdenes, el límite de inactividad, la actualización explícita, el reinicio de contadores y la restauración de preferencias al reabrir. El candidato final conserva el mismo código de aplicación, con un ajuste del arnés y revisión de compilación.
- Puerta Windows completa con monitor, GPU exigida, pestañas, Descargas MOV/ProRes, proyectos, presets y actualizador. Dos aperturas desde el acceso habitual de Explorer. Segunda lectura 3,4 % CPU, 501 MiB RAM y 5 % GPU. Refresco 2,3 % / 509 MiB / 5 %. Se comprobó el formato retrato como tamaño WebView2. El arrastre real a Premiere sigue pendiente.
- Instalador y manifiesto públicos cotejados. SHA-256 del instalador `86d217125a2c4527e9dc981916de40503197071e0540efc8d1b3b58b2bef73b7`. Gitleaks sin hallazgos. OSV-Scanner señaló cuatro avisos altos de `ws 8.23.1`, dependencia de desarrollo presente en la base. Las versiones y entradas de los 129 paquetes se conservaron. El seguimiento corresponde al [hito formal](ROADMAP.md#hito-obligatorio-antes-del-lanzamiento-público-formal).

Siguiente acción del responsable: validar la barra en su monitor, confirmar que el orden elegido persiste y probar la ayuda de Timeline mientras edita. Registrar en [#68](https://github.com/EKAChoky/Choky-Suite/issues/68) y esperar autorización. #60, #82, #117 y #118 siguen pendientes de aceptación.

## #60 Instalación y reapertura Windows · Ready for Beta Testing

Base limpia `59537d57884d` en Choky y origin/Choky, con BETA 4.13.16 `6c117152c2b0` y monitor protegido `ff0683a27d72`. Antes de editar, la misma llamada `File.Replace` reprodujo `0x80070497` en archivos aislados al usar un respaldo de solo lectura o abierto sin compartir borrado. Un respaldo normal permitió el reemplazo y un ejecutable bloqueado devolvió `0x80070020`. El instalador reutiliza un respaldo fijo. El estado exacto del respaldo durante la entrega anterior no quedó registrado.

**BETA 4.13.17 · `d22e69583446`**, publicada e instalada desde Choky. [Instalador Windows x64](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-d22e69583446/Instalar-Choky-Studio-BETA.exe) · [Manifiesto](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-d22e69583446/choky-update.json) · [Cómo actualizar](BETA_UPDATE_GUIDE.md).

- El instalador reserva un respaldo distinto para cada reemplazo. Las tres comprobaciones sobre el instalador final cubrieron instalación nueva, actualización con respaldo bloqueado y de solo lectura, y actualización sucesiva conservando respaldo, datos de prueba y acceso directo.
- La primera puerta agotó la espera del monitor. Una comparación aislada dio lecturas de CPU/RAM/GPU tanto en 4.13.16 como en el candidato. La puerta aprobó al repetir sobre los mismos artefactos con GPU exigida, incluido cambio de pestaña, Descargas MOV y ProRes, proyectos, presets y contrato del actualizador. La instalación habitual abrió dos veces desde Explorer. Segunda apertura 5,6 % CPU, 526 MiB RAM y 6 % GPU. Refresco 5,1 % / 542 MiB / 6 %.
- El actualizador de 4.13.16 con perfil de prueba ofreció 4.13.17, descargó y verificó el instalador, cerró la instancia anterior tras «Instalar ahora» y reabrió el binario 4.13.17 ya desplegado. El acceso directo conservó su huella. Las dos operaciones dejaron sendos respaldos con las huellas esperadas y conservaron los anteriores. Lectura tras reapertura 4,7 % / 444 MiB / 2 %.
- Instalador y manifiesto oficiales descargados y cotejados. SHA-256 del instalador `4a019308fcd195230ca94ddc73b02217f8b2f5693ee39a6c67eeb2f44b587816`. El instalador BETA carece de firma de editor. Se conservaron las comprobaciones del actualizador y las protecciones de Windows. Se verificó la entrega nativa de archivos. Premiere no se volvió a abrir en este lote.

Siguiente acción del responsable: abrir la BETA desde el acceso directo habitual y confirmar revisión, lecturas y acceso a sus proyectos y presets. Registrar el resultado en [#60](https://github.com/EKAChoky/Choky-Suite/issues/60) y esperar autorización. #82, #117 y #118 siguen pendientes de aprobación manual.

## Auditoría de cierre funcional · #56 · Ready

Revisión documental en `Choky` sobre la BETA 4.13.16, `6c117152c2b0`. Se cotejaron tablero, incidencias, entrega publicada y fuentes puntuales del instalador y del exportador de Premiere. [AGENTS.md](AGENTS.md#dirección-vigente--cierre-funcional) fija la dirección y el [plan numerado](docs/FUNCTIONAL_COMPLETION.md) registra el inventario y las dependencias. La instalación no cambió. #82, #117 y #118 siguen pendientes de aprobación manual.

El resultado de la prioridad 1 se registra en la entrada #60. Las prioridades 2 y 3 siguen pendientes de autorización.

## Entrega vigente · #118 Stingers profesionales · Ready for Beta Testing

`Choky` y `origin/Choky` sincronizados en `adf5c31` al comenzar. Se verificaron la BETA 4.13.15 `f91766f7229a` y la base protegida del monitor `ff0683a27d72`. El alcance autorizado añade seis estilos al editor profesional. #82 y #117 siguen pendientes de aprobación manual.

**BETA 4.13.16 · `6c117152c2b0`**, instalada y publicada desde `Choky`. Geometría en `stinger-styles.js`, integrada con Stingers y el kit. Sin nuevos recursos ni dependencias de terceros. [Instalador Windows x64](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-6c117152c2b0/Instalar-Choky-Studio-BETA.exe) · [Manifiesto](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-6c117152c2b0/choky-update.json) · [Cómo actualizar](BETA_UPDATE_GUIDE.md).

- Pasaron las cuatro comprobaciones Win/WebView2 de `tools/pro-stingers.test.mjs`. Cobertura 100 % en 18 combinaciones, incluidas muestras del obturador a 24 fps. La cuadrícula optimizada bajó de 95,8 a 15,6 ms de p90 a 720p. La espera del arnés se corrigió para consultar el transporte por el DOM. MOV vertical completamente opaco en tres cuadros alrededor del corte, WebM cuadrado con máscara completa, ProRes horizontal con máscara MP4 y recuperación editable.
- La puerta obligatoria pasó monitor, Descargas, proyectos, presets y actualizador. Segunda reapertura desde Explorer con 4,5 % de CPU, 472 MiB de RAM y 3 % de GPU. Refresco con 5 % / 485 MiB / 3 %. El instalador informó que Windows no podía quitar el archivo a reemplazar. Se conservó el respaldo anterior con otro nombre y se ejecutó el mismo instalador validado. Título, Stingers y Exportar respondieron desde Explorer en el binario instalado, con 5,1 % / 625 MiB / 10 %.
- Activos descargados y cotejados por tamaño y SHA-256. Huella del instalador `6b3bda3794870ce579230d3fae7238859f3d24d81cf5f1619fb68583c170c16c`.

Siguiente acción del responsable: revisar la pausa con **Ver el corte**, probar Track Matte en OBS y arrastrar el MOV con alfa desde Descargas a Premiere. Estas comprobaciones externas siguen pendientes. Registrar en [#118](https://github.com/EKAChoky/Choky-Suite/issues/118) y esperar aprobación para otro lote.

## #117 Efectos cinematográficos · Ready for Beta Testing

`Choky` y `origin/Choky` sincronizados en `fa1a02f`. Se verificaron la BETA 4.13.14 `0d0521a75397` y la base protegida `ff0683a27d72`. El lote añade seis efectos procedurales al editor existente. Timeline Studio #82 conserva su aprobación manual pendiente.

**BETA 4.13.15 · `f91766f7229a`** instalada y publicada desde `Choky`. Motor en `cinematic-effects.js`, variantes en `tab-efectos.js` y escritura MOV por bloques reutilizada del kit. Sin nuevos recursos ni dependencias de terceros. [Instalador Windows x64](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-f91766f7229a/Instalar-Choky-Studio-BETA.exe) · [Manifiesto](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-f91766f7229a/choky-update.json) · [Cómo actualizar](BETA_UPDATE_GUIDE.md).

- Pasaron cuatro comprobaciones del binario limpio con `tools/cinematic-effects.test.mjs`. Visibilidad y alfa de los seis efectos, cinco bucles, controles, composición VHS/CRT, preset y proyecto, MOV, ProRes y MP4 en Descargas. A 720p se midieron 11 ms de p90 para grano y 5,1 ms para CRT. El grano usa 401.408 bytes de teselas.
- La puerta Windows aprobó monitor, cambio de pestaña, Descargas MOV y ProRes, proyectos, presets y actualizador. Segunda reapertura desde Explorer con 2,3 % de CPU, 471 MiB de RAM y 1 % de GPU. Tras refrescar, 3,7 % / 482 MiB / 1 %. El acceso habitual abrió la ventana gráfica receptiva y el panel de Efectos, con 2,5 % / 510 MiB / 2 %.
- Instalador y manifiesto descargados y comprobados por tamaño y SHA-256. Huella del instalador `ab8822201dbeac75c56b27a94438668cde73dd42c77391bd36d36f166c3c0ed2`.

Siguiente acción del responsable: revisar el empalme del grano, comparar VHS/CRT transparente con la composición de una imagen fija e importar un ProRes con alfa desde Descargas a Premiere. Registrar el resultado en [#117](https://github.com/EKAChoky/Choky-Suite/issues/117). Esperar aprobación antes de otro lote.

## #82 Timeline Studio · Ready for Beta Testing

`Choky` y `origin/Choky` sincronizados en `33cac0a` al comenzar. Incluyen la etiqueta de la BETA 4.13.13 `a6cbfc430709` y la base protegida del monitor `ff0683a27d72`. El piloto autorizado incluye edición de eventos, cámara, animación, fondos, proyectos y exportación. El resto de recursos documentales sigue en el backlog.

**BETA 4.13.14 · `0d0521a75397`**, instalada y publicada desde `Choky`. Motor y editor nuevos en `timeline.js` y `tab-timeline.js`. Reutiliza transporte, transiciones, audio, fondos y entregas del kit. Ejemplo ficticio con ilustraciones originales, sin nuevas dependencias. [Instalador Windows x64](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-0d0521a75397/Instalar-Choky-Studio-BETA.exe) · [Manifiesto](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-0d0521a75397/choky-update.json) · [Cómo actualizar](BETA_UPDATE_GUIDE.md).

- Pasaron las cuatro comprobaciones de `tools/timeline-studio.test.mjs` sobre el binario final, incluida la ventana estrecha, edición directa, reloj, Biblioteca, persistencia y entrega nativa MOV, ProRes y MP4. La regresión offline de Mapas también pasó.
- La puerta Windows aprobó monitor y cambio de pestaña, Descargas MOV/ProRes, proyectos, presets y actualizador. Segunda reapertura de Explorer con 4,6 % de CPU, 484 MiB de RAM y 2 % de GPU. Tras refrescar, 5,4 % / 490 MiB / 2 %. El acceso habitual abrió el ejecutable gráfico receptivo, Timeline Studio y su panel Exportar, con 3,4 % / 459 MiB / 0 %.
- Instalador y manifiesto descargados y comprobados por tamaño y SHA-256. Huella del instalador `9ca90106a9ab5da6c359a9c8890175b12fe0b76eab1b6db1f04b6b60ce642a49`.

Siguiente acción del responsable: editar una cronología con fechas y separación personalizada, restaurar un proyecto con fondo favorito y arrastrar un ProRes desde Descargas a Premiere. Esa comprobación externa queda pendiente. Registrar el resultado en [#82](https://github.com/EKAChoky/Choky-Suite/issues/82) y esperar autorización para otro lote.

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

## Cierre de Mapas y rutas

El responsable dio su aprobación general a Mapas y rutas. Las comprobaciones manuales sugeridas, incluido el arrastre en Premiere, conservan su alcance sin nueva evidencia. Los puntos de interés ampliados y el pulido visual final siguen pendientes.

[Restricción de GitHub Projects](PROJECT_CONTEXT.md#github-projects) · [Historial de relevos y evidencia anterior](docs/HANDOFF_HISTORY.md).
