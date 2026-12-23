# Niveles en Tiled

Los niveles son mapas de [Tiled](https://www.mapeditor.org/) en formato JSON (`.tmj`) dentro de `public/levels/`. El juego los carga en el arranque (`src/levels/catalog.ts`) y los traduce con `loadTiledLevel` (`src/levels/tiled/`). Los nombres que entiende el cargador están en `src/levels/tiled/format.ts`.

Los actos de la Costanera se **generan por código**: `npm run levels:build` (fuente en `scripts/levels/`). Se pueden abrir y retocar en Tiled, pero regenerarlos pisa los cambios: si editás uno a mano, pasá el cambio también al script.

## Requisitos del mapa

- Orientación ortogonal, **tiles de 16×16**, mapa **no infinito**, capas en **CSV** y tilesets **embebidos**.
- Propiedades del mapa (opcionales): `nombre` (texto del título), `zona` (arte: `costanera`), `acto` (número).
- Los límites del nivel son el tamaño del mapa; caerse 64 px por debajo mata.

## Colisión

- Tileset **`colision`**: cada tile tiene la propiedad `mask` con su máscara de altura: 64 caracteres hex = 16 filas de 4 dígitos; cada fila es un número de 16 bits con el bit más alto = píxel de la izquierda. Los tiles se pueden espejar y rotar (Tiled guarda los bits de espejado y el cargador los aplica a la máscara).
- Capas de tiles:
  - `colision`: sólido en los dos planos (A y B).
  - `colision-a` / `colision-b`: sólido solo en el plano A o B (loops: la mitad que se cruza por adentro va en B).
  - `atravesable`: plataformas que solo frenan desde arriba.
- Si varias capas ponen tiles en la misma celda, las máscaras se suman.

## Decoración

- Capas de tiles `fondo` (detrás de los personajes) y `frente` (delante), con el primer tileset que no sea `colision` (en la Costanera, `costanera`, 16 columnas). No chocan.
  `fondo` y `frente` también pueden ser **capas de objetos** con objetos-tile ("Insertar tile" en Tiled): van en posición libre, fuera de la grilla. Así las genera `levels:build`, apoyadas en el piso real (en una pendiente, en el punto más bajo bajo la base de la figura; las del fondo se hunden 2 px detrás del cordón).
- El suelo no necesita arte: se dibuja solo a partir de la colisión con los colores de la zona.

## Objetos (capa de objetos, campo *Class*/*Type*)

Los objetos "de piso" se ubican con un punto **en el piso** (o un rectángulo cuyo borde de abajo es el piso).

| Tipo | Forma | Propiedades |
|---|---|---|
| `inicio` | punto en el piso | — (obligatorio) |
| `meta` | punto en el piso | — Santi espera ahí |
| `croqueta` | punto (centro) | — |
| `monitor` | punto en el piso | `premio`: `croquetas` \| `collar` \| `pantuflas` \| `invencible` \| `vida` |
| `resorte` | punto en el piso | `dir`: `arriba` \| `izquierda` \| `derecha`; `fuerza`: `amarillo` \| `rojo` |
| `acelerador` | punto en el piso | `dir`: `izquierda` \| `derecha` |
| `rampa` | rectángulo | `dir`: hacia dónde lanza |
| `plataforma` | rectángulo | `eje`: `x` \| `y`; `amplitud` (px); `periodo` (frames) |
| `pinches` | rectángulo | — |
| `tazon` | punto en el piso | — checkpoint de Arenita |
| `camalote` | rectángulo | `y` = superficie del agua; flota y se hunde un poco al pisarlo |
| `burbujas` | punto en el piso | — decorativo |
| `puente` | rectángulo | `y` = piso; tablones de 16 px que ceden al pisarlos |
| `tubo` | rectángulo | `dir`: `izquierda` \| `derecha`; adentro se rueda sí o sí a toda velocidad |
| `autos` | rectángulo | borde de abajo = piso del carril; `dir`: hacia dónde van; `desfase` (frames) |
| `filtracion` | rectángulo | borde de arriba = grieta del techo, de abajo = piso; `desfase` (frames) |
| `baldosa` | rectángulo | borde de abajo = piso; una baldosa floja cada 16 px de ancho (salpica y frena al pisarla) |
| `semaforo` | rectángulo = la senda peatonal | borde de abajo = piso; `dir`: de dónde vienen los autos (`izquierda` \| `derecha`); `desfase` (frames) |
| `toldo` | rectángulo | borde de arriba = la tela (se rebota al pisarlo); ancho por defecto 48 |
| `carrito` | rectángulo = recorrido | borde de abajo = piso por el que anda; va y viene de punta a punta |
| `cable` | rectángulo | el borde de arriba es la punta alta (del lado contrario a `dir`) y el de abajo la baja; `dir`: hacia dónde baja (`derecha` por defecto). Se agarra la manija saltando |
| `carrera` | punto en el piso | dónde arranca El Jefe de la banda; corre hasta Santi (necesita `meta`) |
| `hamaca` | punto en el piso | hamaca de la plaza (el asiento queda a 14 px del piso). Se sube saltando contra el asiento y sale despedida al saltar |
| `subibaja` | punto en el piso (el eje) | `abajo`: qué punta toca el piso (`izquierda` por defecto). Cayendo sobre la punta alta tira bien alto |
| `arenero` | rectángulo; su borde de abajo es el piso | adentro se camina despacio |
| `manguera` | rectángulo; abajo la punta, el alto es el del chorro | `desfase` (frames). Gotea (aviso) y larga un chorro que tira para arriba |
| `pantufla` | punto en el piso (quieta, centrada) o rectángulo con el borde de abajo en el piso (camina a lo ancho) | `dir` (`derecha` por defecto), `desfase` (frames). Pantufla gigante: se pisa arriba |
| `perro` | rectángulo; su borde de abajo es el piso | perro tras la reja (la reja se dibuja sola): la sigue y la empuja si pasa despacio; no se le pega |
| `pelota` | punto o rectángulo | — trigger del evento de Alaska (se usa la x del centro) |
| `consejo` | rectángulo | `texto` (clave de `TIP_TEXTS` en `src/game/tips.ts`, o el texto mismo) — cartel del tutorial: al llegar Arenita al borde izquierdo, el juego se detiene hasta que se lo cierra |
| `enemigo` | punto (centro) | `tipo`: `aspiradora` \| `mosquito` \| `pescado` \| `paloma` \| `rata` \| `chicharra` \| `cucaracha` \| `bolsa` \| `flaco` \| `gordo` \| `tirador` \| `aspersor` |
| `agua` | rectángulo | `y` = superficie |
| `cambio-capa` | rectángulo | `izquierda`, `derecha`: `A` \| `B` (plano al cruzarlo hacia cada lado) |
| `jefe` | rectángulo = la arena (un ancho de pantalla, 424 px); su borde de arriba es el piso | `tipo`: `lancha` (`superficie`: y del agua del canal, por defecto piso + 16) \| `cortadora` (el rectángulo va del llano de arriba al de abajo) \| `camion` \| `colectivo` \| `tanque` (el tanque de agua va solo en el medio de la arena) \| `plaza` (la súper aspiradora; la banda espera en la plaza) \| `final` (La Aspiradora gigante, en el living) |

Los errores leves (un tipo desconocido, una propiedad inválida) se avisan por consola y el objeto se ignora; un mapa sin `inicio` o con tiles que no son de 16 px no carga.
