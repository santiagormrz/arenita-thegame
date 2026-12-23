# Plan de desarrollo

Una fase por sesión. Al terminar: build verde, juego corriendo, commit `fase-N: …`, este archivo actualizado, resumen de qué probar. **Esperar OK antes de la siguiente fase.**

Leyenda: `[x]` hecho · `[ ]` pendiente · `[~]` parcial.

---

## Fase 1 — Base del proyecto ✅
- [x] `CLAUDE.md`, `docs/GDD.md`, `docs/PLAN.md`, `docs/DECISIONES.md`
- [x] Vite + TypeScript strict + Phaser 3
- [x] Workflow de GitHub Actions que buildea y publica en GitHub Pages en cada push a `main`
- [x] Canvas 424×240 con escalado entero pixel perfect, centrado, sin suavizado, recalculado al redimensionar
- [x] Loop de simulación a paso fijo 60 Hz con acumulador (tope de pasos por frame)
- [x] Input unificado teclado + gamepad con acciones abstractas, flancos por paso fijo, bindings remapeables, soporte de 2 jugadores
- [x] Escena de prueba: cuadrado que se mueve con el input, indicadores de acciones, F = pantalla completa, F1 = overlay (FPS, ticks)
- [x] Vitest con tests del loop y del input; ESLint

**Criterios de aceptación**
- `npm ci && npm run build` pasa; `npm test` pasa; `npm run lint` y `npm run typecheck` sin errores.
- `npm run dev` muestra la escena escalada en múltiplos enteros, sin blur, en Chrome y Firefox.
- Flechas/WASD y gamepad mueven el cuadrado; Z/Espacio/J lo hace "saltar" (flash); F alterna pantalla completa; F1 muestra el overlay.
- Al hacer push a `main` el sitio queda publicado en `https://<usuario>.github.io/arenita-thegame/` (requiere Pages → Source: GitHub Actions).

## Fase 2 — Motor de física ✅
- [x] Constantes centralizadas (`src/physics/constants.ts`: física y cámara)
- [x] Tiles con height masks; ángulo medido localmente sobre la máscara (`src/physics/collision/`)
- [x] Sensores piso (A/B), techo (C/D) y pared (E/F); modos de ángulo (piso, pared der., techo, pared izq.)
- [x] Ground speed, aceleración, desaceleración, fricción, slope factor
- [x] Salto variable, control aéreo, rozamiento del aire, aterrizaje con ground speed según ángulo
- [x] Caída de paredes/techo con poca velocidad, resbalar en pendientes empinadas, control lock
- [x] Rodar y spin dash
- [x] Capas de colisión A/B con interruptores; plataformas atravesables
- [x] Cámara clásica (ventana, look-ahead, retraso vertical, mirar arriba/abajo, límites, lag de spin dash)
- [x] Overlay debug completo (sensores, hitbox, ángulo, velocidades, capa, estado) y modo vuelo libre (F2)
- [x] Nivel de pruebas en grises: loma, plataformas atravesables, bloque, pendientes 22.5°/45°, loop, túnel con techo, pozo, medio tubo
- [x] Tests de height masks, sensores, física, cámara, interruptores y recorridos del sandbox

**Criterios de aceptación**
- [x] El personaje recorre el loop completo con la velocidad de la bajada o con spin dash (test + navegador).
- [x] Sin velocidad se cae de la pared del loop y no se traba (test).
- [x] El spin dash lo lanza; salto corto/largo controlable (test).
- [x] En el medio tubo sube por la pared rodando y, lento, resbala hasta el fondo (test).
- [x] 60 FPS en el navegador; `npm run check` verde.
- [ ] **Se siente bien al jugarlo**: pendiente de prueba del usuario. No avanzar a la Fase 3 sin su OK; los ajustes se hacen en `src/physics/constants.ts`.

## Fase 3 — Arenita
- [x] Pipeline de sprites por código (matriz + paleta → textura/spritesheet) con reemplazo por PNG
- [x] Todas las animaciones (idle y aburrimiento, caminar, correr, carrera máxima, bolita, spin dash, derrape, mirar arriba/abajo, empujar, borde, herida, muerte, festejo)
- [x] Máquina de animación conectada a los estados de física (velocidad de animación según ground speed, rotación según ángulo)
- [x] Visor de sprites (F3) y exportación a PNG (`npm run sprites:export`)
- [ ] Se ve y se siente bien al jugarlo (revisión del usuario)

## Fase 4 — Alaska
- [x] Sprites y animaciones
- [x] IA: buffer de 16 frames, correcciones de distancia y paredes
- [x] Ataque con salto/giro (`canAttack`; el daño se conecta en la Fase 6); ladrido con cooldown
- [x] Reaparición con bolsa-paracaídas; nunca muere
- [x] Modo 2 jugadores con vuelta a la IA por inactividad
- [x] Dibujado detrás de Arenita; tests de la IA de seguimiento
- [x] **Evento "pelota"** (GDD §4.1): pelota rebotando que entra por un costado, Alaska la persigue, juega ~5 s, sorpresa y vuelta al seguimiento
- [x] Constantes de la pelota centralizadas y ajustables (duración, sorpresa, velocidad, rebote, máximo por acto, separación mínima, flag de bonus)
- [x] Bonus opcional: la pelota elimina enemigos al rebotar (detrás de un flag; se conecta con los enemigos en la Fase 6)
- [x] Trigger de pelota colocable por código en el nivel sandbox (en la Fase 7 pasa a leerse desde Tiled)

**Criterios — evento pelota**
- Al cruzar un trigger, la pelota entra rebotando desde el costado opuesto al avance; Alaska deja de seguir a Arenita y va hacia ella.
- Alaska juega con la pelota durante la duración configurada, hace la animación de sorpresa, suelta la pelota y vuelve a reengancharse al seguimiento sin trabarse.
- Mientras está distraída **no ataca ni ladra** (test).
- Si se aleja más que la distancia de reaparición, reaparece con la bolsa-paracaídas y el evento termina (test).
- Con jefe o persecución activos el trigger se ignora; si empiezan durante el evento, se cancela (test).
- Cada trigger se dispara una sola vez; se respetan el máximo por acto y la separación mínima (test).
- No se dispara con Alaska reapareciendo ni controlada por el jugador 2.
- Cambiar las constantes cambia el comportamiento sin tocar otra lógica.

## Fase 5 — Objetos
- [x] Croquetas (y dispersión al recibir daño, recuperables por tiempo)
- [x] Monitores: croquetas ×10, collar escudo, pantuflas veloces, invencibilidad, vida extra
- [x] Resortes, aceleradores, rampas lanzadoras, plataformas móviles, pinches
- [x] Vidas, muerte, reaparición en checkpoint, vida extra cada 100 croquetas (HUD mínimo en el sandbox; el definitivo en la Fase 9)
- [x] **Checkpoint = tazón de Arenita** (GDD §5.1): se llena de croquetas con animación y evento de sonido "crunch" (sonido provisorio)
- [x] Animación idle especial: Arenita se agacha y come cerca de un tazón activado

**Criterios — tazón**
- El tazón se activa al pasar a cualquier velocidad (probado hasta la velocidad máxima de rodar, 16 px/frame), rodando y en el aire, sin "saltearlo" (detección por barrido, test).
- Activarlo **no cambia** la ground speed, la velocidad X/Y ni el estado de Arenita (test: valores idénticos antes y después del paso).
- Animación de llenado + evento de sonido `crunch` (con sonido provisorio; el definitivo en la Fase 10).
- Al morir, Arenita reaparece en el último tazón activado.
- Quieta y sin input cerca de un tazón activado durante ~1 s → come; cualquier input la saca al instante. No da croquetas ni puntos.
- Alaska no activa tazones, no agarra croquetas y no rompe monitores (los atraviesa sin interactuar; test).

## Fase 6 — Enemigos
- [x] Sistema base (pool, culling, hitbox, estado, muerte con bichito liberado)
- [x] Enemigos de la Zona Costanera (mini aspiradora, mosquito, pescado robot, paloma)
- [x] Puntos y combos encadenados en el aire

## Fase 7 — Pipeline de niveles + Zona Costanera
- [x] Carga de `.tmj` de Tiled (capas de colisión A/B, decoración, objetos) — formato en `docs/NIVELES.md`
- [x] Parallax multicapa, tileset de la zona
- [x] Agua: física subacuática, burbujas, camalotes (**sin ahogo**: antiparras y snorkel, ver DECISIONES)
- [x] Actos 1 y 2 (generados por código en `scripts/levels/` → `public/levels/*.tmj`, editables en Tiled)
- [x] Santi como meta + animación de recibimiento + tabla de puntaje
- [x] **Llegada con tazón** (GDD §5.2): Santi espera con un tazón en la mano; Arenita come antes de la tabla de puntaje
- [x] Objetos de Tiled `tazon` (checkpoint) y `pelota` (trigger del evento de Alaska) leídos desde los `.tmj`
- [x] 1 o 2 triggers `pelota` por acto de la Costanera, en tramos tranquilos
- [x] Extra pedido: render a 2× (canvas 848×480) y personajes con el doble de detalle según la referencia nueva

**Criterios — llegada y objetos de Tiled**
- Al tocar la meta el cronómetro se detiene; la secuencia (Santi se agacha, apoya el tazón, Arenita come ~2 s, Alaska se sienta moviendo la cola, caricias) termina en la tabla de puntaje.
- El botón de salto acelera la secuencia después del primer segundo.
- Los tazones y triggers de pelota colocados en Tiled aparecen y funcionan igual que en el sandbox.

## Fase 8 — Jefes y cutscenes
- [x] Framework de jefes (fases, vida, invulnerabilidad, entrada, derrota)
- [x] Jefe Costanera: La Aspiradora en lancha con arpón
- [x] Sistema simple de escenas cortas entre zonas
- [x] Los jefes y persecuciones marcan el estado que bloquea el evento "pelota" (verificado en el jefe de la Costanera)

## Fase 9 — Interfaz y flujo
- [x] Título, menú, selección de zona con desbloqueos, pausa
- [x] Opciones: volúmenes, remapeo, pantalla completa, reducir destellos
- [x] HUD (croquetas, tiempo, puntaje, vidas), transiciones
- [x] Game over, continues, guardado en localStorage

## Fase 10 — Audio
- [x] Motor chiptune (secuenciador + síntesis) y efectos
- [x] Temas: título, cada zona, jefe, invencibilidad, game over, fin de acto
- [x] Efectos: crunch del tazón, rebote de la pelota, sorpresa de Alaska (además de los de siempre)

## Fase 11 — Zonas 2 a 6 (una por sesión)
- [x] 11a Barrancas (2 actos, puentes que ceden, ratas y chicharras robot, jefe cortadora de pasto, tema propio)
- [x] 11b Túnel (2 actos, tubos, autos, filtraciones, cucarachas que trepan, persecución del camión robot, tema propio)
- [x] 11c Centro (2 actos, baldosas flojas, semáforos, toldos, carritos de súper, bolsas de basura, colectivo blindado, tema propio)
- [x] 11d Techos (2 actos de noche, cables para deslizarse, gatos secuaces Flaco/Gordo/Tirador, carrera contra El Jefe en el acto 1, El Jefe sobre el tanque de agua, tema propio)
- [x] 11e Vicoer (2 actos de día en el barrio, hamacas, subibajas, arenero, mangueras, perros tras la reja, tobogán-loop, aspersores, la casa de Santi que se acerca en el fondo, La Aspiradora en la súper aspiradora de la plaza que traiciona a la banda, tema propio)

## Fase 12 — Zona Casa y final
- [x] Interior de la casa, jefe final con fases, escena final, créditos (acto único con pantuflas gigantes que caminan, La Aspiradora gigante en tres fases con la ayuda de El Jefe, temas de la Casa, del jefe final y del final)

## Fase 13 — Etapas especiales
- [x] Globo aerostático, 7 ovillos, final verdadero (etapa especial al llegar a Santi con 50+ croquetas: el globo sobre el río al atardecer, siete recorridos cada vez más difíciles, un continue por ovillo, la manta tejida del final verdadero)

## Fase 14 — Pulido y lanzamiento
- [x] Balance, partículas, screen shake, pruebas multi-navegador (polvo al aterrizar, derrapar y cargar el spin dash; sacudidas con golpes y jefes; revisión de croquetas por acto; Chromium automatizado + lista para Firefox/Safari)
- [x] Accesibilidad (reducir destellos), optimización (opción "Sacudir la pantalla"; perfil de CPU y memoria estable entre actos)
- [x] README con capturas y cómo jugar
