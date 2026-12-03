# Notas de la v4.7: decisiones tomadas

## 0. La mascota real (la perrita)

- **Origen.** Las imágenes están en `D:\ChokyStream\01_Mascota\generadas`. Los originales se **copian** en `assets/mascota/originales/` y nunca se tocan. Lo hace `tools/mascota-prep.mjs`, que solo lee la carpeta de origen.
- **El cuerpo traía la pata.** `perrita_cuerpo.png` todavía tenía la pata vieja (es igual píxel a píxel que `perrita choky.png`).
  - Si se girara la capa `perrita_pata.png` encima, se verían dos patas.
  - Por eso la pata se borra del cuerpo usando la silueta de `perrita_pata.png`, con un borde de 3 px para que no quede halo. El cuello queda limpio (revisado a ojo).
- **Recorte.** Las tres capas (cuerpo, pata y foto original) se recortan al mismo rectángulo, que es la unión de lo opaco de las tres: 694 × 885 px. Así siguen alineadas.
- **Articulación de la pata.** Es el centro de lo opaco en las 12 filas de abajo de la pata, donde el brazo sale por el borde: (228, 888) en la imagen recortada.
- **Mascota por defecto: «Mi perrita (animada)».**
  - Es el cuerpo con la pata, que va recompuesta, así que se ve la pata entera y no cortada en x = 265 como en `perrita choky.png`.
  - Respira: se estira un 1,2 % hacia arriba, apoyada abajo.
  - Saluda cada 3,6 s: sube un poco la pata, la mueve de lado a lado durante 1,5 s y da un saltito.
  - Aparece en todas partes: Saludo, Alertas, Intros, pantallas, Pantalla final, Créditos, QR, Stingers, Escenas y Mi perfil.
- **Selector en Ajustes → Mi perfil:**
  - «Mi perrita (animada)»;
  - «Mi perrita (foto original, quieta)», hecha a partir de `00_master_transparente.png` como copia de reserva;
  - «Mascota dibujada», la de siempre, que no se borra;
  - «Mi imagen subida», si subiste una.
- **Subir otra mascota.** Los márgenes transparentes se recortan solos, y el tope sube de 768 a 1600 px para que se vea nítida en 4K.
- **Resolución.** La perrita mide 885 px de alto. En una alerta a 4K se dibuja a ~700 px como mucho, así que nunca se agranda.
- **En los `.html` de OBS.** Van el cuerpo y la pata por separado (`mascotParts`) y el `.html` los vuelve a juntar al abrirse (`mascotLoad`). Ocupan ~1 MB más que la mascota dibujada.
- **Saludo.**
  - El icono por defecto pasa de «Mano que saluda» a «Mi mascota». La mano sigue como opción, y los presets guardados no cambian.
  - Dentro del círculo, la perrita sale un poco más cerca para que se le vea la cara y la pata.
- **QR.**
  - Con una foto en el centro, jsQR, el lector de las pruebas, no lee el PNG a 1500 px o más; a 1024 px sí.
  - La cámara de un celular ve el QR a menos resolución, así que la prueba lo lee también reducido a 1024 px.
  - La mascota del centro va «entera» (contain) en vez de recortada (cover).

## Edición para compartir (`npm run share`)

- **Mismo programa, sin lo personal.**
  - Es el mismo programa compilado con `--share`. No lleva la perrita, así que sale «Mascota dibujada».
  - El nombre, los @ y los enlaces de ejemplo pasan a «TuCanal», @tucanal y linktr.ee/tucanal. Las rutas `D:\ChokyStream` pasan a `D:\MiStream`.
  - Los cambios están en `tools/share-subs.mjs`. Si queda algo personal, el build se para: `SHARE_FORBIDDEN`.
- **No pisa los datos de tu versión.** Lleva otra identidad (`applicationId` com.chokystudio.compartir, puerto 52734). Si un amigo la abre en tu PC, no lee ni pisa tus datos.
- **El `.zip`** (`D:\ChokyStream\Compartir\ChokyStudio-v4.7.zip`) lleva:
  - `BotonesSuscripcion.exe` (se mantiene el nombre del exe);
  - `ffmpeg/` con su licencia LGPL;
  - las licencias de las fuentes (las fuentes van dentro del exe);
  - las acciones `.cs`;
  - las 3 guías;
  - `LEEME.txt`.
- **Al terminar, `tools/package-share.mjs`:**
  - lo descomprime en una carpeta temporal;
  - busca datos personales en todos los archivos, también dentro del `.exe`;
  - abre el programa 8 s y lo cierra;
  - imprime cuánto pesa.

## Revisión

- **Build.** Ahora comprueba que cada `<script>` compila. En esta misma versión, un comentario `//` a mitad de línea rompió la app entera y el build no avisó.
- **Inventario.** `tools/inventario.mjs` genera `INVENTARIO_v4.7.md` a partir del código y lo compara con las 24 etiquetas de git (v3.0 → v4.6.1).
  - Solo aparecen 4 «pérdidas», y son cambios hechos a propósito en la v4.3.2 que se convierten solos: Créditos (Leyenda y Más activo pasaron a ser filas de sección) y `colorMode:'tema'`.
- **Acciones de Streamer.bot.** `tools/cs.test.mjs` compila cada `.cs` con el csc de .NET Framework (CPH de mentira) y revisa los permisos.
  - `choky_alerta_propia.cs` usaba una función local de C# 7: ahora es un método normal.
- **Directo de 6 horas.** Se simula en `tools/v47.test.mjs` con el reloj del `.html` ×120 y el Streamer.bot falso: un mensaje cada 6 s, un evento cada minuto y, en Saludo, un saludo cada 24 s.
  - Se mide la memoria tras recolectar basura, los nodos y la CPU a las 0,5, 2, 4 y 6 h.
