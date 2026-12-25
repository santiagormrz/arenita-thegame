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

## 2026-12-19 · Arenita es cuadrúpeda: hitbox de pie más baja
Arenita anda en cuatro patas, así que la hitbox de pie mide 29 px de alto (`standHeightRadius` 14, igual que la bolita) y no 39 como un personaje bípedo. Al hacerse bolita no cambia la altura del centro. El ancho sigue en 9.

## 2026-12-19 · Sprites "títere" por código, fieles a la referencia
Cada pose se arma con primitivas (elipses, segmentos gruesos, polígonos, Bézier) sobre un raster de paleta indexada, por partes con contorno propio más un contorno de silueta. El aspecto sigue la hoja de referencia de Arenita que dio el usuario: proporciones de gata real, pelaje calicó moteado (ruido de valor determinista en coordenadas locales del cuerpo, así cada mancha acompaña al cuerpo en todas las poses), babero y medias blancas, cola anillada. El usuario pidió pixel art, no ilustración: las referencias son guía, no se usan como sprites. Cuadros de 48×40 con origen en (24, 22), que coincide con el centro físico; las patas de pie apoyan justo sobre el piso físico (hay un test).

## 2026-12-20 · Rotación suave del sprite
El sprite rota siguiendo el ángulo de la superficie, con un suavizado (`ANIM.rotationSmoothing`) que absorbe el ruido del ángulo medido en rampas escalonadas; a menos de 3° del piso queda derecho. En el aire sigue el ángulo visual de la física, que vuelve a 0 de a poco: al salir despedida de una pared o de un loop no se endereza de golpe. Antes se cuantizaba a 45° (estilo clásico), pero el usuario prefirió que siga la forma. La bolita no rota con la superficie (gira por su cuenta).

## 2026-12-20 · Salto de gata, no bolita
Al saltar Arenita no se hace bolita: impulso (manos recogidas), punto alto (estirada) y caída (manos adelante), según la velocidad vertical. En la física el salto sigue siendo el mismo estado (y en la Fase 6 seguirá dañando enemigos como el salto clásico). Rodar y el spin dash siguen siendo hecha bolita; caer de un borde rodando también.

## 2026-12-19 · Animaciones según la física
Orden de prioridad: spin dash; en el aire salto (impulso, punto alto, caída) o bolita si venía rodando; en el suelo bolita (rodando), derrape, empujar, borde, agachada, mirar arriba, quieta; si no, por |gsp|: caminar (< 4), trotar (< 9), carrera máxima. En el aire sin haber saltado (cayendo de un borde) sigue la animación de carrera. Al balancearse mira hacia el borde (`edgeSide`). Aburrimiento: a los 4 s se echa, a los 7 s bosteza, a los 10 s se duerme. Herida, muerte y festejo los fija el juego (`override`), se usan desde la Fase 5.

## 2026-12-19 · Reemplazo por PNG
`public/sprites/overrides.json` mapea clave de hoja → PNG (`{ "arenita": "arenita.png" }`). Si el PNG mide lo mismo que la hoja generada, se usa en su lugar, con los mismos nombres de cuadro y animaciones; si no, se avisa por consola y se usa el generado. La plantilla se obtiene con `npm run sprites:export`.

## 2026-12-19 · Comer en el tazón queda para la Fase 5
La animación de comer del tazón (checkpoint) se dibuja junto con el objeto en la Fase 5.

## 2026-12-19 · Scripts de Node
Los scripts de `scripts/` (exportar sprites) tienen su propio `tsconfig` con tipos de Node; el código del juego no los ve.

## 2026-12-20 · Alaska usa la misma física y animador que Arenita
Alaska es otro `PlayerBody` con la misma hitbox y `stepPlayer`, y el mismo `PlayerAnimator` con su propia hoja (`alaska`, con todas las animaciones de Arenita más ladrido, sorpresa y paracaídas). Así hereda loops, rampas y capas sin código aparte. Sus estados propios (bolsa, sorpresa, ladrido) entran como `override` del animador (`companionOverride`).

## 2026-12-20 · Reglas de seguimiento de Alaska
- Repite las entradas de Arenita con 16 frames de retraso; si la posición retrasada queda a más de 26 px en x, camina hacia ella (con 16 px se encimaba con Arenita y casi no se la veía).
- Salta si está empujando una pared lejos de Arenita, o si Arenita está más de 32 px arriba (con cooldown).
- Alcance: a más de 96 px, en piso plano y yendo hacia Arenita, acelera hasta 9 px/frame.
- Reaparece con la bolsa si cae debajo del nivel, si pasa 2 s fuera de cámara, o si en modo IA lleva 3 s sin moverse estando a más de 64 px de Arenita ("trabada").
- La bolsa baja desde arriba de la cámara, detrás de Arenita, y la suelta a 40 px por encima de ella **solo con Arenita en el piso**: si Arenita está en el aire (o volando en el modo debug) Alaska espera colgada, así no vuelve a caer en el mismo pozo.
- Si el jugador 2 la manejaba antes de reaparecer, al soltarse vuelve a ser suya.

## 2026-12-20 · Evento pelota: detalles
- Los triggers se consumen al cruzarlos aunque estén bloqueados (jefe, persecución, Alaska no disponible, máximo o separación): no quedan "pendientes" para dispararse en un momento raro.
- Alaska revolea la pelota hacia Arenita (no hacia adelante): si no, la pelota y Alaska se iban de cámara y el evento terminaba casi siempre con la bolsa.
- La toma del jugador 2 durante el evento lo termina (la pelota queda suelta).
- En el sandbox hay triggers en x = 450 y x = 3700.

## 2026-12-20 · Paleta de Alaska
Pelaje negro con reflejos gris azulado (ruido de baja frecuencia): un negro plano no se lee sobre fondos oscuros ni muestra el pelo largo. Formas utilitarias del ruido (`valueNoise`, `rotatedEllipse`) pasaron a `src/art/pixel/shapes.ts` para compartirlas entre gata y perra.

## 2026-12-21 · Objetos sólidos dentro del mapa de colisión
Monitores, resortes, rampas lanzadoras, plataformas móviles y pinches son sólidos para los mismos sensores que el terreno: `ObjectCollisionMap` envuelve al mapa de tiles y suma los objetos cercanos al personaje que se está moviendo. Así Arenita se para, empuja y choca contra ellos sin código aparte. La solidez depende de quién pregunta: rodando o saltando, el monitor solo es sólido desde abajo (techo) y se rompe al tocarlo; para Alaska los monitores no existen. Las plataformas móviles son atravesables desde abajo y llevan a quien está parada encima.

## 2026-12-21 · Daño, muerte y reaparición
- Daño: con collar, lo pierde; si no, con croquetas las desparrama (hasta 32, en dos círculos como el clásico; se pueden juntar después de 64 frames y duran 256); sin croquetas, muere. Herida sale despedida hacia atrás (2, −4) con gravedad 0.1875, sin control hasta tocar el piso; después, 2 s invulnerable titilando.
- Muerte (o caer a un pozo): salta y cae atravesando todo; a los 150 frames pierde una vida y reaparece 20 px antes del último tazón activado (para no taparlo), o en el inicio. Croquetas, monitores y demás vuelven a su lugar; los tazones quedan llenos.
- Sin vidas: "¡Fin del juego!" 3 s y el nivel vuelve a empezar de cero (los continues son de la Fase 9).
- Vida extra cada 100 croquetas juntadas (100, 200, 300…); al perder una vida se vuelve a contar desde 100.

## 2026-12-21 · Resortes, aceleradores y rampas
- Resorte hacia arriba: lanza a 10 (amarillo) o 16 (rojo) px/frame, de pie (se dibuja como salto) y sin cortar el salto al soltar. Lateral: fija la ground speed en ±10 y bloquea el control 16 frames.
- Acelerador: ground speed 16 hacia donde apunta.
- Rampa lanzadora: una cuña sólida; si pasa el borde alto a más de 4 px/frame, sale con al menos 8 en x y −7 en y.
- Pinches (hacia arriba): lastiman al pararse encima; de costado son pared.

## 2026-12-21 · Pantuflas veloces
Mientras duran, la física usa velocidad máxima 12, aceleración y fricción 0.09375, aceleración aérea 0.1875 y fricción rodando 0.046875 (el doble de lo normal, como el clásico).

## 2026-12-21 · Comer en el tazón
Quieta, sin input y a menos de 28 px de un tazón activado durante 1 s, se da vuelta hacia el tazón y come (animación de 2 cuadros con la cabeza baja). Alaska tiene la animación `eat` (sentada) para la llegada a Santi, pero no come de los tazones.

## 2026-12-21 · Sonido y HUD provisorios
Los efectos de sonido (croqueta, monitor, resorte, crunch del tazón, daño, muerte, vida extra) se sintetizan con WebAudio en `src/audio/sfx.ts` hasta el motor de la Fase 10. El sandbox muestra un HUD mínimo (puntos, croquetas, vidas y efectos activos); el definitivo, con tiempo, es de la Fase 9.

## 2026-12-21 · Sesión de juego pura
`PlaySession` (`src/game/`) reúne a Arenita, Alaska, objetos, cámara, croquetas y vidas; la escena solo le pasa la entrada y dibuja. Así la muerte, la reaparición y el fin del juego se prueban con Vitest.

## 2026-12-21 · La bolsa de Alaska acompaña a Arenita
Colgada de la bolsa, Alaska se desplaza lo que se movió Arenita además de su deriva propia (si no, corriendo rápido nunca la alcanzaba), y con Arenita en el aire deja de bajar a la altura de suelta, pero no sube si Arenita salta (si no, saltando seguido no se soltaba nunca).

## 2026-12-21 · Enemigos (Fase 6)
- Viven en `src/entities/enemies/` como clases puras; `EnemyWorld` los crea desde `Level.enemies` (en la Fase 7 vendrán de Tiled) y guarda en pools los efectos (bichitos, nubecitas, puntos).
- **Culling**: un enemigo solo se mueve y choca si él o su lugar de origen están a menos de 96 px de la cámara. Al reaparecer (perder una vida) vuelven todos a su lugar, igual que los monitores.
- **Contacto**: atacando (rodando, saltando, spin dash) o invencible, Arenita los elimina; si estaba cayendo y por encima, rebota con la velocidad invertida (como el clásico); subiendo se frena 1 px/frame. Si no ataca, la lastiman (`damage`).
- **Combo**: cada enemigo eliminado sin tocar el piso vale 100, 200, 500, 1000 y después 1000 cada uno. Se reinicia al apoyarse.
- **Alaska**: saltando o rodando los elimina (100 puntos); si no, sale despedida como Arenita herida pero nunca muere, y no vuelve a chocar enemigos por 1 s. Ladra si hay un enemigo despierto a 64 px y lo aturde 2,5 s (quieto, temblando, con un "?" arriba e inofensivo). La pelota del evento también los elimina.
- **Mini aspiradora**: patrulla 80 px a cada lado a 0,5 px/frame siguiendo el piso; se frena medio segundo (luz roja) antes de girar en el borde del recorrido, una pared o un precipicio.
- **Mosquito**: flota en su lugar; a menos de 128 px persigue a Arenita a 0,75 px/frame zigzagueando, sin alejarse más de 200 px de su lugar.
- **Pescado robot**: escondido abajo (no choca) y cada ~2 s salta derecho a 10 px/frame.
- **Paloma**: posada; si Arenita pasa por abajo a menos de 112 px, se esponja 0,6 s (aviso), se tira en picada a donde estaba Arenita y se va volando para siempre.
- Sonido provisorio "pop" al reventar un enemigo.

## 2026-12-21 · Agua sin ahogo: antiparras y snorkel (Fase 7)
A pedido: bajo el agua **no hay medidor de aire ni ahogo** (era desesperante). Para que tenga sentido, Arenita y Alaska se ponen antiparras y snorkel al sumergirse (accesorio dibujado sobre la cabeza de cada cuadro). La física subacuática es la del clásico: velocidad máxima 3, aceleración y fricción a la mitad, gravedad 0,0625, salto 3,5; al entrar al agua la velocidad se reduce (x a la mitad, y a un cuarto) y al salir subiendo se duplica (con tope). Las burbujas son decorativas.

## 2026-12-21 · Render a 2× (Fase 7)
A pedido, para llegar al nivel de detalle de la referencia de personajes: el canvas es de 848×480 y la cámara dibuja con zoom 2 desde la esquina. **El mundo y la física no cambian** (se siguen viendo 424×240 px del mundo; el escenario se ve igual). Arenita, Alaska y Santi se dibujan con el doble de píxeles (`ScaledRaster`: mismas poses, formas más suaves y contorno de 1 píxel real) y se muestran a escala 0,5. La escala de la ventana sigue siendo entera en píxeles del mundo (en 1280×720 el canvas queda a 1,5×: el escenario sigue nítido; los detalles de los personajes pueden quedar apenas desparejos). Phaser recorta mal los tiles con cámara de origen (0, 0) y zoom; se compensa con margen de recorte (`fixTileCulling`).

## 2026-12-21 · Niveles en Tiled generados por código (Fase 7)
Los actos se diseñan en TypeScript (`scripts/levels/costanera1.ts`, `costanera2.ts`, con piezas en `kit.ts`) y `npm run levels:build` los escribe como `.tmj` de Tiled en `public/levels/`, con un tileset de colisión propio de cada mapa (cada tile lleva su máscara de altura en la propiedad `mask`) y el tileset de decoración de la zona. Se pueden abrir y retocar en Tiled; regenerarlos pisa esos cambios. El formato está en `docs/NIVELES.md`. Un test hace correr un bot simple de principio a fin de cada acto.

## 2026-12-21 · Arte de la Costanera (Fase 7)
El suelo se dibuja a partir del mapa de colisión: borde de vereda clara siguiendo la superficie, ladrillo abajo y madera en las plataformas atravesables. La decoración (barandas, faroles, bancos, lapachos, lanchas, muelle) son tiles de Tiled en las capas `fondo` y `frente`. Fondo con parallax al atardecer (cielo con tramado, sol, nubes, islas, río y barranca). El agua es un fondo azul opaco detrás del suelo más un velo translúcido delante de los personajes, con la superficie ondulando.

## 2026-12-21 · Llegada a Santi (Fase 7)
- A 160 px de Santi se corta el control y el reloj se detiene. Arenita camina sola hasta 40 px de él (Alaska, 30 px detrás); Santi se agacha, dice "¡Ahí están mis chicas!" y apoya el tazón; Arenita come 2 s, Alaska se sienta moviendo la cola, Santi las acaricia y aparece la tabla.
- Tabla: bonus por tiempo (≤30 s 50000, ≤45 s 10000, ≤60 s 5000, ≤90 s 4000, ≤2 min 3000, ≤3 min 2000, ≤4 min 1000, ≤5 min 500) y 100 por croqueta; se cuentan de a 100 por frame.
- Saltar después del primer segundo salta a la tabla, completa la cuenta y pasa al acto siguiente (si no, pasa sola a los 5 s). Puntaje y vidas siguen al acto siguiente; las croquetas vuelven a 0.
- Límite de 10 minutos por acto: al llegar, muere (y el reloj vuelve a 0). En el último minuto el reloj titila.
- Hasta la Fase 8 (jefe), al terminar el acto 2 se vuelve al acto 1.
- Atajos de prueba (hasta el menú de la Fase 9): 1 y 2 = actos, 0 = sandbox.

## 2026-12-21 · Personajes tomados de la hoja de referencia
Los personajes dibujados por código no llegaban al nivel de la referencia (pedido del usuario: "arruina la experiencia de juego"). Ahora Arenita, Alaska y Santi usan **los cuadros de `docs/referencias/personajes.webp`**, la hoja que el usuario aportó y autorizó a usar, extraídos a su resolución nativa por `scripts/reference/extract_characters.py`. Un píxel de la referencia es un píxel del mundo, así que los personajes quedan algo más grandes que antes (Arenita ~40 px de alto) con el mismo cuerpo físico. Las animaciones que la referencia no trae se arman con sus cuadros: la bolita es un disco de pelaje que gira, morir es el salto dado vuelta, servir el tazón usa el cuadro agachado de Santi, y lo demás reutiliza poses parecidas (ver `arenita.ts` y `alaska.ts`). El render a 2× sigue para el snorkel y para escalar mejor la ventana.

## 2026-12-22 · Escenario y enemigos al nivel de los personajes
Para igualar los personajes, el escenario y los enemigos se redibujaron por código con el mismo lenguaje visual: contorno oscuro (el de los personajes), luz de arriba a la izquierda, 4 o 5 tonos por material y algo de ruido en los límites entre tonos (`src/art/pixel/shading.ts`).
- **Suelo** (`groundPainter.ts`, puro): se pinta píxel por píxel en coordenadas del mundo (los ladrillos siguen de un tile al otro), con contorno en toda la silueta (también paredes y techos), vereda de piedra con brillo y juntas, ladrillos con luz y sombra propias que se oscurecen con la profundidad (con tramado). Los tiles iguales se reutilizan (~1.800 por acto).
- **Fondo** (`backdrop.ts`, puro): cielo con más tonos y sol con halo, nubes de cúmulos con contorno iluminadas desde abajo, islas con copas, río con ondas y un brillo del sol fijo debajo del sol, arboleda con copas sombreadas.
- **Decoración**: baranda, farol, banco, lapacho, arbusto, lancha, muelle y piedras con sombreado completo.
- **Enemigos**: cuadro de 40×40 (antes 32×32) para acompañar el tamaño nuevo de los personajes; las cajas de choque no cambian.
- **Objetos y accesorios** (`objects.ts`, `props.ts`): mismo tratamiento. El monitor de vida usa la cara de Arenita recortada de la hoja de referencia, así coincide exacto con el personaje.

## 2026-12-22 · Fase 8: jefes y escenas cortas
- **Framework** (`src/entities/bosses/`): `BossBase` (puro) con etapas `waiting → intro → ready → fight → defeated → escape → gone`, 8 golpes, 60 frames de invulnerabilidad tras cada golpe y `rage` (0 a 1 según la vida perdida) para acelerar los patrones. Constantes en `bossConstants.ts`.
- **Arena** (`src/game/bossFight.ts`): objeto `jefe` de Tiled (rectángulo de un ancho de pantalla). Al entrar, el borde derecho de la cámara pasa a ser el de la arena y el izquierdo **avanza solo** hasta encuadrarla (si no, quedándose quieta al principio de la arena el jefe no aparecía nunca). Nadie sale hasta que el jefe se escapa; ahí la cámara vuelve a seguir hacia la derecha (no hacia atrás).
- **La Aspiradora en lancha**: sale del agua en el medio del canal (no entra por un costado: los muelles son piso y se vería la lancha arriba del muelle). Se aleja de Arenita, avisa titilando y dispara un arpón a 12 px del piso del muelle (pega parada o rodando, se salta). El arpón se clava en la pared y vuelve; después cruza al otro lado y queda a tiro. Con 4 golpes o menos: más rápida, avisa menos y tira dos arpones seguidos. Golpe = saltar (o rodar, spin dash, invencible) sobre La Aspiradora; el casco lastima si no se ataca y hace rebotar si se ataca.
- **Canal poco profundo** (24 px de agua sobre el fondo): con paredes altas Arenita caía y no podía salir. Desde el canal se sale saltando; meterse abajo de la lancha lastima con el casco.
- **Alaska también le pega al jefe** con su salto (el GDD dice que su salto daña enemigos y jefes), con una pausa de 90 frames entre golpes suyos para que no lo resuelva sola.
- Perder una vida en la pelea: el jefe vuelve a esperar y se reaparece en el tazón de antes de la arena. Ganarle da 1000 puntos.
- **Escenas cortas** (`src/game/cutscene.ts` + guiones en `cutscenes.ts`): líneas de diálogo letra por letra (salto completa/avanza, pasan solas a los 3,5 s), carteles y pausas. Durante una escena los personajes no reciben entrada y el reloj se frena. Se usan en la entrada del jefe, en su huida y al final de la zona (después de la tabla de puntaje: cartel, narración y "Próxima zona: Barrancas — Muy pronto", hasta que exista la zona 2).
- **F4** (prueba): lleva a Arenita y Alaska justo antes de la arena del jefe del acto actual.

## 2026-12-22 · Apoyo en pendientes
- **Personajes**: en una pendiente el cuerpo se sostiene con el sensor de la punta de arriba, así que el centro queda unos píxeles separado del piso (widthRadius · sen(ángulo)). La física no cambia; el dibujo baja eso a lo largo de su eje (`slopeSink` en el animador).
- **Decoración**: las figuras ya no van en la grilla de 16 px. `levels:build` las escribe como objetos-tile en posición libre, apoyadas en el punto más bajo del suelo bajo su base (`scripts/levels/seat.ts`). Las del fondo se dibujan detrás del suelo, y lo que se hunde queda tapado por el cordón.
- **Objetos de piso** (monitor, tazón, resorte, acelerador): el generador también los apoya en lo más bajo. Un test verifica que ninguno flote más de 2 px de un costado. El tazón del acto 2 que estaba en plena bajada pasó a piso plano (x 6340).
- **Loops**: la mitad que solo existe en la capa B (la bajada de salida) se dibuja en una capa aparte del suelo, oscurecida (`FAR_TINT`) y detrás. Así el loop se lee como una cinta que da la vuelta, no como un círculo cerrado.

## 2026-12-22 · Fase 9: interfaz y flujo
- **Flujo**: Boot → Título ("Apretá Enter o Saltar") → menú (Jugar / Elegir acto / Opciones) → acto → tabla → acto siguiente. Después del último acto que existe (y de la escena de fin de zona) se vuelve al título. "Jugar" siempre empieza en la Costanera, acto 1.
- **Elegir acto**: lista todos los actos de todas las zonas (`ZONES` en el catálogo). El primero está abierto; cada uno se abre al terminar el anterior. Muestra el mejor tiempo, "Nuevo" o "Bloqueado". Las zonas sin actos dicen "Muy pronto". El sandbox queda al final, como "Sandbox (pruebas)".
- **Menús** (`Menu` puro + `MenuView`): arriba/abajo con repetición al mantener; Saltar o Pausa/Enter aceptan. No hay botón "atrás": cada submenú tiene "Volver" (la acción Pausa incluye Enter y Esc y no se pueden distinguir).
- **Pausa** (Enter/Esc/Start): Seguir, Reiniciar el acto (vuelve a como estaba la partida al empezarlo), Opciones, Salir al título.
- **Opciones** (las mismas desde el título y la pausa): volumen de música (se guarda; suena desde la Fase 10), volumen de efectos, pantalla completa, reducir destellos y teclas.
- **Pantalla completa**: el navegador solo la permite desde un evento del usuario, así que se pide en el mismo `keydown`. Desde el gamepad no se puede: queda la tecla F.
- **Remapeo**: solo el teclado del jugador 1 (los gamepads usan el mapeo estándar). Se elige una acción y se aprieta la tecla nueva; Esc cancela. Las teclas globales (F, F1–F4, R, 0–2) están reservadas. Si la tecla era la única de otra acción, las dos se intercambian, para que ninguna acción quede sin tecla. "Restaurar teclas" vuelve a las de siempre.
- **Reducir destellos**: los titileos rápidos (Arenita lastimada, el jefe golpeado, las croquetas que se van) pasan a ser una transparencia fija. Los avisos en rojo del HUD quedan rojos fijos.
- **HUD**: puntos y tiempo arriba; croquetas con su ícono; efectos activos debajo; vidas abajo a la izquierda con la cara de Arenita. Texto con sombra.
- **Transiciones**: fundido a negro al entrar y al salir de cada acto, y un cartel con la zona y el acto que entra y sale de costado.
- **Game over y continues**: cada partida empieza con 3 vidas y **2 continues**. Sin vidas, aparece "¿Continuar?" con una cuenta de 9 a 0 (Saltar = sí). Continuar repite el acto desde el principio con 3 vidas y el puntaje en cero. Sin continues aparece "¡Fin del juego!" y se vuelve al título. Cada ovillo de la etapa especial da un continue más (Fase 13).
- **Guardado** (`src/game/save.ts`, clave `arenita-vuelta-a-casa` de localStorage): actos terminados, mejor tiempo y puntaje por acto, opciones y teclas. Un guardado roto o de otra versión no rompe el juego (lo que no sirve queda por defecto), y si el navegador no deja guardar, se juega igual.

## 2026-12-22 · Fase 10: audio
- **Motor** (`src/audio/`): todo sintetizado con WebAudio, sin archivos de audio.
  - Partes puras: `notes`, `track` (pistas escritas como texto: notas, "-" ligadura, "." silencio, k/s/h/o percusión), `song` y el `Sequencer`, que dice qué notas caen en cada ventana de tiempo y repite los temas con loop.
  - El `MusicPlayer` programa las notas con 0,25 s de anticipación (lookahead) y un temporizador cada 30 ms. Cada tema tiene su propio bus, así que al cambiar de tema lo ya programado se corta enseguida.
- **Sonido estilo 16 bits**: ondas de pulso de 12,5/25/50 %, triángulo para el bajo y el bombo (con caída de tono) y ruido filtrado para redoblante y platillos. Envolvente ADSR y vibrato que entra tarde en la melodía. Dos buses, música y efectos, con los volúmenes de Opciones; la música baja en la pausa.
- **Temas originales** (`themes.ts`), compuestos para el juego:
  - **Costanera**: un chamamé en 3/4 y Sol mayor, por el litoral entrerriano.
  - **Título**: Do mayor, alegre.
  - **Jefe**: La menor, empuja.
  - **Invencible**: Re mayor, rápido.
  - **Fin del juego** y **fin de acto**: suenan una sola vez.
  - Las zonas que todavía no existen usan el tema de la Costanera hasta tener el suyo.
- **Qué suena cuándo** (`chooseSong`, puro): fin del juego > llegada a Santi (fanfarria y después silencio) > jefe explotando o escapándose (silencio) > invencible > jefe > tema de la zona. Al terminar la invencibilidad, el tema de la zona vuelve a empezar.
- **Efectos** (`sfxDefs.ts`, datos): tramos con forma de onda, rampa de frecuencia, momento y volumen.
  - El crunch del tazón son tres mordiscos de ruido sobre golpecitos graves.
  - La pelota hace un "boing" con volumen según la fuerza del pique.
  - La sorpresa de Alaska son dos notas que suben.
  - También hay sonidos nuevos para salto, ladrido, salpicadura, arpón, golpes al jefe, explosión, tabla de puntaje y menús.
  - El mismo efecto no se repite antes de 30 ms.
- El navegador arranca el audio suspendido: se reanuda con la primera tecla, clic o gamepad.

## 2026-12-22 · Fase 11a: Barrancas
- Arte: paleta propia (cielo azul de media mañana, verdes del Parque Urquiza, tierra ocre). El suelo tiene pasto dentado arriba (`grass`, se repite cada 64 px) y bloques de piedra de 32×14. El fondo son lomas que muestran tierra roja donde son empinadas, el río y las islas atrás, y una fila de árboles. Cada zona describe su parallax en `backdropLayouts.ts`.
- Decoración: árboles, palmeras, mirador (glorieta), faroles, cascadas, bancos, balaustradas, helechos, piedras y flores.
- Puentes de madera (`Bridge`): tablones de 16 px. El tablón pisado se hunde (y los vecinos la mitad), tiembla 22 frames y cae; vuelve a los 5 s. Así se puede cruzar corriendo, pero no quedarse parado.
- Ratas: olfatean, corren hacia Arenita cuando la ven y derrapan para dar la vuelta. No pasan paredes ni bordes, ni se alejan mucho de su lugar.
- Chicharras robot: avisan (titilan), chirrían y largan un anillo. Si el anillo toca a Arenita, la marea 50 frames (sin control, estrellitas, sin daño). Aturdida con el ladrido de Alaska, no chirría.
- Las palomas y las mini aspiradoras de la Costanera se repiten como 3.º y 4.º enemigo.
- Jefe "La Aspiradora en cortadora de pasto": arena de una pantalla con llano abajo (96 px), pendiente y llano arriba (96 px). Acelera el motor, baja la pendiente y se estrella contra la pared de la izquierda. Mareada, el chasis no hace daño y se le puede saltar encima a La Aspiradora. Escupe terrones de pasto. Vuelve a subir y repite; 8 golpes.
- La cámara en esa arena no baja más de 64 px debajo del llano, así se ve la pendiente entera y queda lugar para el diálogo.
- Jefes generalizados: `BossSpec` es una unión (lancha | cortadora), `createBoss` y `BOSS_CUTSCENES` por tipo; cada jefe da sus `HarmBox` (caja, desde dónde empuja, si es casco que rebota, si es segura).
- Música: tema propio en Fa mayor, 4/4 a 144 bpm, con rasguido. El jefe usa el tema de jefe común.
- Atajos 3/4 para los actos de Barrancas. El cierre de la Costanera ahora anuncia Barrancas; el de Barrancas anuncia el Túnel ("Muy pronto").

## 2026-12-22 · Volumen de fábrica y cartel de PARANÁ
- Volumen de fábrica: música al 30 % (3 de 10) y efectos al 70 % (7 de 10). El guardado pasa a la versión 2. Un guardado v1 con la música en 7, el valor de fábrica anterior, pasa a 3; si alguien la había cambiado, se respeta.
- Barrancas: en el parallax aparece cada tanto el cartel de letras grandes de PARANÁ. Está en su mirador, sobre una loma, con el río atrás. Es la banda `signBand`, una vez cada 1024 px de banda, que son unos 4600 px de nivel. Está dibujado por código, sin fotos.

## 2026-12-22 · Fase 11b: Túnel
- Arte: túnel bajo el río inspirado en el Subfluvial, sin copiar ningún cartel ni logo real. Paleta propia: bóveda casi negra, pared de azulejos claros con una franja azul y mugre abajo, luces de sodio naranjas, hormigón gris. El suelo es de paneles de hormigón de 24×12 con cordón claro. El parallax: bóveda fija, pared con manchas de luz y tableritos de emergencia, fila de luces del techo y el carril de enfrente con su baranda.
- Decoración: luces de sodio colgadas, ventiladores de chorro, carteles de salida y de 40, matafuegos, teléfono SOS, caños, conos, manchas de humedad, barandas y la boca de los carriles (de ahí salen los autos).
- El techo del túnel está 128 px arriba del piso: corriendo por lo llano queda justo arriba de la pantalla (se ve en las bajadas), y los saltos entran. Las salas con loop son más altas.
- Tubos (`Tube`, objeto `tubo`): pasajes cerrados de 56 px de alto. Adentro el personaje va hecho bolita, como mínimo a 6 px/frame en la dirección del tubo (`rollPlayer`). Así no se puede quedar trabado ni pararse.
- Autos (`CarLane`, objeto `autos`): un carril entre dos bocas. Hay espera, aviso (luz de los faros y bocina) y el auto que cruza a 7 px/frame. Lastima como los pinches. Varios carriles se desfasan con `desfase`.
- Filtraciones (`Leak`, objeto `filtracion`): gotean y cada tanto largan un chorro. En el piso frenan, en el aire empujan hacia abajo. No lastiman.
- Los eventos de objetos (bocina, chorro) solo suenan cerca de la pantalla.
- Cucarachas (`Cockroach`): caminan por piso, paredes y techo (se pegan a la superficie más cercana al empezar), dan la vuelta en bordes, paredes o lejos de su lugar, corren cuando Arenita está cerca, y las del techo se dejan caer si pasa abajo. Ratas y mini aspiradoras completan los enemigos.
- Jefe "La Aspiradora en camión robot": persecución en una arena de una pantalla de ruta recta. La ruta corre (las rayas y el fondo se mueven con lo recorrido) y arrastra hacia atrás a quien está en la arena, en el piso o saltando (como en una persecución real: en el aire se conserva la velocidad respecto del piso). Hay que correr para no quedarse atrás.
  - El camión abre la puerta de atrás y tira una cubierta que rueda y pica (con poca vida, dos). Después La Aspiradora se asoma por la puerta: ahí se le pega.
  - Cada tres ataques frena (luces de freno titilando) y viene marcha atrás: hay que saltarlo.
  - 8 golpes; al final la ruta frena, el camión sigue y La Aspiradora sale volando.
- Música: tema propio en Re menor, 156 bpm, con bajo galopante.
- Atajos 5/6 para los actos del Túnel. El cierre de Barrancas anuncia el Túnel; el del Túnel anuncia el Centro ("Muy pronto").

## 2026-12-23 · Fase 11c: Centro
- Arte: calles del centro a la tarde, sin negocios ni carteles reales. Paleta propia: cielo celeste que se entibia abajo, fachadas de colores pastel con balcones, persianas verdes y toldos a rayas. El suelo es la vereda de baldosas claras con cordón sobre adoquines grises (20×10). Parallax: cielo, nubes, edificios altos con bruma y la cuadra de enfrente (aclarada hacia el cielo para que los objetos del frente se lean); debajo, la vereda de enfrente y la calle, que se ven al caer en una zanja.
- Decoración: lapachos rosados y fresnos con cantero, faroles de dos brazos, kiosco de diarios, parada de colectivo, bancos, carteles de negocio colgados de los balcones, bicicleta, vallas de obra, maceteros, buzón y tachos.
- Baldosas flojas (`LooseTile`, objeto `baldosa`): al pisarlas salpican agua y frenan (la velocidad baja al 55 %). Se rearman solas. Avisan con un color más oscuro, una rajadura y agua en las juntas.
- Semáforos (`Crosswalk`, objeto `semaforo`): senda peatonal con asfalto y rayas. Verde (se cruza), titila (aviso) y rojo: pasa una fila de autos (lastiman). Bocina al ponerse en rojo. Se desfasan con `desfase`.
- Toldos (`Awning`, objeto `toldo`): sólidos solo desde arriba. Al pisarlos rebotan fuerte hacia arriba (9 px/frame) y se hunden un momento. Llevan a los balcones, la ruta alta con premios.
- Carritos de súper (`Cart`, objeto `carrito`): plataformas que van y vienen sobre un tablón de obra que cruza una zanja; frenan en cada punta y llevan a quien esté arriba.
- Bolsas de basura (`TrashBag`, enemigo `bolsa`): esperan, se agachan y saltan hacia Arenita cuando la ven. No saltan a un pozo ni se alejan más de 200 px de su lugar (en ese caso saltan en el lugar). Palomas y ratas completan los enemigos.
- Jefe "La Aspiradora en colectivo blindado", en una terminal plana de una pantalla:
  - Estaciona en una punta mirando al centro. La Aspiradora sale por la escotilla del techo (atrás) y tira conos en arco hacia Arenita: ahí se le pega, saltando alto por encima del frente. Un golpe por parada.
  - Se mete, bocinazo con faros (aviso) y embiste hasta la otra punta: hay que saltarlo. Frena, da la vuelta y repite.
  - 8 golpes; con menos vida estaciona menos, tira más seguido y embiste más rápido. Al final La Aspiradora sale volando por la escotilla.
- Música: tema propio en Fa mayor, 138 bpm, con bajo que camina y batería sincopada.
- Atajos 7/8 para los actos del Centro. El cierre del Túnel ahora anuncia el Centro (sin "Muy pronto"); el del Centro anuncia los Techos ("Muy pronto").

## 2026-12-23 · Fase 11d: Techos
- Arte: techos de casas de noche, sin lugares reales. Paleta fría de luna: cielo azul noche con estrellas fijas (no titilan, así no hay destellos) y una luna llena grande. Parallax: cielo, nubes, la ciudad a lo lejos con pocas ventanas prendidas y techos de enfrente (a dos aguas o planos con tanque y antena). El suelo son tejas sobre pared de ladrillo oscura; las chapas (plataformas atravesables) son grises.
- Decoración: antenas de TV, parabólica, chimenea con humo, tanque chico, tendedero con ropa, claraboya prendida, turbina de ventilación, maceta con malvón, veleta y una pared con ventana.
- Cables (`Zipline`, objeto `cable`): se agarran en el aire tocando la manija de la punta alta. Colgada, Arenita baja por el cable acelerando (gravedad por la pendiente + un empujoncito, tope 9 px/frame). Saltar suelta (salto al 75 %); al final suelta con un saltito. La manija vuelve sola a la punta. Estado `hanging` en `PlayerBody` (daño, muerte y resortes lo cortan). Cada cable cruza un pasillo entre casas, con croquetas a lo largo.
- Gatos secuaces (`StrayCat`): el Flaco (`flaco`, gris con pañuelo) patrulla y corre hacia Arenita; el Gordo (`gordo`, naranja atigrado) se agazapa (aviso), embiste en línea recta, queda cansado y vuelve caminando a su lugar; el Tirador (`tirador`, negro con gorra) espera arriba de una chapa y tira latas en arco hacia donde está Arenita (las latas lastiman). Ninguno se tira a un pozo ni se aleja más de 180 px. Al vencerlos no explotan: salen corriendo (efecto `strayFlee`).
- Carrera (acto 1, objeto `carrera`): El Jefe de la banda corre con la misma física que Arenita (`Rival`, IA: correr y saltar si se traba o hay pozo), solo contra el terreno y sin chocarla. Si le saca más de 200 px, frena y espera (así se le puede ganar siempre que se corra bien). Si se cae a un pozo vuelve al último lugar firme. Arranca después del diálogo del desafío. Si Arenita llega antes: 10.000 puntos de bonus en la tabla ("BONUS CARRERA"). Si gana él: se burla ("¡Llegué primero, gatita!") y la fila dice "PERDIDA". No hay castigo además del bonus. El acto 1 no tiene loops ni caminos que dependan de objetos, para que El Jefe pueda correrlo entero.
- Jefe "El Jefe de la banda sobre el tanque de agua" (`GangBoss`, `tipo` `tanque`), en un techo plano de una pantalla. El tanque está en el medio, sobre patas, 100 px arriba del piso (fuera del alcance de un salto). No es sólido: es dibujo.
  - Espera arriba, se agazapa (aviso) y se tira en arco hasta donde está Arenita. Al caer queda mareado con estrellitas: ahí se le pega. En el aire es un cuerpo: atacando se rebota.
  - Después de un golpe (o si se le pasa el mareo) corre al tanque y trepa por la escalera.
  - Con rabia (desde el tercer golpe) salta dos veces seguidas; con 4 de vida o menos, al caer hace volar tejas por el piso para los dos lados (hay que saltarlas). 8 golpes; al final se va corriendo por los techos.
  - La cámara de la arena no baja del piso (como con la cortadora) para que se vea El Jefe arriba del tanque.
- Escenas: desafío de la carrera (`techosRace`), entrada y salida del jefe, y el cierre de zona (`techosEnd`), que anuncia Vicoer ("Muy pronto"). Nuevo hablante `jefe` (El Jefe), en salmón.
- Música: tema propio en Mi menor, 144 bpm, bajo que empuja.
- Atajos: 9 = Techos acto 1 y `-` (la tecla a la derecha del 0) = Techos acto 2, porque ya no quedan números. El cierre del Centro ahora anuncia los Techos sin "Muy pronto".

## 2026-12-23 · Fase 11e: Vicoer
- Arte: el barrio a la mañana, sin casas ni calles reales. Casas bajas de cooperativa genéricas (techo de tejas a dos aguas, ventana con reja, puerta, zócalo de ladrillo), rejas, canteros con flores, paraísos, farol, banco, cucha y los juegos de la plaza (tobogán, trepador). El suelo es pasto de vereda sobre ladrillo rojo. Parallax: cielo celeste, nubes, arboleda, la cuadra de enfrente (con pasto abajo, así no se ve cielo si la cámara sube) y la casa de Santi.
- La casa de Santi se acerca: es una capa fija del fondo (`approach` en `backdropLayouts.ts`) que crece con el avance en el acto: en el acto 1 de 0,35 a 0,6 y en el acto 2 de 0,6 al tamaño completo. El acto sale de la propiedad `acto` del mapa (`LevelArt.act`). La casa es genérica (pared amarilla, techo verde, puerta azul con un corazón, cerco blanco y el tazón rojo); no es ninguna casa real.
- Hamacas (`Swing`, objeto `hamaca`): péndulo que se hamaca solo un poquito. Saltando contra el asiento Arenita se sienta (`hanging`, como en el cable) y la hamaca va cada vez más alto. Al saltar sale con la velocidad del asiento ×2 más el salto: así se llega a los caminos de arriba. Después de bajarse no se vuelve a subir por 40 frames. Alaska no se sube.
- Subibajas (`Seesaw`, objeto `subibaja`): cayendo sobre la punta alta la tabla da vuelta y la tira para arriba con 1,4 × la velocidad de caída (entre 8 y 12 px/frame). La otra punta queda arriba para la próxima.
- Arenero (`Sandpit`, objeto `arenero`): en el piso adentro la velocidad baja de a poco hasta 2,2 px/frame. Levanta polvo al entrar (sonido).
- Mangueras (`Hose`, objeto `manguera`): espera, gotea 40 frames (aviso) y larga un chorro de 70 frames que tira para arriba a 7,5 px/frame (sube unos 128 px): es el ascensor a los caminos de arriba. No lastima.
- Perros tras la reja (`FenceDog`, objeto `perro`): obstáculo, no enemigo (no se les pega). Duermen hasta que Arenita se acerca; ladran y corren a la par detrás de la reja. Si la alcanzan en el piso yendo a menos de 4,5 px/frame, la empujan para atrás (5 px/frame, 20 frames sin control) y esperan un segundo. Pasando a toda velocidad, o saltando, no la alcanzan. Así no se puede quedar trabada.
- Tobogán-loop: una loma con subida suave (380 px, se sube aunque se llegue despacio), el tobogán dibujado arriba y una bajada derecha a un loop. Es terreno, no un objeto.
- Aspersores (`Sprinkler`, enemigo `aspersor`): escondidos en el pasto; si Arenita se acerca, suben (aviso) y largan una ráfaga de 4 gotas en abanico hacia ella; después bajan y descansan. Las gotas lastiman (como las latas del Tirador). Se rompen saltándoles encima o rodando.
- Jefe "La Aspiradora en la plaza + la banda" (`PlazaVacuum`, `tipo` `plaza`): La Aspiradora llega en una aspiradora gigante (tacho lila con ruedas, manguera y cabezal adelante, cúpula de vidrio arriba y la bolsa atrás). La banda (El Jefe, el Flaco, el Gordo y el Tirador) espera en la plaza creyendo que el barrio va a ser suyo; al empezar la pelea, La Aspiradora los aspira a todos (traición, como dice la decisión del destino de la banda). La bolsa queda inflada con orejitas asomando.
  - Ciclo: escupe pelusa con la cúpula abierta (1 a 3 bolas que ruedan por el piso; ahí se le pega a La Aspiradora, un golpe por cúpula) → va hasta la otra punta (hay que saltarla) → da la vuelta → ruge (aviso, el cabezal titila) → aspira 150 a 190 frames: arrastra hacia el cabezal a quien esté adelante a menos de 180 px (más fuerte de cerca; hasta 110 px de alto) y el cabezal lastima. Corriendo para el otro lado se le gana. El casco rebota (atacando) o lastima.
  - Con poca vida: anda más rápido, aspira más fuerte y más tiempo, y escupe más pelusa.
  - Al vencerla revienta la bolsa y la banda sale corriendo; La Aspiradora huye volando hacia la casa. En la escena de salida El Jefe da por terminado el trato y dice que la banda le debe una a Arenita (prepara su ayuda en el jefe final).
- Escenas: entrada del jefe (`vicoerBossIntro`: la traición), salida (`vicoerBossOutro`) y cierre de zona (`vicoerEnd`), que anuncia la Zona Casa ("Muy pronto"). `techosEnd` ya no dice "Muy pronto".
- Teclas: `=` (Equal) y `[` (BracketLeft) cargan los actos 1 y 2 de Vicoer (ya no quedaban números). Se sacó una entrada repetida de Techos en la lista de zonas.
- Tema de Vicoer: Sol mayor, 132 bpm, tranquilo y cálido ("ya casi en casa"), sin choques de armonía.

## 2026-12-23 · Fase 12: Casa y final
- Zona Casa: un solo acto largo (`casa-1`, "Casa · Acto único") adentro de la casa de Santi: hall, cocina con la mesada (piso más alto), una loma con loop, el living, el pasillo y el living grande donde está el jefe. Después Santi abre la puerta (la meta) y viene el final. Tecla `]` (BracketRight).
- Arte: piso de granito blanco con puntitos negros (`speckle` en `GroundStyle`: puntitos sueltos que se repiten cada 64 px, en placas de 32×16), paredes blancas con empapelado de rayas suaves, ventanas con la tarde afuera, puertas a otros cuartos y zócalo de madera oscura (fondo `homeWallImage` + `homeRoomBand`). Decoración: sillón celeste con patas de madera, mesa con el mantel de globos, alfombra tejida redonda azul y marrón, plato verde y bowl rojo de Alaska, biblioteca, ventana con cortinas, cuadro, retrato, planta, lámpara de pie, canasto con ovillos, la puerta de entrada y zócalo. Los estantes son las plataformas atravesables (de madera). Es una casa genérica.
- Pantuflas gigantes (`Slipper`, objeto `pantufla`): se pisan arriba (atravesables desde abajo y de costado, como las plataformas). Quietas sirven de escalón; las que caminan descansan 50 frames, se levantan 30 px y dan un paso de 80 px en 44 frames (en arco), y en la punta del recorrido dan la vuelta. Llevan a quien está encima: desde arriba de la pantufla levantada se llega a los estantes. Al apoyar suena un golpe suave.
- Enemigos: mini aspiradoras (y dos cucarachas en la cocina).
- Jefe final "La Aspiradora gigante" (`GiantVacuum`, `tipo` `final`): un robot aspiradora enorme (disco bajo, se salta por arriba) con La Aspiradora en la cúpula. 8 golpes en tres fases:
  1. (8 a 6 de vida) Desde una punta ruge y aspira (arrastra hacia el cepillo, que lastima; como en Vicoer) y después escupe pelusa con la cúpula abierta: ahí se le pega. Cruza a la otra punta.
  2. (5 a 3) Embestidas: patina en el lugar (aviso), cruza el living a toda velocidad (hay que saltarla) y se da contra la pared: queda mareada con la cúpula abierta (estrellitas).
  3. (2 y 1) Al empezar, El Jefe de la banda entra corriendo y le traba una rueda (cumple la decisión del destino de la banda): queda trabada un buen rato con la cúpula abierta. Después aspira y embiste seguido.
  - Al cambiar de fase ruge sin poder recibir golpes. Con la cúpula abierta se le pega en toda la parte de arriba del medio (no solo en la cúpula), así se le puede caer encima aunque esté contra la pared. Un golpe por ventana.
- Escenas: `casaBossIntro` ("¡Contemplen mi forma final!"), `casaBossOutro` (batería baja; El Jefe: "ahora estamos a mano") y `casaEnd` ("¡Llegaron a casa!"). El catálogo marca el último acto con `ending`: después de su escena, en vez de ir al título, viene la escena final.
- Escena final (`EndingScene`): el living con el sillón, la alfombra redonda y los platos; Santi las acaricia, Alaska y Arenita sentadas. Guion `finale`: Santi habla, Alaska ladra, Arenita ronronea; se hace de noche (velo azul de a poco), se duermen y aparece "Fin". Salto avanza; pausa saltea.
- Créditos (`CreditsScene`, renglones en `src/game/credits.ts`): la lista sube desde abajo mientras Arenita y Alaska corren sobre una vereda que pasa; salto mantenido acelera ×7,5; frena con "¡Gracias por jugar!" en el medio y con Saltar se vuelve al título (pausa saltea). Dura un poco más de medio minuto. Dicen que el juego se desarrolló con Claude Code, sin nombres de personas reales salvo "Santi" (el personaje). Después de terminar el juego, el menú del título suma "Créditos".
- Música: tema de la Casa (Fa mayor, 138 bpm), del jefe final (Re menor, 176 bpm, distinto del de los otros jefes) y del final y los créditos (Do mayor, 96 bpm, tranquilo). Sin choques de armonía.

## 2026-12-23 · Fase 13: etapas especiales
- Entrada: al terminar un acto (después de la tabla y de la escena de fin de zona) con **50 croquetas o más** al llegar a Santi, y mientras falten ovillos, se juega la etapa especial; al terminarla se sigue con el acto siguiente (o con la escena final, si era el último). El sandbox no cuenta. Tecla `\` (Backslash) para probarla directo (el ovillo que sigue; al final vuelve al título).
- Etapa (`BalloonStage`, `src/game/special/`, pura): Arenita y Alaska en un globo aerostático (tela a gajos coral, crema y turquesa, canasta de mimbre; asoman las cabezas) sobre el río al atardecer. El globo avanza solo (1,6 px/frame, unos 60 s). Salto o arriba = quemador (sube); abajo = válvula (baja más rápido); los costados lo mueven dentro de la pantalla. Hay que juntar croquetas sueltas en figuras (fila, arco, onda, columnas, anillo) y esquivar **palomas** (vuelan hacia la izquierda ondulando) y **nubes de tormenta** (quietas, con rayitos que no titilan con "reducir destellos"). Chocar hace perder 10 croquetas (se ven caer) y da 1,5 s de invulnerable.
- Al final, con la **cuota** (del 50 % de las croquetas del recorrido en el primer ovillo al 68 % en el séptimo), el ovillo viene volando hasta la canasta: "¡Un ovillo de lana!". Si no: "¡Casi! Faltaron N croquetas" y se sigue igual (se puede volver a intentar en otro acto).
- Siete recorridos, uno por ovillo, generados con semilla (siempre iguales); cada uno con más obstáculos y cuota más alta. Los obstáculos van en los huecos entre figuras y a alturas que siempre dejan pasar el globo por arriba o por abajo (`hazardY`). Un piloto de prueba gana los siete.
- Premios: cada ovillo da **un continue** para la partida (cumple lo que quedaba pendiente de la Fase 9) y 5000 puntos; cada croqueta del globo, 10 puntos. Los ovillos se guardan (`SaveData.ovillos`, 0 a 7) y no se pierden al empezar otra partida; el título los muestra (los que faltan, en sombra).
- Final verdadero: con los siete ovillos, la escena final usa el guion `finaleTrue`. Santi encuentra los ovillos en el piso del living y les teje una manta de siete colores. La manta aparece sobre la alfombra, se duermen las dos encima y sale el cartel "Fin verdadero".
- Tema propio de la etapa especial (Sol mayor, 120 bpm, flotando).

## 2026-12-23 · Fase 14: pulido y lanzamiento
- **Sacudida de pantalla** (`ScreenShake`, `src/game/fx/`, pura): sacude la cámara al recibir un golpe (2 px, 10 frames), al perder una vida (3 px), al pegarle a un jefe (3 px), en las explosiones (5 px) y al vencerlo (4 px, más largo). La más fuerte manda; nunca pasa de 6 px. El HUD no se mueve. También en la etapa especial, al chocar. Se puede apagar con la opción nueva **"Sacudir la pantalla"** (prendida de fábrica); "Reducir destellos" sigue aparte.
- **Polvo** (`DustFx`, pura): nubecitas claras con borde oscuro (se ven en pisos claros y oscuros) al aterrizar cayendo rápido (≥ 3,5 px/frame), al derrapar y mientras se carga el spin dash (salen para atrás). Solo sobre piso (hasta 40°), nunca en paredes ni techos. Como mucho 48 a la vez por personaje. Las tienen Arenita y Alaska.
- **Balance**: se revisaron las croquetas de cada acto (de 85 en Barrancas 2 a 174 en Techos 1, más las bolsitas de ×10): llegar con 50 a Santi se puede en todos, si no te golpean de más. No se cambiaron las constantes de física ni la dificultad de los actos: los bots de los tests siguen terminando todos los actos y jefes.
- **Navegadores**: las pruebas automáticas corren en Chromium (el único navegador instalado en el entorno). Para Firefox y Safari se revisó lo que puede cambiar: el audio se reanuda con la primera tecla o clic (todos los navegadores lo piden), `KeyboardEvent.code` para el teclado, la API de gamepads con control de que exista, `localStorage` con respaldo si está bloqueado (modo privado: juega sin guardar), la pantalla completa la maneja Phaser (con el prefijo de Safari) y el escalado entero con `image-rendering: pixelated`/`crisp-edges`. Lista para probar a mano en cada navegador: sonido después de la primera tecla, F para pantalla completa, gamepad, cambiar de acto y volver al título, guardado al recargar.
- **Optimización**: en un perfil de CPU de un acto con el jefe final, la lógica del juego (física, objetos, enemigos) ocupa menos del 1 %; el resto es el dibujo de Phaser. En un navegador sin GPU (el de las pruebas) anda a unos 30 FPS, que es el piso del render por software; con GPU va a 60. La memoria queda fija (68 MB) después de pasar tres veces por todos los actos, la etapa especial y el título: no hay fugas al cambiar de escena. Phaser va en su propio archivo (se guarda en caché entre versiones).
- **Accesibilidad**: todo lo que titila rápido (daño, invulnerable, jefes, avisos, rayos de las nubes, globo golpeado) respeta "Reducir destellos". Los carteles de "Apretá…" parpadean una vez por segundo y quedan igual. La sacudida se puede apagar. Las teclas se pueden cambiar.
- **README** con capturas de cada zona (en `docs/capturas/`, PNG de 848×480 con paleta reducida), cómo jugar, controles y atajos.

## 2026-12-23 · Revisión: personajes, enemigos y decoración apoyados
Revisión pedida después de la Fase 14: que nada quede flotando ni mal superpuesto. Se midió con un chequeo automático en el navegador (para cada sprite de cada acto, la distancia entre la base del dibujo y el piso) y capturas de cada escena armada a mano.
- **Personajes**: cada cuadro apoyado se ubica por la pata más baja del dibujo (antes, por la fila de la referencia: Alaska sentada, ladrando o haciendo la reverencia quedaba 1 px arriba; también en el título). La **bolita** llega hasta el piso (radio = `ground - originY`): antes rodaba 2 px en el aire.
- **Pendientes**: ya no hace equilibrio en una pendiente (el sensor de abajo queda lejos aunque haya piso): solo en bordes casi planos (`balanceMaxAngle`, 10°). En Barrancas, antes de la cortadora, quedaban con las patas de adelante en el aire.
- **Snorkel**: se ubica en la grilla del propio dibujo (medio píxel), así no salta un píxel contra la cabeza en cada paso de la caminata.
- **Enemigos**: los de piso (aspiradoras, ratas, bolsas, gatos, aspersores) se apoyan al cargar el acto (`settleEnemies`), y cada cuadro se corre lo justo para que su base coincida con la física (`enemyFeetLift`): antes se hundían 1–3 px en el piso. La paloma posada también. La banda en la plaza, El Jefe y el rival de la carrera se paran con la base real de su cuadro (`frameFeet`).
- **Cables**: colgada del cable, agarra el manillar con las patas de adelante (el cuadro de salto, girado para colgar de la barra: `PlayerBody.hangGrip`); antes iba en pose de salto con la manija apoyada en el lomo. **Hamaca**: va sentada en el asiento.
- **Decoración**: las figuras a las que les faltan 1–2 filas de dibujo abajo se bajan eso al apoyarlas (en la Casa, el Túnel, el Centro y la Costanera flotaban 1–2 px). Con más filas vacías es a propósito: va colgada en la pared (matafuegos, carteles).

## 2026-12-23 · Nombre y pies 1 px adentro del piso
- **Nombre**: el juego pasa a llamarse **"Arenita y Alaska, vuelta a casa"** (las dos son protagonistas). En el título, "ARENITA y ALASKA" en una línea, cada nombre con su color, y abajo "Vuelta a casa".
- **Pies plantados** (`FOOT_SINK` = 1, `src/art/sprites/feet.ts`): a pedido, personajes, enemigos, la banda, El Jefe, el rival y Santi se dibujan 1 px más abajo, con la fila de las patas pisando el borde del suelo en vez de apoyada justo encima: quedan más pegados al piso. Solo cuando están en el piso (en el aire, colgadas o en la hamaca, no). La física no cambia. Los objetos y la decoración quedan como estaban.

## 2026-12-23 · Llenar la pantalla
- Antes el juego escalaba solo en múltiplos enteros: en ventanas que no son múltiplo exacto quedaban bordes negros grandes (por ejemplo, ×3 en una ventana de 955 px de alto). Ahora, por defecto, **llena la pantalla sin deformar** (`computeFitZoom`): solo quedan franjas finas a los costados o arriba si la proporción no es 16:9 (424×240). Algunos píxeles se ven 1 px más gruesos que otros, poco notable.
- Opción **"Píxeles exactos (con bordes)"** (`options.pixelPerfect`, apagada por defecto): vuelve al zoom entero para quien prefiera píxeles parejos.

## 2026-12-23 · Aterrizar en tablones finos cayendo rápido
- Los tablones atravesables miden 8 px y se cae hasta 16 px por paso: después del resorte rojo de la Costanera 1, los pies cruzaban el tablón entero en un paso y lo traspasaban. Ahora `sweepLanding` (`playerPhysics.ts`): si cayendo a 8 px/paso o más el paso normal no aterrizó, se mira desde donde estaban los pies antes de moverse y se aterriza en la superficie que se cruzó. Subiendo se sigue atravesando. Vale para Arenita, Alaska y el rival (misma física).

## 2026-12-23 · Tutorial "Primeros pasos"
- Nivel cortito antes de la Costanera (`tutorial`, `scripts/levels/tutorial.ts`), con el arte de la Costanera: un tramo llano sin pozos ni pinches que se termina en un par de minutos. Cada idea tiene su tramo y su cartel, en orden: correr, pausa, saltar (un cajón), croquetas, robots (una aspiradora en llano), bolita (una bajada larga), tazón, carga (una cuesta), monitor, resorte (cornisa con croquetas), Alaska y Santi.
- Consejos: objeto `consejo` de Tiled (rectángulo + `texto`), `Level.tips`. Textos en `TIP_TEXTS` (`src/game/tips.ts`, puro) con las teclas reales del jugador 1 (`{jump}`, `{down}`…), así sirven si se cambiaron en Opciones. `TipBanner` los muestra arriba, a la derecha del HUD, con un fundido corto. No aparecen en pausa, escenas ni al llegar a Santi.
- **"Jugar"** arranca por el tutorial hasta que se termine una vez; después va directo a la Costanera. Siempre se puede repetir desde **Elegir acto** (primera fila). No cuenta para desbloquear actos ni da etapa especial, y el puntaje y las vidas no pasan al primer acto.

## 2026-12-23 · Arenita más chica
- A pedido, Arenita se dibuja al **75 %** de la referencia (`ARENITA_SCALE`): es una gata al lado de una perra grande y de Santi. De pie mide unos 30 px de alto (antes 40), contra 49 de Alaska y 72 de Santi. Así coincide con su cuerpo físico, que mide 29 px de alto: la física, los sensores y la bolita no cambian.
- Se achica en código (`downscaleGrid`, `src/art/sprites/downscale.ts`): cada píxel nuevo toma el color que más ocupa en el área original, con prioridad para el contorno. Si se edita la referencia, se achica sola.

## 2026-12-23 · Carteles del tutorial que esperan, minúsculas y globo de Santi
- **Tutorial**: los carteles pasaban de largo corriendo. Ahora (`TipPrompt`, `src/game/tips.ts`) cada consejo sale una vez al llegar a su x (el borde izquierdo del objeto `consejo`), **detiene el juego** y espera a que se lo cierre con Saltar (pasado medio segundo, para no saltearlo con el mismo salto). El salto que lo cierra no hace saltar. Diez paradas: correr y pausa, saltar, croquetas, robots, bolita, tazón, carga, monitores y resortes, Alaska y Santi. El cartel está arriba, a la derecha del HUD, y avisa "Presioná ESPACIO para continuar" (`tipHint`, con la tecla real). A pedido, en los textos los monitores se llaman **cajas**.
- **Minúsculas**: la fuente pixel ahora tiene minúsculas (con tildes, ñ y ü) y `normalizeText` ya no pasa todo a mayúsculas. Los textos se ven como están escritos: diálogos, menús, consejos y créditos se leen más cómodos. El HUD, el logo y los carteles que estaban escritos en mayúscula siguen así. Las minúsculas con cola (g, j, p, q, y) usan la octava fila de la celda.
- **Globo de Santi**: "¡Ahí están mis chicas!" va arriba de la cabeza de Santi (`SPEECH_BOTTOM`), sin taparle la cara.

## 2026-12-24 · Controles táctiles (celular y tablet)
- **Fuente de entrada nueva** (`TouchSource`, `src/core/input/`): maneja al jugador 1 junto con el teclado y el joystick. Escucha Pointer Events de dedos y lápiz; el mouse sigue siendo del navegador. Cada dedo toma el control donde apoyó y lo sigue manejando aunque se deslice afuera, así no se corta la carrera si el pulgar se corre. Un toque que empieza y termina entre dos pasos cuenta igual, como en el teclado.
- **Distribución** (`touchLayout`, pura y testeada): cruz abajo a la izquierda, botón Saltar abajo a la derecha y pausa arriba a la derecha. Los tamaños son relativos al alto de la pantalla, con tope (`maxDpadRadius` 78 px CSS): en una tablet de 11" salían enormes y el pulgar mide lo mismo en cualquier pantalla. La cruz tiene zona muerta en el centro y sectores de 67,5°: las diagonales dan dos direcciones y lo casi horizontal da una sola, así se corre sin agacharse.
- **Dibujo** (`TouchOverlay`, `src/ui/`): un canvas transparente encima del juego, en píxeles de la ventana igual que los dedos. No depende de cada escena: los menús, el título y la pausa se usan con la misma cruz y Saltar. Los botones son tenues (relleno 18 %, flechas 42 %) para no distraer, y lo apretado se ilumina. Se ve en pantallas táctiles (`pointer: coarse`) o desde el primer toque. Con el celular parado cubre todo y pide girarlo.
- **Pantalla completa**: se pide al *levantar* el dedo (`TouchSource.onRelease`): en el celular, apoyar el dedo no cuenta como gesto del usuario y el navegador rechazaba el pedido, así que el juego quedaba chico debajo de la barra del navegador. Si se sale (gesto de atrás), el próximo toque la vuelve a poner, salvo que se la apague en Opciones (`fullscreen.want`). Después bloquea la orientación apaisada donde se puede (iPhone no lo permite y queda el cartel de girar). El primer toque también destraba el audio.
- **App en la pantalla de inicio**: `manifest.webmanifest` con `display: fullscreen` y `orientation: landscape` e íconos `icon-192/512.png` (la carita del favicon). Agregado a la pantalla de inicio, abre como juego, sin barras.
- **Textos**: con controles táctiles, los consejos nombran los botones (←, →, ↓, Saltar, II) en vez de teclas, el aviso dice "Tocá Saltar para continuar" y el título "Tocá Saltar" (`services().touch.active()`).

## 2026-12-24 · Analógico flotante y salto en toda la mitad derecha
- A pedido, la cruz se cambió por un **analógico**. La pantalla se parte en dos (`TOUCH.stickZone` 0,5): un dedo que apoya en la mitad izquierda maneja el analógico y uno en la mitad derecha salta. La pausa sigue en su botón de arriba a la derecha, que tiene prioridad. Así no hace falta apuntarle a un botón con el pulgar.
- **Flotante** (`touchStart`/`touchMove`, puros): si el dedo apoya sobre el aro en reposo, el centro queda en el aro (empujar el borde ya da dirección); si apoya en otro lado, el aro aparece debajo del dedo. Si el dedo se pasa del aro, el aro lo sigue, así volver para el otro lado es inmediato. Al soltar, vuelve a su lugar de reposo abajo a la izquierda.
- **Direcciones**: el juego usa direcciones, no intensidad. La dirección sale del ángulo de la perilla, con zona muerta (30 % del radio) y sectores de 67,5°: las diagonales dan dos direcciones y lo casi horizontal una sola.
- El botón Saltar se sigue dibujando en su lugar para que se sepa qué hace la mitad derecha, y se ilumina con cualquier toque de ese lado.

## 2026-12-25 · Jefes más cortos, barra de vida, camión que se deja pegar, Alaska junta croquetas y actos abiertos
- **Vida de los jefes**: de 8 golpes a **5** (`BOSS.hp`). El final tiene la suya (`FINAL.hp` 6, `maxHp`): dos golpes por fase (`stage2At` 4, `stage3At` 2). Los momentos en que cada jefe se pone más bravo se ajustaron en proporción (doble arpón, terrones, dos cubiertas y tejas desde los 3 golpes que le quedan). `rage` usa `maxHp`.
- **Barra de vida** (`bossHealth`, puro, + `BossHealthBar`, `src/ui/`): arriba al centro, sobre un fondo oscuro, con el nombre del jefe y un casillero rojo por golpe que le falta. El casillero recién perdido titila en blanco (fijo con "reducir destellos"). Se ve desde que el jefe está listo para pelear hasta que explota.
- **Camión del Túnel**: casi no se le podía pegar. La ruta arrastraba demasiado (2,2 a 3 px/frame) y La Aspiradora se asomaba poco tiempo, en una zona chica. Ahora la ruta arrastra 1,2 a 1,6, y **mientras La Aspiradora se asoma el camión afloja** (`leanScroll` 0,3): es la señal de que hay que ir a pegarle. Además se asoma más tiempo (140 a 105 frames), el camión se arrima más (`leanBack` 95) y la zona del golpe es más grande (`weakHalfWidth/Height` 18). Con un bot que juega como una persona, pasó de 6 de 22 ventanas aprovechadas a 8 de 12.
- **Aspiradora gigante mareada**: la zona del golpe era solo el medio de la tapa; llegando de costado, el borde del cuerpo rebotaba antes. Ahora es toda la tapa (sigue habiendo un solo golpe por ventana).
- **Alaska junta croquetas** al pasar por encima (las del nivel y las desparramadas); suman al contador de Arenita. No rompe cajas ni activa tazones.
- **Etapa de pruebas**: `UNLOCK_ALL_ACTS` (`src/config.ts`) deja elegir cualquier acto desde "Elegir acto" sin haber terminado el anterior. El guardado sigue anotando lo terminado; cuando esté todo probado, se pone en `false`.

## 2026-12-25 · Oclusión ambiental y sombras de contacto
- **Oclusión ambiental horneada** (`computeOcclusion`, puro, `src/art/tiles/ambientOcclusion.ts`): al cargar el nivel se mira, en una grilla de 4 px, qué parte del entorno de cada punto de aire es sólida (radio 14 celdas, con tabla de sumas para que sea O(1) por celda). Desde 0,2 de sólido empieza a oscurecer, y llega al máximo (alfa 0,7) con 0,68, con una curva suave. Encima de un piso plano queda un degradé de unos 30 px; los rincones, la base de las paredes y lo de abajo de las salientes quedan más oscuros. Afuera del nivel cuenta como aire (los bordes no se oscurecen). Tarda unos 50 ms en el acto más grande.
- `renderOcclusion` (`src/ui/`) la sube como una textura chica (una celda por píxel) agrandada con **filtro suave**, para que el degradé no se vea escalonado. Va entre la decoración de atrás y el suelo (profundidad -2,3): oscurece el fondo y la decoración junto al terreno, pero no al terreno ni a los personajes. Color: negro violáceo, para que las sombras tomen el tono del ambiente.
- **Sombras de contacto** (`contactShadow`, puro, + `ShadowRenderer`): una elipse oscura en el piso, debajo de Arenita, Alaska, El Jefe en la carrera y los enemigos. En el aire se achica y se aclara con la altura (hasta 64 px), así se ve dónde van a caer. No se dibuja en paredes, techos ni loops (más de 40°), ni colgada, bajo el agua o muerta.

## 2026-12-25 · Iluminación por zona y partículas del ambiente
- **Luz de cada zona** (`ZONE_LIGHTING`, puro, `src/art/fx/zoneLighting.ts`). Cada zona tiene tres cosas:
  - un **tono** que se multiplica sobre toda la escena (Costanera cálida de atardecer, Túnel frío, Techos azulado de noche, Casa cálida; las de día casi sin cambio);
  - un **viñeteado** suave en las esquinas;
  - el **resplandor** de sus luces: faroles, lámparas del túnel y de la casa, ventanas y claraboyas de los techos. De día son tenues; al atardecer, de noche y bajo techo, fuertes.
- **Dónde van las luces:** `findLights` reconoce cada figura de luz por su tile de arriba a la izquierda (los actos colocan las figuras enteras y sin espejar) y suma la posición de la bombita, anotada a mano por figura (`LampDef.points`).
- **Dibujo** (`LightingRenderer`): tono con mezcla *multiply*, resplandores con mezcla *add* (atraviesan el tono, como una luz de verdad) y viñeteado, por encima del mundo y el agua (profundidad 7,6 a 7,95) y debajo del globo de Santi, el HUD y los carteles. Las texturas de resplandor y viñeteado son degradés con filtro suave. Las luces fuera de pantalla no se dibujan.
- **Partículas del ambiente** (`AmbientParticles`, puro y con semilla, `src/game/fx/ambientParticles.ts`):
  - Qué flota en cada zona: pétalos de lapacho en la Costanera y el Centro, hojas en Barrancas, polvo en el Túnel, luciérnagas que titilan en los Techos, panaderos que suben con el viento en Vicoer y motas doradas al sol en la Casa.
  - Viven alrededor de la cámara: lo que sale por un borde vuelve a entrar por el otro, así siempre hay sin crear ni borrar nada.
  - Avanzan en el paso fijo y se congelan en la pausa. `ParticleRenderer` no dibuja las que quedan dentro del suelo; las que brillan (luciérnagas, motas) llevan un halo que suma luz.
