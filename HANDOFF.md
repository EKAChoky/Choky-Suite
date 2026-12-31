# Relevo · Choky Studio

## #76 · Mapas y rutas, fase 2 · Ready for Beta Testing

Base `8008277` de `Choky`, sincronizada con `origin/Choky` tras fetch. Incluye BETA 4.13.11 `4552fac5dc28` y base protegida `ff0683a27d72`. El responsable encontró Vancouver y reportó que faltaba Whistler. Fase 2 autorizada y registrada en [#76](https://github.com/EKAChoky/Choky-Suite/issues/76). La fase 3 queda pendiente.

Natural Earth 1:10m 5.1.2 complementa la capa anterior. Whistler usa la ficha canadiense JCJHI verificada contra el catálogo federal. Archivos del lote en `src/data/route-places.js`, `src/app/tab-maps.js`, `src/engine/elements/maps.js`, HTML, transporte y documentación. Pasaron las cuatro comprobaciones de `tools/maps.test.mjs` en Chromium, con Vancouver y Whistler sin conexión, coordenadas, flujos de la fase 1, vehículos, estilos, cámara y pausa final. La interfaz, arranque, archivos nativos y puerta del monitor coinciden con la base protegida.

BETA 4.13.12 instalada y publicada desde `e928ab55d4bd` de `Choky`. Pasó la regresión Windows con Descargas MOV y ProRes, proyectos, presets y actualizador. Segunda reapertura aislada desde Explorer, CPU 2,5 %, RAM 472 MiB y GPU 3 %. Refresco 2,3 %/482 MiB/3 %. El acceso habitual abrió la revisión correcta y mostró los controles nuevos, con 1,6 %/489 MiB/0 %. Instalador y manifiesto descargados y contrastados por tamaño y SHA-256. [Instalador Windows](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-e928ab55d4bd/Instalar-Choky-Studio-BETA.exe) [Manifiesto](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-e928ab55d4bd/choky-update.json)

Siguiente · el responsable valida Vancouver–Whistler sin conexión, añade una parada con coordenadas y nombre y reproduce con cámara de seguimiento y pausa final. Esperar aprobación antes de la fase 3. #76 y ROADMAP quedan listos para pruebas. GitHub Projects sigue fuera del alcance de la credencial.

## #76 · Mapas y rutas, fase 1 · Ready for Beta Testing

Base `c4d253f0fc82` de `Choky`, sincronizada con `origin/Choky` tras fetch. Incluye BETA 4.13.10 `3cee48579770` y base protegida `ff0683a27d72`. El responsable aprobó Gráficos y estadísticas, fondos animados y el monitor CPU/RAM/GPU. Aprobaciones registradas en #80, #81 y #111. Pulido visual global reservado para la etapa final.

Editor en `src/app/tab-maps.js`, elemento Canvas en `src/engine/elements/maps.js`, datos y procedencia en `src/data/natural-earth.js` y THIRD_PARTY_NOTICES. Pasaron las tres comprobaciones de `tools/maps.test.mjs` en Chromium, con red desactivada, destinos y paradas, entrada por puntero y teclado, antimeridiano, controles de animación y vista de 650 px. Los archivos protegidos y el bloque del monitor coinciden con la base.

BETA 4.13.11 instalada y publicada desde `4552fac5dc28` de `Choky`. Pasó la regresión Windows con monitor, Descargas MOV y ProRes, proyectos, presets y actualizador. La segunda apertura aislada desde Explorer dio CPU 3,6 %, RAM 463 MiB y GPU 3 %. El refresco dio 3,8 %/475 MiB/3 %. El acceso habitual abrió la revisión prevista de forma receptiva y mostró el editor, con 1,2 %/369 MiB/0 %. La descarga pública de ambos activos coincide por tamaño y SHA-256. [Instalador Windows](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-4552fac5dc28/Instalar-Choky-Studio-BETA.exe) [Manifiesto](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-4552fac5dc28/choky-update.json)

Siguiente · el responsable busca dos ciudades sin conexión, coloca una parada, prueba zoom y desplazamiento y reproduce la ruta en una ventana estrecha. Esperar su aprobación. [#76](https://github.com/EKAChoky/Choky-Suite/issues/76) y ROADMAP están en Ready for Beta Testing. La credencial carece de permisos para GitHub Projects.

## #81 · Fondos y Biblioteca en Gráficos · Ready for Beta Testing

Base BETA 4.13.9 `d378acb7eb3f`. Inicio en `Choky` y `origin/Choky` sincronizados en `58761da`. El responsable observó que «Aplicar» abría Motion Scene Studio y que el selector excluía los fondos sin archivo. La corrección reutiliza el fondo de Escenas, Intros y finales y Motion Scene con un tema independiente de los colores del gráfico. La BETA instalada estaba abierta al empezar. La puerta de regresión conserva la reapertura desde Explorer de la base protegida.

`tools/charts-background.test.mjs` pasó las cuatro comprobaciones de Windows en WebView2 aislado. Incluyó tema Vice City con fondo Ocarina y colores del túnel, destino de Biblioteca con rechazo explícito de incompatibles, PNG y receta favoritos, y restauración de preset y proyecto con MOV animado, opacidad y MOV transparente. Se reutilizaron los motores existentes de fondos y las muestras de tema. La BETA habitual ya está cerrada.

BETA 4.13.10 instalada y publicada desde `3cee48579770` en `Choky`. Pasó la regresión obligatoria de Windows con Descargas nativas MOV/ProRes, proyectos, presets y actualizador. La segunda apertura aislada desde Explorer dio CPU 2,5 %, RAM 459 MiB y GPU 3 %. El refresco dio 2,1 %/476 MiB/3 %. El acceso directo habitual abrió el editor receptivo con la revisión correcta y lecturas 3,4 %/471 MiB/1 %. Se verificaron tamaño y digest de instalador y manifiesto, y la descarga pública respondió HTTP 200. [Instalador Windows](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-3cee48579770/Instalar-Choky-Studio-BETA.exe) [Manifiesto](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-3cee48579770/choky-update.json)

Siguiente · el responsable combina Vice City y Ocarina, aplica un fondo favorito a Gráficos desde Biblioteca y restaura el fondo desde un preset. Esperar aprobación. La incidencia está actualizada. GitHub Projects sigue sin el alcance requerido en la credencial. [#81](https://github.com/EKAChoky/Choky-Suite/issues/81)

## #81 y #80 · Gráficos y estadísticas · Ready for Beta Testing

Inicio en `Choky`, HEAD y upstream sincronizados en `7e9f465` tras fetch. Incluye BETA 4.13.8 `ff0683a27d72`, base permanente del monitor. El responsable autorizó este lote y aprobó flujo básico de Meme Studio, PNG transparentes, reproducción de audio, Descargas nativas y arrastre a Premiere, y colores y materiales originales PNG 3D. Recorte en Meme Studio queda en el backlog.

Editor y motor en `src/app/tab-charts.js` y `src/engine/elements/charts.js`. El lote usa el kit y la Biblioteca existentes. `tools/charts-studio.test.mjs` pasó cuatro comprobaciones en WebView2 aislado: CSV y edición de filas, diez tipos y sus fotogramas, edición directa y recuperación de PNG/preset/favorito, y Descargas nativas con MOV ARGB/PCM y MP4 cuadrado. El muestreo de 40 cuadros de gráficos a 480 × 270 con lectura de píxeles tomó 165 ms. Los archivos protegidos y el bloque del monitor coinciden con la base 4.13.8.

BETA 4.13.9 instalada y publicada desde `d378acb7eb3f` en `Choky`. [Instalador Windows](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-d378acb7eb3f/Instalar-Choky-Studio-BETA.exe) y [manifiesto](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-d378acb7eb3f/choky-update.json) verificados por digest y tamaño en la publicación preliminar. La puerta Windows probó CPU/RAM/GPU, cambio de pestaña, Descargas MOV y ProRes, proyectos, presets y actualizador. Explorer abrió el perfil de prueba dos veces con cierre completo. La segunda apertura midió 4,3 %/463 MiB/3 % y el refresco 4,1 %/475 MiB/3 %. El acceso directo habitual abrió el binario gráfico con la revisión esperada y el editor receptivo. En el perfil habitual se observaron 2,6 %/471 MiB/1 %. La aplicación quedó abierta.

Las etiquetas de #81 y #80 están en Ready for Beta Testing. La credencial carece de alcance para GitHub Projects. Las aprobaciones se registraron en #116, #105 y D2 de #99.

Siguiente · el responsable edita una comparativa con su CSV, ajusta un gráfico vertical y arrastra un MOV con alfa desde Descargas a Premiere. El CSV admite 20 datos y MP4 usa un fondo. Esperar aprobación antes de otro lote. [#81](https://github.com/EKAChoky/Choky-Suite/issues/81) [#80](https://github.com/EKAChoky/Choky-Suite/issues/80)

## #111 · Reapertura desde Explorer · Ready for Beta Testing

Base BETA 4.13.7 `54dfafecc0b4`. Arrancar desde PowerShell medía incluso tras cerrar y reabrir. La vista de escritorio de Explorer reprodujo los tres guiones. Neutralino devolvió PID 0 antes de iniciar el auxiliar. En el mismo proceso, el comando corto funcionó y un argumento codificado largo falló con un script trivial. El mismo muestreador por entrada estándar devolvió CPU 2,4 %, RAM 605 MiB y GPU 3 %. El cambio se limita al arranque y al contrato de disponibilidad. La validación incorpora cierre total y reapertura desde Explorer sin depuración.

BETA 4.13.8 publicada e instalada desde `ff0683a27d72` en `Choky`. [Instalador Windows](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-ff0683a27d72/Instalar-Choky-Studio-BETA.exe). Pasó la puerta de regresión con reapertura en perfil exclusivo y los activos se verificaron antes de publicar. En el perfil habitual, Explorer abrió el acceso directo tres veces con procesos nuevos y dos cierres completos. CPU/RAM/GPU en cada arranque, 3,4 %/660 MiB/3 %, 3,4 %/659 MiB/3 % y 3,9 %/657 MiB/3 %. Tras pulsar el botón, 3,7 %/666 MiB/3 %. La última ventana quedó abierta.

Siguiente · esperar la aprobación del responsable tras su próxima apertura habitual. No iniciar otro lote.

## #111 · Monitor Windows · Ready for Beta Testing

Base instalada 4.13.6 `fc879e6dc0c4`, rama `Choky`. El monitor fallaba en todas las pestañas del usuario. El mismo binario midió CPU/RAM/GPU con un arranque normal en perfil aislado. Al dejar pendiente la primera llamada nativa de arranque del auxiliar se reprodujeron los tres guiones y el botón inerte. `src/app/resource-monitor.js` iniciaba el temporizador solo después de resolver esa llamada y el botón ignoraba el estado pendiente. Se aisló el arranque de las pestañas y se añadió recuperación del arranque pendiente. El desencadenante original de la espera en el perfil del usuario no se observó directamente. La demora de primera entrada en Contador/Temas se conserva en ROADMAP.

Cambios de empaquetado y validación en `build.mjs`, `tools/deploy-beta.ps1` y `tools/publish-beta.ps1`. La prueba de Windows reutiliza formatos y Descargas, proyectos y actualizador. Añade recuperación de arranque, lectura y refresco del monitor. Guía y protección en AGENTS y PROJECT_CONTEXT.

BETA 4.13.7 de `Choky` instalada y publicada desde `54dfafecc0b4`. [Instalador Windows](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-54dfafecc0b4/Instalar-Choky-Studio-BETA.exe) y [manifiesto](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-54dfafecc0b4/choky-update.json) con huellas verificadas. La validación obligatoria pasó para los tres artefactos. Cubrió recuperación del arranque, refresco y cambio de pestaña, Descargas nativas MOV y ProRes, persistencia de proyectos y presets y contrato del actualizador. El acceso directo abrió el binario instalado, receptivo y con la revisión correcta. Lectura en esa instalación con perfil de prueba, CPU 2,5 %, RAM 403 MiB y GPU 3 %. Se verificaron refresco y cambio de pestaña y se reabrió con el perfil habitual.

Siguiente · el responsable comprueba lecturas al abrir con su perfil habitual, pulsa el monitor y cambia de pestaña. Esperar su aprobación. Registrar la demora de Contador y Temas para un lote separado.

## #116 · Meme Studio · Completed

`Choky` y `origin/Choky` verificados en la base `2cae52f92c99`, con la BETA 4.13.5 incluida. [Punto de recuperación](https://github.com/EKAChoky/Choky-Suite/tree/recovery/pre-meme-studio-2cae52f92c99) verificado antes de editar. [Incidencia #116](https://github.com/EKAChoky/Choky-Suite/issues/116).

Compositor y pistas en `src/app/tab-meme-studio.js` y `src/engine/elements/meme-studio.js`. Integraciones en el kit, activos, Biblioteca, transporte, mezcla y codificación. `tools/meme-studio.test.mjs` verificó cuatro flujos en WebView2 aislado de Windows. Composición de PNG, texto, audio, animaciones y edición directa. Cabezal sincronizado al recortar y mover una pista. MOV ARGB/PCM, PNG con píxeles transparentes, WAV recortado y MP4 cuadrado. Restauración desde Mis proyectos, Descargas nativas y nombre distinto para la segunda exportación.

BETA Windows 4.13.6 desplegada y publicada desde `fc879e6dc0c4` en `Choky`. [Instalador](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-fc879e6dc0c4/Instalar-Choky-Studio-BETA.exe) y [manifiesto](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-fc879e6dc0c4/choky-update.json) con digest verificado. El acceso directo conservó su hash y abrió la ventana receptiva con el título esperado. El respaldo `.previous` coincide con el ejecutable instalado anterior.

La prueba nativa del actualizador usa el manifiesto de entrega. Una copia aislada de 4.13.5 detectó y descargó el instalador publicado, verificó el SHA-256 y llegó al paso «Instalar ahora». La BETA instalada se abrió desde el acceso directo después de aplicar el instalador de la publicación. La credencial de GitHub carece del alcance necesario para GitHub Projects. La incidencia y ROADMAP registran el estado del lote.

El responsable aprobó el flujo básico, los PNG transparentes, la reproducción de audio y el flujo de Descargas nativas con arrastre a Premiere. El recorte de imágenes queda en el backlog.

## Política permanente de licencias · lote documental

Rama `Choky`, base `b8765ff6e472`. Política previa a cada incorporación en [AGENTS.md](AGENTS.md#propiedad-intelectual-y-licencias), registrada también en [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md). [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) conserva el inventario existente y define los campos de registro. [ROADMAP.md](ROADMAP.md#hito-obligatorio-antes-del-lanzamiento-público-formal) registra el hito obligatorio de auditoría independiente. La BETA vigente es [4.13.5](https://github.com/EKAChoky/Choky-Suite/releases/tag/beta-cee1a658ed09), revisión `cee1a658ed09`.

Siguiente · aplicar la verificación de procedencia, licencias y avisos en cada lote futuro. Antes del lanzamiento público formal, encargar la auditoría independiente de la revisión candidata y verificar el cierre de los hallazgos bloqueantes.

## Actualizador integrado · BETA 4.13.5 · Ready for Beta Testing

Rama `Choky`, binario `cee1a658ed09`. [Instalador Windows x64](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-cee1a658ed09/Instalar-Choky-Studio-BETA.exe) y [manifiesto](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-cee1a658ed09/choky-update.json) publicados y descargados. SHA-256 del instalador `d2c8a26bcf1ac21764d58d155bfb66baf104e9f8247bda8d34007d194c5133e1`. [Recuperación previa](https://github.com/EKAChoky/Choky-Suite/tree/recovery/pre-updater-4.13.4-709bf60f1b6d) en `709bf60f1b6d`. Antecedentes #60 y #84. La revisión automática rechazó crear la incidencia nueva. Pendiente de autorización explícita.

Implementados el puente Windows/WebView2, Ajustes y diálogo de actualización, identidad y firma, modo de reinstalación del instalador y manifiesto de publicación. Pasaron compilación de HTML/host y la prueba nativa del contrato de canales, revisiones, identidad, archivo alterado y fallo de red en sandbox. WebView2 aislado verificó ambos canales y persistencia de las preferencias. La suite dist tiene tres fallos de fixture por ausencia de `streamerbot/choky_shoutout.cs` en sus directorios temporales. La prueba local del instalador está en `tools/test-windows-updater.ps1`.

Actualización real de la BETA 4.13.4 instalada a 4.13.5 mediante el instalador. Respaldo privado local del binario, acceso directo y perfil. Antes de abrir 4.13.5 se comprobaron hashes iguales de los nueve archivos de almacenamiento de WebView2 y del acceso directo. `.previous` coincide con el binario 4.13.4. Arranque desde el escritorio con el título y revisión esperados, ventana receptiva. La copia aislada detectó la nueva revisión de la misma versión, descargó el instalador publicado, verificó SHA-256 y permitió cancelar el paso de instalación.

Siguiente · responsable valida proyectos, presets y ajustes en la BETA instalada. Con la próxima publicación compatible, confirmar una instalación desde el diálogo y comprobar el reinicio completo. El instalador de esta beta carece de firma de editor. Esperar aprobación antes de otro lote.

## Entrega A–G · BETA 4.13.4 · Choky
Publicación e instalación COMPLETED · [Instalador Windows](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-037c143e20a7/Instalar-Choky-Studio-BETA.exe) · recuperación beta-037c143e20a7. SHA-256 descargado y local 865C99A8AC1E7FC1583FCB39DF59B31FFDD305DE93D0E3B9826702280200CB05. Acceso directo y título 037c143e20a7 verificados, monitor activo, Shoutout y botones independientes en WebView2 aislado 1440×900 y 860×1180.

PENDING MANUAL VALIDATION · siguiente acción del responsable en la beta instalada · comprobar monitor y Predicción, ensayar !comandos y Shoutout en OBS con Streamer.bot, revisar cámara y logo de dos caras con medios propios. No se probaron servicios reales, Stream Deck ni cámara física. Arrastre desde Descargas a Premiere confirmado por el responsable en 4.13.0. F9 Alertas PENDING para revisión independiente. Si hay incidencias, reabrir la original en Choky. Projects BLOCKED por permisos, usar Issues y ROADMAP. Los pasos bajo este apartado son históricos.

Commits de implementación · A 08dbeb0 ffdc2d6 f0162c6 a6e16de bd6e4f0 · B 1c41c82 d60c574 b447f8f · C ad66e60 199a04c · D d03390d 92bf6cb 7c18b80 · E 31e38b6 d7dc1f3 c28f16e · F a91fe42 e44418a · G 45140f5 037c143. Recuperación inicial recovery/pre-review-4.13.0-0a837c428673.

## G · #101 PENDING MANUAL VALIDATION
Choky · commit «G Separar Biblioteca de la prueba de sonido y ajustar Copiar C#» · src/styles.css. En el candidato 45140f520f49 apareció una superposición. Aplicado el CSS de prueba a WebView2, los tres botones caben y reciben clics independientes en 1440×900 y 860×1180. Monitor activo. Siguiente · instalar y comprobar la compilación definitiva antes de publicar 4.13.4.

## G · Choky 4.13.4 IN PROGRESS #115 #101 #12
F8 e44418a3d492. Versiones en package.json, package-lock.json y app/neutralino.config.json. Pasaron tools/projects.test.mjs y tools/format-adaptation.test.mjs con borradores, canal, conservación del original, carpeta, versiones, recuperación, copias vertical/cuadrada y PNG 800×1000. Siguiente · desplegar desde HEAD limpio, revisar monitor y guía en ambas orientaciones y publicar la prerelease. Alertas sigue pendiente por separado.

## F8 · #12 PENDING MANUAL VALIDATION
Choky · commit «F8 Aclarar enlaces completos de OBS y proteger la sesión de SSN» · src/app/ssn-estilo.js src/app/tab-stream.js src/index.html tools/ssn.test.mjs. F1–7 a91fe4212b3c. Siete pruebas de URL y estilos, más Chromium con cuatro combinaciones de transparencia y cinco estilos. Sin conexión real. Siguiente · G comprobar proyectos y formatos antes de 4.13.4.

## F1–F7 · #101 PENDING MANUAL VALIDATION
Choky · commit «F1–F7 Guiar Stream y controlar comandos, temas y apariciones en OBS» · build.mjs src/app/obs.js src/app/sb-ui.js src/app/tab-stream.js src/app/tabkit.js src/engine/elements/directo48.js src/engine/elements/stream.js src/engine/elements/stream2.js src/styles.css tools/stream-guide.test.mjs. E4 c28f16e9f563. Chromium verificó 22 guías y cuatro HTML con chat y shoutout simulados, Top continuo y Lista programada. C#, hardware, Streamer.bot y OBS reales pendientes. Siguiente · F8 revisar enlaces completos de SSN #12.

## E4 · #115 PENDING MANUAL VALIDATION
Choky · commit «E4 Añadir cámara de referencia opcional a las guías» · src/index.html src/app/escenas-ed.js src/styles.css tools/camera-reference.test.mjs. Chromium sintético verificó sin audio, cierre y cancelación tardía. Hardware pendiente. E2–3/E5 d7dc1f321a99. Siguiente · F1–2 revisar protocolos y asistentes.

## E2–E3 y E5 · #115 PENDING MANUAL VALIDATION
Choky · commit «E2–E3 y E5 Integrar Legacy en Stingers y aclarar Intros, Temas y Packs» · src/app/packs.js src/app/tab-escenas.js src/app/tab-stingers.js src/app/tab-temas.js src/engine/elements/escenas.js tools/legacy-nav.test.mjs. Chromium cargó un preset anterior, exportó MOV ARGB con corte 18 a 30 FPS y volvió a Stingers sin alterar su estado. Temas y Packs abrieron sin errores. E1 31e38b63049f. Siguiente · E4 evaluar cámara de referencia solo en el editor de Escenas.

## E1 · #115 PENDING MANUAL VALIDATION
Choky · commit «E1 Componer pasos y listas juntos o con entradas sucesivas» · src/app/tab-carteles.js src/engine/elements/carteles.js tools/steps.test.mjs. Chromium comparó 1, 2 y 3 entradas y la igualdad del final con el modo conjunto en 16:9 y 9:16. Revisión visual de ambos. Series muy largas reducen el tamaño. Siguiente · E2 integrar Legacy #97.

## BETA 4.13.3 · #113 #99 #114 PENDING MANUAL VALIDATION
Choky 7c18b801fe1c instalada y [publicada](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-7c18b801fe1c/Instalar-Choky-Studio-BETA.exe). Recuperación beta-7c18b801fe1c. SHA-256, título, acceso directo, foco y monitor en WebView2 aislado 1440×900 y 860×1180 correctos. Siguiente #115 E1 componer Paso / Lista desde Serie.

## D6 · #114 PENDING MANUAL VALIDATION
Choky · commit «D6 Celebrar la meta del contador con estelas configurables» · contador.js, tab-contador.js, counter-finish.test y versiones. En tiempo, distancia y número los cuadros antes y después coinciden con el efecto apagado y el cuadro del impacto cambia. Inspección visual del final. D3–D5 en 92bf6cb1fba2. Siguiente · desplegar y publicar BETA 4.13.3 para C–D.

## D3–D5 · #114 PENDING MANUAL VALIDATION
Choky · commit «D3–D5 Personalizar REC y editar el foco sobre una referencia» · tab-efectos, tabkit, preview, efectos, three3d, estilos y effects-interaction.test. Seis colores y restablecimiento, arrastre a 65/51, tamaño 135 %, centro alfa sin referencia, cambio de pestaña y reloj de bucle sin pausa. D1–D2 d03390d3286d. Falta comprobar vídeo del usuario. Siguiente · D6 final configurable del contador.

## D1–D2 · #99 PENDING MANUAL VALIDATION
Choky · commit «D1–D2 Orientar paredes interiores y conservar el arte del logo 3D» · elements/three3d.js, preview.js y tools/contours.test.mjs. 78 normales invertidas antes, cero después. Huecos OBPA y caras PNG con transparencia, MOV QTRLE 720p 24 FPS de 36 cuadros y caché WebGL 98 876 840 bytes, 0 repintados en repetición. No se halló selector de reverso previo. Textura limitada a 1536 px y silueta con umbral alfa de 50 %. C5 199a04c96415. Siguiente · D3–D5 controles de REC, foco y ejemplos.

## C5 · #113 PENDING MANUAL VALIDATION
Choky · commit «C5 Añadir bucles periódicos a Partículas y Motas» · efectos.js, encode.js, obs.js, tools/ambient-loop.test.mjs. Diferencia de alfa cero en 0 y D. Paso de costura frente al siguiente 1,12/1,13 M y 6464/6967. MOV QTRLE ARGB 1280×720 24 FPS 26 cuadros y HTML en Chromium tras dos ciclos. Sin OBS real. C1–C4 ad66e60a0a01. Siguiente · D1 #99 medir el sentido de las paredes de O, B y P.

## C1–C4 · #113 PENDING MANUAL VALIDATION
Choky · commit «C1–C4 Mantener fondos de Redes entre tarjetas y suavizar el cierre» · src/engine/fx.js, elements/redes.js, tools/redes-fiesta.test.mjs. Chromium verificó 16 combinaciones, pausas, salida, anchos y Rotador sin cambiar su lógica. Barra con pulso local y respiración opcional. Falta aprobación visual. Siguiente · C5 bucles opcionales en Partículas y Motas.

## BETA 4.13.2 · #112 PENDING MANUAL VALIDATION
Choky b447f8f96ee7 instalada y [publicada](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-b447f8f96ee7/Instalar-Choky-Studio-BETA.exe), recuperación beta-b447f8f96ee7. Título, acceso directo, SHA-256 de descarga y monitor en WebView2 aislado 1440×900 y 860×1180 verificados. Inicio con cinco accesos y WAV en Exportar. Siguiente · #113 C1–C3 fondo continuo y fundidos de Redes.

## B4–B5 · #112 PENDING MANUAL VALIDATION
Choky · commit «B4–B5 Agrupar WAV en Exportar y mostrar la salida de pantalla completa» · src/index.html, layout-ui.js, estilos, preview-audio.test y versiones. Chromium verificó audio de vista previa, WAV en Exportar, aviso temporal de Escape, cambios de pestaña y diseño adaptable. B3 d60c57471cf2. Siguiente · instalar 4.13.2 y verificar antes de C1–C3.

## B3 · #112 PENDING MANUAL VALIDATION
Choky · commit «B3 Aplicar recursos de Biblioteca a un campo de destino» · creative-library.js, tabkit.js, HTML, CSS, creative-library.test.mjs. Chromium verificó Usar en → Carteles, selector compartido en Motion Scene, categorías, favoritos y gestión. Los campos condicionales de imagen se seleccionan en su editor. B1–B2 en 1c41c82f330d. Siguiente · B4 exportación WAV y B5 aviso Escape.

## B1–B2 · #112 PENDING MANUAL VALIDATION
Choky · commit «B1–B2 Distinguir canal y proyecto y personalizar accesos e identidades» · quick-ui, projects, projects-ui, tabkit, ui-sub, redes, HTML, CSS y projects.test. Quick y Projects en Chromium, Ctrl+K, favoritos, seis variantes, dos tamaños, canal con YouTube y X, texto manual y exportaciones sin sobrescritura. Los borradores mantienen su configuración. Para aplicar el perfil actualizado, empezar recurso nuevo. Siguiente · B3 destinos compatibles en Biblioteca y después B4–B5.

## BETA 4.13.1 · #111 PENDING MANUAL VALIDATION
Choky bd6e4f0da98b instalada y [publicada](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-bd6e4f0da98b/Instalar-Choky-Studio-BETA.exe), tag beta-bd6e4f0da98b, SHA-256 local y descarga idénticos. Acceso directo y título correctos, WebView2 aislado 1440×900 y 860×1180 con monitor activo. Siguiente #112 B1 simplificar Creación rápida, después B2 revisar redes de canal. Sin pruebas externas nuevas.

## Historial de implementación · #111

- A5 PENDING MANUAL VALIDATION · commit Choky identificado por «A5» (#111). src/engine/elements/efectos.js, tools/glitch.test.mjs, versiones package y Neutralino. Antes fallaron tema y color, después 3/3 correctas. A4 en a6e16de632a6. Falta validación en el instalador. Siguiente tarea vigente al entregar este cambio · desplegar 4.13.1 desde HEAD limpio, validar título y publicar antes de B1.

- A4 PENDING MANUAL VALIDATION · commit Choky identificado por «A4» (#111). src/engine/vlog.js y tools/mountains.test.mjs. Comparación visual antes/después en Ubicación, Noticia e Inferior. Dos tiempos y dos proporciones sin tocar bordes. Pendiente revisión estética. A3 en f0162c60882e. Siguiente tarea vigente al entregar este cambio · A5 medir la respuesta de Glitch a color y tema.

- A3 PENDING MANUAL VALIDATION · commit Choky identificado por «A3» (#111). src/app/creative-library.js, src/index.html, src/styles.css y tools/creative-library.test.mjs. Chromium a 860 y 1440 px, catálogo, dos editores y retirada tras cambio de imagen con referencia Motion intacta. Usos limitados a datos locales reconocidos. A2 en ffdc2d64eb53. Siguiente tarea vigente al entregar este cambio · A4 revisar geometría y animación de montañas en Rótulos.

- A2 PENDING MANUAL VALIDATION · commit Choky identificado por «A2» (#111). src/app/tabkit.js, src/engine/elements/prediccion.js, tools/prediction-preview.test.mjs. Antes 211 errores cues desde Pregunta. Después ambos cambios desde Pregunta y Emotes sin errores, 60→59 s y 2→6 votos. 23 pruebas de rondas correctas y todos los tipos Stream declaran cues. Sin OBS real. A1 en 08dbeb02c9cc. Siguiente tarea vigente al entregar este cambio · A3 gestionar importaciones de Biblioteca.

- A1 PENDING MANUAL VALIDATION · commit Choky identificado por «A1» (#111). src/app/resource-monitor.js. WebView2 instalado con script local en perfil de prueba, 3,6 % / 548 MiB / 3 % y tras interrumpir el auxiliar y diez clics un solo reinicio, 3,4 % / 479 MiB / 3 %. Pendiente empaquetado. Siguiente tarea vigente al entregar este cambio · A2 corregir cues y simulación de Predicción.
Choky limpia y sincronizada en 0a837c428673, etiqueta remota recovery/pre-review-4.13.0-0a837c428673. BETA instalada d607e0277964. Confirmación del responsable en #105/#106 del arrastre a Premiere, ruta interna sin comprobar. Projects no accesible (unknown owner type), usar Issues y ROADMAP.  El orden vigente de ROADMAP sustituye las acciones históricas siguientes.

## Hito 4.13.0 · Biblioteca, plantillas, formatos y pulido (#68)

- Fases 1–6 verificadas por lote y sincronizadas en `Choky`. La fase 7 agrega Ctrl+K, recuento de resultados, disposición adaptable e indicación durante la importación. La búsqueda tarda 9 ms frente a 175 ms de mediana para 24 consultas sobre 2400 recursos en una prueba de Chromium. La medición cubre el filtrado y la actualización del DOM.
- Regresión de 4.13.0. Creación rápida pasó con restauración de seis variantes, proyecto activo y exportación sin sobrescritura. Empaquetado con 10 pruebas superadas y dos omitidas por plataforma. Ciclo de vida de 23 pestañas verificado. Se revisaron las incidencias abiertas recientes; el perfil nativo de rendimiento y las transiciones adaptables conservan su seguimiento propio.
- **Ready for Beta Testing** en `Choky`. BETA 4.13.0 publicada e instalada desde `d607e0277964b3c15ea9d1b33fe2de5eabce1812`. El acceso directo conserva su destino. Se comprobaron el título, la ventana, Motion Scene, Biblioteca, el monitor y Descargas de WebView2. Coincide la huella del instalador publicado. [Instalador Windows x64](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-d607e0277964/Instalar-Choky-Studio-BETA.exe).
- Siguiente acción. Exportar un MOV con alfa a la carpeta del proyecto, arrastrarlo de Descargas a Premiere y confirmar la ruta del original en #105/#106. Probar una copia vertical de Motion Scene y volver a abrir su preset. Revisar incidencias si se solicita un nuevo lote. GitHub Projects sigue pendiente de permisos en la credencial disponible.

## Sesión autónoma · Creación rápida (#108)

- #108 **Ready for Beta Testing** en `Choky`. BETA 4.12.0 publicada e instalada desde `0c3998b7381b`. [Instalador Windows x64](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-0c3998b7381b/Instalar-Choky-Studio-BETA.exe).
- Fase 1 implementada en `src/app/quick-ui.js`, `projects-ui.js`, `tabkit.js` y la interfaz compartida. Favoritos locales, búsqueda con y sin proyecto, reapertura, duplicación y exportación desde recursos compatibles. La búsqueda incluye proyectos archivados.
- `tools/projects.test.mjs` y `tools/quick.test.mjs` comprobaron recuperación, cambios de proyecto, seis variantes, dos tamaños de interfaz, colocación del MOV QTRLE a 24 FPS en la carpeta permanente y conservación del archivo anterior. El tablero de GitHub Projects requiere un permiso adicional; el estado se registra en la incidencia y ROADMAP.
- Pasó el ciclo de vida de las 22 pestañas. Windows abrió desde el acceso directo, con título de revisión limpio y panel nativo de Descargas accesible desde Creación rápida. La huella del instalador publicado coincide. El arrastre a Premiere sigue pendiente de prueba en esta revisión.

## Sesión autónoma · Edición visual (#102)

- **In Progress** en `Choky`. El primer lote de fase 2 amplía el editor visual de Motion Scene Studio. Conserva la selección, los tiradores, la edición numérica y los borradores existentes. Sigue #104 para el trabajo en otros editores compatibles.
- La candidata 4.12.1 incorpora historial de capas y pistas, doble clic, flechas, centrado, restablecimiento y ajuste a guías. El código probado está en `f67ba852a00d`, publicado en `origin/Choky`. Archivos principales: `src/app/tab-motion-scene.js`, `src/styles.css` y `tools/motion-scene.test.mjs`.
- Pasaron edición y recuperación tras recarga, historial de 20 pasos, reapertura de presets, línea de tiempo y exportaciones MOV con alfa, PNG 4K y HTML de OBS. Se inspeccionó Chromium a 860 × 1180 y 1440 × 900.
- BETA 4.12.1 publicada e instalada desde `da935950a9b5`. Se verificaron el acceso directo, el título, Motion Scene Studio, la reproducción y el panel nativo de Descargas. Coincide la huella del instalador publicado. Queda pendiente el arrastre manual a Premiere. [Instalador Windows x64](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-da935950a9b5/Instalar-Choky-Studio-BETA.exe).
- Segundo lote de fase 2 incluido en 4.13.0 (#100, #102). Noticia / Foco conserva el marco y agrega ajuste, historial, edición del pie, centrado, restauración y tamaño libre o proporcional. Escenas agrega doble clic y limita su historial por espacio. Pasaron `tools/ui-reorganization.test.mjs` y `tools/scenes.test.mjs`, incluidos PNG, MOV con alfa y HTML para OBS.

## Sesión autónoma · Biblioteca creativa (#95, #103)

- Biblioteca sobre los descriptores y el almacén local existentes. Ofrece categorías, búsqueda, favoritos, importación local y miniaturas limitadas. Las imágenes importadas se pueden reutilizar en el kit y en las tarjetas de Motion Scene. Se protegen sus referencias durante la limpieza de recursos. «Mi setup» incluye el nuevo catálogo.
- Verificación en `tools/creative-library.test.mjs` con temas, importación, duplicados y un mismo logo en dos editores. Carteles y Escenas de la fase 2 quedaron en `8c1b0950e2ec`. Siguiente fase. Refinar Motion Scene con plantillas, controles de capas y tiempos (#92, #104).

## Sesión autónoma · Motion Scene Studio (#92)

- Fase 4 verificada. Seis plantillas editables para análisis de juegos, noticias, viajes, lecciones, comparativas y resultados. Al abrir una se conserva la composición anterior en un preset. El inspector muestra primero el contenido y permite alinear capas libres. Las pistas describen su inicio y duración, y muestran el desglose de la secuencia.
- Pasaron `tools/motion-templates.test.mjs`, `tools/motion-timeline.test.mjs` y `tools/motion-stingers.test.mjs`. Se inspeccionó el PNG exportado y se verificó MOV QTRLE con alfa y stingers. Siguiente fase. Añadir diseños diferenciados a Carteles con el motor existente.

## Sesión autónoma · Carteles editoriales (#109)

- Fase 5 verificada. Titular editorial y Destino admiten imagen, ajustes de encuadre y pie. Pros y contras usa columnas en horizontal y apila las dos tarjetas en vertical. Los tres reutilizan la edición, los presets y el exportador de Carteles.
- Pasó `tools/carteles-editoriales.test.mjs`. Se verificaron alfa en los bordes en tres proporciones y la salida PNG vertical de 720 × 1280 con una imagen de prueba. Siguiente fase. Copias adaptables para conservar por separado la composición original y sus ajustes de entrega.

## Sesión autónoma · Formatos adaptables (#110)

- Fase 6. Carteles y Motion Scene guardan una copia editable como preset en horizontal, vertical, cuadrado o con medidas personalizadas. El preset conserva sus propios ajustes de exportación. Motion Scene refluye columnas, mantiene orden de capas y limita el tamaño de texto al espacio disponible.
- Pasó `tools/format-adaptation.test.mjs`. Se comprobó que el original se conserva, los FPS de la copia son editables y la salida con alfa mide 800 × 1000. Siguiente fase. Pulir navegación y rendimiento, revisar aportes y preparar el instalador del hito.

- Fase 3 (#89–91) aprobada. #94 **Ready for Beta Testing**. Desarrollo en `Choky` → `origin/Choky` desde d7fe214, con toda la fase 4. [BETA Windows cdb7d4cfa114](https://github.com/EKAChoky/Choky-Suite/releases/tag/beta-cdb7d4cfa114) instalada y publicada como preliminar. Los cambios posteriores a la BETA son documentales.
- src/app/tab-motion-scene.js, tabkit.js, src/engine/elements/motion-scene.js y src/styles.css. Selector independiente, paneles, encuadre y stingers por extremo. Herramientas en tools/motion-*.test.mjs. Los dos accesos de escritorio permanecen separados.
- Cuatro escenarios. Editor y temas con retorno a Stingers. Imagen 3:1, zoom y preset. Secuencia de 3 s con entrada de barras, pausa y salida invertida, MOV QTRLE ARGB a 30 fps con 90 fotogramas, extremos transparentes y centro opaco verificados por decodificación. Apertura nativa con 33 opciones, 1280×720 y una muestra de CPU 6,1 %, RAM 333 MiB y GPU 3 %.
- Configuración del flujo (#56). Abrir la raíz ChokyStudio-dev en Codex, VS Code y GitHub Desktop. Ver AGENTS.md, PROJECT_CONTEXT.md y ROADMAP.md. Las ramas de implementación son antecesoras de Choky. La auditoría histórica se conserva por separado en docs/technical-audit. Sin recompilar ni publicar otra BETA.
- Esperar comentarios sobre #94. Falta la prueba manual sobre metraje en Premiere Pro con y sin fondo. Corregir en Choky si procede. Tras aprobación, proponer #104 (adopción por módulo con #96 y #67). Sin cambios en master.

- Auditoría documental de unificación (#104) en [docs/UNIFICATION_AUDIT.md](docs/UNIFICATION_AUDIT.md), sobre Choky d7fe214 sincronizada con origin/Choky. Inventario de 18 pestañas, matrices, diseños adaptativos y lotes. Revisión estática de fuentes y documentación. No se ejecutaron pruebas ni se publicó otra beta. #104 sigue en Backlog. Próximo paso: aprobar la auditoría y registrar la validación de #94 antes de autorizar el piloto de Suscripción.

## Reorganización de la interfaz (#104)

- Choky 4.10.1. Recuperación anterior en [ui-pre-v4.10-d7fe214](https://github.com/EKAChoky/Choky-Suite/tree/ui-pre-v4.10-d7fe214), `35648a69c4e23b4440466d650e0296fc771f8574`. BETA previa 4.10 en `cdb7d4cfa114`.
- [x] A. Punto de recuperación remoto e inventario [#96](docs/UNIFICATION_AUDIT.md).
- [x] B–C. [Estándar compartido](UI_GUIDELINES.md), Suscripción, QR y Redes.
- [x] D–E. Temas compactos, ajustes de exportación, calendario central, Stream por categorías y Social Stream Ninja independiente.
- [x] F–G. Los editores de kit comparten la organización. Stingers conserva acceso al motor clásico y al profesional. Monitor común de Windows y ayuda de OBS.
- [x] H. Diseño y ciclo de vida en 20 entradas, QR PNG y SVG, cuatro modos de Redes, simulación de calendario, HTML OBS sin red (Navidad y retorno a Ocarina), SSN simulado, Motion Scene con MOV alfa y empaquetado. Paquetes: 10 pruebas pasaron y 2 omitidas por plataforma.
- [Lista de validación manual](QA_UI_REORGANIZACION.md). Integraciones reales con OBS, Streamer.bot, Social Stream Ninja y Premiere quedan pendientes de validación del responsable. Escenas, Temas, Packs, Ajustes y Motion conservan su organización especializada.

- [x] I. BETA 4.10.1 publicada y verificada en Windows. Revisión 72465553c397ebc9cc5afa434b352c885e42f3b7 y etiqueta ui-post-v4.10.1-72465553c397. [Instalador Windows x64](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-72465553c397/Instalar-Choky-Studio-BETA.exe). Título verificado desde el acceso directo. Dos lecturas del monitor: CPU 5 % y 4,2 %, RAM 547 y 548 MiB, GPU 16 %. El QR completo pasó 403 combinaciones, PNG, SVG y MOV.

- #104 **Ready for Beta Testing** en GitHub Issues. GitHub Projects no pudo consultarse con la credencial disponible (unknown owner type). Próximo paso: el responsable ejecuta QA_UI_REORGANIZACION.md y registra los resultados en #104 y la prueba previa pendiente en #94. Los cambios posteriores a la revisión publicada son documentales.

## Refinamiento visual (#104)

- Base GitHub `ui-audit-base-v4.10.1-0905e0c`. Referencia instalada 4.10.1 (`72465553c397`).
- [Auditoría](docs/UI_VISUAL_AUDIT.md). Carteles: la lista precedía al editor. Listas se pliega al final y se abre desde el encabezado. Exportar enfoca el panel del editor. Alertas separa prueba y OBS. Los controles del túnel aprovechan el ancho.
- #104 **Ready for Beta Testing**. BETA 4.10.2, revisión d017d0077e6026120fca4d9c2c6709eaa0dada26, publicada e instalada. Etiqueta ui-refinement-v4.10.2-d017d0077e60. [Descargar instalador](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-d017d0077e60/Instalar-Choky-Studio-BETA.exe).

- 170 visitas por compilación en Chromium (20 módulos y variantes de tipo, 1280 y 1920 px). Pruebas de diseño y flujo QR/listas/SSN aprobadas. Carteles y su exportación se comprobaron en la ventana nativa. Capturas locales en test-out/auditoria-antes y test-out/auditoria-final. Pendiente: preferencias de distribución e integraciones externas. GitHub Issues actualizado.

## Pulido de uso y calidad (#104)

- Base remota ui-polish-base-v4.10.2-8814afb. Redes reproducido con Halloween y Día de Muertos en fotogramas de 2 y 5 s de permanencia. Una red, Secuencia y el rótulo que comparte el renderizador cortaban los adornos a 1,95 s. El decorado sigue ahora la duración de cada elemento y se desvanece al salir. Barra y Rotador conservan sus fotogramas.
- Comparativa local: test-out/redes-fiesta-antes y test-out/redes-fiesta-despues. Siguiente lote: ayuda, Alertas, estilos de Social Stream Ninja y edición de Noticia / Foco.

- Alertas: eventos de prueba más compactos y ayuda contextual. Exportar explica alfa, MP4 y el calendario de los HTML para OBS.
- Social Stream Ninja: cinco estilos, opacidad editable y guía junto a la URL. Se conservaron la conexión, el formato de enlace y la personalización. Se probaron CSS y enlace con datos ficticios.
- Carteles: «Editar marco» en Noticia / Foco pausa la vista previa. Arrastre y esquina actualizan posición y tamaño, con proporción conservada al redondear a los pasos del editor. El contorno es DOM, fuera de la exportación.
- Carteles aumenta la resolución real hasta 1600×900 cuando el espacio lo permite y vuelve a 1280×720 al reducir la vista horizontal. Espera 160 ms tras redimensionar. Prueba local de 60 fotogramas de Noticia / Foco, sin imagen: 2,1 ms medianos a 720p y 1,7 ms a 900p (variación de la prueba, sin concluir mejora de velocidad). Motion Scene Studio, Escenas y la caché 3D conservan sus rutas.
- Próximo paso: desplegar la revisión limpia, comprobar el título y el monitor de Windows, publicar y verificar el instalador. Queda pendiente evaluar el ajuste directo en variantes adicionales y verificar las conexiones de chat y OBS en vivo.

- Pruebas superadas: cuatro modos y fotogramas de Redes, MOV individual y secuencia, lote de seis archivos, HTML OBS en bucle, seis pruebas de estilos/enlaces y arrastre/redimensionado con retorno a 720p. Recorrido Chromium de 170 visitas a los 20 módulos y variantes a 1280 y 1920 px. La revisión nativa d4b585f6155b mostró que el contorno podía activarse antes de terminar la entrada. El botón ahora pausa a mitad del cartel, con una prueba del tiempo y de ambos gestos.
- Para terminar: tras cerrar la BETA anterior, ejecutar tools/deploy-beta.ps1, abrir el acceso directo y confirmar el título y el marco en reposo. Publicar desde la revisión limpia solo tras esa comprobación.

- **Ready for Beta Testing**. BETA 4.10.3 instalada y publicada desde 19bba567657255518b3c3cb71876bccbe70a921a, etiqueta ui-polish-v4.10.3-19bba5676572. [Instalador Windows x64](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-19bba5676572/Instalar-Choky-Studio-BETA.exe). Huella remota verificada. En Windows, el título coincide y Editar marco pausó en 2,00 / 4,00 s. El monitor informó CPU, RAM y GPU.
- Siguiente paso: el responsable comprueba la sensación de arrastre en su flujo con imágenes y prueba un estilo de Social Stream Ninja en su fuente real de OBS. Las variantes adicionales de edición visual quedan para otro lote.

## Transparencia de Social Stream Ninja (#12)

- Base remota ssn-base-v4.10.3-2572f3b. Solo cambia el editor de Social Stream Ninja, su CSS y la versión de distribución.
- Se conservan los cinco estilos, la clave chokyTab_ssn, el radio y el borde de cada familia para perfiles anteriores, y el enlace de sesión. «Solo texto» mantiene la familia seleccionada. El damero solo se muestra en la aplicación.
- Se verificaron cuatro combinaciones en Chromium, independencia de ambas capas, perfiles anteriores, persistencia, CSS y decodificación del enlace. Capturas en test-out/ssn-transparencia. Se inspeccionaron las estructuras públicas de Dock, destacados y chat de ejemplo. Sin prueba con una sesión real en OBS.
- #12 **Ready for Beta Testing**. BETA 4.10.4 instalada y publicada desde 7c8820e66de95a1e3359f7df22adbfcb1988d9e9. Etiqueta ssn-transparency-v4.10.4-7c8820e66de9. [Instalador](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-7c8820e66de9/Instalar-Choky-Studio-BETA.exe). Huella remota verificada. En Windows, el editor muestra los controles nuevos y mantiene Rótulo de transmisión. Siguiente paso: probar Solo texto superpuesto a un juego en la fuente real de OBS.

## Exportación de video (#63, #64, #66)

- #64 y #66 **Ready for Beta Testing**. `Choky`, revisión de la BETA 4.10.5 `97096ecbeaa5`. Recuperación en [export-base-v4.10.4-4c65c32](https://github.com/EKAChoky/Choky-Suite/tree/export-base-v4.10.4-4c65c32). [Instalador Windows x64](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-97096ecbeaa5/Instalar-Choky-Studio-BETA.exe). Publicación preliminar y huella remota verificadas.
- Codificación y guardado en `encode.js`, `quality.js` y `save.js`. Perfiles en Suscripción y el kit. Las nuevas imágenes de Noticia / Foco conservan detalle para la salida. [Banco de pruebas UHD](docs/EXPORT_BENCHMARK.md). Pruebas de perfiles, Stingers y empaquetado superadas. Premiere Pro 2026 importó y reprodujo ProRes y QTRLE con alfa en el cartel de prueba.
- Título, acceso directo y panel de exportación comprobados en Windows. Una lectura del monitor en Carteles mostró CPU 10,1 %, RAM 643 MiB y GPU 1 %. La medición comparativa de CPU, GPU y 3D sigue pendiente en #63. GitHub Projects devolvió `unknown owner type`; el seguimiento está en Issues y ROADMAP.
- Siguiente acción del responsable. Exportar un gráfico real a UHD 30 FPS y superponerlo en Premiere. Probar UHD 60 FPS si lo usa en edición. Registrar resultados en #64 y #66 antes de autorizar otro lote.

## Arrastre de exportaciones (#105)

- **Ready for Beta Testing** en `Choky`. BETA 4.10.6 publicada e instalada desde `a35aea4c0af5`. [Instalador Windows x64](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-a35aea4c0af5/Instalar-Choky-Studio-BETA.exe). Huella remota verificada. [Punto de recuperación](https://github.com/EKAChoky/Choky-Suite/tree/drag-export-base-v4.10.5-8f6f7cc).
- El responsable confirmó que Descargas de WebView2 entregó un MOV a Premiere. El panel de arrastre OLE propio falló para ese destino y queda sustituido.
- La revisión usa un único diálogo de WebView2, con el destino final seleccionado por el usuario y sin un segundo guardado. El botón del encabezado permite volver a los recientes. [Procedimiento](docs/NATIVE_EXPORT_DRAG.md).
- Confirmación superada en Premiere Pro 2026. El responsable importó desde Descargas y aprobó el flujo. El autoguardado verificó que el MOV QTRLE referenciaba el original de la carpeta Vídeos. Se añadió la ayuda inicial y el texto contextual del botón.
- El acceso directo abrió la revisión instalada y la ventana respondió. Próximo punto de control. Validar en el flujo habitual la beta publicada y registrar en #105 los destinos adicionales que se prueben. Esperar autorización antes de otro lote.

## Mis proyectos (#106)

- **Ready for Beta Testing** en `Choky`. BETA 4.11.0 publicada e instalada desde `17faf6dfd480`. [Instalador Windows x64](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-17faf6dfd480/Instalar-Choky-Studio-BETA.exe). Título y acceso directo verificados. [Punto de recuperación](https://github.com/EKAChoky/Choky-Suite/tree/projects-base-v4.10.6-aa0cad6). Catálogo y perfiles en `projects.js` y `projects-ui.js`.
- La reapertura editable cubre Suscripción, el kit y Escenas. Los demás módulos pueden registrar la salida física. Las exportaciones de lote se agrupan. En navegador el sistema conserva la descarga habitual. El catálogo permanece local al perfil de la aplicación.
- Pruebas superadas de persistencia, aislamiento de canal, sufijos y recuperación editable. Inspección de la interfaz a 860 × 1180 y 1440 × 900. WebView2 guardó y registró MOV QTRLE y ProRes en la carpeta del proyecto, sin duplicados en Descargas.
- Siguiente acción del responsable. Cambiar entre dos proyectos, reabrir un recurso y arrastrar una versión nueva desde Descargas a Premiere. Registrar la validación en #106 antes de autorizar otro lote.

## Comunidad (#107)

- **Ready for Beta Testing** en Choky. [BETA 4.11.1](https://github.com/EKAChoky/Choky-Suite/releases/tag/beta-38e2a986adf0) publicada e instalada desde 38e2a986adf0. Menú de feedback y donación opcional en la barra lateral. Google Forms queda configurable en el menú. Pasaron las comprobaciones de enlaces, borrador de GitHub y diseño vertical y horizontal.
- Para compilar la beta pública se puede definir `CHOKY_WINDOWS_BUILD_ROOT` en una carpeta sin nombre de usuario. Instalador publicado y acceso directo verificados. Validar los enlaces en el navegador habitual.
