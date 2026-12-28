# Relevo · Choky Studio

- #89, #90 y #91 en **Ready for Beta Testing**. Rama feature/motion-scene-timeline publicada desde la base acumulada con el flujo de VS Code (2fcdc3c). Motor #87 y #88 aprobado. #86 conserva su estado aparte.
- [BETA Windows 55ca13f776c2](https://github.com/EKAChoky/Choky-Suite/releases/tag/beta-55ca13f776c2) instalada y publicada como preliminar. El commit de relevo posterior solo actualiza documentos. No se modificó master.
- Pistas, tiempo y fondos en src/app/{tab-motion-scene,preview}.js, src/engine/elements/{motion-scene,stream2}.js y src/styles.css. Reutiliza los controles de tema y túnel. Vídeo de fondo externo del editor de Escenas fuera del kit.
- tools/motion-timeline.test.mjs verificó arrastre y pausa, siete fondos tras 21 s y paridad a 720p con salida MOV alfa de 3 s a 24 fps. Acceso directo nativo comprobado. Muestra puntual del grupo en perfil de prueba: CPU 3,3 %, RAM privada residente 300 MiB, motor GPU más ocupado 1 %.
- Esperar validación del responsable, especialmente pulso y ritmo con sus propios presets. Si informa un fallo, actualizar la incidencia correspondiente. Solo tras aprobación iniciar [#94](https://github.com/EKAChoky/Choky-Suite/issues/94), stingers integrados de entrada y salida, en otra rama desde esta base. Backlog registrado en #92–103.
