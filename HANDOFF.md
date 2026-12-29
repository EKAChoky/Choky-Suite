# Relevo · Choky Studio

- Fase 3 (#89–91) aprobada. #94 **Ready for Beta Testing**. Desarrollo en `Choky` → `origin/Choky` desde d7fe214, con toda la fase 4. [BETA Windows cdb7d4cfa114](https://github.com/EKAChoky/Choky-Suite/releases/tag/beta-cdb7d4cfa114) instalada y publicada como preliminar. Los cambios posteriores a la BETA son documentales.
- src/app/tab-motion-scene.js, tabkit.js, src/engine/elements/motion-scene.js y src/styles.css. Selector independiente, paneles, encuadre y stingers por extremo. Herramientas en tools/motion-*.test.mjs. Los dos accesos de escritorio permanecen separados.
- Cuatro escenarios. Editor y temas con retorno a Stingers. Imagen 3:1, zoom y preset. Secuencia de 3 s con entrada de barras, pausa y salida invertida, MOV QTRLE ARGB a 30 fps con 90 fotogramas, extremos transparentes y centro opaco verificados por decodificación. Apertura nativa con 33 opciones, 1280×720 y una muestra de CPU 6,1 %, RAM 333 MiB y GPU 3 %.
- Configuración del flujo (#56). Abrir la raíz ChokyStudio-dev en Codex, VS Code y GitHub Desktop. Ver AGENTS.md, PROJECT_CONTEXT.md y ROADMAP.md. Las ramas de implementación son antecesoras de Choky. La auditoría histórica se conserva por separado en docs/technical-audit. Sin recompilar ni publicar otra BETA.
- Esperar comentarios sobre #94. Falta la prueba manual sobre metraje en Premiere Pro con y sin fondo. Corregir en Choky si procede. Tras aprobación, proponer #104 (adopción por módulo con #96 y #67). Sin cambios en master.

- Auditoría documental de unificación (#104) en [docs/UNIFICATION_AUDIT.md](docs/UNIFICATION_AUDIT.md), sobre Choky d7fe214 sincronizada con origin/Choky. Inventario de 18 pestañas, matrices, diseños adaptativos y lotes. Revisión estática de fuentes y documentación. No se ejecutaron pruebas ni se publicó otra beta. #104 sigue en Backlog. Próximo paso: aprobar la auditoría y registrar la validación de #94 antes de autorizar el piloto de Suscripción.

## Reorganización de la interfaz (#104)

- Choky 4.10.1. Recuperación anterior en [ui-pre-v4.10-d7fe214](https://github.com/EKAChoky/Choky-Suite/tree/ui-pre-v4.10-d7fe214), `35648a69c4e23b4440466d650e0296fc771f8574`. BETA previa 4.10 en `cdb7d4cfa114`.
- [x] A. Punto de recuperación remoto e inventario [#96](docs/UNIFICATION_AUDIT.md).
- [x] B–C. [Estándar compartido](UI_GUIDELINES.md), Suscripción, QR y Redes.
- [x] D–E. Temas compactos, ajustes de exportación, calendario central, Stream por categorías y Social Stream Ninja independiente.
- [x] F–G. Los editores de kit comparten la organización. Stingers conserva acceso al motor clásico y al profesional. Monitor común de Windows y ayuda de OBS.
- [x] H. Diseño y ciclo de vida en 20 entradas, QR PNG y SVG, cuatro modos de Redes, simulación de calendario, HTML OBS sin red (Navidad y retorno a Ocarina), SSN simulado, Motion Scene con MOV alfa y empaquetado. Paquetes: 10 pruebas pasaron y 2 omitidas por plataforma.
- [Lista de validación manual](QA_UI_REORGANIZACION.md). Integraciones reales con OBS, Streamer.bot, Social Stream Ninja y Premiere quedan pendientes de validación del responsable. Escenas, Temas, Packs, Ajustes y Motion conservan su organización especializada.

- [ ] I. La revisión 3613da6059d9 arrancó desde el acceso directo. La captura mostró el monitor sin muestras por la suscripción tardía al evento de arranque. Se corrigió su inicialización y anchura. Cerrar la ventana 3613da6059d9 antes de instalar y verificar la corrección. Después publicar la revisión limpia con tools/publish-beta.ps1 y verificar el archivo remoto.
