# Arenita y Alaska, vuelta a casa — Game Design Document

> Documento vivo. Fuente de verdad del diseño. Las decisiones tomadas sobre la marcha van en `docs/DECISIONES.md`.

## 1. Resumen

| | |
|---|---|
| Género | Plataformas 2D de alta velocidad (momentum, pendientes, loops, spin dash, compañero por IA) |
| Inspiración | Jugabilidad de los plataformas clásicos de 16 bits. **Inspirado en, no copia**: todo el arte, audio, nombres y personajes son originales |
| Plataforma | Navegador de PC (Chrome, Firefox). Teclado y gamepad. Publicado en GitHub Pages |
| Resolución interna | 424×240 (16:9), escalado entero, sin suavizado |
| Idioma | Español rioplatense ("¡Vamos, Arenita!", "¡Llegaste!") |
| Tono | Humor cálido y cotidiano con sabor entrerriano: calor de verano, chicharras, mate, mosquitos, el río |

### Premisa

Arenita (una gata) y Alaska (una perra) se alejaron de casa y terminaron en la otra punta de **Paraná, Entre Ríos**. Tienen que volver al **barrio Vicoer**, donde las espera **Santi**, su humano. Cada acto es un tramo del camino de vuelta. Al final de cada acto está Santi en la puerta de casa (cumple el rol del cartel de fin de nivel). En la última zona entran a la casa y enfrentan a la villana final, **La Aspiradora**.

> Privacidad: el repo es público. No se incluyen direcciones, calles ni fotos reales. Solo el nombre del barrio y la ciudad.

## 2. Personajes

### Arenita — protagonista (jugable)
- Gata **calicó/tricolor diluida** de proporciones reales (no chibi): pelaje moteado con manchas grandes gris cálido, gris oscuro y durazno apagado.
- Cabeza gris con una franja durazno entre los ojos y una mancha durazno en la mejilla; orejas grandes grises con interior rosa.
- Hocico, mentón y un babero grande blancos que bajan al pecho. Cuatro patas con "medias" blancas (arriba durazno o gris).
- Ojos verdes almendrados. Nariz rosa.
- Cuerpo robusto, panza blanca, cola mediana anillada (gris y durazno) con la punta gris oscura; de pie la cola cuelga y se curva.
- Personalidad: fiaca cuando está quieta (idle: se echa, bosteza, panza arriba), explosiva cuando corre. **Le encanta comer** (ver §5.1, el tazón).
- Animaciones: idle (+ variantes de aburrimiento), caminar, correr, carrera a velocidad máxima (pose distinta), salto de gata (impulso con las manos recogidas, vuelo estirada, caída con las manos adelante; **no** se hace bolita al saltar), rodar hecha bolita, spin dash (agazapada moviendo la cola), derrape, mirar arriba/abajo, empujar, balanceo en el borde, herida, muerte, festejo, **comer del tazón** (agachada, con la cola moviéndose).

### Alaska — compañera (IA)
- Perra negra de pelo largo y esponjoso, mediana, tipo pastor (ovejero belga / mestiza).
- Orejas semi-erguidas con puntas que caen, cola larga muy peluda, ojos marrones dulces, melena en el pecho.
- Fiel, buenísima, un poco torpe. **Le encanta jugar con la pelota** (ver §4.1). Comportamiento detallado en §4.

### Santi — meta de cada acto (no jugable)
- Pelo largo ondulado castaño oscuro, por debajo de los hombros.
- Anteojos redondos de marco oscuro, bigote y barba tupidos, sonrisa grande.
- Expansor negro en la oreja.
- Buzo verde oliva tipo waffle (alternativa: remera negra o blanca).
- Espera en la puerta **con un tazón de comida en la mano**. Al llegar Arenita: se agacha, apoya el tazón, Arenita come, las acaricia → tabla de puntaje (ver §5.2).
- Frases: "¡Ahí están mis chicas!", "¡Adentro, que hace calor!", "¡Llegaste!".

### Villanos
- **La Aspiradora**: robot aspiradora malvado que llenó la ciudad de máquinas. Pilotea una máquina distinta en cada jefe.
- **La Banda de Gatos del Barrio**: callejeros aliados con La Aspiradora a cambio del territorio.
  - **El Jefe**: grandote, tuerto, oreja mordida. Rival recurrente; cutscenes entre zonas; carrera y jefe en Zona Techos.
  - **Secuaces**: el Flaco (rápido), el Gordo (embiste), el Tirador (tira cosas desde arriba). Mini-jefes / enemigos especiales.
  - En el final, la banda se da vuelta y ayuda (ver DECISIONES).

### Estilo de arte
- Pixel art 16 bits, paleta limitada por personaje. Los personajes respetan las hojas de referencia que dio el usuario (aspecto, colores, proporciones), adaptadas a pixel art; no se usan ilustraciones en el juego.
- Los sprites rotan suave siguiendo la superficie (rampas, loops, paredes).
- Personajes ~32–48 px de alto. Correr: 8+ cuadros.
- **Arte generado por código**: sprites dibujados por código ("títeres" de primitivas sobre un raster de paleta indexada, ver `docs/SPRITES.md`), convertidos a texturas/spritesheets. Pipeline de reemplazo: cualquier sprite puede sustituirse por un PNG en `public/sprites/` con el mismo nombre/clave de animación sin tocar la lógica.

## 3. Física y control

Física **propia** al estilo de los clásicos de 16 bits (referencia: *Sonic Physics Guide*, Sonic Retro). No se usa la física arcade de Phaser.

- Paso fijo **60 Hz** con acumulador; render desacoplado.
- **Ground speed** + ángulo de suelo. En el piso, `xsp = gsp·cos(θ)`, `ysp = gsp·−sin(θ)`.
- Sensores de piso (A/B), pared (E/F), techo (C/D) sobre **height masks** por tile (16×16) → pendientes, curvas, loops de 360°, paredes y techo.
- Modos de ángulo: piso, pared derecha, techo, pared izquierda.
- Constantes iniciales (px/frame), todas en un único archivo ajustable:

| Constante | Valor |
|---|---|
| Aceleración | 0.046875 |
| Desaceleración | 0.5 |
| Fricción | 0.046875 |
| Velocidad máxima (correr) | 6 |
| Gravedad | 0.21875 |
| Salto | 6.5 |
| Salto corto (al soltar) | 4 |
| Slope factor (normal) | 0.125 |
| Slope factor rodando (subida / bajada) | 0.078125 / 0.3125 |
| Aceleración aérea | 0.09375 |
| Fricción rodando | 0.0234375 |
| Desaceleración rodando | 0.125 |
| Velocidad máx. rodando | 16 |
| Velocidad mínima para pegarse a paredes/techo | 2.5 |
| Control lock al resbalar | 30 frames |
| Tope de velocidad vertical | 16 |

- Rodar (abajo en movimiento), spin dash (abajo + salto repetido para cargar), salto con hitbox de ataque.
- Capas de colisión A/B con interruptores (para loops), plataformas atravesables desde abajo, plataformas móviles, resortes, rampas lanzadoras, aceleradores.
- **Cámara**: ventana de seguimiento horizontal, look-ahead según velocidad, retraso vertical, mirar arriba/abajo, límites por nivel, lag al soltar spin dash.
- **Debug (F1)**: sensores, hitboxes, ángulo, velocidades, FPS. **Modo vuelo libre** para recorrer niveles.

### Controles
| Acción | Teclado | Gamepad |
|---|---|---|
| Moverse | Flechas / WASD | D-pad / stick izquierdo |
| Saltar | Z / Espacio / J | A/Cruz, B/Círculo, X/Cuadrado |
| Pausa | Enter / Esc | Start |
| Pantalla completa | F | — |
| Debug | F1 | — |

- Remapeo de teclas en Opciones.
- Táctil: no prioritario. La capa de input abstrae fuentes (`InputSource`) para agregarlo después.

## 4. Alaska: IA de la compañera

- **Sigue a Arenita reproduciendo sus entradas con retraso**: buffer circular de 16 frames de inputs y posiciones.
- Correcciones: si está lejos acelera hacia Arenita; si hay una pared delante, salta.
- **Ataca**: su salto/giro daña enemigos y jefes; los puntos suman a la partida.
- **Nunca muere**. Si recibe daño, rebota y sigue. Si cae a un pozo, queda muy lejos o se traba: desaparece y **vuelve a entrar** desde el borde de pantalla, bajando desde arriba colgada de una bolsa de supermercado como paracaídas.
- **No agarra croquetas ni rompe monitores**: se porta bien. Los objetos son todos para Arenita.
- **Ladrido**: si Arenita se queda quieta un rato o hay un enemigo débil cerca, ladra y aturde enemigos débiles en un radio chico. Cooldown largo.
- **Modo 2 jugadores**: el jugador 2 toma a Alaska (gamepad 2 o teclado numérico: 4/6/8/5 y 0 para saltar). Sin input 5 segundos → vuelve la IA.
- Se dibuja **detrás** de Arenita.

### 4.1 Evento "pelota"

A Alaska le encanta la pelota, y a veces se olvida de todo lo demás.

- **Disparo**: objetos `pelota` colocados en Tiled (zonas de disparo). **1 o 2 por acto**, siempre en tramos tranquilos. Cada trigger se dispara una sola vez por acto.
- **Secuencia**:
  1. Desde un costado de la pantalla (el opuesto al sentido de avance) entra una pelota rebotando.
  2. Alaska **deja de seguir a Arenita** y corre a buscarla.
  3. Juega durante ~5 segundos: la persigue, la muerde, la revolea, mueve la cola.
  4. "Se da cuenta": se queda dura, signo de exclamación, **animación de sorpresa**.
  5. Suelta la pelota (que sigue rodando y desaparece fuera de cámara) y **vuelve corriendo** para reengancharse al seguimiento normal con el buffer de inputs.
- **Mientras está distraída no ataca ni ladra**: el jugador tiene que notar que la extraña.
- Si se aleja demasiado, se aplica la **regla de reaparición de siempre** (bolsa-paracaídas), y el evento termina.
- **Nunca durante jefes ni persecuciones**: si hay un jefe o persecución activos, el trigger se ignora; si empieza uno durante el evento, el evento se cancela y Alaska vuelve de inmediato.
- No se dispara si Alaska está reapareciendo ni si la controla el jugador 2 (ver DECISIONES).
- **Bonus opcional**: si la pelota golpea a un enemigo mientras rebota, lo elimina (puntos como si lo hubiera eliminado Alaska).
- **Constantes ajustables** (`src/entities/companion/ballConstants.ts`), valores iniciales:

| Constante | Valor inicial |
|---|---|
| Duración del juego con la pelota | 300 frames (5 s) |
| Duración de la animación de sorpresa | 40 frames |
| Velocidad horizontal de la pelota | 2.5 px/frame |
| Velocidad del rebote inicial | 4 px/frame |
| Gravedad de la pelota | 0.21875 px/frame² |
| Restitución del rebote | 0.75 |
| Máximo de eventos por acto | 2 |
| Separación mínima entre eventos | 1800 frames (30 s) |
| Pelota mata enemigos (bonus) | sí (flag) |

## 5. Objetos y sistemas

- **Croquetas** (anillos): al recibir daño se desparraman (hasta 32) y se pueden recuperar unos segundos. Daño con 0 croquetas = vida perdida. Cada 100 croquetas = vida extra.
- **Resortes** (amarillo y rojo, hacia arriba o laterales), **aceleradores**, **rampas lanzadoras**, **plataformas móviles** y **pinches**. Alaska usa resortes, aceleradores y rampas; los pinches no la lastiman.
- **Monitores** (bolsitas de alimento con el premio en la etiqueta), se rompen saltando encima o rodando contra ellos; desde abajo son techo:
  - Croquetas ×10
  - Collar escudo (absorbe un golpe)
  - Pantuflas veloces (velocidad aumentada 20 s)
  - Invencibilidad (estrellitas alrededor + música especial, 20 s)
  - Vida extra (cara de Arenita)
- **Checkpoint**: **tazón de comida para gatos** que se llena de croquetas (ver §5.1).
- **Puntaje**: enemigos (combo encadenado sin tocar el piso: 100, 200, 500, 1000…), bonus de tiempo, bonus de croquetas, bonus de combos.
- Vidas, continues, game over. Límite de 10 minutos por acto.
- Enemigo eliminado → nubecita y se libera un bichito (mariposa, pajarito) que se va volando; los puntos suben donde estaba. Rodando, saltando, con spin dash o invencible se los elimina (y cayendo encima se rebota); si no, lastiman. Los aturdidos por el ladrido de Alaska no lastiman. Alaska y la pelota también los eliminan (100 puntos cada uno, fuera del combo).
- **Fin de acto**: Arenita llega a Santi → recibimiento con tazón → Arenita come → tabla de puntaje (ver §5.2).
- **Etapa especial** (fase tardía): llegar a la meta con 50+ croquetas → globo aerostático para juntar **7 ovillos de lana**. Los 7 desbloquean el final verdadero.

### 5.1 El tazón de Arenita (checkpoint)

Los checkpoints son un **tazón de comida balanceada para gatos**.

- **Activación**: al pasar, el tazón se llena de croquetas con una animación (las croquetas caen y se apilan) y un sonido de **"crunch"**. Queda lleno para el resto del acto y marca el punto de reaparición.
- **No frena**: se activa a cualquier velocidad, incluso rodando o en el aire, **sin modificar la velocidad ni el estado de Arenita**. La detección es por barrido entre el paso anterior y el actual, para que a velocidad máxima no se lo "saltee".
- **Comer**: si Arenita está quieta, sin input, cerca de un tazón ya activado durante un rato (~1 s), se agacha y come (idle especial). Cualquier input la saca de la animación al instante. Es puramente cosmético: no da croquetas ni puntos.
- Alaska no activa tazones (como no agarra croquetas).

### 5.2 Llegada a Santi

Al final de cada acto Santi espera en la puerta **con un tazón en la mano**.

1. Arenita toca la zona de meta → el cronómetro se detiene en ese instante (la animación no afecta el bonus de tiempo).
2. Arenita frena y se acerca sola (control tomado por el juego). Santi se agacha y apoya el tazón: "¡Ahí están mis chicas!".
3. Arenita **come** (~2 s, con crunch); Alaska se sienta al lado moviendo la cola.
4. Santi las acaricia y aparece la **tabla de puntaje**.

Saltar con el botón de salto acelera la secuencia después del primer segundo.

## 6. Zonas

Cada zona: 2 actos (el 2 termina con jefe), paleta propia, parallax multicapa, tileset propio, 3–4 enemigos característicos, al menos un gimmick único. Total: 7 zonas, 13 actos (la Zona Casa tiene un único acto con el jefe final).

| # | Zona | Ambientación | Gimmicks | Enemigos típicos | Jefe |
|---|---|---|---|---|---|
| 1 | **Costanera** | Costanera del Paraná al atardecer: barandas, escalinatas, bancos, pescadores, lanchas | Camalotes flotantes como plataformas, agua con burbujas (sin ahogo: bajo el agua se ponen antiparras y snorkel). Tutorial | Mini aspiradoras, mosquitos, pescados robot, palomas | La Aspiradora en lancha con arpón |
| 2 | **Barrancas** | Barrancas y Parque Urquiza: escaleras de piedra, árboles, miradores, puentes, cascadas | Pendientes enormes, loops, puentes de madera que ceden | Mini aspiradoras, palomas, ratas, chicharras robot | Cortadora de pasto gigante que baja la pendiente |
| 3 | **Túnel** | Túnel bajo el río (inspirado en el Subfluvial) | Tubos a toda velocidad, loops en túnel, autos como peligro, filtraciones de agua | Cucarachas, ratas, mini aspiradoras | Persecución contra camión robot |
| 4 | **Centro** | Calles del centro | Baldosas flojas que salpican, semáforos que habilitan pasos, toldos que rebotan, carritos de super como plataformas móviles | Palomas, bolsas de basura, ratas | Colectivo blindado / carrito gigante |
| 5 | **Techos** (noche) | Tejados, chapas, tanques, antenas, luna grande, chicharras | Cables tendidos para deslizarse, carrera contra el Jefe de la banda | Chicharras robot, gatos secuaces, palomas | El Jefe de la banda, sobre un tanque de agua |
| 6 | **Vicoer** | El barrio: casas de cooperativa con rejas y jardincitos, la plaza | Toboganes-loop, hamacas que lanzan, subibajas, arenero que frena, perros tras la reja, mangueras. La casa de Santi se acerca en el fondo | Aspersores, gatos secuaces, bolsas de basura, perros tras la reja (obstáculo) | La Aspiradora en la plaza + la banda |
| 7 | **Casa** (final) | Piso de granito blanco con puntos negros, paredes blancas, muebles de madera oscura, alfombra tejida redonda azul/marrón, plato verde y bowl rojo de Alaska, mesa con mantel de globos | Pantuflas gigantes como plataformas | Mini aspiradoras | La Aspiradora gigante (succión, pelusa, embestida) |

## 7. Enemigos y jefes

Enemigos con patrones claros y telegrafiados:
- Mini aspiradoras robot (patrullan)
- Mosquitos (persiguen en zigzag)
- Chicharras robot (chirrido que aturde)
- Palomas (picada)
- Ratas (corren y dan media vuelta)
- Cucarachas (trepan paredes)
- Bolsas de basura (saltan)
- Aspersores de jardín (disparan agua)
- Pescados robot (saltan del agua)
- Perros tras la reja (ladran y empujan; no se matan)
- Gatos secuaces

Jefes: 6–8 golpes, patrones que se aceleran al perder vida, ventanas de golpe claras, invulnerabilidad breve tras cada golpe, escena de entrada.

## 8. Final

Arenita y Alaska vencen a La Aspiradora, Santi abre la puerta, escena final de las tres en la alfombra/el sillón. Créditos. Final alternativo (verdadero) con los 7 ovillos.

## 9. Técnica

- Vite + TypeScript strict + Phaser 3 (render, escenas, input base, audio, cámara). Física de personajes propia.
- Niveles en Tiled (`.tmj`): capas de colisión, decoración frente/fondo, objetos. Height masks derivadas de tiles.
- Audio chiptune y efectos sintetizados (Web Audio, secuenciador propio). Volúmenes música/efectos separados.
- Guardado en localStorage: progreso, desbloqueos, opciones, mejores tiempos.
- Deploy: GitHub Actions → GitHub Pages en cada push a `main`.
- Objetivo: 60 FPS estables en PC/notebook común. Pooling, culling, atlas.
- Tests: Vitest para lógica pura. Nivel sandbox con todos los gimmicks.

## 10. Definición de terminado

- Se juega de principio a fin desde la URL de GitHub Pages, con teclado o gamepad.
- 7 zonas, 13 actos, 7 jefes, título, menús, guardado, música y efectos originales.
- La física se siente rápida, fluida, con momentum; loops y pendientes funcionan bien.
- Alaska acompaña y ayuda sin estorbar.
- Llegar a Santi se siente como una recompensa.
