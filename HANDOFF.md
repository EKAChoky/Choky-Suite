# Relevo · Choky Studio

- #87 y primera versión de #88 en feature/motion-scene-animation desde la beta 1d6d4b372c41. Incluye la corrección de carga solicitada en #86. Listas para pruebas. [Beta 1b5fe0294fb3](https://github.com/EKAChoky/Choky-Suite/releases/tag/beta-1b5fe0294fb3) instalada, publicada y abierta desde el acceso directo existente.
- Las tarjetas aceptan PNG, JPEG y WebP con selector y arrastre. Cada capa puede tener retraso y entrada. Las cifras reutilizan el valor final de los presets anteriores, con inicio y tiempo opcionales. Se conserva el acceso directo existente del instalador.
- Código en src/app/tab-motion-scene.js, src/engine/elements/motion-scene.js y src/engine/anim.js. Vista previa 720p y salida independiente. Sin línea de tiempo.
- Verificados carga y arrastre, edición, presets, sincronía visual, MOV, PNG 4K y OBS. En cuatro muestras de reproducción a 1280×720, grupo WebView2 y Neutralino en 221–225 MiB residentes, hasta 3,94 % CPU del sistema y 2 % en el motor GPU más ocupado. Tras aprobación del responsable sigue #89, línea de tiempo.

- Configuración de VS Code en feature/vscode-workflow desde e36e1b0. Revisar AGENTS.md, PROJECT_CONTEXT.md, HANDOFF.md y .vscode/settings.json en Control de código fuente. Sin cambios de producto ni nueva beta. Conservar estas instrucciones en la siguiente base acumulada. Sigue pendiente la validación de Motion Scene.
