# Desarrollo de Choky Studio

## Prioridad permanente
Prioriza la sencillez, la rapidez y los resultados profesionales para quienes crean contenido.

Trabaja en un solo lote a la vez. Agrupa mejoras estrechamente relacionadas cuando compartan objetivo y puedan validarse juntas. Una tarea independiente forma su propio lote. Mantén el alcance autorizado y aplica los cambios de forma incremental.

Al completar cada lote de desarrollo probado, publica una BETA descargable de Windows como versión preliminar en GitHub. Sigue [la guía de publicación](BETA_UPDATE_GUIDE.md) y comparte en cada informe el enlace directo y cómo actualizar. El responsable prueba la beta. Espera autorización antes del siguiente lote. Al recibir «continúa», recupera el relevo y toma el siguiente lote listo si no hay validaciones bloqueantes.

## Inicio y alcance
1. Lee [contexto](PROJECT_CONTEXT.md), [relevo](HANDOFF.md) y [tablero](ROADMAP.md). Consulta la incidencia, comentarios y aprobaciones en GitHub. Reconstruye la situación sin depender del chat.
2. Ejecuta `git status -sb`, `git branch -vv`, `git fetch origin` y compara HEAD, upstream y base aprobada. Conserva todo cambio previo. Si hay divergencias, documenta antes de actuar.
3. Identifica el lote autorizado y cualquier beta pendiente. Anuncia en español las incidencias de GitHub, el objetivo y el alcance. Actualiza el tablero y las incidencias del lote a **In Progress**. Si cambia la prioridad por petición del responsable, refleja el nuevo orden.
4. Trabaja directamente en `Choky`, rama permanente de desarrollo con seguimiento de `origin/Choky`. Comprueba con `git merge-base --is-ancestor` que incluye la última BETA y las mejoras aprobadas. No avances a otro lote sin autorización.

## Git local, GitHub Desktop, VS Code y Codex
- Las tres aplicaciones deben usar la misma carpeta raíz del repositorio. Usa el checkout existente `%USERPROFILE%\Documents\Codex\ChokyStudio-dev` como directorio de trabajo, incluso si Codex inicia en otra carpeta. Comprueba la raíz con `git rev-parse --show-toplevel` y origin con `git remote -v` (https://github.com/EKAChoky/Choky-Suite.git). No dupliques el checkout.
- El acceso «Choky Studio - VS Code» abre esa carpeta directamente. «Choky Studio BETA» ejecuta la aplicación instalada. En Control de código fuente (Ctrl+Mayús+G), selecciona un archivo para comparar líneas. El gráfico muestra commits y la barra de estado indica rama y sincronización.
- Evita ramas por lote y árboles de trabajo duplicados. Reserva las ramas temporales para cambios que requieran aislamiento por riesgo. Reincorpora solo cambios revisados a `Choky`. Conserva todas las ramas y cambios, incluidos los preparados. Nunca fuerces un push, descartes cambios ni hagas un reset destructivo. No elimines ramas sin autorización explícita.
- Abre la raíz como proyecto local Git en Codex. Si la conversación parte de otra carpeta, comprueba el directorio antes de operar y usa el relevo para continuar desde la raíz. En GitHub Desktop verifica el árbol ChokyStudio-dev además del nombre Choky-Suite.
- Comprueba el seguimiento de origin/<misma-rama> con `git branch -vv` y `git rev-list --left-right --count HEAD...@{u}`. Fetch solo actualiza referencias. Si hay divergencia, detente e informa. Configuración local recomendada: pull.ff=only, push.default=simple y push.autoSetupRemote=true.
- Por defecto deja los cambios sin preparar para revisión y commit, push o pull manual desde GitHub Desktop o VS Code. Respeta las solicitudes de revisión previa. Al publicar la BETA del lote, incluye en el commit solo los cambios propios del lote, establece upstream con `git push -u origin HEAD` y verifica ambos extremos. Publica desde una revisión limpia. Si el responsable reserva el commit o la sincronización para hacerlos manualmente, espera ese paso antes de publicar.

## Estándar de interfaz

Aplica [UI_GUIDELINES.md](UI_GUIDELINES.md) a cada nuevo módulo, herramienta o función. Reutiliza los componentes existentes y documenta cualquier excepción necesaria para un editor especializado.

## Cambios y seguridad
- Inspecciona y reutiliza componentes, motores de renderizado, animaciones, recursos, plantillas y controles existentes. Haz cambios pequeños y reversibles. Evita refactorizaciones innecesarias. Conserva toda la funcionalidad, presets, formatos, calidad, plataformas e integraciones. Mide antes de optimizar. No reescribas la aplicación ni edites salidas generadas como fuente.
- No uses el checkout estable. No descartes, restablezcas ni sobrescribas trabajo ajeno. No publiques datos personales, secretos ni configuración privada. `master` es estable. Nunca trabajes directamente en ella. Ningún cambio ni fusión a `master` sin aprobación explícita del responsable.
- Consulta Issues abiertos y cerrados antes de crear. Usa la estructura de [ROADMAP.md](ROADMAP.md). Commits descriptivos con referencia a la incidencia, sin cierre automático. Si se usó una rama temporal, dirige la revisión a `Choky`.

## Validación y beta
- Reutiliza pruebas relevantes. Cosmética 1–2, interfaz o corrección 2–3, función nueva 3–4, rendimiento o exportación 3–5 mediciones. Máximo habitual de cuatro. No repitas éxitos sin cambios pertinentes. Justifica ampliar por seguridad, arquitectura compartida, integridad, regresión importante o lanzamiento.
- Tras superar las pruebas del lote, compila y despliega automáticamente desde la raíz como usuario del escritorio con `powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools/deploy-beta.ps1`. Si solo cambia la documentación, conserva la instalación y omite la publicación. No cierres la aplicación ni reemplaces un ejecutable activo. Informa del bloqueo. No borres perfiles, ajustes ni presets ni cambies ID, puerto o directorio en actualizaciones normales.
- Abre «Choky Studio BETA» desde el acceso directo. Comprueba interfaz sin consola, respuesta y revisión del título contra el commit desplegado. Una marca -dirty indica cambios locales. Registra evidencia, instrucciones manuales y **Ready for Beta Testing**. Ante problemas reabre la misma incidencia y usa **Changes Requested**. Solo **Completed** con pruebas superadas y aprobación explícita del responsable.

## Continuidad
Actualiza HANDOFF.md en hitos, antes de operaciones riesgosas y al terminar. Incluye número, estado, rama, revisión, publicación, archivos, avances, pendientes, pruebas, beta, bloqueos y siguiente acción exacta. Sincroniza ROADMAP.md y GitHub. Cambios de arquitectura o flujo van en PROJECT_CONTEXT.md y los funcionales en CHANGELOG.md. Incluye la documentación con el trabajo al publicar.

Informa en español en menos de 120 palabras salvo problema importante. Incluye tarea, resumen, pruebas, beta, rama, commit, qué validar, bloqueos y siguiente recomendación. Espera aprobación.
