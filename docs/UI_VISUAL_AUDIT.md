
# Auditoría visual de Choky Studio 4.10.2

Base remota: `ui-audit-base-v4.10.1-0905e0c`. BETA de referencia: `72465553c397`.

| Área | Hallazgo y ajuste | Verificación |
|---|---|---|
| Carteles y editores de kit | La lista compartida precedía al editor de Carteles y ocupaba la primera pantalla. La sección plegable se coloca al final y Listas abre el panel desde el encabezado. Añadir los ajustes actuales captura la variante del editor. | Carteles nativo en 4.10.1. Prueba de orden, acceso y fila en Chromium. |
| Suscripción, QR, Redes, Alertas, Stream, Rótulos, Carteles, Comentarios, Intros y escenas, Stingers, Efectos, Escenas, Pantallas finales y Contador | Exportación fuera de la primera vista en los editores largos. Atajo en el encabezado hacia el panel real. Alertas separa su prueba de la entrega OBS. | Navegación, paneles y exportaciones QR en Chromium. |
| Intros y escenas | Los controles del túnel se extendían a todo el ancho en una sola columna. La cuadrícula reparte el contenido según el espacio disponible. | Comparación de capturas a 1280 y 1920 px. |
| Social Stream Ninja y Packs | La vista de chat sube junto al estilo y precede a la conexión. Packs reutiliza el desplazamiento de temas compactos. | Capturas a 1280 y 1920 px; prueba de paleta en SSN. |
| Motion Scene Studio, Calendario de festividades, Temas y Ajustes | Sus flujos dedicados conservan su estructura. El monitor sigue en el encabezado. | Capturas a 1280 y 1920 px. |

El barrido WebView aproximado con Chromium usa un perfil limpio, visita las 20 entradas y activa las variantes registradas con selector de tipo. Las capturas son representativas de cada módulo, no una certificación de cada combinación de parámetros. OBS, Premiere y conexiones reales requieren su entorno correspondiente.

