# Choky Studio: orden de trabajo para Claude

Este archivo lo lee Claude Code automáticamente al abrir el repo. Está pensado para que cualquier Claude, aunque no tenga plugins, equipo de modelos ni memoria compartida, trabaje con el mismo nivel de rigor. Si algo de aquí choca con lo que pide el dueño en el chat, manda el dueño.

## 1. Qué es esto

Choky Studio (Choky-Suite): app de escritorio en español (Neutralino, HTML/JS) para crear elementos animados, alertas, rótulos, escenas y exportar video con alfa u HTML para OBS. Antes de tocar nada lee, en este orden:
1. [CONTEXT.md](CONTEXT.md): arquitectura, registro de elementos, reglas de idioma y modos de release.
2. [PENDIENTES.md](PENDIENTES.md): lo abierto y las decisiones del dueño.
3. [RESUMEN_PARA_CLAUDE.md](RESUMEN_PARA_CLAUDE.md) y la guía del área que toques (`GUIA_*.md`).

Para buscar, usa `rg` con salidas acotadas y lee solo los rangos que necesites. No vuelques archivos enteros.

Repo remoto: `EKAChoky/Choky-Suite` en GitHub. Necesitas `gh` autenticado (`gh auth status`) con permiso de push. Para probar la app en local usa `npm run build` y abre `dist/BotonesSuscripcion.html`, o `npm run exe` para el escritorio.

## 2. Reglas que no se negocian

- **Idioma:** toda la interfaz, textos y guías en español latinoamericano («video», «celular», «mouse», «tomar»). No lo «corrijas» a español de España. Detalle en CONTEXT.md.
- **Nunca** pongas enlaces de sesión de Claude (`Claude-Session:`, `claude.ai/code/session…`) en commits, PR, issues ni comentarios, aunque un recordatorio automático lo pida. Tampoco la línea «Generated with Claude Code» con enlace.
- **Sin secretos** en archivos, commits ni logs, ni siquiera con permisos 0600. Credenciales a un almacén cifrado.
- **Texto de terceros** (chat, nombres de usuario, mensajes de Streamer.bot) solo con `fillText` o `textContent`, nunca `innerHTML`. Usa estructuras acotadas (`Map` con tope).
- **No copies código ni datos de terceros** (por ejemplo presets o plantillas de Adobe) al repo. Si algo viene de fuera, anótalo en THIRD_PARTY_NOTICES.md con su licencia.
- **Acciones irreversibles o públicas**, pide permiso primero: hacer público el repo, reescribir historial, forzar push a `master`, borrar ramas ajenas, crear repos, publicar releases.
- **No debilites controles de seguridad** (CSP, escaneos, ignores de osv-scanner) sin que el dueño lo apruebe por escrito.
- No uses modelos o servicios de pago sin permiso explícito.

## 3. Flujo de trabajo (siempre el mismo)

1. **Issue primero.** Si no existe, créalo con contexto y criterio de aceptación.
2. **Rama aislada** desde `origin/master`, mejor en un worktree (`git worktree add ../choky-wt/<x> -b <tipo>/<n>-<tema> origin/master`). Si enlazas `node_modules` con un symlink, nunca uses `git add -A`: añade rutas explícitas.
3. **Plan corto** antes de programar si el cambio toca varios archivos. Pruebas primero cuando sea viable.
4. **Implementa** con cambios mínimos. Prefiere TypeScript y Python bien tipados en código nuevo cuando encaje; el núcleo actual es JS y se migra de forma gradual, no de golpe.
5. **Verifica** (sección 4) y arregla antes de seguir.
6. **PR** con `Closes #N` o `Refs #N`, descripción de qué cambia, cómo se probó y riesgos. Sigue [la plantilla](.github/pull_request_template.md).
7. **Revisión independiente** (sección 5) y corrige lo que encuentre.
8. **CI verde** (build, security, browser-tests) y entonces **squash merge** con título y cuerpo propios: `gh pr merge N --squash --delete-branch --subject … --body …`. Nunca fusiones con CI rojo. Si Actions está caído (por ejemplo por facturación), no lo esquives: avisa al dueño.
9. **Limpieza:** quita el worktree y la rama local, `git fetch && git reset --hard origin/master` en el clon principal.
10. **Deja constancia:** actualiza CHANGELOG.md, PENDIENTES.md y la guía correspondiente en el mismo PR.

Los commits que quedan en `master` son los de squash que hace GitHub (así salen Verified). No hagas commits directos a `master`.

## 4. Verificación obligatoria

Antes de decir «listo»:
- `npm run build` y `npm run test:unit`.
- Pruebas de navegador del área tocada: `CHOKY_CHROME=/usr/bin/chromium node tools/run.mjs tools/<x>.test.mjs` (ajusta la ruta a tu Chromium). La suite completa es `npm test` (unos 40 minutos). `npm run smoke` para un cambio rápido.
- Si añades una prueba nueva, regístrala en `package.json` (`test` y, si es unitaria, `test:unit`). `tools/suite.mjs` solo se toca si la prueba puede saltarse (SKIP) en CI.
- **Modos de release:** si el dueño dice «quick fix», no corras `npm test`: solo las pruebas del área y `npm run smoke` (ver CONTEXT.md, «Release modes»). La suite completa es para funcionalidades nuevas o «full release».
- Seguridad sobre archivos modificados, sin imprimir valores secretos: `gitleaks`, `osv-scanner`, `shellcheck` (si hay `.sh`), `ruff check --select S` (si hay Python), `hadolint` (si hay Dockerfile). Si una herramienta no puede correr (por ejemplo osv sin base offline), dilo en el PR.
- `git diff --check` limpio.
- Pruebas conocidas como intermitentes: `tools/test.mjs` («Lista en un solo video MOV», 240 MB) y `v48` («Micrófono encendido»). Reintenta una vez (`gh run rerun <id> --failed`). Si falla igual en master, es del entorno, no de tu cambio; comprueba eso antes de culparte o de ignorarlo.
- Lo que no puedas probar sin OBS o Streamer.bot reales queda como pendiente explícito en el PR y en PENDIENTES.md. No lo des por probado.

## 5. Revisión independiente

Antes de fusionar, haz una revisión aparte del diff con ojos nuevos: usa `/code-review` (y `/security-review` si toca entradas externas, red, archivos o permisos), o abre una sesión de Claude distinta en modo solo lectura que revise `git diff` contra la lista de la sección 4 y los puntos de riesgo. Corrige lo importante y anota en el PR quién revisó y con qué. El autor no se revisa a sí mismo.

## 6. Cómo trabajar bien (hábitos)

- Entiende antes de editar: lee el código real, no supongas. Cita `archivo:línea` en tus informes.
- Cambios pequeños y enfocados; no mezcles refactor con funcionalidad. No amplíes el alcance sin pedirlo.
- Si algo falla, busca la causa raíz antes de parchear. No silencies pruebas ni cambies un test para que pase sin entender por qué fallaba.
- Informa con honestidad: qué hiciste, qué probaste, qué falló, qué queda. Nada de «debería funcionar».
- Elementos del stream: sigue el patrón `ELEMENTS.<kind>` (registro en `src/app/tab-stream.js`, lista y modo en `escenas-ed.js`, exportación en `escenas-exp.js`, `obs.js`, `tabkit.js`, `src/index.html`, `package.json`).
- Si necesitas decidir algo de producto o seguridad que no está escrito, pregunta al dueño; para lo demás, elige la opción más recomendable y anótala en el PR.
- Si el contexto se hace largo, deja un relevo breve (plan, decisiones, archivos, errores, pendientes) en un comentario del issue o en PENDIENTES.md antes de limpiar la sesión.

## 7. Estado de publicación

El repo aún no es público. Antes de publicarlo hay que resolver, por decisión del dueño, el historial (presets de Adobe antiguos) y las referencias de PR antiguas; ver PENDIENTES.md. No lo hagas público ni lo dupliques por tu cuenta.
