# Pendiente después de la v4.10

Los cambios del tag v4.10 y los posteriores están en [CHANGELOG.md](CHANGELOG.md). Las pruebas realizadas y las que quedan están en [QA_v4.10.md](QA_v4.10.md).

Este registro conserva el contexto de v4.10. El [plan de cierre funcional](docs/FUNCTIONAL_COMPLETION.md) recoge el estado actual y el orden propuesto.

## Sin terminar o sin probar del todo
- [ ] **Premiere.** Probar la importación de los tres `.prfpset` exportados en Premiere Pro. Los destellos de Núcleo de convolución se retiraron al quitar el bloque binario de fábrica. Para recuperarlos hace falta verificar cómo generar sus datos y su checksum a partir de nuestros parámetros.
- [ ] **Estilos para Social Stream Ninja (#12, P6).** Versión de SSN probada: ninguna aún. El usuario debe probar los selectores y el enlace con su versión de SSN y sus fuentes de navegador en OBS, incluidos el chat, las reacciones y el mensaje destacado.
- [ ] **Sonando ahora (#14, P8):** el usuario probará el HTML de OBS con su reproductor real (Spotify, YouTube Music u otro) conectado a Streamer.bot.
- [ ] **Mensaje destacado (#17).** Probar «Destacar» y «Quitar» en una fuente de navegador con OBS real y la recepción del evento `destacar` desde Streamer.bot.
- [ ] **Predicción (#17).** Probar una ronda con chat real de Streamer.bot y una fuente de navegador de OBS, tanto desde Stream como en una escena exportada. Los nombres visibles en YouTube no son únicos. Si dos cuentas tienen el mismo nombre, el panel cuenta sus mensajes como votos de la misma persona.
- [ ] Integrar el chat de TikTok mediante TikFinity.
- [ ] Mostrar dos chats de YouTube simultáneamente.
- [ ] Mostrar emotes de TikTok cuando la integración entregue sus imágenes.
- [x] **Enlaces en vivo:** probados con `v410b` y todo OK: se actualizan al guardar en ~2,7 s, conservan los contadores, no se quedan en blanco sin servidor y funcionan como archivo local.
- [x] Avisar al exportar un MP4 sin audio por falta de soporte AAC.
- [ ] **«Modo ligero» (pre-render) ESCONDIDO.**
  - Funciona: WebM VP9 con alfa a 60 fps, bucle sin salto, y solo rehace lo que cambió.
  - En las 3 escenas de la prueba automatizada `v410b` aumentó el tiempo por fotograma:
    - Pausa: 0,38 → 0,54 ms;
    - Final: 0,35 → 0,58 ms;
    - Juego: 0,43 → 0,57 ms.
  - Medido (#16, `node tools/medir-ligero.mjs`, Chromium con render por software, 12-16 capas): empeora en 3 de 4 casos (Parallax 1080p 14,9 → 59,4 ms y 1440p 30,3 → 259,5 ms; Túneles y parallax 1440p 692 → 888 ms) y solo mejora en Túneles y parallax a 1080p (675 → 137 ms, 80 %). **Decisión: sigue oculto.** Con GPU real en OBS podría variar; medir allí antes de activarlo.
  - Pendiente histórico: pre-renderizar varias capas juntas en un solo video. Para volver a mostrarlo, quita `hidden` de `#lkLight` y la línea `lkCfg.light=false` de `enlaces.js`.
- [ ] **Pre-render en el editor:** usar los videos en caché también en el editor. Ahora solo los usa OBS.
- [ ] **Campo «Pre-renderizar» por capa** (auto / sí / no) en el panel de la capa. El motor ya lo lee (`L.pre`), pero falta la interfaz.
- [ ] **«Seguir sirviendo a OBS» en la bandeja del sistema:** Neutralino no tiene bandeja. Ahora el servidor sigue solo al cerrar la app.
- [ ] **«Iniciar con Windows minimizado»:** escribe `ChokyStudio.vbs` en la carpeta Inicio, pero no se ha probado en un Windows real.
- [ ] **QA del usuario:** probar el ZIP publicado y las fuentes en OBS real en Windows, los eventos y la reconexión con Streamer.bot, el audio AAC del MP4, el RPM en Fedora y la asociación de la ventana al lanzador en Arch y Fedora (`StartupWMClass`). La lista incluye también GPU, SSN y Sonando ahora con reproductor real. [QA_v4.10.md](QA_v4.10.md)

## Proceso de publicación que faltó
- [x] Renombrar a «Instalar FFmpeg» el paso de CI que solo instala FFmpeg.
- [x] Hacer fallar en CI los `SKIP` de comandos que no están permitidos expresamente.
- [x] Reintentar el cierre del árbol de procesos si falla y conservar los códigos de salida 124 y 130.
- [ ] Pasar `npm run test:full` (incluye nocut y fuzz, que superan los 10 min de `run.mjs` en Linux con render por software; no corren en CI).
- [ ] Reducir el tiempo de la prueba de directo de 6 h simuladas en `tools/v47.test.mjs` y reincorporarla a `npm test` cuando termine dentro de los 10 min de `run.mjs` con Google Chrome y renderizado por software en CI.
- [ ] Diagnosticar por qué la sección 8 de `tools/v46.test.mjs` falla en Google Chrome del runner de GitHub Actions (`ubuntu-latest`) al leer el Blob del MOV en `writeTo` (`src/app/save.js:78`). Comprobar si hay un límite de memoria o de almacenamiento de blobs y reincorporar la prueba a `npm test` una vez resuelto el fallo.
- [x] Generar [INVENTARIO_v4.10.md](INVENTARIO_v4.10.md) con `npm run inventario -- v4.10`.
- [x] Documentar las pruebas, el CI y las comprobaciones del usuario en [QA_v4.10.md](QA_v4.10.md).
- [x] Actualizar `CONTEXT.md`, `RESUMEN_PARA_CLAUDE.md`, `ESTADO_OBS.md` y `GUIA_STREAM.md` con v4.10 y los cambios posteriores. Corregir la referencia local a los presets de Adobe en `PLAN.md`, `CONTEXT.md` y `NOTES_v4.9.md`.
- [x] Publicar el ZIP portable con el `.exe` de Windows (comprobado en el release v4.10 de GitHub). El arranque del ejecutable en Windows queda pendiente de prueba.
- [x] Etiquetar `v4.10`. El tag local apunta a `6f86a16`.
- [ ] Cotejar los adjuntos del release con `gh release view v4.10` desde un entorno con acceso a GitHub. La consulta de esta sesión quedó bloqueada.

## Antes de hacer público el repositorio

- [ ] **Pedir a GitHub Support que retire las referencias de los PR 18 a 22** (`refs/pull/18` a `refs/pull/22`), que contienen enlaces de sesión. [Procedimiento de GitHub para retirar datos sensibles](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)
- [ ] **Decidir si se reescribe el historial** por `reference/premiere/Factory_*.prfpset`. En esta rama, dos commits registran la incorporación y la retirada de los archivos de fábrica. Los archivos completos ya se retiraron del árbol versionado.
- [x] **Retirar el bloque de fábrica de Adobe del exportador.** Se retiró en [#51](https://github.com/EKAChoky/Choky-Suite/issues/51). Siguen pendientes la prueba manual de importación y la decisión sobre el historial identificadas arriba. [Comprobación y alcance](THIRD_PARTY_NOTICES.md#comprobación-del-árbol-actual-adobe)

## Reglas nuevas
Ver la memoria `choky-test-timeouts`:
- todo pasa por `tools/run.mjs`;
- ffmpeg siempre con `-y -nostdin`;
- nada largo en primer plano sin tiempo máximo.
