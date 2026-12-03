# Revisión de Choky Studio v4.9 (3 de diciembre de 2026)

Pasan las 40 pruebas de `npm test`: las de antes más `v49`. `fuzz` cubre ahora también la pestaña Efectos.

**Capturas** en `test-out/qa49/`:
- `efectos_15.png`, `transiciones_24.png` y `pack_vista.png`;
- `texto3d_4k.png`;
- `3d_elementos_parallax.png`;
- `vista_previa_sobre_imagen.png`;
- `PRUEBA_importar_primero.prfpset`.

**Leyenda:**
- ✅ = bien.
- 🔧 = arreglado en esta revisión.
- ⚠️ = pendiente.

| Qué | Resultado |
|---|---|
| Presets de Premiere | ✅ El comprobador acepta el archivo de fábrica de Adobe (54 presets). Los nuestros tienen la misma estructura parámetro a parámetro: efectos 16 presets / 276 fotogramas clave; capa de ajuste 5 / 53; prueba 1 / 3 |
| Curvas suaves | ✅ El zoom de golpe va al 88 % de su recorrido a un tercio del tiempo (no es lineal) |
| 15 efectos con transparencia | ✅ Todos dibujan, con zonas transparentes y semitransparentes |
| Bordes de los efectos | ✅ Los que no son de pantalla entera (impacto, flechas, emojis) no tocan el borde |
| Exportar efectos | ✅ MOV qtrle con alfa 1080p a 60 fps (84 fotogramas en 1,4 s) · ProRes 4444 con alfa (yuva444p12le) · WebM VP9 con alfa |
| 24 transiciones | ✅ En el corte tapan el 100 % de la pantalla, al principio y al final no tapan nada y la máscara termina en blanco |
| Pack real (720p 30 fps) | ✅ 23 clips con alfa + 23 máscaras + LEEME + hoja. Sin un PNG en Stingers sale «Mi PNG» fuera, por eso son 23 |
| Vista previa sobre una imagen | ✅ Se ve sobre la imagen de ejemplo y las demás pestañas no cambian |
| Texto 3D / Logo 3D a 4K | ✅ 5 materiales y 4 cámaras, en 4 instantes cada uno: siempre se ve entero y nunca toca el borde, con antialias. El agujero del logo queda transparente |
| `.html` de OBS del Texto 3D | ✅ Lleva three.js y funciona sin internet |
| 3D en los elementos | ✅ Cartel con grosor y con perspectiva, Giro 3D de entrada, Alerta y Suscripción girando y Créditos en perspectiva cambian de verdad, con WebGL |
| Parallax | ✅ La pantalla siempre llena con las 3 cámaras al 250 %, bucle exacto |
| Nada se ha perdido | ✅ `INVENTARIO_v4.9.md` |
| Español latinoamericano | ✅ En los textos nuevos |

## Arreglado en esta revisión
1. 🔧 **Fondo con parallax:** el brillo de las partículas no cerraba exacto el bucle. Ahora va con la fase del bucle.
2. 🔧 **Pestaña Efectos:** se abría en el destello, que casi siempre es transparente y parecía vacía. Ahora se abre en el Texto 3D.

## Queda pendiente
- ⚠️ **No pude importar los presets en Premiere** (aquí no se puede abrir Premiere).
  - La estructura es idéntica a la de los presets de fábrica, pero:
    - el destello (fotogramas clave en el «Offset» de Convolución, un parámetro entero) no tiene un ejemplo animado de Adobe;
    - Transformar, Desenfoque gaussiano y Lumetri no se usan, porque no hay ejemplos de fábrica.
  - **Haz primero la importación de prueba** (`PRUEBA_importar_primero.prfpset`) y luego la de los otros dos.
- ⚠️ **Capa de ajuste:** solo flash y desenfoques. El zoom o la sacudida para varios clips se hacen anidando (explicado en la guía).
- ⚠️ **3D en OBS:** necesita la aceleración por hardware del navegador de OBS (viene activada por defecto).
- ⚠️ **3D en un PC sin WebGL:** el 3D de los elementos se ve plano y el Texto 3D sale plano con un aviso; nunca falla.
