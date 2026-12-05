# Choky Studio

Choky Studio es una aplicación de escritorio en español para crear elementos animados para directos y videos. Incluye herramientas para alertas, overlays, escenas, carteles, rótulos, intros, contadores, efectos y otros recursos. Permite exportar archivos HTML para OBS, imágenes y videos para edición, además de publicar escenas mediante enlaces locales para OBS.

## Requisitos

- Windows 10 u 11 para usar la aplicación de escritorio portable.
- Para desarrollo: Node.js y npm. Las pruebas de navegador también necesitan Chromium o Chrome.

## Uso en Windows

Descarga el ZIP portable compilado y descomprímelo en una carpeta. Ejecuta `BotonesSuscripcion.exe` desde esa carpeta; no requiere un instalador. En Choky Studio elige la herramienta, ajusta el diseño y exporta el recurso que necesites. Para usar un HTML exportado en OBS, agrégalo como fuente de navegador. La guía del directo explica cómo configurar las exportaciones y Streamer.bot.

## Instalación

### Arch Linux

<!-- INSTALL-ARCH -->

### Fedora

<!-- INSTALL-FEDORA -->

## Desarrollo

```sh
npm run build
npm test
npm run test:unit
npm run test:full
```

`npm run build` ensambla la aplicación. `npm test` ejecuta la suite general; `npm run test:unit` ejecuta las pruebas unitarias y `npm run test:full` la suite completa con capturas. Para indicar el navegador a las pruebas, define `CHOKY_CHROME` con la ruta del ejecutable de Chromium o Chrome.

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

Pendiente, ver issue #7.
