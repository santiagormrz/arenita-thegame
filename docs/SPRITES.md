# Sprites

Todo el arte del juego se genera por código; cualquier hoja se puede reemplazar por un PNG dibujado a mano sin tocar la lógica.

## Cómo está hecho
- `src/art/pixel/Raster.ts`: raster de paleta indexada con primitivas (elipse, segmento grueso, polígono, Bézier) y `compose`, que pinta partes con contorno propio y un contorno de silueta.
- `src/art/sprites/cat.ts`: el "títere" de gata (paleta, manchas calicó, cabeza, cuerpo, patas, cola, bolita) parametrizado por una pose. Sigue la hoja de referencia del personaje.
- `src/art/sprites/arenita.ts`: las poses de Arenita (54 cuadros) y la tabla de animaciones.
- `src/art/sprites/dog.ts` y `alaska.ts`: el títere de perra de pelo largo y las poses de Alaska (58 cuadros, 56×44 px, origen en (28, 29)).
- `src/art/sprites/props.ts`: objetos chicos (pelota, bolsa-paracaídas, signo "!"), 24×24 px con origen en el centro.
- `src/art/sprites/objects.ts`: objetos del nivel (croquetas, monitores, resortes, acelerador, pinches, plataforma, tazón y efectos), 32×32 px con origen abajo al centro (16, 32): los objetos de piso se ubican en (x, piso).
- `src/art/sprites/enemies.ts`: enemigos de la Zona Costanera (mini aspiradora, mosquito, pescado robot, paloma), bichitos liberados (mariposa, pajarito) y nubecita; 32×32 px con origen en el centro (16, 16), dibujados mirando a la izquierda. Las animaciones se llaman como el `pose` de cada enemigo.
- `src/art/pixel/shapes.ts`: ruido de valor y elipses rotadas con borde peludo, compartidos.
- `src/art/spritesheet.ts`: `SheetSpec`, `packSheet` (grilla de 8 columnas → RGBA), `validateSheet` y `frameAt` (cuadro de una animación fija a los N pasos, para objetos y enemigos).
- `src/art/registerSheet.ts`: sube la hoja a Phaser con un cuadro con nombre por pose.

Cuadros de Arenita: 48×40 px, el centro físico está en el píxel (24, 22) de cada cuadro y está dibujada mirando a la derecha.

## Ver las animaciones
En el juego, **F3** abre el visor con todas las animaciones en bucle (←/→ espeja, ↑/↓ cambia de hoja: Arenita, Alaska, pelota y bolsa, objetos del nivel, enemigos y bichitos).

## Reemplazar una hoja por un PNG
1. Exportá la plantilla:
   ```bash
   npm run sprites:export -- --scale 6
   ```
   Escribe en `sprites-export/` (una tanda por hoja: `arenita`, `alaska`, `props`, `objects`, `enemies`):
   - `arenita.png`: la hoja en tamaño real (la plantilla);
   - `arenita.json`: posición y nombre de cada cuadro, origen y animaciones;
   - `arenita@6x.png`: una vista ampliada para revisar.
2. Editá `arenita.png` respetando la grilla, las medidas y el origen de cada cuadro. Usá fondo transparente.
3. Copialo a `public/sprites/arenita.png`.
4. Registralo en `public/sprites/overrides.json`:
   ```json
   { "arenita": "arenita.png", "alaska": "alaska.png" }
   ```
5. Recargá el juego. Si el PNG no mide lo mismo que la hoja generada, se avisa en la consola del navegador y se sigue usando el arte generado.

Los nombres de cuadro y las animaciones (velocidades, loops) siguen saliendo de `arenita.ts`; el PNG solo cambia los píxeles.

## Densidad 2× (personajes)

Desde la Fase 7 el canvas tiene el doble de píxeles que el mundo. Arenita, Alaska, Santi y el snorkel se dibujan con `ScaledRaster` (`src/art/pixel/ScaledRaster.ts`): las poses se escriben en píxeles del mundo, pero cada uno se rasteriza en 2×2 píxeles reales, así las formas salen más suaves y el contorno queda de 1 píxel real. La hoja declara `density: 2` (cuadros y origen en píxeles reales) y se muestra a escala 0,5. Para reemplazar una hoja de personaje por PNG, dibujala al doble de tamaño.

Cada cuadro de Arenita y Alaska guarda dónde está la cabeza (`head`); `CharacterSprite` usa ese dato para ponerles las antiparras y el snorkel bajo el agua.
