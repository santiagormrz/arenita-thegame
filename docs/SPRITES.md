# Sprites

Todo el arte del juego se genera por código; cualquier hoja se puede reemplazar por un PNG dibujado a mano sin tocar la lógica.

## Cómo está hecho
- `src/art/pixel/Raster.ts`: raster de paleta indexada con primitivas (elipse, segmento grueso, polígono, Bézier) y `compose`, que pinta partes con contorno propio y un contorno de silueta.
- `src/art/sprites/cat.ts`: el "títere" de gata (paleta, manchas calicó, cabeza, cuerpo, patas, cola, bolita) parametrizado por una pose. Sigue la hoja de referencia del personaje.
- `src/art/sprites/arenita.ts`: las poses de Arenita (54 cuadros) y la tabla de animaciones.
- `src/art/spritesheet.ts`: `SheetSpec`, `packSheet` (grilla de 8 columnas → RGBA) y `validateSheet`.
- `src/art/registerSheet.ts`: sube la hoja a Phaser con un cuadro con nombre por pose.

Cuadros de Arenita: 48×40 px, el centro físico está en el píxel (24, 22) de cada cuadro y está dibujada mirando a la derecha.

## Ver las animaciones
En el juego, **F3** abre el visor con todas las animaciones en bucle (←/→ espeja).

## Reemplazar una hoja por un PNG
1. Exportá la plantilla:
   ```bash
   npm run sprites:export -- --scale 6
   ```
   Escribe en `sprites-export/`:
   - `arenita.png`: la hoja en tamaño real (la plantilla);
   - `arenita.json`: posición y nombre de cada cuadro, origen y animaciones;
   - `arenita@6x.png`: una vista ampliada para revisar.
2. Editá `arenita.png` respetando la grilla, las medidas y el origen de cada cuadro. Usá fondo transparente.
3. Copialo a `public/sprites/arenita.png`.
4. Registralo en `public/sprites/overrides.json`:
   ```json
   { "arenita": "arenita.png" }
   ```
5. Recargá el juego. Si el PNG no mide lo mismo que la hoja generada, se avisa en la consola del navegador y se sigue usando el arte generado.

Los nombres de cuadro y las animaciones (velocidades, loops) siguen saliendo de `arenita.ts`; el PNG solo cambia los píxeles.
