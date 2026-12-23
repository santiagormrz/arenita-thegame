# Sprites

Todo el arte del juego se genera por código; cualquier hoja se puede reemplazar por un PNG dibujado a mano sin tocar la lógica.

## Cómo está hecho
- `src/art/pixel/Raster.ts`: raster de paleta indexada con primitivas (elipse, segmento grueso, polígono, Bézier) y `compose`, que pinta partes con contorno propio y un contorno de silueta.
- `src/art/sprites/arenita.ts`, `alaska.ts` y `santi.ts`: los personajes. Sus cuadros salen de la hoja de referencia (ver "Personajes desde la referencia"); estos módulos los ubican sobre el cuerpo físico y arman las animaciones.
- `src/art/sprites/props.ts`: objetos chicos (pelota, bolsa-paracaídas, signo "!"), 24×24 px con origen en el centro.
- `src/art/sprites/objects.ts`: objetos del nivel (croquetas, monitores, resortes, acelerador, pinches, plataforma, tazón y efectos), 32×32 px con origen abajo al centro (16, 32): los objetos de piso se ubican en (x, piso).
- `src/art/pixel/shading.ts`: sombreado suave común (rampas de tonos, luz de arriba a la izquierda), usado por enemigos y decoración.
- `src/art/sprites/enemies.ts`: enemigos de la Zona Costanera (mini aspiradora, mosquito, pescado robot, paloma), bichitos liberados (mariposa, pajarito) y nubecita; 40×40 px con origen en el centro (20, 20), dibujados mirando a la izquierda. Las animaciones se llaman como el `pose` de cada enemigo.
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

## Personajes desde la referencia

Arenita, Alaska y Santi **no se dibujan por código**: salen de la hoja de referencia `docs/referencias/personajes.webp`.

1. `python3 scripts/reference/extract_characters.py` (requiere Pillow, numpy y scipy) encuentra la grilla de píxeles original de la imagen (~3,48 px de imagen por píxel), vuelve a la resolución nativa, separa cada cuadro, limpia el halo del fondo, reduce los colores a una paleta por personaje y escribe `src/art/sprites/data/referenceFrames.ts`. No editar ese archivo a mano.
2. `src/art/sprites/reference.ts` (`ReferenceSprites`) ubica cada recorte en el cuadro del juego: apoyado en el piso físico o centrado en el cuerpo si está en el aire, alineado por la cabeza para que no tiemble al correr. También genera los cuadros que la referencia no trae: la bolita (un disco de pelaje que gira) y la caída patas para arriba.
3. Un píxel de la referencia es un píxel del mundo (`density` 1), salvo Arenita, que se achica al 75 % al armar la hoja (`ARENITA_SCALE`, `src/art/sprites/downscale.ts`). Para cambiar un cuadro, editá la imagen de referencia y volvé a correr el script.

El snorkel sigue dibujándose por código a 2× (`ScaledRaster`, `density: 2`) para que el tubo y la correa queden finos.
