# Choky Studio · contexto operativo

Choky Studio es un editor audiovisual de escritorio en español latinoamericano para creadores, streaming y edición. Usa Neutralino en Windows 10/11 con WebView2, Arch Linux y Fedora. [AGENTS.md](AGENTS.md) rige el desarrollo, [HANDOFF.md](HANDOFF.md) identifica la entrega y siguiente acción vigentes y [ROADMAP.md](ROADMAP.md) registra prioridades, aprobaciones y pendientes.

## Arquitectura y fuentes

La barra lateral mantiene los botones y destinos de `src/index.html`. `src/app/sidebar.js` guarda ancho, visibilidad, grupos, pie y orden en `chokySidebar`, fuera de proyectos y presets. El modo adaptativo guarda por herramienta el tiempo de uso local en foco, acotado a 60 segundos desde la última interacción. La sesión se cierra al cambiar de herramienta, perder foco, ocultar o cerrar la ventana. El orden solo se aplica al abrir, seleccionar el modo o pedir actualizar o restablecer. El original conserva el orden del HTML.

| Área | Ubicación y contrato |
|---|---|
| Arranque e interfaz | `src/index.html` ordena los includes, `src/styles.css` define la interfaz y `src/app/` reúne editores, pestañas, estado local, puentes nativos y exportación. Los scripts de aplicación comparten su ámbito. [Estándar de interfaz](UI_GUIDELINES.md). |
| Motor reutilizable | `src/engine/` contiene el registro `ELEMENTS`, dibujo, tiempos, audio y disposición de lienzo. El motor se incrusta en los HTML de OBS y debe funcionar sin DOM ni estado de la aplicación. [Registro y cómo añadir un elemento](CONTEXT.md#v4-architecture-read-this-first). |
| Edición y exportación | `src/app/tabkit.js` comparte controles, presets y exportación. `preview.js` gestiona vista previa y caché 3D de 192 MiB, con renderizado en vivo cuando se supera el presupuesto. `sound-ui.js` comparte audio. `encode.js`, `quality.js`, `save.js` y `export-downloads.js` cubren codificación y entrega. |
| Plataforma y recursos | `app/neutralino.config.json` define el runtime y los permisos. `app/resources/icons/` contiene los SVG fuente. `tools/icons.mjs` genera PNG e ICO. `tools/` contiene compilación, host Windows, pruebas y empaquetado. `src/data/` contiene datos del editor. `vendor/` y `assets/` contienen dependencias y recursos distribuidos. [Licencias y atribuciones](THIRD_PARTY_NOTICES.md). |

## Compilar, probar y empaquetar

Desde la raíz, usa Node.js 22.2 o posterior y `npm ci`. `npm run build` ejecuta `build.mjs`, ensambla los includes con `tools/assemble.mjs` y genera `dist/BotonesSuscripcion.html` y los recursos para cada plataforma. Abre el HTML para validar el editor web. Las fuentes se editan en `src/`, `app/` y `tools/`.

- Prueba de área tras ensamblar: `node tools/run.mjs tools/maps.test.mjs`. Sustituye el archivo por la prueba pertinente. `CHOKY_CHROME` acepta la ruta del ejecutable Chromium o Chrome. `node tools/dist.test.mjs` cubre el empaquetado. [Suites, smoke y límites de CI](README.md#desarrollo).
- `npm run exe` genera el ejecutable de escritorio de desarrollo. `npm run dist -- <arch|fedora|windows>` usa la preparación de [packaging/README.md](packaging/README.md). La edición portátil para compartir usa [npm run share](README.md#edición-para-compartir). Stingers conserva las salidas clásicas, Track Matte y Premiere.
- La BETA Windows x64 usa `tools/build-beta.mjs` y `tools/package-exe.mjs`. Desde una revisión limpia, ejecuta `powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools/deploy-beta.ps1`. Valida los mismos artefactos con `tools/test-beta-regressions.ps1` y publica con `tools/publish-beta.ps1` según la [guía de publicación y recuperación](BETA_UPDATE_GUIDE.md).
- La BETA se instala en `%LOCALAPPDATA%\Programs\Choky Studio BETA\ChokyStudioBeta.exe`, con ID `com.chokystudio.beta` y puerto `52735`. El título muestra la revisión del binario, que puede ser anterior al HEAD documental.

## Rama y recuperación

Trabaja en el checkout compartido y en `Choky` según [AGENTS.md](AGENTS.md#git-local-github-desktop-vs-code-y-codex). Verifica la raíz y el remoto, ejecuta `git status -sb`, `git branch -vv` y `git fetch origin`, y compara con `git rev-list --left-right --count 'HEAD...@{u}'`. Verifica la ascendencia de la BETA vigente y las bases aprobadas con `git merge-base --is-ancestor <revisión> HEAD`.

- Ante divergencia, detén el trabajo y registra ambas revisiones y el estado local. Para identificar los commits de cada lado usa `git log --left-right --oneline 'HEAD...@{u}'`. Reconcilia únicamente con la autorización y el método contemplados en la política canónica.
- Antes de un lote riesgoso, registra en HANDOFF la base limpia y el punto de recuperación autorizado. Las etiquetas de BETA permiten identificar el código publicado. Inspecciona referencias existentes con `git show <referencia>` y `git diff <referencia>..HEAD`. Un cambio ya publicado se revierte mediante un commit revisado y autorizado en `Choky`, preservando el historial y el trabajo local.
- Para recuperar la aplicación instalada, usa su [instalador anterior o el respaldo `.previous`](BETA_UPDATE_GUIDE.md#volver-a-una-beta-que-funcionaba). El checkout original de D: y el árbol hermano de auditoría se mantienen separados del desarrollo. [Auditoría histórica](https://github.com/EKAChoky/Choky-Suite/blob/1c267f2a06f6c25b7e89357798529a3c4589eb79/docs/KNOWN_ISSUES.md).

## GitHub Projects

La credencial usada para GitHub Issues carece del acceso adicional al [proyecto del responsable](https://github.com/users/EKAChoky/projects/1). Se observó `unknown owner type`. Mantén los estados en Issues y ROADMAP y registra el bloqueo en HANDOFF. Cuando el responsable conceda acceso al proyecto, sincroniza sus estados con esas fuentes.

## Protecciones y limitaciones

- El [monitor Windows](AGENTS.md#validación-y-beta) tiene base protegida `ff0683a27d72`. El control `#resourceStats`, el bloque de carga, el muestreador, los permisos de procesos, el empaquetado y las pruebas de reapertura se rigen por la política canónica. Preserva también el perfil, el contrato del actualizador y la entrega de Descargas de WebView2.
- Las pruebas aisladas no acreditan OBS, Streamer.bot, Stream Deck, cámara, GPU real ni Premiere para todos los flujos. Consulta las comprobaciones pendientes en [ROADMAP.md](ROADMAP.md), [PENDIENTES.md](PENDIENTES.md) y [QA_v4.10.md](QA_v4.10.md). El estado de las integraciones de directo está en [ESTADO_OBS.md](ESTADO_OBS.md).
- El [hito de lanzamiento formal](ROADMAP.md#hito-obligatorio-antes-del-lanzamiento-público-formal) exige auditoría independiente de seguridad, dependencias y propiedad intelectual. La [política permanente](AGENTS.md#propiedad-intelectual-y-licencias) aplica a cada incorporación.

## Contratos de los editores y del runtime

- Stingers profesionales (#118) amplía `STG_FORMAS` desde `src/engine/elements/stinger-styles.js`. Los seis estilos dibujan rutas normalizadas sin leer el lienzo y comparten geometría entre clásico, color y Track Matte. La pausa opaca usa el mismo reloj que el corte, el logo, el audio y el nombre de exportación. En los estilos nuevos la pausa es de al menos 0,20 s y el corte queda entre el 35 % y el 65 % de ella.
- La edición separada de entrada, pausa y salida se traduce a los campos compartidos de duración y corte para que los presets sigan siendo compatibles con el motor. La vista previa lado a lado usa proporción doble, con un tamaño independiente del de exportación. Legacy mantiene su editor y claves de Intros.

- Timeline Studio (#82) registra `timelineStudio` en `src/engine/elements/timeline.js` y usa el kit desde `src/app/tab-timeline.js`. El reloj del elemento gobierna la línea, el orden de entrada, la cámara, la pausa, la salida y las señales de audio. Vista previa y exportación comparten el dibujo. El marco DOM solo edita la tarjeta seleccionada y queda fuera del render.
- Timeline conserva hasta 20 eventos en el orden explícito de la lista. El espaciado por fecha usa años o fechas ISO en UTC. Para etiquetas sin fecha usa la separación media. Las fechas iguales pueden compartir un punto. Los rótulos largos se ajustan al espacio de la tarjeta. La cámara de seguimiento y el tamaño por evento ayudan en secuencias densas.
- Las imágenes y los iconos de eventos se guardan por referencia de activo y el kit conserva las referencias en borradores, presets y recursos editables. El ejemplo de la estación es ficticio, con ilustraciones geométricas dibujadas por el motor. Los campos de fondo reutilizan la Biblioteca compartida y su tema queda separado del tema de la cronología.

- Mapas y rutas (#76) registra `mapsRoute` como elemento Canvas 2D de lienzo completo. `src/app/tab-maps.js` conserva el recorrido interactivo y conecta sus controles al kit para borradores, proyectos, presets, perfiles de exportación, favoritos y Creación rápida. Los presets de Mapas guardan ajustes de exportación. La entrega usa Descargas nativas y el sufijo disponible del flujo compartido. El lienzo admite arrastre, flechas e Intro.
- El catálogo integrado reúne 7.342 registros de Natural Earth y la ficha canadiense de Whistler. Busca nombre, alias, región y país sin distinguir tildes. Construye su índice al buscar en tandas de hasta aproximadamente 4 ms por cuadro y cancela consultas desplazadas por una nueva entrada. Las fuentes, versiones y permisos figuran en [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- El mapa usa proyección equirectangular y tramos rectos con longitudes continuas para el antimeridiano. La distancia proyectada gobierna el avance, el marcador direccional, la cámara y la llegada a cada punto en el mismo reloj de la vista previa. El transporte dura el tiempo base dividido por la velocidad, más la pausa final. La cámara ofrece modo manual, encuadre general, seguimiento y acercamiento gradual.
- `src/engine/elements/maps.js` dibuja la misma composición en vista previa y exportación, con geometría y marcas proporcionales al lienzo. Los tamaños personalizados fijan la proporción. El ajuste de resolución de vista previa escala solo su lienzo. `studioBackgroundLayer` aplica opacidad a la composición completa del fondo compartido. El tema del fondo, la tierra y las fronteras se guardan de forma independiente. Neón usa un halo difuminado y un núcleo de línea. El fondo puede seguir animado durante la pausa final del recorrido.

- Meme Studio (#116) usa el kit de pestañas para persistencia, formatos, perfiles, exportaciones e historial de proyectos. La composición guarda referencias a medios y geometría relativa al lienzo. Imagen y audio se decodifican para el editor activo y se liberan al salir. El MOV nativo se escribe por bloques a un archivo temporal y pasa por la misma entrega de Descargas WebView2 que ProRes. La mezcla usa la misma posición, recorte y volumen que el transporte. El inspector compacto prescinde de controles de OBS y Lista para centrar el flujo en medios de edición. No incorpora dependencias ni medios de terceros.

- `tools/test-windows-updater.ps1` valida el instalador y su manifiesto generado por `tools/publish-beta.ps1`. Para una revisión de binario distinta del HEAD documental, pasa su revisión de 12 caracteres a `-Revision`.

- El actualizador Windows de 4.13.5 (`cee1a658ed09`) vive en `tools/choky-updates.h`, junto al adaptador WebView2, con su propio protocolo y una sola operación en segundo plano. El renderizador solicita un canal y confirma los pasos. WinHTTP consulta la API pública del repositorio y descarga únicamente activos oficiales. El host verifica el contrato del manifiesto, bytes, metadatos PE y firma válida si el archivo lleva firma. La identidad del editor exige una firma de confianza. Los binarios BETA de este flujo pueden publicarse sin firma.
- El instalador conserva destino, acceso directo, ID, puerto y perfil. Tras el cierre normal reemplaza el ejecutable en el mismo volumen, guarda la versión saliente con un nombre de respaldo único y solicita la reapertura. La disponibilidad Estable requiere una publicación compatible explícita. El volcado portátil o estable existente conserva su flujo de distribución.

- 4.13.4 (037c143e20a7) conserva ID, puerto y almacenamiento. La revisión del título corresponde al binario, los commits documentales posteriores no requieren reinstalar.

- En el panel de audio, reservar la columna de prueba y una fila propia para Biblioteca. Evitar ancho fijo para botones con texto.

- Mantener UI_GUIDELINES.md como referencia. El control de lanzamiento usa un perfil WebView2 de prueba separado y no requiere capturar cámara ni conectarse a un directo.

- SSN ya conservaba opciones y fragmentos. Reemplazar solo alias CSS, evitar paneles administrativos conocidos y mantener URL fuera de persistencia y mensajes. La copia incluye sesión privada.

- Stream usa suscripciones nativas y General.Custom. Guía con C# copiable desde las fuentes incluidas. El flujo oficial https://docs.streamer.bot/guide/core/import-export usa exportación desde Streamer.bot, sin generar paquetes externos sin validar. Protocolo https://docs.streamer.bot/api/csharp/methods/core/websocket/websocket-broadcast-json y https://docs.streamer.bot/api/websocket/guide/configuration. Alertas fuera del lote.

- Escenas mantiene el vídeo de referencia en el DOM fuera del render, solo bajo activación explícita.

- Legacy (#97) comparte el kit intros y sus claves para presets y exportación. Mantener la navegación de Stingers sin duplicar el editor.

- Paso / Lista usa serie en orden de línea y ajusta el intervalo a la duración. La exportación por archivos sigue forzando un paso individual.

- finishBurst es opcional, determinista y se limita a la pausa al final sin cambiar duración, valores, audio o formatos.

- El foco comparte la geometría de focusRadius con la guía DOM y reutiliza los fondos CSS solo de previsualización. En reproducción de bucle se omite la pausa de 0,4 s.

- Three.js necesita exterior horario e interiores antihorarios. Logo conserva una única textura sRGB liberada con la vista previa y usa materiales originales para laterales. Colores originales y reverso legible se pueden desactivar.

- `ambientLoop` admite Polvo, Partículas y los efectos cinematográficos marcados como periódicos. La exportación individual distribuye el ciclo entre cuadros enteros y el HTML individual puede repetirlo. Las listas y programaciones conservan su flujo.
- Efectos cinematográficos (#117) reutiliza `fxDef`, `animComposite` y los perfiles del kit. `cinematic-effects.js` dibuja sin leer píxeles de la vista previa. El grano usa ocho teselas procedurales fijas de 112 × 112; los MOV nativos de los seis efectos se escriben por bloques. VHS/CRT con imagen fija usa bandas de un recurso local guardado con el proyecto. Su modo de superposición omite ese recurso en el render y en el HTML exportado.

- layerAlpha atenúa el resultado completo de themeBack. particleFrame permite animar las partículas por tarjeta con el fondo en tiempo absoluto.

- El aviso de pantalla completa es DOM temporal de stage y nunca se dibuja en el lienzo. El botón WAV conserva el manejador original.

- Biblioteca usa creativeSetField para el selector del editor y Usar en. Ofrecer campos directos compatibles y conservar los selectores especializados en cada editor.

- Los recursos nuevos de canal usan channelId en _prof para evitar identidades globales. Preservar borradores y presets anteriores. chokyQuick.visits solo guarda contadores locales por herramienta.

- Glitch usa primero fxCol, después flash y contorno del tema, con RGB clásico sin selección.

- FX_BACK.mountains comparte el perfil de las laderas con la nieve. Respetar vSpan, máscara y reloj del tema.

- Biblioteca identifica favoritos por key estable y referencias a contenido por asset. Cambiar el catálogo nunca debe reescribir proyectos ni invocar borrado de medios.

- La simulación de Predicción solo se habilita en el trabajo de previsualización de Stream sin ronda. No mutar votos reales ni activar en OBS.

- Monitor Windows #111. La BETA 4.13.8 `ff0683a27d72` es la base permanente de protección. `#resourceStats` permanece en el encabezado. Su bloque propio de `src/index.html` carga `src/app/resource-monitor.js` tras `native-startup`, antes de los editores. Usa `NL_PID`, Windows PowerShell y las APIs de procesos de Neutralino autorizadas en `app/neutralino.config.json`. El muestreador está embebido en cada artefacto Windows. El comando corto inicia el auxiliar y el script en claro llega por entrada estándar con confirmación de disponibilidad. Usa un auxiliar, un muestreo pendiente y pausa en ventana oculta. Hay plazos independientes para iniciar el auxiliar y recibir la muestra. El botón puede recuperar un arranque pendiente y las respuestas antiguas se descartan. CPU requiere dos muestras e indica capacidad del equipo. RAM es memoria privada. GPU indica el motor más ocupado cuando el proveedor ofrece datos. Si CIM no devuelve el árbol, se indica medición del proceso principal. La puerta de cada BETA exige cierre total, reapertura desde Explorer y refresco en Windows.

- Al abrir desde Explorer, 4.13.7 devolvía PID 0 al iniciar Windows PowerShell con el argumento codificado largo. Un comando corto `-Command -` recibe el mismo script en claro y espera el mensaje de disponibilidad antes de solicitar muestras. La puerta BETA incluye dos arranques por acceso directo de Explorer con cierre comprobado entre ambos, sin depuración ni auxiliares lanzados por la prueba.

- `tools/deploy-beta.ps1` verifica una BETA limpia antes de instalarla. `tools/publish-beta.ps1` vincula la validación a la revisión y huellas del binario, instalador y manifiesto. El conjunto reutiliza Descargas MOV/ProRes, proyectos y persistencia de presets, y la prueba Windows del actualizador. Añade una prueba nativa del monitor con recuperación de arranque, refresco y cambio de pestaña.

- Motion Scene Studio registra el elemento motionScene en src/engine/elements/motion-scene.js y monta su editor con makeKit en src/app/tab-motion-scene.js. El modelo versionado usa IDs, orden de capas y referencias de imagen img_motion_. El lienzo compartido se limita a 720p para esta pestaña, omite repintados estáticos y excluye el marco de selección de la exportación. Las imágenes PNG, JPEG y WebP conservan su fuente, con tope de 12 MB y 16 megapíxeles.

- La entrada y el contador usan tiempo absoluto de la escena. El compositor existente admite dibujo directo de capas para evitar un lienzo por elemento. Las capas estables se repintan solo si cambia el trabajo, el tamaño o el tiempo pausado.

- Fase 3. motionPlan calcula el reloj común de pistas, vista previa y exportación. Duración automática = última entrada o conteo + pausa. El total manual respeta ese mínimo. Los fondos usan sceneBg, scBackdrop, tnDraw y drawCreditBackground con su reloj propio. Los vídeos externos de Escenas dependen de SC_VIDEOS y no son fuentes del kit. Windows mide bajo demanda el grupo nativo y WebView2.

- Fase 4 (#94). Motion Scene aloja temporalmente #pvTop y lo devuelve al salir. motionPlan suma msIn, escena con pausa y msOut. El corte de stgFrame decide cuándo componer el contenido, también al invertir el reloj. Ajustes por extremo y referencias img_ y f_ en la raíz para presets y limpieza. El MOV con alfa usa el exportador del kit. Telemetría de Windows al abrir, cada 30 s con la pestaña visible y a petición.

- La interfaz compartida se rige por [UI_GUIDELINES.md](UI_GUIDELINES.md). El calendario y Social Stream Ninja tienen navegación propia. Sus claves de almacenamiento y el serializado OBS se conservan. El encabezado mide los recursos con un único proceso auxiliar de Windows que reutiliza el árbol de procesos y los contadores GPU entre muestras.

- Exportación de video. `renderVideo` dibuja en un lienzo del tamaño de salida, con un lienzo adicional temporal cuando se activa el sobremuestreo. MOV QTRLE usa cuadros completos cada segundo y conserva el resto mediante diferencias. ProRes y WebM usan el mismo MOV como entrada de FFmpeg, escrito por bloques en un directorio temporal privado. Las mediciones y los límites están en [docs/EXPORT_BENCHMARK.md](docs/EXPORT_BENCHMARK.md).

- En la BETA de Windows, `export-downloads.js` entrega exportaciones individuales a las descargas de WebView2. El adaptador del host asigna la ruta definitiva con `DownloadStarting`. Las conversiones de FFmpeg se leen como un flujo. El panel nativo aporta el arrastre, los recientes y las acciones de archivo. Los HTML de integraciones conservan su confirmación específica.

- Mis proyectos usa el catálogo local versionado `chokyProjects` y borradores separados en `chokyDraft/`. Reutiliza instantáneas de presets, referencias de recursos y la entrega de archivos de la BETA 4.10.6. Los valores del canal se aplican al iniciar borradores. Archivar conserva las rutas y los archivos.
- Los accesos de comunidad abren el navegador del sistema. El enlace de Google Forms se configura desde «Enviar feedback». Las incidencias de error se abren como borradores con la versión y la revisión disponible.

- Creación rápida (#108) consulta el catálogo de proyectos y los editores del kit. `chokyQuick` guarda referencias a favoritos y las últimas ocho herramientas. El catálogo de edición y las rutas de medios permanecen en `chokyProjects`. Duplicar añade una configuración al proyecto activo. Abrir y exportar carga esa configuración en el editor y aplica los ajustes de exportación del proyecto activo.

- Gráficos y estadísticas (#81 y #80). `src/engine/elements/charts.js` usa el mismo dibujo Canvas 2D y el mismo tiempo para la vista previa y la exportación. `src/app/tab-charts.js` edita hasta 20 datos y vincula imágenes por clave de recurso. El kit conserva borradores, presets, Biblioteca, audio de cierre, formatos de lienzo y entrega nativa. La tabla y el marco de arrastre son controles propios del editor. El marco se dibuja en el DOM. CSV en UTF-8 con comas, punto y coma o tabuladores, encabezado opcional de etiqueta y valor, unidad y color hexadecimal opcionales. La comparativa usa los dos primeros datos. El ranking ordena por valor de forma descendente y limita los puestos visibles.

- Fondos compartidos (#81). `STUDIO_BACKGROUNDS`, `STUDIO_BACKGROUND_FIELDS` y `studioBackgroundPaint` sirven a Motion Scene, Gráficos, Mapas y Timeline sobre los motores de Escenas, Intros y finales, Créditos y Túnel. Los recursos de Biblioteca con `asset` son imágenes locales. Una receta incluida usa `backdrop.mode` y puede indicar `backdrop.theme`. El destino valida modos compatibles. Los editores con fondo independiente guardan `bgMode`, `backgroundTheme` y sus controles en la instantánea del kit. Gráficos recupera las imágenes anteriores sin modo desde `img_chartBackground`.

- Motion Scene Studio (#102) registra hasta 20 cambios de capas y pistas, limitados a 512 KiB estimados de configuración. Las imágenes quedan referenciadas por sus claves de recursos. Cargar otro preset o proyecto reinicia el historial. Los cambios confirmados usan el borrador del kit para recuperarse al reabrir. Los tiradores y las guías de ajuste se dibujan en elementos DOM de la vista previa.

- Biblioteca creativa (#95, #103). `chokyCreativeLibrary` reúne referencias a activos locales y favoritos. Usa los descriptores existentes de temas, animaciones, sonidos y materiales. El selector modal reutiliza imágenes, audio y fuentes en campos compatibles, con miniaturas pequeñas y páginas de 18 resultados. La copia «Mi setup» incluye el catálogo local.

- Carteles y Motion Scene guardan copias adaptadas mediante `format-adaptation.js`. Solo los presets de formato añaden un bloque de exportación `exp`; los presets previos siguen cargando su configuración habitual. Motion Scene conserva las relaciones de capas, reordena columnas separadas cuando baja la proporción y mantiene las referencias a las imágenes.
