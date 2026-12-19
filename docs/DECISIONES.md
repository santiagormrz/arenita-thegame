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
Alaska **no agarra croquetas** (evita que la IA "robe" recursos o que el jugador dependa de ella). **Sí puede romper monitores**, y el efecto se aplica a Arenita (como en el clásico). Puntos por enemigos que elimina Alaska se suman al puntaje.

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
