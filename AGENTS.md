# Desarrollo de Choky Studio

## Prioridad permanente
Entrega una beta de Windows descargable después de cada implementación probada. Sigue [la guía de publicación](BETA_UPDATE_GUIDE.md) y comparte en cada informe el enlace directo y cómo actualizar. El responsable prueba la beta. Mantén un solo issue activo y espera autorización tras la entrega. Al recibir «continúa», recupera el relevo y toma la siguiente tarea lista si no hay validaciones bloqueantes.

## Inicio y alcance
1. Lee [contexto](PROJECT_CONTEXT.md), [relevo](HANDOFF.md) y [tablero](ROADMAP.md). Consulta la incidencia, comentarios y aprobaciones en GitHub. Reconstruye la situación sin depender del chat.
2. Ejecuta `git status -sb`, `git branch -vv`, `git fetch origin` y compara HEAD, upstream y base aprobada. Conserva todo cambio previo. Si hay divergencias, documenta antes de actuar.
3. Identifica la única tarea autorizada y cualquier beta pendiente. Anuncia en español número, objetivo y alcance. Actualiza el tablero y la incidencia a **In Progress**. Si cambia la prioridad por petición del responsable, refleja el nuevo orden.
4. Trabaja en una rama dedicada desde la base aprobada de development. Incluye la documentación vigente y verifica con `git merge-base --is-ancestor` las revisiones compatibles ya aprobadas. No avances a otra implementación sin autorización.

## Cambios y seguridad
- Inspecciona lo existente, reutiliza motores, plantillas y controles. Haz cambios pequeños y reversibles. Conserva presets, formatos, calidad, plataformas e integraciones. Mide antes de optimizar. No reescribas la aplicación ni edites salidas generadas como fuente.
- No uses el checkout estable. No descartes, restablezcas ni sobrescribas trabajo ajeno. No publiques datos personales, secretos ni configuración privada. Sin push forzado a ramas compartidas. Nunca hagas commits ni pushes directos a master. No fusiones en master sin autorización explícita.
- Consulta Issues abiertos y cerrados antes de crear. Usa la estructura de [ROADMAP.md](ROADMAP.md). Commits descriptivos con referencia a la incidencia, sin cierre automático. Publica y verifica la rama remota. Abre PR a development cuando corresponda.

## Validación y beta
- Reutiliza pruebas relevantes. Cosmética 1–2, interfaz o corrección 2–3, función nueva 3–4, rendimiento o exportación 3–5 mediciones. Máximo habitual de cuatro. No repitas éxitos sin cambios pertinentes. Justifica ampliar por seguridad, arquitectura compartida, integridad, regresión importante o lanzamiento.
- Tras superar las pruebas de cada implementación, compila y despliega automáticamente desde la raíz como usuario del escritorio con `powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools/deploy-beta.ps1`. Solo documentación conserva la instalación. No cierres la aplicación ni reemplaces un ejecutable activo. Informa del bloqueo. No borres perfiles, ajustes ni presets ni cambies ID, puerto o directorio en actualizaciones normales.
- Abre «Choky Studio BETA» desde el acceso directo. Comprueba interfaz sin consola, respuesta y revisión del título contra el commit desplegado. Una marca -dirty indica cambios locales. Registra evidencia, instrucciones manuales y **Ready for Beta Testing**. Ante problemas reabre la misma incidencia y usa **Changes Requested**. Solo **Completed** con pruebas superadas y aprobación explícita del responsable.

## Continuidad
Actualiza HANDOFF.md en hitos, antes de operaciones riesgosas y al terminar. Incluye número, estado, rama, revisión, publicación, archivos, avances, pendientes, pruebas, beta, bloqueos y siguiente acción exacta. Sincroniza ROADMAP.md y GitHub. Cambios de arquitectura o flujo van en PROJECT_CONTEXT.md y los funcionales en CHANGELOG.md. Publica documentación junto al trabajo.

Informa en español en menos de 120 palabras salvo problema importante. Incluye tarea, resumen, pruebas, beta, rama, commit, qué validar, bloqueos y siguiente recomendación. Espera aprobación.
