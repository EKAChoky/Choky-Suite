# Relevo · Choky Studio

- #85 P0, In Progress. Rama fix/native-3d-memory desde la beta 295fb0ad930c y su relevo. Las demás tareas están en pausa.
- Render 3D reutiliza sombra y plano. Se liberan recursos de vista previa al salir de Efectos. El presupuesto de caché incluye reservas RGBA de trabajo. Indicador bajo el volumen intacto.
- Ensayo nativo aislado previo en curso. Se observaron 244 texturas y 255 geometrías WebGL a los 11 segundos. El responsable priorizó Logo 3D con PNG transparente. Caché adaptativa solo para logos, con tope 720p y presupuesto original. Pendiente medir PNG simple, PNG complejo cromado de cuatro segundos y Texto 3D breve.
