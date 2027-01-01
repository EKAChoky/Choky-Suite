# Cómo descargar, actualizar y recuperar Choky Studio BETA

## Descargar e instalar en Windows

1. Abre [Publicaciones de Choky Studio](https://github.com/EKAChoky/Choky-Suite/releases). Puedes descargar directamente la [primera beta publicada](https://github.com/EKAChoky/Choky-Suite/releases/download/beta-2823d8468175/Instalar-Choky-Studio-BETA.exe). Para futuras actualizaciones, usa la publicación preliminar más reciente.
2. Busca la publicación más reciente cuyo título empiece por **Choky Studio BETA** y tenga el distintivo **Pre-release**. La etiqueta **Latest** de GitHub identifica la versión estable.
3. Abre **Assets** y elige **Instalar-Choky-Studio-BETA.exe**. Los enlaces **Source code** contienen archivos de desarrollo. Puedes usar esta descarga sin instalar Git ni tener una cuenta de GitHub.
4. Si tienes la beta abierta, guarda tu trabajo y ciérrala. Abre el archivo descargado y confirma la revisión que muestra. Si Windows bloquea un archivo, verifica que proviene de la publicación oficial antes de ejecutarlo. El instalador no tiene firma de editor. Surfshark puso en cuarentena un archivo durante esta prueba. Si vuelve a ocurrir, revisa el aviso y confirma el origen antes de decidir qué hacer.
5. Cuando se confirme la instalación, abre **Choky Studio BETA** desde el escritorio. Este acceso funciona tanto en instalaciones nuevas como en actualizaciones. La beta usa Windows x64 y WebView2.

## Confirmar que tienes la última beta

Compara los 12 caracteres del final del título de la ventana con los de la publicación que acabas de descargar. Ambos deben coincidir. Para actualizar, repite los pasos con la publicación preliminar más reciente. El instalador muestra la revisión antes y después de instalar. El aviso de aplicación abierta indica que debes cerrarla y ejecutar nuevamente el instalador.

## Actualizar desde Choky Studio BETA

Desde 4.13.5, abre **Ajustes → Actualizaciones de software**. Selecciona un canal y pulsa **Buscar actualizaciones**. Las instalaciones BETA consultan el canal BETA al abrir, como máximo una vez cada 24 horas por canal. Dentro del diálogo, **Descargar e instalar** descarga y verifica el archivo. La confirmación **Instalar ahora** te permite guardar el trabajo antes de cerrar. El instalador intenta reabrir Choky Studio. Si Windows lo bloquea o tienes una versión anterior a 4.13.5, sigue el procedimiento manual de la publicación oficial.

## Volver a una beta que funcionaba

1. Guarda tu trabajo y cierra la beta.
2. En [Publicaciones](https://github.com/EKAChoky/Choky-Suite/releases), abre la publicación preliminar anterior que te funcionaba. Descarga su archivo **Instalar-Choky-Studio-BETA.exe** y aplícalo como cualquier actualización. Puedes guardar los instaladores anteriores en Descargas.
3. Si no puedes descargar la anterior, abre el Explorador de archivos. Pega `%LOCALAPPDATA%\Programs\Choky Studio BETA` en su barra de direcciones y pulsa Enter. El respaldo más reciente es el archivo `ChokyStudioBeta.exe.previous-<fecha UTC>-<identificador>` con la fecha mayor en el nombre. Las instalaciones anteriores pueden tener `ChokyStudioBeta.exe.previous`. Activa **Ver → Mostrar → Extensiones de nombre de archivo**. Renombra el ejecutable actual a un nombre libre como `ChokyStudioBeta.exe.fallido` y copia el respaldo elegido con el nombre **ChokyStudioBeta.exe**. Si falla la copia, devuelve al archivo `.fallido` su nombre original.
4. Abre el mismo acceso directo y comprueba la revisión del título. Nunca borres la carpeta beta ni su perfil para corregir una actualización. La recuperación restaura el programa, y mantiene los ajustes y presets actuales. Si una beta cambia el formato de tus datos, usa la copia de seguridad de tus presets antes de volver a una versión anterior.

## Para quienes publican

Tras las pruebas, usa desde un checkout limpio `tools/deploy-beta.ps1`. Este comando compila la beta y el instalador e instala el mismo archivo que se distribuirá. Verifica título y arranque, publica el commit y ejecuta `tools/publish-beta.ps1` en Windows PowerShell con GitHub CLI autenticada. Comprueba la descarga y comparte su enlace directo. Cada revisión usa una etiqueta `beta-<revisión>` y una publicación preliminar independiente, sin sustituir la estable. Conserva las preliminares anteriores para recuperación.

La instalación de una compilación limpia exige cuatro comprobaciones de regresión antes de ejecutar el instalador. Usa Windows con WebView2, Chromium compatible con Puppeteer, Node, FFmpeg y FFprobe en PATH y las herramientas C++ de Visual Studio del empaquetado. El navegador integrado usa un perfil aislado para verificar CPU/RAM, refresco y cambio de pestaña, así como MOV y ProRes en Descargas nativas. También se comprueban proyectos, presets y el manifiesto del actualizador. Puedes exigir una lectura disponible de GPU en un equipo compatible con `CHOKY_REQUIRE_GPU_MONITOR=1`. Si falla una prueba, se bloquean la instalación del candidato limpio y su publicación.

Para validar artefactos ya compilados, ejecuta `tools/publish-beta.ps1 -ValidateOnly`. La prueba deja `dist/beta-regression.json`. Los modos de preparación y publicación comprueban las huellas del mismo instalador, binario y manifiesto, además de la coincidencia del binario instalado.

La validación del monitor también abre un acceso directo desde el escritorio de Explorer, cierra el proceso y lo reabre con el mismo perfil de prueba. Lee el monitor con accesibilidad de Windows y comprueba el botón de refresco.

Publica juntos `Instalar-Choky-Studio-BETA.exe` y `choky-update.json`. Para publicar por la web, prepara y valida ambos activos mediante `tools/publish-beta.ps1 -PrepareOnly`. La secuencia del manifiesto es la fecha Unix del commit de compilación. Si publicas otra revisión de la misma versión, la secuencia debe aumentar.

El canal Estable acepta publicaciones normales etiquetadas `stable-<revisión>` con canal `stable` en el manifiesto y el mismo contrato de instalación Windows x64. Las publicaciones beta usan `beta-<revisión>` y el canal `beta`. La selección BETA admite releases compatibles de ambos tipos. El catálogo consulta las 50 publicaciones más recientes. Los paquetes sin manifiesto siguen disponibles para instalación manual.

El SHA-256 permite comprobar la integridad contra el manifiesto publicado en GitHub. Para autenticar criptográficamente al editor hace falta una firma de confianza. El actualizador comprueba Authenticode cuando existe y aplica las políticas de Windows para los archivos descargados.
