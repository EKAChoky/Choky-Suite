# Choky Studio · contexto operativo

- Mapas y rutas (#76) registra `mapsRoute` como elemento Canvas 2D de lienzo completo. Usa la vista previa, el transporte, el divisor y el ciclo de pestañas compartidos. La edición se conserva entre pestañas durante la sesión. El lienzo admite arrastre, flechas e Intro para colocar. La fase 2 permite editar puntos por coordenadas y nombre. La exportación queda para una fase posterior.
- El catálogo integrado reúne 7.342 registros de Natural Earth y la ficha canadiense de Whistler. Busca nombre, alias, región y país sin distinguir tildes. Construye su índice al buscar en tandas de hasta aproximadamente 4 ms por cuadro y cancela consultas desplazadas por una nueva entrada. Las fuentes, versiones y permisos figuran en [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- El mapa usa proyección equirectangular y tramos rectos con longitudes continuas para el antimeridiano. La distancia proyectada gobierna el avance, el marcador direccional, la cámara y la llegada a cada punto en el mismo reloj de la vista previa. El transporte dura el tiempo base dividido por la velocidad, más la pausa final. La cámara ofrece modo manual, encuadre general, seguimiento y acercamiento gradual.

- Meme Studio (#116) usa el kit de pestañas para persistencia, formatos, perfiles, exportaciones e historial de proyectos. La composición guarda referencias a medios y geometría relativa al lienzo. Imagen y audio se decodifican para el editor activo y se liberan al salir. El MOV nativo se escribe por bloques a un archivo temporal y pasa por la misma entrega de Descargas WebView2 que ProRes. La mezcla usa la misma posición, recorte y volumen que el transporte. El inspector compacto prescinde de controles de OBS y Lista para centrar el flujo en medios de edición. No incorpora dependencias ni medios de terceros.

- `tools/test-windows-updater.ps1` valida el instalador y su manifiesto generado por `tools/publish-beta.ps1`. Para una revisión de binario distinta del HEAD documental, pasa su revisión de 12 caracteres a `-Revision`.

- La [política permanente de propiedad intelectual y licencias](AGENTS.md#propiedad-intelectual-y-licencias) se aplica antes de incorporar o actualizar dependencias y recursos en cualquier función. Comprueba procedencia y permiso para uso, modificación y redistribución comercial. Registra versiones, fuentes, licencias y atribuciones en [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Ese inventario distingue las incorporaciones del proyecto del contenido importado por el usuario.
- El [hito obligatorio de lanzamiento](ROADMAP.md#hito-obligatorio-antes-del-lanzamiento-público-formal) exige una auditoría independiente de seguridad, dependencias y propiedad intelectual de la revisión candidata y sus artefactos. La publicación pública formal queda bloqueada hasta resolver y verificar los hallazgos bloqueantes.

- El actualizador Windows de 4.13.5 (`cee1a658ed09`) vive en `tools/choky-updates.h`, junto al adaptador WebView2, con su propio protocolo y una sola operación en segundo plano. El renderizador solicita un canal y confirma los pasos. WinHTTP consulta la API pública del repositorio y descarga únicamente activos oficiales. El host verifica el contrato del manifiesto, bytes, metadatos PE y firma válida si el archivo lleva firma. La identidad del editor exige una firma de confianza. Los binarios BETA de este flujo pueden publicarse sin firma.
- El instalador conserva destino, acceso directo, ID, puerto y perfil. Tras el cierre normal reemplaza el ejecutable en el mismo volumen, conserva `.previous` y solicita la reapertura. La disponibilidad Estable requiere una publicación compatible explícita. El volcado portátil o estable existente conserva su flujo de distribución.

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

- ambientLoop limita la fase periódica a dos efectos. Ajustar por cuadros enteros en exportación individual y repetir solo el HTML individual. No alterar listas ni programaciones normales.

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

En la revisión de 4.13.0, el responsable confirmó el arrastre de Descargas WebView2 a Premiere. Conservar la integración. El orden autónomo A–G de ROADMAP tiene prioridad, con recuperación antes de cambios y betas agrupadas por hitos.

Editor audiovisual de escritorio en español latinoamericano para creadores, streaming y edición. Neutralino en Windows 10/11 (WebView2), Arch Linux y Fedora. [CONTEXT.md](CONTEXT.md) conserva convenciones de idioma y detalles técnicos. Consulta [PENDIENTES.md](PENDIENTES.md) y [QA_v4.10.md](QA_v4.10.md) para verificaciones históricas, sin dar por cerradas pruebas de OBS o Premiere.

- Checkout de desarrollo en `%USERPROFILE%\Documents\Codex\ChokyStudio-dev`. Rama permanente `Choky` con upstream `origin/Choky` en [Choky-Suite](https://github.com/EKAChoky/Choky-Suite/tree/Choky). GitHub Desktop, VS Code y Codex comparten esta raíz. `master` queda estable. El árbol hermano ChokyStudio-docs conserva la [auditoría](https://github.com/EKAChoky/Choky-Suite/blob/1c267f2a06f6c25b7e89357798529a3c4589eb79/docs/KNOWN_ISSUES.md). Mantener separado el checkout original de D: y sus cambios. La auditoría de 0247349 es histórica. Para instrucciones vigentes usar AGENTS.md.
- Node según package.json, dependencias bloqueadas con npm ci. `node build.mjs` ensambla HTML autónomo y recursos nativos. Fuentes en src/index.html, src/styles.css, src/app y src/engine. No desarrollar sobre dist ni releases.
- tabkit.js comparte controles y exportación. preview.js gestiona la caché 3D de 192 MiB con renderizado en vivo al superar el presupuesto. sound-ui.js comparte audio. encode.js, quality.js y save.js intervienen en codificación y entrega. Stingers ya incluye salidas clásicas, Track Matte y Premiere.
- `node tools/run.mjs tools/<nombre>.test.mjs` para pruebas de navegador, por ejemplo preview3d o preview-audio. tools/dist.test.mjs cubre empaquetado. tools/icons.mjs genera PNG e ICO a partir de los SVG de app/resources/icons.
- [Despliegue](tools/deploy-beta.ps1) mediante tools/build-beta.mjs y tools/package-exe.mjs. Beta en `%LOCALAPPDATA%\Programs\Choky Studio BETA\ChokyStudioBeta.exe`, ID com.chokystudio.beta, puerto 52735. Acceso directo en el escritorio del usuario. El título identifica la compilación. No confundir el HEAD documental con la revisión instalada.
- [AGENTS.md](AGENTS.md) rige el flujo. [ROADMAP.md](ROADMAP.md) ordena las incidencias y [HANDOFF.md](HANDOFF.md) indica dónde continuar.

- Distribución Windows x64 en [publicaciones preliminares](BETA_UPDATE_GUIDE.md). El instalador gráfico incrusta el ejecutable y conserva el perfil. tools/publish-beta.ps1 comprueba que coincide con la beta instalada.

- Motion Scene Studio registra el elemento motionScene en src/engine/elements/motion-scene.js y monta su editor con makeKit en src/app/tab-motion-scene.js. El modelo versionado usa IDs, orden de capas y referencias de imagen img_motion_. El lienzo compartido se limita a 720p para esta pestaña, omite repintados estáticos y excluye el marco de selección de la exportación. Las imágenes PNG, JPEG y WebP conservan su fuente, con tope de 12 MB y 16 megapíxeles.

- La entrada y el contador usan tiempo absoluto de la escena. El compositor existente admite dibujo directo de capas para evitar un lienzo por elemento. Las capas estables se repintan solo si cambia el trabajo, el tamaño o el tiempo pausado.

- El acceso «Choky Studio - VS Code» abre la raíz del checkout aunque se cambie de rama. .vscode/settings.json configura la consulta periódica de Git y las diferencias. Revisión y sincronización manual según AGENTS.md.

- Fase 3. motionPlan calcula el reloj común de pistas, vista previa y exportación. Duración automática = última entrada o conteo + pausa. El total manual respeta ese mínimo. Los fondos usan sceneBg, scBackdrop, tnDraw y drawCreditBackground con su reloj propio. Los vídeos externos de Escenas dependen de SC_VIDEOS y no son fuentes del kit. Windows mide bajo demanda el grupo nativo y WebView2.

- Fase 4 (#94). Motion Scene aloja temporalmente #pvTop y lo devuelve al salir. motionPlan suma msIn, escena con pausa y msOut. El corte de stgFrame decide cuándo componer el contenido, también al invertir el reloj. Ajustes por extremo y referencias img_ y f_ en la raíz para presets y limpieza. El MOV con alfa usa el exportador del kit. Telemetría de Windows al abrir, cada 30 s con la pestaña visible y a petición.

- La interfaz compartida se rige por [UI_GUIDELINES.md](UI_GUIDELINES.md). El calendario y Social Stream Ninja tienen navegación propia. Sus claves de almacenamiento y el serializado OBS se conservan. El encabezado mide los recursos con un único proceso auxiliar de Windows que reutiliza el árbol de procesos y los contadores GPU entre muestras.

- Exportación de video. `renderVideo` dibuja en un lienzo del tamaño de salida, con un lienzo adicional temporal cuando se activa el sobremuestreo. MOV QTRLE usa cuadros completos cada segundo y conserva el resto mediante diferencias. ProRes y WebM usan el mismo MOV como entrada de FFmpeg, escrito por bloques en un directorio temporal privado. Las mediciones y los límites están en [docs/EXPORT_BENCHMARK.md](docs/EXPORT_BENCHMARK.md).

- En la BETA de Windows, `export-downloads.js` entrega exportaciones individuales a las descargas de WebView2. El adaptador del host asigna la ruta definitiva con `DownloadStarting`. Las conversiones de FFmpeg se leen como un flujo. El panel nativo aporta el arrastre, los recientes y las acciones de archivo. Los HTML de integraciones conservan su confirmación específica.

- Mis proyectos usa el catálogo local versionado `chokyProjects` y borradores separados en `chokyDraft/`. Reutiliza instantáneas de presets, referencias de recursos y la entrega de archivos de la BETA 4.10.6. Los valores del canal se aplican al iniciar borradores. Archivar conserva las rutas y los archivos.
- Los accesos de comunidad abren el navegador del sistema. El enlace de Google Forms se configura desde «Enviar feedback». Las incidencias de error se abren como borradores con la versión y la revisión disponible.

- Creación rápida (#108) consulta el catálogo de proyectos y los editores del kit. `chokyQuick` guarda referencias a favoritos y las últimas ocho herramientas. El catálogo de edición y las rutas de medios permanecen en `chokyProjects`. Duplicar añade una configuración al proyecto activo. Abrir y exportar carga esa configuración en el editor y aplica los ajustes de exportación del proyecto activo.

- Gráficos y estadísticas (#81 y #80). `src/engine/elements/charts.js` usa el mismo dibujo Canvas 2D y el mismo tiempo para la vista previa y la exportación. `src/app/tab-charts.js` edita hasta 20 datos y vincula imágenes por clave de recurso. El kit conserva borradores, presets, Biblioteca, audio de cierre, formatos de lienzo y entrega nativa. La tabla y el marco de arrastre son controles propios del editor. El marco se dibuja en el DOM. CSV en UTF-8 con comas, punto y coma o tabuladores, encabezado opcional de etiqueta y valor, unidad y color hexadecimal opcionales. La comparativa usa los dos primeros datos. El ranking ordena por valor de forma descendente y limita los puestos visibles.

- Fondos compartidos (#81). `STUDIO_BACKGROUNDS`, `STUDIO_BACKGROUND_FIELDS` y `studioBackgroundPaint` componen los modos de Motion Scene y Gráficos sobre los motores existentes de Escenas, Intros y finales, Créditos y Túnel. Los futuros Mapas y Líneas temporales pueden usar el catálogo y el mismo dibujado por tiempo. Los recursos de Biblioteca con `asset` son imágenes locales. Una receta incluida usa `backdrop.mode` y puede indicar `backdrop.theme`. El destino valida los modos compatibles antes de abrirse. El tema de color de Gráficos sigue en `tema`. El fondo guarda `bgMode`, `backgroundTheme` y sus controles en la instantánea del kit. Las imágenes anteriores sin modo se recuperan desde `img_chartBackground`.

- Motion Scene Studio (#102) registra hasta 20 cambios de capas y pistas, limitados a 512 KiB estimados de configuración. Las imágenes quedan referenciadas por sus claves de recursos. Cargar otro preset o proyecto reinicia el historial. Los cambios confirmados usan el borrador del kit para recuperarse al reabrir. Los tiradores y las guías de ajuste se dibujan en elementos DOM de la vista previa.

- Biblioteca creativa (#95, #103). `chokyCreativeLibrary` reúne referencias a activos locales y favoritos. Usa los descriptores existentes de temas, animaciones, sonidos y materiales. El selector modal reutiliza imágenes, audio y fuentes en campos compatibles, con miniaturas pequeñas y páginas de 18 resultados. La copia «Mi setup» incluye el catálogo local.

- Carteles y Motion Scene guardan copias adaptadas mediante `format-adaptation.js`. Solo los presets de formato añaden un bloque de exportación `exp`; los presets previos siguen cargando su configuración habitual. Motion Scene conserva las relaciones de capas, reordena columnas separadas cuando baja la proporción y mantiene las referencias a las imágenes.
