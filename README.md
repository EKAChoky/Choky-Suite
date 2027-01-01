# Choky Studio

Choky Studio es una aplicación de escritorio en español para crear elementos animados para directos y videos. Incluye herramientas para alertas, overlays, escenas, carteles, rótulos, intros, contadores, efectos y otros recursos. Permite exportar archivos HTML para OBS, imágenes y videos para edición, además de publicar escenas mediante enlaces locales para OBS.

## Requisitos

- Windows 10 u 11 para usar la aplicación de escritorio portable.
- Para desarrollo: Node.js y npm. Las pruebas de navegador también necesitan Chromium o Chrome.

## Uso en Windows

Descarga el ZIP portable compilado y descomprímelo en una carpeta. Ejecuta `BotonesSuscripcion.exe` desde esa carpeta; no requiere un instalador. En Choky Studio elige la herramienta, ajusta el diseño y exporta el recurso que necesites. Para usar un HTML exportado en OBS, agrégalo como fuente de navegador. La guía del directo explica cómo configurar las exportaciones y Streamer.bot.

## Instalación

El release de GitHub incluye el ZIP portable para Windows y el tarball para Linux.

Para crear los paquetes de Arch o Fedora en x86_64 necesitas `npm` y el binario de Neutralino 6.9.0 en `app/bin/neutralino-linux_x64`. También puedes indicar la ruta del binario con `NEUTRALINO_BIN`. Desde la raíz del repositorio, ejecuta primero el bloque común de [packaging/README.md](packaging/README.md) en la misma terminal. Allí están los detalles de empaquetado.

### Arch Linux

Necesitas `base-devel` y `pacman-contrib`.

```sh
(
    set -eu
    npm run dist -- arch
    workdir="$PWD/dist/pkg-arch"
    choky_source arch "$workdir"
    cp packaging/arch/PKGBUILD "$workdir/"
    cd "$workdir"
    updpkgsums
    makepkg -si
)
```

### Fedora

Necesitas `rpm-build`, `ImageMagick` y `desktop-file-utils`. El RPM aún está pendiente de prueba porque el CI no dispone de `rpmbuild`.

```sh
(
    set -eu
    npm run dist -- fedora
    topdir="$PWD/dist/rpmbuild"
    choky_source fedora "$topdir/SOURCES"
    rpmbuild -ba --define "_topdir $topdir" packaging/fedora/chokystudio.spec
)
```

## Desarrollo

Para contribuir, empieza con [AGENTS.md](AGENTS.md). Consulta [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) para ubicar las fuentes y [HANDOFF.md](HANDOFF.md) para retomar el lote vigente.

```sh
npm run build
npm test
npm run test:unit
npm run test:full
```

`npm run build` ensambla la aplicación. `npm test` ejecuta la suite general, `npm run test:unit` ejecuta las pruebas unitarias y `npm run test:full` ejecuta la suite con capturas. Por su duración, solo la suite `test:full` incluye `nocut` (modo `rapido`) y `fuzz`. Para indicar el navegador a las pruebas, define `CHOKY_CHROME` con la ruta del ejecutable de Chromium o Chrome.

`npm run test:ci` continúa tras los fallos de pruebas y resume el estado y la duración de cada paso. Si falla la compilación, la suite se detiene.

`tools/v47.test.mjs` se ejecuta solo en `npm run test:full`. Su prueba de directo de 6 h simuladas agota el límite de 10 min de `tools/run.mjs` con Google Chrome y renderizado por software en `ubuntu-latest`.

`tools/v46.test.mjs` se ejecuta solo en `npm run test:full`. En GitHub Actions, con Google Chrome en `ubuntu-latest`, su sección 8 falla al leer en `writeTo` (`src/app/save.js:78`) el Blob del MOV de unos 372 MB a 1920 × 1080 y 60 fps para exportar WebM y ProRes con FFmpeg. El error es «The requested file could not be read». En local, la prueba completa pasa en 156 s con Chromium.

### Edición para compartir

Ejecuta `npm run share` desde la raíz con Node.js 22.2 o posterior. La carpeta de salida del ZIP es `dist/compartir` por defecto. Puedes cambiarla con `CHOKY_SHARE_OUT` o con `npm run share -- --out ruta`, que tiene prioridad sobre la variable de entorno. Las rutas relativas se resuelven desde el directorio de trabajo.

Tanto en Linux como en Windows, el empaquetado usa Node.js y requiere el runtime de Neutralino 6.9.0 en `app/bin/neutralino-win_x64.exe` y FFmpeg para Windows con su licencia en `vendor-bin/ffmpeg/ffmpeg.exe` y `vendor-bin/ffmpeg/LICENSE.txt`. El ZIP se destina a Windows. La comprobación de arranque del `.exe` solo se ejecuta al empaquetar en Windows. Para generar solo el HTML de prueba ejecuta `node build.mjs --share`.

## Estructura

- `src/`: interfaz, estilos, motor compartido y lógica de la aplicación.
- `app/`: configuración y recursos para la aplicación Neutralino.
- `tools/`: compilación, empaquetado y pruebas automatizadas.
- `vendor/`: dependencias de terceros incluidas en la aplicación.
- `streamerbot/`: guía y acciones para Streamer.bot.
- `assets/`: recursos de la aplicación.
- `GUIA_*.md`: guías de uso por función.

## Seguridad

La política CSP usa hashes para autorizar los scripts y estilos empaquetados. La lista `nativeAllowList` de Neutralino está reducida a las operaciones necesarias. El servidor opcional de enlaces para OBS escucha solo en loopback (`127.0.0.1`/`localhost`), valida la cabecera `Host` y el token protege la parada del servidor.

## Guías

- [Guía del directo, alertas y Streamer.bot](GUIA_STREAM.md)
- [Guía de carteles](GUIA_CARTELES.md)
- [Guía de efectos](GUIA_EFECTOS.md)
- [Guía de stingers](GUIA_STINGERS.md)
- [Guía de mascota reactiva](GUIA_MASCOTA_REACTIVA.md)
- [Notas de la v4.10](NOTES_v4.10.md)
- [Pendientes de la v4.10](PENDIENTES.md)

## Licencia

El código propio de Choky Studio se publica bajo la [licencia MIT](LICENSE).
Las fuentes, bibliotecas y demás componentes de terceros conservan sus licencias. Consulta [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) y adjúntalo al redistribuir los compilados.
