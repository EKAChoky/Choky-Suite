# Plan de cierre funcional

Base revisada: [BETA 4.13.16](https://github.com/EKAChoky/Choky-Suite/releases/tag/beta-6c117152c2b0), revisión `6c117152c2b0`, rama `Choky`. La dirección de producto y las protecciones permanentes se rigen por [AGENTS.md](../AGENTS.md). Este plan ordena trabajo ya identificado en el [tablero](../ROADMAP.md), las [incidencias](https://github.com/EKAChoky/Choky-Suite/issues) y el [relevo](../HANDOFF.md). Las etapas requieren autorización antes de ejecutarse.

Prioridad 1 (#60) entregada en BETA 4.13.17 y pendiente de aceptación. El [relevo](../HANDOFF.md#60-instalación-y-reapertura-windows--ready-for-beta-testing) registra reproducción, instalación y reapertura verificadas. Las prioridades 2 y 3 siguen sin iniciar.

## Estado de las entregas

| Entrega | Implementación, verificación y aprobación |
|---|---|
| Mapas y rutas (#76) | Fase 2 aprobada para el flujo offline probado. Fase 3 implementada, verificada en Windows y aprobada en general. El arrastre en Premiere de esa entrega sigue sin evidencia manual. |
| Gráficos y fondos compartidos (#80–81), Meme Studio (#116), Descargas (#105), PNG 3D (#85 y D2) y monitor (#111) | Aprobados en el alcance documentado en el tablero. La aprobación del monitor cubre ese componente de #111. La del PNG 3D incluye la corrección de memoria del caso probado y los colores y materiales originales. |
| Timeline (#82), Efectos (#117) y Stingers (#118) | Implementados y verificados en sus betas Windows. #118 incluye cobertura completa en las proporciones probadas y comprobación de archivos exportados. Los tres conservan **Ready for Beta Testing**, con aprobación manual pendiente. |
| Base acumulada de Motion Scene, Biblioteca, Creación rápida y revisión A–G | Conservar el alcance implementado y las aprobaciones parciales del tablero. Quedan pruebas con flujos reales en los lotes que siguen **Ready for Beta Testing**. |

## Inventario de pendientes

| Clase | Pendiente y evidencia |
|---|---|
| 1. Funcionalidad solicitada que falta | Recorte de imágenes en Meme Studio (#116), distinto del recorte de audio ya probado. Barra de progreso exportable en Motion Scene (#93), todavía **Backlog**. La integración histórica de TikTok/TikFinity y dos directos de YouTube (#11) requiere cotejo de alcance y compatibilidad actuales antes de priorizarla. |
| 2. Implementaciones incompletas | F9, revisión de Alertas, quedó fuera de A–G y sigue pendiente junto al trabajo de integración documentado en #101. El pre-render ligero sigue oculto tras las mediciones desfavorables. El uso de su caché en el editor y el control por capa siguen pendientes en el [registro histórico](../PENDIENTES.md). |
| 3. Fallos observados | Windows rechazó un reemplazo al instalar 4.13.16. Se reprodujo al reutilizar un respaldo de solo lectura o bloqueado. 4.13.17 usa un respaldo único por reemplazo (#60). La demora de primera entrada en Contador y Temas se reportó por separado de #111 y requiere reproducirse en la base actual. |
| 4. Validación manual | Aceptación de la reapertura y conservación del perfil habitual (#60), OBS Track Matte y Premiere (#118), edición y restauración de Timeline (#82), bucle y modos VHS/CRT (#117) y exportaciones con alfa. Siguen pendientes los flujos A–G en el perfil real, SSN (#12), Sonando ahora (#14), Destacado y Predicción (#17), Motion Scene en Premiere (#94), formatos reales (#66, #69–70) y las verificaciones de plataformas documentadas en #9. |
| 5. Rendimiento y estabilidad | Medir la apertura en frío de Contador y Temas, completar el perfil nativo pendiente (#63) y reproducir los riesgos de gestión de recursos (#65) antes de corregirlos. Conservar las mediciones de exportación y las correcciones ya verificadas (#64, #85). Revalidar en CI los casos históricos de MOV grande y pruebas largas según [PENDIENTES.md](../PENDIENTES.md). |
| 6. Seguridad, licencias y distribución | El lanzamiento formal depende de la auditoría independiente y de resolver sus bloqueantes. Incluir historial y referencias sensibles ya identificadas, procedencia de los artefactos, dependencias, avisos y derechos de redistribución. El bloque de fábrica de Adobe se retiró del exportador en #51. El historial y la prueba de importación de presets en Premiere son pendientes separados. [Hito obligatorio](../ROADMAP.md#hito-obligatorio-antes-del-lanzamiento-público-formal) · [Avisos de terceros](../THIRD_PARTY_NOTICES.md). |
| 7. Mejoras opcionales | Puntos de interés ampliados y pulido final de Mapas, propuestas creativas históricas y mejoras avanzadas de biseles, render y materiales. Se preservan las entregas existentes. Los motores nuevos y la expansión de efectos, stingers, plantillas y 3D quedan aplazados por la política vigente. |

## Orden propuesto

Los pasos 1–3 son los próximos lotes de desarrollo propuestos. La complejidad estima el esfuerzo técnico y de validación, sujeto a lo que se reproduzca.

| Prioridad | Lote y condición de salida | Dependencia | Complejidad |
|---|---|---|---|
| 1 | **Instalación y recuperación Windows (#60).** Reproducir el reemplazo con respaldo existente. Verificar «Instalar ahora», reapertura desde Explorer y conservación de perfil, presets y acceso. Corregir si se reproduce y proteger el monitor existente. | Autorización, Windows, un perfil aislado y dos betas verificadas compatibles para el salto. | Media |
| 2 | **Primera entrada en Contador y Temas.** Medir en frío y en caliente, aislar el coste y corregir si se reproduce. Registrar tiempos y comprobar el comportamiento de ambas pestañas. | Autorización posterior al paso 1 y medición reproducible en WebView2. Caso separado de #111. | Media |
| 3 | **Recorte de imágenes en Meme Studio.** Completar la edición pendiente reutilizando los controles compatibles. Verificar el PNG con alfa, la restauración editable y la equivalencia entre vista previa y exportación. | Autorización posterior al paso 2 y base aprobada de #116. | Media |
| 4 | **Cerrar la validación de los flujos existentes.** Empezar por #82, #117 y #118 en la BETA vigente, después los demás flujos de la categoría 4. Registrar cada aprobación o fallo en su incidencia. | Puede empezar en la BETA vigente con el responsable, OBS y Premiere. Antes de un nuevo lote deben resolverse sus validaciones bloqueantes. | Media |
| 5 | **Resolver los pendientes funcionales restantes y los fallos reproducidos.** Acotar F9, #93, lo que siga vigente de #11 y los hallazgos de #63/#65. Priorizar lo que interrumpa un flujo real. | Evidencia de uso, alcance confirmado y aprobación de cada lote. | Media–alta |
| 6 | **Preparar la revisión para distribución formal.** Completar la auditoría independiente, corregir bloqueantes y verificar la revisión y los artefactos candidatos. | Puede inventariarse desde ahora. El cierre exige candidato, revisor independiente y aprobación. | Alta |

Los estados del [tablero](../ROADMAP.md#estados-y-registro) se conservan hasta que haya evidencia. El seguimiento usa incidencias y documentación mientras siga vigente la [restricción de permisos de GitHub Projects](../PROJECT_CONTEXT.md#github-projects).
