# Decisiones de diseño y técnicas

Registro de decisiones tomadas donde el pedido original no era explícito. Formato: fecha · tema · decisión · motivo.

## 2026-12-19 · Phaser 3, no 4
Se usa **Phaser 3.90** (última 3.x) aunque ya existe Phaser 4, porque el pedido especifica Phaser 3 y es la versión más documentada y estable.

## 2026-12-19 · TypeScript 5.9
Se usa TypeScript 5.x (no la 7.x nativa) por compatibilidad garantizada con Vite, Vitest y typescript-eslint.

## 2026-12-19 · Paso fijo propio, no el de Phaser
Phaser llama `update()` con el delta de `requestAnimationFrame`. La simulación corre en un acumulador propio (`src/core/FixedStepLoop.ts`) a 60 Hz exactos con tope de 5 pasos por frame (evita la "espiral de la muerte" tras cambiar de pestaña). El render usa el último estado (sin interpolar por ahora: a 424×240 con escalado entero el jitter es invisible en monitores de 60 Hz; se puede agregar interpolación si hace falta en monitores de 144 Hz).

## 2026-12-19 · Escalado entero
Phaser `Scale.NONE` + `setZoom(n)` con `n = floor(min(anchoVentana/424, altoVentana/240))`, recalculado en cada resize y al entrar/salir de pantalla completa. El canvas se centra con CSS sobre fondo negro.

## 2026-12-19 · Input propio sobre `KeyboardEvent.code`
El teclado se lee con listeners propios usando `event.code` (independiente del layout: WASD funciona igual en teclado latinoamericano/español). El gamepad se lee por sondeo de la Gamepad API una vez por paso de simulación. Ambas fuentes producen un `ActionState` por jugador con flancos (`pressed`/`released`) calculados por paso fijo, así un toque rápido nunca se pierde ni se cuenta dos veces.

## 2026-12-19 · "Zona Vereda" en la Fase 6
El pedido menciona "los enemigos de la Zona Vereda" en la Fase 6, pero la zona 1 es la **Costanera**. Se interpreta como los enemigos de la Zona Costanera.

## 2026-12-19 · Alaska, croquetas y monitores
Alaska **no agarra croquetas ni rompe monitores**: se porta bien (pedido del usuario). Pasa a través de los monitores sin interactuar. Los puntos por enemigos que elimina Alaska sí se suman al puntaje.

## 2026-12-19 · Destino de la Banda de Gatos
En el final, **la banda se da vuelta y ayuda**: La Aspiradora los traiciona en la Zona Vicoer (los aspira junto con todo) y en el jefe final el Jefe de la banda aparece para trabar una rueda de la aspiradora en la última fase. Encaja con el tono cálido.

## 2026-12-19 · Zona Casa con un solo acto
Para cumplir "7 zonas, 13 actos": zonas 1–6 con 2 actos (12) + Zona Casa con 1 acto largo que termina en el jefe final (13).

## 2026-12-19 · Base de Vite
`base: '/arenita-thegame/'` en build y en `vite preview` (nombre del repo en GitHub Pages); `/` en `npm run dev`.

## 2026-12-19 · Fuente pixel art propia sin tildes
Fuente 5×7 definida por código (`src/art/font.ts`), solo mayúsculas como en los clásicos. Las vocales acentuadas se muestran sin tilde (no entran en 7 px de alto); se conservan **Ñ**, **¡** y **¿**. Los textos se escriben en el código con ortografía correcta y `normalizeText` los adapta.

## 2026-12-19 · Overlay de debug como escena propia
`DebugScene` corre siempre encima de las demás. Cada escena de juego publica sus líneas en `services().debug.lines`; el overlay agrega FPS y zoom.

## 2026-12-19 · Tazón: comer es cosmético
Comer del tazón (checkpoint) no da croquetas, puntos ni vidas. Así no hay incentivo para quedarse quieto ni se puede abusar de un tazón. Alaska no activa tazones, coherente con que no junta croquetas.

## 2026-12-19 · Tazón y llegada a Santi en fases distintas
El tazón-checkpoint se implementa en la **Fase 5** (objetos). La llegada a Santi con el tazón en la mano va en la **Fase 7**, que es donde se hace Santi como meta. El sonido "crunch" se dispara como evento desde la Fase 5 con un sonido provisorio; el definitivo llega con el motor de audio en la Fase 10.

## 2026-12-19 · Cronómetro en la llegada a Santi
El cronómetro se detiene al tocar la meta: la animación de comer no penaliza el bonus de tiempo. La secuencia se puede acelerar con salto después del primer segundo.

## 2026-12-19 · Pelota de Alaska: triggers en la Fase 4, Tiled en la Fase 7
El evento "pelota" se implementa en la **Fase 4** con triggers colocados por código en el sandbox, porque la carga de Tiled recién existe en la Fase 7. Ahí se agrega el tipo de objeto `pelota`. El bonus de que la pelota mate enemigos queda detrás de un flag y se conecta en la Fase 6, cuando existen los enemigos.

## 2026-12-19 · Pelota de Alaska: casos borde
- Cada trigger se dispara una sola vez por acto (no se rearma al reaparecer en un tazón).
- No se dispara si Alaska está reapareciendo o si la controla el jugador 2: la distracción es una "personalidad" de la IA, no algo que se le imponga a un jugador humano.
- Si empieza un jefe o persecución durante el evento, se cancela y Alaska vuelve de inmediato.
- Al terminar, Alaska suelta la pelota, que sigue rodando y desaparece fuera de cámara.

## 2026-12-19 · Sensores por escaneo de píxeles sobre las height masks
Los tiles guardan su máscara de 16×16 (generada desde height arrays o desde la geometría). Los sensores recorren esa máscara píxel a píxel (extensión hasta 32 px y regresión hasta 32 px), lo que equivale a usar height y width arrays en las cuatro direcciones, pero sin casos especiales para tiles volteados. Es barato (unos cientos de consultas por frame).

## 2026-12-19 · Ángulo del suelo medido localmente, no por tile
En lugar de guardar un ángulo fijo por tile, cada sensor mide la superficie con dos muestras laterales a ±8 px. Si una cae en un borde o en una pared, usa la otra con el centro. Si las dos fallan (superficie casi perpendicular al sensor, por ejemplo al caer sobre una curva vertical), calcula la normal por el centroide de los píxeles sólidos de una ventana de 11×11. Ventajas: los loops y curvas salen suaves sin tablas de ángulos, y en Tiled no hace falta cargar ángulos a mano. Si en el suelo el ángulo salta más de 45° en un paso, se toma el ángulo cardinal (es un borde, no una curva).

## 2026-12-19 · Comportamiento de resbalar (estilo S3)
Con |gsp| < 2.5 y ángulo entre 35° y 325°: entre 69° y 291° se despega (cae); si no, resbala ±0.5 cuesta abajo. En ambos casos 30 frames de control lock.

## 2026-12-19 · Quieta en pendientes suaves
El slope factor no se aplica estando quieta en pendientes de menos de 30° (`slopeStandStillAngle`). Con 22.5° el ángulo medido oscila entre ~20° y ~24° por el escalonado de píxeles; un umbral alejado de las pendientes de diseño evita que se mueva sola.

## 2026-12-19 · Aterrizar rodando
Al caer de un salto, se para. Si venía rodando y se cayó de un borde (sin saltar), sigue rodando al aterrizar.

## 2026-12-19 · Tope de velocidad y subpíxeles
Ground speed y xsp tienen tope de 16 px/frame (igual que el de caída) para que los sensores nunca salteen una pared. Al apoyarse en una superficie se descarta el subpíxel en el eje del suelo: el render no titila entre dos píxeles.

## 2026-12-19 · Cámara
Ventana horizontal de 16 px a la izquierda del centro (como el clásico), look-ahead de hasta 64 px a partir de 6 px/frame, punto focal vertical en y = 112. Mirar arriba/abajo empieza a los 60 frames (el clásico usa 120, se siente lento). Lag de 16 frames al soltar el spin dash.

## 2026-12-19 · Nivel de pruebas generado por geometría
El sandbox se construye rasterizando formas (perfil de suelo, rectángulos, anillo del loop) con `LevelBuilder`, que corta el resultado en tiles deduplicados. Los niveles reales vendrán de Tiled (Fase 7) y producen el mismo `TileCollisionMap`.
