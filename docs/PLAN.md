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

## Fase 2 — Motor de física
- [ ] Constantes centralizadas (`src/physics/constants.ts`)
- [ ] Tiles con height masks + ángulo; generación de masks
- [ ] Sensores piso/pared/techo; modos de ángulo (piso, pared der., techo, pared izq.)
- [ ] Ground speed, aceleración, desaceleración, fricción, slope factor
- [ ] Salto variable, control aéreo, aterrizaje con reasignación de ground speed según ángulo
- [ ] Caída de paredes/techo con poca velocidad, control lock
- [ ] Rodar y spin dash
- [ ] Capas de colisión A/B con interruptores; plataformas atravesables
- [ ] Cámara clásica (ventana, look-ahead, retraso vertical, mirar arriba/abajo, límites, lag de spin dash)
- [ ] Overlay debug completo (sensores, hitboxes, ángulo, velocidades) y modo vuelo libre
- [ ] Nivel de pruebas en grises: rampas, curvas, loop, paredes, techo, pozo
- [ ] Tests de height masks, sensores y física

**Criterios**: el rectángulo recorre el loop completo con velocidad, se cae de la pared si va lento, el spin dash lo lanza, salto corto/largo controlable; tests verdes. **No avanzar hasta que se sienta bien.**

## Fase 3 — Arenita
- [ ] Pipeline de sprites por código (matriz + paleta → textura/spritesheet) con reemplazo por PNG
- [ ] Todas las animaciones (idle y aburrimiento, caminar, correr, carrera máxima, bolita, spin dash, derrape, mirar arriba/abajo, empujar, borde, herida, muerte, festejo)
- [ ] Máquina de animación conectada a los estados de física (velocidad de animación según ground speed, rotación según ángulo)

## Fase 4 — Alaska
- [ ] Sprites y animaciones
- [ ] IA: buffer de 16 frames, correcciones de distancia y paredes
- [ ] Ataque con salto/giro; ladrido con cooldown
- [ ] Reaparición con bolsa-paracaídas; nunca muere
- [ ] Modo 2 jugadores con vuelta a la IA por inactividad
- [ ] Dibujado detrás de Arenita; tests de la IA de seguimiento

## Fase 5 — Objetos
- [ ] Croquetas (y dispersión al recibir daño, recuperables por tiempo)
- [ ] Monitores: croquetas ×10, collar escudo, pantuflas veloces, invencibilidad, vida extra
- [ ] Resortes, aceleradores, rampas lanzadoras, checkpoints (farol), plataformas móviles, pinches
- [ ] Vidas, muerte, reaparición en checkpoint, vida extra cada 100 croquetas

## Fase 6 — Enemigos
- [ ] Sistema base (pool, culling, hitbox, estado, muerte con bichito liberado)
- [ ] Enemigos de la Zona Costanera (mini aspiradora, mosquito, pescado robot, paloma)
- [ ] Puntos y combos encadenados en el aire

## Fase 7 — Pipeline de niveles + Zona Costanera
- [ ] Carga de `.tmj` de Tiled (capas de colisión A/B, decoración, objetos)
- [ ] Parallax multicapa, tileset de la zona
- [ ] Agua: física subacuática, burbujas, ahogo
- [ ] Actos 1 y 2
- [ ] Santi como meta + animación de recibimiento + tabla de puntaje

## Fase 8 — Jefes y cutscenes
- [ ] Framework de jefes (fases, vida, invulnerabilidad, entrada, derrota)
- [ ] Jefe Costanera: La Aspiradora en lancha con arpón
- [ ] Sistema simple de escenas cortas entre zonas

## Fase 9 — Interfaz y flujo
- [ ] Título, menú, selección de zona con desbloqueos, pausa
- [ ] Opciones: volúmenes, remapeo, pantalla completa, reducir destellos
- [ ] HUD (croquetas, tiempo, puntaje, vidas), transiciones
- [ ] Game over, continues, guardado en localStorage

## Fase 10 — Audio
- [ ] Motor chiptune (secuenciador + síntesis) y efectos
- [ ] Temas: título, cada zona, jefe, invencibilidad, game over, fin de acto

## Fase 11 — Zonas 2 a 6 (una por sesión)
- [ ] 11a Barrancas
- [ ] 11b Túnel
- [ ] 11c Centro
- [ ] 11d Techos
- [ ] 11e Vicoer

## Fase 12 — Zona Casa y final
- [ ] Interior de la casa, jefe final con fases, escena final, créditos

## Fase 13 — Etapas especiales
- [ ] Globo aerostático, 7 ovillos, final verdadero

## Fase 14 — Pulido y lanzamiento
- [ ] Balance, partículas, screen shake, pruebas multi-navegador
- [ ] Accesibilidad (reducir destellos), optimización
- [ ] README con capturas y cómo jugar
