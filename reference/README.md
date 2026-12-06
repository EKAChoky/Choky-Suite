# Referencias y licencias

| Ruta | Origen | Licencia | ¿Redistribuible? |
| --- | --- | --- | --- |
| `premiere/` | Ajustes preestablecidos de fábrica de Adobe Premiere Pro | Propietaria de Adobe | No. Los archivos se obtienen localmente con los pasos de abajo. |
| [`generador-comentarios/`](generador-comentarios/) | Aplicación propia del autor de Choky Studio con fuentes Inter y Roboto y el cliente `neutralino.js` | Código propio sin licencia de redistribución declarada. Inter bajo SIL OFL 1.1, Roboto bajo Apache-2.0 y `neutralino.js` bajo MIT. | Sí para las fuentes y el cliente, respetando sus licencias y avisos. El código propio requiere permiso del autor. |
| [`streamerbot-original/`](streamerbot-original/) | Acciones y guías originales del autor para su directo con Streamer.bot | Sin licencia de redistribución declarada | No sin permiso del autor. |
| [`creditos/`](creditos/) | Créditos del directo de iChokyTV y acciones del autor para generarlos | Sin licencia de redistribución declarada | No sin permiso del autor. |
| [`saludo/`](saludo/) | Acción de saludos de Ciri y fragmento de la plantilla de alertas del autor | Sin licencia de redistribución declarada | No sin permiso del autor. |
| [`contador-animado.html`](contador-animado.html) | Herramienta de contador animado del autor | Sin licencia de redistribución declarada | No sin permiso del autor. |

Las licencias de Inter (SIL OFL 1.1), Roboto (Apache-2.0) y `neutralino.js` (MIT) son las de sus proyectos de origen; los archivos copiados no incluyen el texto de la licencia, solo la versión 6.4.0 de `neutralino.js` consta en el propio archivo. Pendiente: añadir los avisos de licencia originales junto a ellos si se redistribuyen.

## Obtener los ajustes de Premiere Pro

En Premiere Pro, abre **Efectos > menú del panel > Exportar ajustes preestablecidos**, exporta los ajustes de fábrica y copia el archivo a `reference/premiere/`. La prueba `tools/v49.test.mjs` usa `Factory_en_US.prfpset`, exportado en inglés (Estados Unidos). Si exportas también los ajustes en español (España), guarda esa copia como `Factory_es_ES.prfpset`. Git ignora `reference/premiere/Factory_*.prfpset`.
