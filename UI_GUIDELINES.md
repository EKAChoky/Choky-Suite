
# Estándar de interfaz de Choky Studio

Estas reglas se aplican a toda nueva herramienta, variante y función. Antes de incorporar otra estructura, revisa `src/styles.css`, `src/app/layout-ui.js`, `src/app/tabkit.js` y `src/app/sound-ui.js`.

- Reutiliza la barra lateral y el encabezado, la cuadrícula adaptable, los tokens oscuros, la tipografía y los controles nativos. Usa etiquetas accesibles, unidades visibles, foco claro y el mismo estilo para botones, listas, rangos, números, colores y casillas.
- Mantén la vista previa y sus transportes accesibles. Reutiliza el divisor de tamaño y el panel de audio. Si un compositor requiere capas, pistas e inspector, sigue el espacio de trabajo de Motion Scene Studio.
- Ordena las propiedades según el flujo. Empieza por tipo y contenido. Continúa con tema, diseño y posición, animaciones y audio. Coloca presets, exportación y listas después. Usa desplegables para ajustes secundarios y grupos para selectores largos.
- Conserva los campos y condiciones propios de cada variante. Reutiliza los componentes visuales sin cambiar el modelo persistido, los identificadores, los renderizadores, las dimensiones ni los formatos de exportación.
- Reutiliza el selector de temas con categorías, muestras y estado seleccionado. Si el motor lo permite, mantén el fondo independiente del tema. Conserva el acceso a la personalización en Temas.
- Agrupa formatos y ajustes en **Exportar**. Distingue las opciones de OBS de las de video e imagen. Conserva el estado y los mensajes de exportación visibles durante la operación.
- Para las entregas compatibles, muestra **Activar calendario de festividades** en OBS y un acceso contextual al calendario. Los HTML autónomos incluyen una instantánea. Hay que volver a exportar para actualizarla.
- Usa ayuda contextual para integraciones. Mantén los pasos cerca de la acción, en un panel plegable o un botón accesible. Ofrece ejemplos simulados si el motor dispone de ellos.
- Usa una sola lectura compartida de recursos. CPU representa la capacidad total de los procesadores lógicos, RAM representa memoria privada y GPU muestra el motor más ocupado cuando hay contadores disponibles.
- Valida los controles con teclado, en ventana estrecha y ancha, con presets previos y con al menos una salida representativa. Para integraciones, distingue pruebas simuladas de pruebas con el software conectado.


- En editores con panel de entrega largo, ofrece **Exportar** en el encabezado y enfoca el panel existente. Mantén **Listas** como acción secundaria y coloca su sección plegada después del editor.

- Para edición visual, separa la selección y los controles del lienzo de render. Usa la geometría y los parámetros existentes y conserva los controles numéricos. Limita los ajustes de resolución de vista previa a los editores medidos y aplícalos después de redimensionar.
