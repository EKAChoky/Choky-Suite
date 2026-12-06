# QA de Choky Studio v4.10

Revisión de `feat/8-docs`, que incluye cambios posteriores al tag `v4.10`. Las ejecuciones de esta revisión se hicieron en Linux.

## Comprobaciones realizadas

| Comprobación | Resultado observado |
|---|---|
| `node build.mjs` | Salida 0. Generó el HTML web en `dist/`, su copia en `releases/v4.10/` y recursos de Neutralino para Arch, Fedora y Windows. |
| `npm run test:unit` | Salida 0, cero fallos. Pasaron las pruebas de empaquetado con binarios de prueba, calendario, Jarra de apoyos, chat, Pared de emojis, Sonando ahora, CSS de SSN, enlaces, eliminación de contraseñas, restauración ZIP, CSP y escape de atributos en el SVG del QR. Los casos de navegador de contraseñas y restauración se omiten en modo unitario. |
| `npm test` | Salida 1. Pasaron el build y las pruebas de distribución. El primer paso de navegador (`csp.test.mjs`) se detuvo al intentar iniciar Chromium, con `Operation not permitted`. Los pasos restantes quedaron sin ejecutar en esta pasada. |
| `CI=true npm run test:ci` con Chromium | Salida 1. Pasaron el build, las pruebas de distribución, calendario y `mogrt.test.mjs`. La suite siguió tras los fallos de arranque de Chromium y de apertura de sockets locales (`EPERM`). Se omitieron `identity` por la referencia histórica, `v49` por la falta de los presets locales de Adobe y `v45`, `cs` y `v410b` por requerir Windows. |
| `npm run inventario -- v4.10` | Salida 0. El generador registró 17 pestañas, 81 tipos y 33 temas e informó cero pérdidas en su comparación con el tag. [INVENTARIO_v4.10.md](INVENTARIO_v4.10.md) |
| Gitleaks | `gitleaks dir --config .gitleaks.toml --no-banner --redact=100 .` terminó con salida 0 y sin hallazgos. |
| Tag y release | El tag local `v4.10` apunta a `6f86a16`. El release v4.10 publica `ChokyStudio-4.10-win-x64.zip`, el paquete de Arch, el tar.gz, el HTML y `SHA256SUMS` (comprobado con `gh release view v4.10`). Su contenido y arranque en Windows no se han probado. |

## Qué ejecuta GitHub Actions

El workflow `CI` se activa en pull requests y en pushes a `master`. Usa `ubuntu-latest` para sus tres trabajos. Esta descripción procede del YAML del repositorio. [.github/workflows/ci.yml](.github/workflows/ci.yml)

- **Compilación y unitarias (`build`).** Node.js LTS, `npm ci --ignore-scripts`, `npm run build` y `npm run test:unit`.
- **Navegador (`browser-tests`).** Node.js LTS, `npm ci --ignore-scripts`, Google Chrome, FFmpeg y `npm run test:ci`. Ejecuta los pasos de `npm test` y resume su resultado y duración. Se detiene si falla el build y sigue con los pasos restantes cuando falla una prueba. Los `SKIP` de pasos completos cuentan como fallo salvo la lista de `tools/suite.mjs`: referencia histórica (`identity`), presets locales de Adobe (`v49`) y pruebas de Windows (`v45`, `cs`, `v410b`) en Linux.
- **Seguridad (`security`).** Gitleaks sobre el directorio, ShellCheck para scripts `.sh` y OSV-Scanner sobre `package-lock.json`.
- `npm run test:full` queda fuera de ese workflow. Incluye `nocut`, `fuzz`, el directo de seis horas simuladas de `v47`, la prueba `v46`, exportaciones 4K y capturas. Sigue pendiente completar esa ronda. [PENDIENTES.md](PENDIENTES.md)

## Comprobaciones que quedan para el usuario

- [ ] **OBS real en Windows.** Arrancar el `.exe` del ZIP publicado. Cargar fuentes HTML locales y enlaces en vivo. Comprobar transparencia, tamaño, audio, actualización al guardar, conservación de contadores, comportamiento al cerrar la app y arranque minimizado con Windows.
- [ ] **GPU real.** Medir en OBS las mismas escenas con y sin pre-render y comparar el tiempo por fotograma a igual resolución y FPS. El modo ligero sigue oculto.
- [ ] **Social Stream Ninja.** Probar el CSS y el enlace generado en la versión de SSN instalada, con chat, reacciones y mensaje destacado.
- [ ] **Reproductor real.** Conectar Spotify, YouTube Music u otro reproductor con Streamer.bot. Confirmar en OBS que Sonando ahora muestra canción, artista, portada y progreso al cambiar de canción, pausar, reanudar y saltar a otro punto.
- [ ] **Streamer.bot real.** Comprobar autenticación, reconexión, eventos, chat y permisos de acciones con las plataformas conectadas. Probar las animaciones de Chat en pantalla, Pared de emojis y Lluvia de emotes. Probar el micrófono de Mascota reactiva con obs-websocket.
- [ ] **AAC.** Exportar un MP4 con audio en el entorno de uso y comprobar que el archivo tiene pista AAC cuando el codificador la admite. Si carece de soporte, comprobar que aparece el aviso y el MP4 sale sin audio.
- [ ] **RPM de Fedora.** Construir, instalar y arrancar el RPM en Fedora. Revisar el lanzador, la exportación y el servidor de enlaces. El CI actual carece de este paso.
- [ ] **`StartupWMClass`.** Medir la clase real de la ventana y comprobar que el entorno de escritorio asocia la ventana al icono del lanzador de Arch y Fedora. La entrada `.desktop` actual carece de ese campo.
