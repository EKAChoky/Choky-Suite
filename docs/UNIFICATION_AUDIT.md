# Auditoría de unificación de Choky Studio

Base revisada: Choky, d7fe214, sincronizada con origin/Choky. Último cambio funcional y beta vigente: cdb7d4c. #94 sigue pendiente de Premiere Pro. #96, #102 y #104 figuran en Backlog. El alcance es documental.

**Evidencia.** «Código» significa que el registro, control o enlace está presente en las fuentes. «Histórico» significa que existe evidencia anterior que no se volvió a comprobar. Las valoraciones de usabilidad y los diseños propuestos son recomendaciones. La revisión cubre el inventario de navegación y familias de renderizadores mediante fuentes estáticas, sin certificar cada combinación de parámetros, preset o códec.

## 1–2. Inventario y diagnóstico por pestaña

La fuente de navegación es [index.html](../src/index.html), [tabs.js](../src/app/tabs.js) y los montajes en [app](../src/app). Varios mensajes «próximamente» del HTML son marcadores sustituidos por montajes JS. No indican ausencia de la función en ejecución. Los nombres entre paréntesis son identificadores o familias del motor.

| Pestaña | Funciones y controles presentes en código | Problema o mejora propuesta | Diseño y tiempo recomendados |
|---|---|---|---|
| Suscripción | Perfil con foto y nombre, tema, botón, sonidos, modo OBS, animación/exportación, Lista y Calendario. Renderer sub, UI y exportación propios. | Perfil, entrega y controles creativos compiten por atención. Separar identidad, aspecto, movimiento y entrega. | Vista central persistente, propiedades plegables y monitor visible. Panel ajustable si el ancho lo permite. Reproducción y duración básicas. |
| QR | QR animado, enlace, estilo y flujo de kit. Renderer qr. | Dar prioridad al enlace y la legibilidad. Vista de contraste y margen de lectura como mejoras. | Previo y un panel corto. Reproducción básica. |
| Redes | Tarjeta individual, secuencia, barra y rotación. Renderer redes. | Mostrar primero cuentas y modalidad. Exponer orden y duración donde cambie el resultado. | Básico para tarjeta y barra, compacto para secuencias si se editan intervalos. |
| Alertas | Aspecto, prueba, selección de tipos, diseño por evento y Streamer.bot. Renderers alert y alertx, editor propio. | Diferenciar claramente valores globales, excepciones y prueba de evento. | Lista de eventos, previo e inspector. Reproducción básica mediante disparo de prueba. |
| Stream | Comandos, pausa, metas, último evento, cápsula, shoutout, preguntas, predicción, créditos, saludo, retos, top, hype, mascota reactiva, emotes, eventos, jarra, subathon, chatbox, pared, música y destacado. | El selector concentra herramientas muy distintas. Agrupar por interacción, progreso y medios. Mostrar dependencia y estado de conexión por elemento. | Inspector contextual. Sin línea de tiempo para estados vivos, reproducción básica en animaciones y compacto solo para secuencias editables. |
| Rótulos | Inferior, ubicación, noticia, ficha, nota, comparativa, llamada, recordatorio y capítulo. Renderer rotulos. | Priorizar contenido, luego estilo y movimiento. Facilitar búsqueda por propósito. | Panel corto y vista persistente. Reproducción básica. |
| Carteles | Plantillas de llamadas de texto y revelado por escritura, palabra, línea o cascada. Renderer carteles. | Mostrar texto y jerarquía antes de variantes y efectos. Conservar las diferencias respecto a Rótulos. | Inspector por contenido, estilo y animación. Reproducción básica. |
| Comentarios | Tarjetas de YouTube, TikTok, Instagram y X, PNG transparente, MOV animado y OBS. Renderer comentario. | Diferenciar plantilla visual de integración en directo. Agrupar identidad y contenido. | Previo, formulario y entrega. Sin línea para PNG, reproducción básica para animación. |
| Intros y escenas | Intro, transición, empezando, vuelvo, fin de directo, cuenta, túnel, túnel vertical y parallax. Kit y renderers de escenas/túnel. | El nombre se solapa con Escenas. Distinguir plantillas rápidas de composición libre. | Selector de plantillas, previo y propiedades. Básico para bucles, compacto para composiciones con fases ajustables. |
| Stingers | Formas y PNG, configuración de transición, salidas OBS, Track Matte y Premiere. Renderer stingers. | Hacer visibles punto de corte, alfa y requisitos de cada entrega. El renderer de transición clásica es una ruta distinta. | Previo y línea compacta con corte. Mantener entrega especializada. |
| Efectos | Texto y logo 3D, biblioteca FX, presets Premiere y pack de transiciones. Renderers efectos y three3d, motor gl3d. | Separar navegación de 3D, efectos y entregas Premiere. Aclarar qué formatos aplican a cada variante. | Previo central y propiedades por variante. Básico, compacto solo si se editan fases. |
| Motion Scene Studio | Capas de texto, imagen, cifra y contenedor. Temas, encuadre, fondos, pistas, total manual o automático, pausa y stingers por extremo. Renderer motion-scene. | Referencia para conservar contexto al editar, explorar plegables y dimensionar paneles. Su densidad solo se justifica en compositores. | Paneles laterales, previo central, inspector y multipista. Conservar selección, arrastre y teclado. |
| Escenas | Composición por capas, propiedades, tamaño, fondo, plantillas, fuentes y entrega OBS/MOV/PNG. Editor escenas-ed y compositor scene. | Diferenciar ajustes de escena, selección y exportación. Priorizar lienzo y capas. | Inspector y panel de capas. Básico para bucles y escena viva, compacto si se añaden fases, multipista solo con demanda de coreografía independiente. |
| Pantallas finales | Endscreen y gracias. Kit de escenas con plantillas especializadas. | Mantener acceso directo a sus plantillas y guías de encuadre si se agrupan visualmente. | Previo e inspector. Reproducción básica. |
| Contador | Tiempo, distancia y cifras con estilo y sonido. Renderer contador y contador-snd. | Aclarar la relación entre unidad, valor, duración y volumen. | Propiedades por modalidad y reproducción básica. |
| Temas | Colores, borde, fuente, partículas y PNG, brillo, fondo animado, sonidos y entrada. Editor dedicado para temas propios. | Previsualizar reutilización y alcance del cambio. Separar propiedades compartidas de excepciones por módulo. | Biblioteca, muestra e inspector. Reproducción básica solo para verificar movimiento y sonido. |
| Packs | Kits listos y aplicación conjunta de configuraciones. | Mostrar qué se aplica y dónde antes de confirmar. | Galería y detalle. Sin línea de tiempo. |
| Ajustes | Perfil, Streamer.bot, enlaces OBS, OBS WebSocket, carpeta, calidad/márgenes/video y copias simple y completa. | Agrupar por identidad, conexiones, archivos y recuperación. Mostrar estados y alcance de la copia. | Panel de preferencias. Sin previo creativo ni línea de tiempo. |

### Registro de renderizado y sistemas compartidos

- **Contrato de elemento**. [registry.js](../src/engine/registry.js) resuelve configuración, duración y señales. [elements](../src/engine/elements) incluye suscripción, sociales, QR, alertas, stream/stream2/directo48, predicción, pared, música, destacado, reactiva, contador, rótulos, carteles, comentarios, escenas, túnel, stingers, efectos, three3d y motion-scene. Los renderizadores tienen especialidades que deben mantenerse aunque compartan campos.
- **Composición**. scene, layout, fit, kit, base y shapes resuelven lienzo, geometría, encuadre y composición. Escenas tiene su propio editor y exportador. Motion Scene usa makeKit e incorpora un editor de capas con reloj propio. Integrar un bloque de propiedades no exige compartir también el modelo de proyecto.
- **Apariencia y tiempo**. themes/usertheme, fx, anim, gl3d, tunnel y vlog cubren estilos, efectos, fases y motores especializados. sound, contador-snd y sound-ui separan generación, señales y controles. preview, life y tabs coordinan activación y suspensión de audio.
- **Datos y entrega**. presets, assets, state, profile/profile-ui, lista, calendar, backup y setup-backup gestionan recursos, identidad, trabajos y estados. export-sub, exportación de makeKit y escenas-exp son rutas existentes. encode, quality, save, jobs y premiere cubren codificación, ajustes, destino, progreso y artefactos específicos.
- **Directo**. obs, enlaces, obsws, sb, sb-ui, alertas y las interfaces de Mascota, Reactiva, Predicción y Destacado conectan eventos, fuentes de navegador y enlaces vivos. SSN tiene flujo propio. Diferenciar render en vivo, fuente HTML y archivo audiovisual.

## 3. Matriz de consistencia visual

| Área | Evidencia de código | Estándar propuesto |
|---|---|---|
| Navegación | Sidebar única, 18 destinos, selectores internos propios. | Familias visuales, nombres buscables y accesos existentes conservados. |
| Controles | Fieldsets en formularios propios y campos generados por kit, con variantes especializadas. | Botones primario/secundario, inputs y selects con mismo foco y estados. Sliders con valor, unidad y acceso por teclado. |
| Tipografía, iconos, espaciado y color | CSS común, iconos de navegación como glifos, estilos específicos en Motion y fuentes configurables en contenidos. | Escala y espaciado comunes para interfaz. Iconos con etiquetas accesibles. Mantener fuentes, color y estilo de la composición independientes de la interfaz. |
| Previo y reproducción | Monitor compartido en tabs/kit, Motion mueve temporalmente pvTop. Escenas monta previo propio. | Barra con relación de aspecto, reproducción/pausa, reinicio, tiempo y audio según módulo. Mantener canvas y ciclo de vida existentes. |
| Inspector | Formularios propios y del kit. Motion incorpora details y divisores con teclado. | Secciones plegables, scroll independiente, ancho mínimo y retorno a una columna en ventanas estrechas. Preservar orden de foco. |
| Importación y presets | Kit, editores propios, recursos de temas y respaldos. | Acciones y mensajes consistentes. Mostrar alcance, proporción, referencia faltante y destino. |
| Exportación | Rutas por herramienta sobre servicios comunes. | Agrupar formato, calidad y destino. Mostrar transparencia, audio y alcance de la opción en contexto. |
| Recursos | Motion mide recursos nativos al abrir, mientras es visible y bajo demanda. | Replicar indicador compacto donde aporte valor. Etiquetar disponibilidad y última muestra. Evitar sondeo duplicado. |

## 4–5. Matriz de solapamientos y reutilización

| Familia | Coincidencia | Compartir | Mantener especializado |
|---|---|---|---|
| Temas y fondos | Temas, plantillas de directo, Motion, Escenas y utilidades. | Biblioteca consultable, selectores de tema/fondo y metadatos de compatibilidad. | Alcance del tema y excepciones de cada renderer. |
| Intros, pausa, cierre y escenas | Intros, Finales, Stream, Escenas y Motion. | Catálogo de plantillas y vistas previas, etiquetas de uso, formatos y proporción. | Plantilla rápida, fuente viva y compositor como flujos diferenciados. |
| Stingers y Legacy | Stingers, Efectos, Intros y transiciones de Motion. | Catálogo de efectos, selector, duración y señales donde sean compatibles. | Corte OBS, Track Matte, salida Premiere y límites por extremo de Motion. Revisar #97 antes de adaptar Legacy. |
| Suscripción, Redes, QR y Alertas | Identidad, tarjeta, colocación, entrada y audio. | Campos de marca y aspecto, grupo de sonido y selección de formato. | Semántica de QR, eventos de Alertas y comportamiento de cada botón. |
| Overlays y texto | Rótulos, Carteles, Comentarios, Stream, Motion, escenas y Efectos 3D. | Controles de texto, tipografía, color, alineación y encuadre de imagen. | Plantillas, modelos, contenido de plataforma y motor 3D. |
| Animación, bucles y audio | Biblioteca transversal, escenas, tracks y señales por evento. | Previsualización de efectos, unidades, señal de audio, volumen y estado de reproducción. | Reloj continuo, bucle, disparo en vivo y timeline por capa. |
| Presets, perfiles y activos | Temas, kits, packs, escenas, respaldo y perfil. | Entradas de biblioteca con tipo, miniatura, uso y referencias. Adaptadores compatibles con datos anteriores. | Preset de módulo, paquete, tema, proyecto y perfil como tipos distintos. |
| Previo, entrega y OBS | Kit, Suscripción, Alertas, Escenas, Motion y publicaciones en vivo. | Presentación, errores, progreso, calidad, destino y monitor. | Artefactos, códecs, servidor, credenciales y rutas de datos propias. |

Priorizar APIs y controles ya existentes: reutilizar detalles y manejo de divisores de Motion tras verificar su acoplamiento, el ciclo de vida de tabs/preview, campos de makeKit, pruebas de sonido de sound-ui y estados de entrega de jobs/save. Adaptar primero en una pestaña. Una biblioteca común debe indexar recursos existentes antes de migrarlos (#95/#96). Las fusiones de rutas quedan fuera del primer lote y requieren pruebas de descubrimiento y compatibilidad de accesos.

## 6–7. Navegación y layouts

Propuesta inicial de grupos visuales, conservando IDs y accesos:

- **Identidad y llamadas**. Suscripción, Redes y QR.
- **Directo**. Alertas, Stream, Intros y escenas, Pantallas finales.
- **Gráficos**. Rótulos, Carteles, Comentarios y Contador.
- **Composición**. Motion Scene Studio y Escenas.
- **Transiciones y efectos**. Stingers y Efectos.
- **Biblioteca y configuración**. Temas, Packs y Ajustes.

En ventana amplia, usar paneles ajustables en editores densos. En espacio reducido, conservar espacio útil para el previo mediante inspector plegable o sección que haga scroll. En herramientas de un resultado, basta una columna de propiedades. Los cuatro niveles de tiempo de la tabla responden a la tarea: sin pistas para configuración y estados vivos, reproducción y duración para un clip, timeline compacto para corte/fases y multipista para piezas con coreografía independiente.

## 8. Personalización profesional

| Prioridad | Mejora propuesta | Evidencia o pregunta pendiente |
|---|---|---|
| Esencial | Hacer hallables parámetros ya editables y declarar qué propiedades expone cada plantilla. | Motion ya tiene inspector. Validar alcance por variante antes de anunciar cobertura universal. |
| Esencial | Posición, escala, rotación, opacidad y alineación donde exista una capa o elemento posicionable. Incorporar bloqueo de proporción, guías y márgenes seguros cuando aporten precisión. | Escenas tiene editor por capa. Motion tiene manipulación de selección. Falta cotejar orígenes, unidades y persistencia de cada eje por renderer. |
| Esencial | Presentar encuadre y proporción juntos, con opciones compatibles por tipo. | Motion admite encuadre con imagen. Extender controles requiere comprobar recorte, zoom y anclaje y su paridad en exportación. |
| Esencial | Colores, tipografía, efectos y animación independientes donde mejore el diseño. | Hay temas y parámetros por módulo. Auditar qué se hereda y qué se sobrescribe antes de definir un esquema común. |
| Esencial | Deshacer/rehacer, autoguardado recuperable, importación de recursos con aviso de faltantes y respaldo comprobable. | Existen persistencia, presets y copias. No se certificó historial de edición transversal. Coordinar #102. Agrupar un arrastre como una operación. |
| Esencial | Identidad por canal, variantes horizontal/vertical y transparencia según destino. | Existen perfil, presets, resoluciones y rutas con alfa. Validar variantes por módulo y mapas de nombres/referencias. |
| Opcional | Elementos vinculados, variantes paramétricas de proyecto, plantillas con campos publicados y biblioteca de animaciones del usuario. | Evaluar después de validar esquema y demanda. Evitar imponer edición multipista a plantillas sencillas. |

## 9–10. Rendimiento, pendientes y garantías

- **Medir** tiempo de cuadro, latencia de arrastre, RAM/CPU/GPU y coste de exportación con casos pequeños y pesados. Separar vista previa, codificación y OBS real. Conservar presupuesto 3D de 192 MiB y reproducción en vivo cuando se supera. Motion ya limita la vista a 720p y evita repintados estáticos. Evaluar esas estrategias en otro módulo solo con datos.
- **Reutilizar ciclos** de visibilidad, suspensión del audio y telemetría. Evitar duplicar listeners, render en segundo plano, llamadas nativas, decodificaciones y canvases. Comparar color y alfa de previo/archivo. El pre-render ligero quedó oculto tras resultados históricos mixtos. No promocionarlo sin medición nativa.
- **Limitaciones históricas** según [PENDIENTES](../PENDIENTES.md) y [QA](../QA_v4.10.md). Importación de presets en Premiere, SSN y chat real, Predicción, Destacado, reproductor real, TikFinity, GPU nativa y empaquetado Linux requieren comprobación. #94 conserva pendiente el MOV sobre metraje real. No se volvió a probar el runtime ni se certificaron accesibilidad, diseño en pantallas estrechas, versiones de OBS o variantes por sistema.
- **Preservar** todas las funciones, temas, animaciones, señales y volúmenes, parámetros, presets, trabajos existentes, assets y sus referencias, perfil de canal, almacenamiento, control de foco y exportación por módulo. Mantener aliases/IDs de navegación y claves de persistencia. Mantener PNG y formatos de video existentes, sus opciones de fondo y alfa, HTML/OBS, Track Matte, Premiere y .prfpset donde correspondan. Mantener escritorio Neutralino Windows, Arch y Fedora, diferencias de navegador, integraciones, carpetas, puertos y migraciones. Nunca cambiar renderizadores para uniformar controles.

## 11–12. Lotes incrementales y riesgos

| Orden | Clase y complejidad | Alcance | Dependencia y regresión a vigilar |
|---|---|---|---|
| 0 | Validación previa, baja | Cerrar validación manual aplicable de #94 y aprobar alcance de #104. | Premiere con y sin fondo. Registrar observación y aprobación. |
| 1 | Mejora rápida, baja a media | Piloto Suscripción. Mantener previo central, panel contextual plegable, monitor visible y divisor si cabe. | Reusar barra/monitor y conservar IDs. Revisar carga de preset, audio, vista estrecha, exportación y OBS. |
| 2 | Mejora media | Aplicar controles probados a QR y Redes en lotes según compatibilidad. Después Rótulos, Carteles y Comentarios. | Piloto aprobado. Riesgo en alcance de campos, ciclo del kit y formatos propios. |
| 3 | Mejora media | Indexar temas, fondos, animaciones y assets existentes. Añadir navegación agrupada con accesos conservados. | #95/#96/#67. Riesgo de duplicados, referencias rotas y pérdida de descubrimiento. |
| 4 | Mejora media a compleja | Compartir presentación de transiciones y entrega entre módulos compatibles. Mejorar claridad de Stream y Alertas por evento. | Revisar #97/#98 e integraciones reales. Riesgo en corte, bucle, alfa, disparos, audio y credenciales. |
| 5 | Mejora compleja | Propiedades profesionales, historial y recuperación en compositor piloto. Expandir tras validar datos anteriores. | #102. Riesgo en IDs de capa, orden, guardado parcial, referencias de imagen y exportaciones reproducibles. |
| 6 | Futuro opcional | Variantes y elementos reutilizables de proyecto. | Demanda confirmada y modelo estable. Riesgo de proliferación de formatos. |
| Permanente | Conservar | Renderizadores, contratos de datos, rutas de exportación y flujos especializados. | Muestrear presets existentes antes de cada beta de implementación. |

Fuentes complementarias: [contexto](../PROJECT_CONTEXT.md), [tablero local](../ROADMAP.md), [relevo](../HANDOFF.md), [auditoría histórica](https://github.com/EKAChoky/Choky-Suite/tree/docs/technical-audit/docs) e incidencias #94, #96, #102 y #104. El documento registra una revisión estática. Estado visual en ejecución, prestaciones y exportaciones reales quedan para validación del lote correspondiente.
