# Notas de la v4.6 (2 de diciembre de 2026)

## Copia de la versión anterior
- La v4.5.2 está en `versions/v4.5.2/`: el proyecto tal cual en la etiqueta git `v4.5.2` + `build/` con su .exe y su .html.
- Subí el número a 4.6 **antes** de compilar: `releases/v4.5.2` no se tocó.

## Cómo funciona el túnel (`src/engine/tunnel.js`)
- **Zoom infinito de verdad.** El anillo en la posición p mide s0·g^p (g = cuánto crece de un anillo al siguiente, sale del número de anillos y de la distancia del centro a la esquina más lejana). Avanzar un anillo entero da la misma imagen.
- **Bucle perfecto.** Para que el fotograma L sea idéntico al 0:
  - en L segundos se avanza un número entero de anillos, múltiplo del número de colores (si no, los colores no casarían). La velocidad se redondea a eso y el panel dice la real («Bucle perfecto de 8 s: avanza 4 anillos…»);
  - el giro de L segundos es un múltiplo de la simetría de la forma (estrella 72°, hexágono 60°, cuadrado 90°, rombo 180°, triángulo 120°). El corazón y tu PNG solo pueden dar vueltas enteras: si con tu velocidad no llega, **se balancean** en vez de girar;
  - el pulso cabe un número entero de veces en L (se ajustan los BPM un poco; el panel lo dice). El golpe sube en el 8 % del pulso y baja suave: no hay saltos;
  - la espiral depende de la posición del anillo, no del anillo, así que no rompe el bucle;
  - el grano cambia 24 veces por segundo y también se repite cada L.
- **Formas:** se mide una vez el radio mínimo (rho) y máximo (rout) de cada forma con rayos desde el centro. Con rho se sabe cuándo un anillo ya tapa la pantalla; con rout, cuándo es tan pequeño que no se ve. Tu PNG usa el centro de su círculo inscrito (el mismo cálculo que los Stingers) y siluetas teñidas en caché.
- **Nacen en el centro:** los anillos nuevos salen del color del fondo y se funden en su primer paso. «Profundidad» oscurece los del centro.
- **Colores:** los campos vacíos = del tema. Se toman su muestrario, el contorno, el destello y el degradado, y se ordenan para que cada color contraste con el anterior. Sin tema, los de tu marca + blanco. El fondo y los huecos = el color más oscuro del tema.

## Dónde está
- **Intros y escenas:** tipos «Fondo túnel» (`tunel`) y «Relleno para vertical» (`tunelv`). El largo del bucle es «Largo del bucle» del panel «Fondo túnel» (2–30 s).
  - «Exportar» = MOV/ProRes/WebM (el túnel es opaco, pero así puedes elegir esos formatos). El botón extra «Exportar MP4 (bucle del túnel)» da el MP4.
  - El Relleno para vertical cambia solo el formato del lienzo (16:9 con hueco 9:16, o 9:16 con hueco 16:9). El hueco siempre va en el centro.
- **Fondo de la exportación en todas las pestañas:** Exportar → Fondo → «Túnel animado». `elDraw` dibuja el elemento transparente y pone el túnel detrás (en su propio lienzo, con `destination-over`). Sale en MP4 (`_tunel.mp4`) y también en el .html de OBS. No está en Stingers (un stinger opaco no tendría sentido): allí es un **relleno** de la forma.
- **Intros / pantallas en bucle / Pantallas finales:** su Fondo tiene «Túnel animado». En las pantallas en bucle el túnel usa el largo del bucle del video.
- **Escenas:** tipo de fondo «Túnel animado» con los mismos ajustes. Usa el loop de la escena. Arrastrar en el lienzo fuera de las capas mueve el centro (se puede deshacer).
- **Panel «Fondo túnel»:** solo aparece cuando el túnel se está usando.

## Pruebas (`tools/v46.test.mjs`, todo OK)
- Fotograma L idéntico al 0 bit a bit en 72 combinaciones (8 formas, pulso, giro, espiral, contorno, grano, centro fuera de la pantalla, bucles de 5 y 8 s). El salto del último al primero es como un paso normal.
- Hoja de contacto 3 formas × 2 temas: `test-out/v46/tunel_3formas_2temas.png`. 4K: bordes de 1 px, unos 5 ms por fotograma.
- Relleno vertical: hueco 100 % transparente y túnel 100 % opaco, en 16:9 y en 9:16.
- Todas las pestañas con fondo túnel, Escenas, Stingers, colores del tema y a mano, arrastrar (también fuera de la pantalla).
- Videos reales a 60 fps (2 s = 120 fotogramas): MOV, MP4, WebM y ProRes. Entre el último y el primer fotograma cambia lo mismo que entre dos seguidos. WebM del relleno vertical: hueco transparente de verdad.
- OBS (.html con «Siempre visible»): se mueve en bucle.

## Límites
- La velocidad, el giro y los BPM se redondean un poco para que el bucle sea perfecto (el panel dice los valores reales).
- Con tu PNG no hay bandas «solo contorno» ni degradado por banda (se pintan siluetas teñidas).
- El MOV QuickTime Animation de un túnel a pantalla completa pesa mucho (2 s a 720p ≈ 370 MB). Para OBS usa WebM; para Premiere, ProRes o MP4.
