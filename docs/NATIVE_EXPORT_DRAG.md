# Exportaciones en el panel nativo de Windows

El responsable comprobó que un MOV del panel **Descargas** entra en Adobe Premiere. El panel de resultados anterior podía anunciar que el archivo se había entregado incluso cuando el destino era el propio WebView. La descarga que aparecía en ese caso era una copia en la carpeta de Descargas.

La copia local de 4.10.6 utiliza solo el panel **Descargas** de WebView2 para las exportaciones individuales de MOV, MP4, WebM, PNG, SVG, WAV y ZIP. El botón **Exportaciones** lo reabre. Allí se pueden arrastrar las entradas y abrir el archivo o su carpeta. **Exportar rápido** conserva los ajustes del editor y usa la última carpeta de video. Guardar como sigue disponible y los nombres en conflicto reciben sufijos.

WebView2 controla el título, el listado, sus iconos y la animación. Su API pública permite anclar, abrir y cerrar el diálogo. Los nombres generados de video ofrecen resolución y FPS. La interfaz nativa determina cuándo muestra el tamaño y el detalle del archivo. [API del diálogo de descargas](https://learn.microsoft.com/en-us/microsoft-edge/webview2/reference/win32/icorewebview2_9)

El adaptador de la BETA compila sobre Neutralino 6.9.0 fijado por revisión y usa `DownloadStarting.ResultFilePath` para finalizar la descarga donde el usuario eligió guardarla. Los videos convertidos usan el flujo de lectura del intermedio existente de FFmpeg. Así el elemento que se arrastra está asociado al archivo final. Los lotes y los HTML con acciones de OBS mantienen su guardado anterior. La compilación de la BETA usa Visual Studio C++ x64. [API de destino de descarga](https://learn.microsoft.com/en-us/microsoft-edge/webview2/reference/win32/icorewebview2downloadstartingeventargs)

## Validación

- El responsable arrastró desde Descargas a Premiere Pro 2026 un MOV QTRLE de 2560 × 1440 a 60 FPS y aprobó el flujo. El autoguardado del proyecto registra tanto `FilePath` como `ActualMediaFilePath` en la carpeta de exportación elegida. FFprobe confirmó el canal alfa ARGB. No apareció una copia nueva en Descargas.
- La prueba local exportó consecutivamente QTRLE y ProRes a la carpeta elegida. Se comprobó en una ventana vertical que el botón abre un único panel con ambos archivos.
