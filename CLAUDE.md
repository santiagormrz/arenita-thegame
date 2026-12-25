# CLAUDE.md — Arenita y Alaska, vuelta a casa

Plataformas 2D de alta velocidad (inspirado en los clásicos de 16 bits) para navegador de PC, publicado en GitHub Pages.

## Cómo retomar el trabajo
1. Leé `docs/PLAN.md`: la primera fase con casillas `[ ]` es la actual.
2. Leé `docs/GDD.md` para el diseño y `docs/DECISIONES.md` para lo ya resuelto.
3. Trabajá **una fase por vez**. Al cerrar una fase: `npm run check` verde, el juego corre, commit `fase-N: …`, actualizar `docs/PLAN.md`, dejar resumen de qué probar. **Esperar OK del usuario antes de la siguiente fase.**
4. Decisiones de diseño no explícitas: elegir lo razonable, anotarlo en `docs/DECISIONES.md` y seguir.

## Stack
- Vite + TypeScript (strict) + Phaser 3.90 (render, escenas, cámara, audio).
- **Física propia** (no Arcade/Matter de Phaser), paso fijo 60 Hz.
- Vitest para lógica pura, ESLint (typescript-eslint).
- Deploy: `.github/workflows/deploy.yml` → GitHub Pages en push a `main`.

## Comandos
| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo (http://localhost:5173) |
| `npm run build` | Typecheck + build de producción en `dist/` |
| `npm run preview` | Sirve `dist/` (con el `base` de Pages) |
| `npm test` | Vitest una vez |
| `npm run test:watch` | Vitest en modo watch |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run check` | typecheck + lint + test + build (correr antes de cada commit de fase) |
| `npm run levels:build` | Regenera los actos (`public/levels/*.tmj`) desde `scripts/levels/` |

## Estructura
```
src/
  main.ts          punto de entrada: crea el Phaser.Game
  config.ts        resolución interna, FPS de simulación, flags globales
  core/            loop de paso fijo, input (acciones, teclado, gamepad), escalado, cámara
  physics/         constantes, height masks, sensores, movimiento del jugador
  entities/        player, companion (Alaska), enemies, bosses
  objects/         croquetas, monitores, resortes, checkpoints, plataformas
  levels/          carga de Tiled, datos de niveles
  scenes/          escenas de Phaser (Boot, Title, Game, ...)
  ui/              HUD, menús, overlay de debug
  audio/           síntesis, secuenciador, temas
  art/             sprites definidos por código + paletas
public/
  levels/          mapas .tmj de Tiled
  sprites/         PNG que reemplazan sprites generados (opcional)
tests/             tests de Vitest (*.test.ts), espejo de src/
docs/              GDD, PLAN, DECISIONES
```

## Reglas de estilo
- TypeScript strict, sin `any` (usar `unknown` + narrowing). Sin `// @ts-ignore`.
- Módulos chicos y con una sola responsabilidad. La **lógica de juego pura** (física, IA, puntaje, input) no importa Phaser, así se testea con Vitest. Phaser queda en `scenes/`, `ui/`, y adaptadores finos.
- **Constantes de física y gameplay centralizadas** (`src/physics/constants.ts`, `src/config.ts`); nada de números mágicos sueltos.
- Unidades: píxeles y frames (1 frame = 1/60 s). Velocidades en px/frame.
- Toda la simulación avanza en `step()` de paso fijo; `render()` solo dibuja.
- Nombres de código en inglés; textos del juego en español rioplatense; docs en español.
- Imports relativos; exportaciones con nombre (no `default`, salvo configs).
- Tests para toda la lógica pura nueva.
- Commits: `fase-N: descripción` al cerrar una fase; mensajes cortos y claros para commits intermedios.

## Propiedad intelectual y privacidad
- **Inspirado en**, no copia: prohibido usar sprites, música, sonidos, logos, nombres o personajes de SEGA. Todo original. Replicar el *comportamiento* de la física está permitido.
- Repo público: nada de direcciones, calles ni fotos reales. Solo "barrio Vicoer, Paraná, Entre Ríos".

## Notas técnicas
- Resolución del mundo 424×240; en pantalla llena sin deformar, o zoom entero con la opción "Píxeles exactos" (`installScaling`, `src/core/scaling.ts`). El canvas es de 848×480 (`RENDER_SCALE` 2): cada escena llama `useWorldCamera` (zoom 2, origen en la esquina) y las capas de tiles pasan por `fixTileCulling`. Los personajes (Arenita, Alaska, Santi) salen de `docs/referencias/personajes.webp` vía `scripts/reference/extract_characters.py` → `src/art/sprites/data/referenceFrames.ts` (1 px de la referencia = 1 px del mundo, salvo Arenita, achicada al 75 % con `ARENITA_SCALE` / `downscaleGrid`; ver `docs/SPRITES.md`). `pixelArt: true`, `roundPixels: true`. Fuente pixel con mayúsculas y minúsculas (`src/art/font.ts`).
- Input: `InputManager` produce un `ActionState` por jugador por paso fijo. En celular, `TouchSource` (dedos → acciones del jugador 1; mitad izquierda = analógico flotante, mitad derecha = saltar; lógica pura en `touchLayout.ts`) y `TouchOverlay` (`src/ui/`) dibuja los botones; `services().touch.active()` para textos de botones en vez de teclas. Leer flancos con `pressed(action)` / `released(action)`, mantenido con `held(action)`. Bindings en `src/core/input/bindings.ts`.
- Teclas globales: F = pantalla completa, F1 = overlay debug, F2 = modo vuelo, F3 = visor de sprites, F4 = ir al jefe, R = reiniciar nivel, 1/2 = actos de la Costanera, 3/4 = actos de Barrancas, 5/6 = actos del Túnel, 7/8 = actos del Centro, 9/- = actos de los Techos, =/[ = actos de Vicoer, ] = acto de la Casa, `\` = etapa especial, 0 = sandbox (también desde el título).
- Física (`src/physics/`): ángulos en grados antihorarios (0 piso, 90 pared der., 180 techo, 270 pared izq.). `stepPlayer(body, input, world)` avanza un paso; el estado vive en `PlayerBody` (datos puros). Los sensores (`castSensor`) devuelven distancia (0 = apoyado, negativa = adentro) y ángulo local. Mapas de colisión: `TileCollisionMap` (capas A/B + plataformas atravesables); para pruebas se generan con `LevelBuilder`.
- Arte: sprites por código en `src/art/sprites/` (raster de paleta + `compose`), hoja = `SheetSpec` (cuadros + animaciones). `registerSheet` la sube a Phaser con cuadros con nombre (o usa el PNG de `public/sprites/overrides.json`). Ver `docs/SPRITES.md`. `npm run sprites:export [-- --scale 6]` escribe PNG/JSON en `sprites-export/`.
- Apoyo en el piso: `src/art/sprites/feet.ts` (`rasterBottom`, `frameFeet`, `enemyFeetLift`, `frontPaw`); los enemigos de piso se apoyan al cargar con `settleEnemies`. Convención: el piso está en `y + halfHeight + 1` (la fila de abajo del dibujo toca esa fila) y al dibujar se hunde `FOOT_SINK` (1 px) para que se vean plantados. Colgada de un cable: `PlayerBody.hangGrip` (animación `hang`); en la hamaca, `ride`.
- Animación: `PlayerAnimator` (puro, `src/entities/player/animator.ts`) traduce el `PlayerBody` a animación/cuadro/flip/rotación (suave, sigue la superficie) cada paso; el salto es de gata, la bolita es solo para rodar/spin dash. Constantes en `animConstants.ts`. F3 = visor de sprites.
- Alaska (`src/entities/companion/`): `Companion` (pura) con modos follow / player / respawn / ball; `step()` después de mover a Arenita, con la entrada de Arenita y la del jugador 2. IA en `followAI.ts` (buffer `InputHistory` de 16 frames), evento pelota en `ballEvent.ts` + `Ball.ts`, constantes en `companionConstants.ts` y `ballConstants.ts`. Junta croquetas (`ObjectWorld.interactCompanion`), no rompe cajas. Usa la misma física y `PlayerAnimator` que Arenita (`companionOverride` para bolsa/sorpresa/ladrido). En la escena, `CharacterSprite` (`src/ui/`) dibuja cada personaje.
- Objetos (`src/objects/`): cada uno es una clase pura (croquetas, monitores, resortes, aceleradores, rampas, plataformas, puentes que ceden (`Bridge`), tubos (`Tube`, con `rollPlayer`), carriles de autos (`CarLane`), filtraciones (`Leak`), baldosas flojas (`LooseTile`), semáforos (`Crosswalk`), toldos (`Awning`), carritos (`Cart`), cables (`Zipline`: colgada, `PlayerBody.hanging`), hamacas (`Swing`, también `hanging`), subibajas (`Seesaw`), arenero (`Sandpit`), mangueras (`Hose`), perros tras la reja (`FenceDog`), pantuflas gigantes (`Slipper`, quietas o que caminan), pinches, tazón) creada desde `ObjectSpec` (`Level.objects`). `ObjectWorld` los reúne; `ObjectCollisionMap` mete los sólidos en el mapa de colisión (llamar `focusLeader`/`focusCompanion` antes de cada `stepPlayer`). Constantes en `objectConstants.ts`.
- Enemigos (`src/entities/enemies/`): clases puras (`MiniVacuum`, `Mosquito`, `RobotFish`, `Pigeon`, `Rat`, `Cicada` — la chicharra marea con `shockwave()` y `PlaySession.dazed` —, `Cockroach`, que trepa paredes y techos y gira el sprite con `angle`, `TrashBag`, que salta hacia Arenita, los gatos secuaces `StrayCat` — Flaco, Gordo y Tirador, que tira latas (`missiles()`) — y el aspersor `Sprinkler`, que tira gotas en abanico) sobre `EnemyBase`, creadas desde `EnemySpec` (`Level.enemies`). `EnemyWorld` hace culling, contactos (`touchLeader`, `touchCompanion`, `touchBall`), ladrido (`stunNear`) y efectos en `Pool`s; combo en `scoring.ts`, constantes en `enemyConstants.ts`. Se dibujan con `EnemyRenderer` (`src/ui/`).
- Partida (`src/game/`): `PlaySession` es todo el juego de un nivel (física, Alaska, objetos, cámara, `PlayerStats`, muerte/reaparición, comer); la escena le pasa la entrada y dibuja. Reglas en `gameConstants.ts`. Física de daño/resortes: `hurtPlayer`, `killPlayer`, `launchPlayer`, `pushPlayer`.
- Audio (`src/audio/`): todo sintetizado. Puro: `notes`, `track` (pistas como texto), `song`, `Sequencer`, `sfxDefs` (efectos como datos), `chooseSong` (qué tema suena). WebAudio: `Synth` (pulsos, triángulo, ruido; buses música/efectos), `MusicPlayer` (lookahead), `Sfx`. Las escenas usan el singleton `gameAudio(ctx)`: `play(sfx)`, `song(id)` (declarativo), `setDucked`. Temas en `themes.ts`.
- Cámara: `ClassicCamera` (pura); la escena copia `x`/`y` redondeados al scroll de Phaser.
- Niveles: `.tmj` de Tiled en `public/levels/` (formato en `docs/NIVELES.md`), cargados por `loadTiledLevel` (`src/levels/tiled/`) y listados en `src/levels/catalog.ts`. Los actos se generan con `npm run levels:build` desde `scripts/levels/`. `GameScene` juega cualquier nivel (1–9 y - = actos, 0 = sandbox). Arte de zona: `zoneArt(zone)` (`src/art/tiles/zones.ts`: tileset de decoración + `GroundStyle`), `renderTerrain` (suelo desde la colisión, pintado por `paintGround`; `grass`/`block` por zona), `renderDeco`, `ParallaxBackground` (capas por zona en `backdropLayouts.ts`, generadores en `backdrop.ts`; `approach` = capa fija que crece con el avance en el acto, como la casa de Santi en Vicoer), `WaterRenderer`, oclusión ambiental horneada (`computeOcclusion` + `renderOcclusion`) y sombras de contacto (`contactShadow` + `ShadowRenderer`), luz por zona (`ZONE_LIGHTING`/`findLights` en `src/art/fx/` + `LightingRenderer`: tono, resplandor de faroles y viñeteado) y partículas del ambiente (`AmbientParticles` + `ParticleRenderer`). `npx tsx scripts/preview-zone.ts <zona> out.png` arma una vista previa de la zona. Sombreado común en `src/art/pixel/shading.ts`.
- Jefes (`src/entities/bosses/`): `BossBase` (puro: etapas, vida, invulnerabilidad, `rage`, `harmBoxes()` que dañan/rebotan) con `HarpoonBoat` (Costanera), `Mower` (Barrancas, baja una pendiente `slopeFloor`) `Truck` (Túnel: persecución; la ruta corre con `scroll`/`travelled` y `BossFight.carry` arrastra a los personajes) y `Bus` (Centro: estaciona, La Aspiradora asoma por la escotilla y tira conos, embiste de punta a punta) y `GangBoss` (Techos: El Jefe de la banda salta desde el tanque de agua y queda mareado; tejas con poca vida) y `PlazaVacuum` (Vicoer: aspira a la banda, aspira a Arenita con `suction()` — `BossFight.pull` — y escupe pelusa; se le pega con la cúpula abierta) y `GiantVacuum` (Casa, jefe final: tres fases según la vida — succión y pelusa, embestidas contra la pared, y todo junto con El Jefe trabándole una rueda —; `stage`). Vida: `BOSS.hp` (5), el final `FINAL.hp` (`maxHp`); barra de vida con `bossHealth` (puro) + `BossHealthBar`. `BossFight` (`src/game/bossFight.ts`) los crea con `createBoss`, cierra la arena con la cámara, resuelve contactos y abre al escaparse; viene del objeto `jefe` de Tiled (`Level.boss`, `tipo` lancha/cortadora/camion/colectivo/tanque/plaza/final); escenas en `BOSS_CUTSCENES`. Se dibuja con `BossRenderer`; hoja en `src/art/sprites/boss.ts`.
- Carrera (Techos, acto 1): `Rival` (puro, `src/game/rival.ts`) corre con `stepPlayer` contra el terreno; afloja si va muy adelante. Viene del objeto `carrera` (`Level.race`); `PlaySession.rival`, bonus en `Arrival.raceBonus`; se dibuja con `RivalView`. Constantes en `RACE` (`gameConstants.ts`).
- Tutorial (`tutorial`, "Primeros pasos"): consejos con el objeto `consejo` de Tiled (`Level.tips`), textos en `TIP_TEXTS` (`src/game/tips.ts`); `TipPrompt` detiene el juego hasta cerrar cada uno; cartel `TipBanner` (`src/ui/`). "Jugar" lo usa hasta terminarlo (`firstPlay`).
- Escenas cortas: `Cutscene` (pura, `src/game/cutscene.ts`) con guiones en `cutscenes.ts`; `PlaySession.startCutscene(id)` deja a los personajes sin entrada; `DialogBox` (`src/ui/`) las dibuja. La escena de fin de zona se define con `outro` en el catálogo de niveles.
- Flujo e interfaz: `BootScene` → `TitleScene` (título, menú, elegir acto, opciones, créditos si ya se terminó) → `GameScene` (pausa, game over/continues, cartel del acto) → al terminar el último acto (`ending` en el catálogo, `FINAL_ACT`) `EndingScene` (las tres en el living, guion `finale`) → `CreditsScene` (renglones en `src/game/credits.ts`, `CreditsRoll` puro) → título. Menús: `Menu` + `MenuRepeat` (puros, `src/game/menu.ts`) dibujados por `MenuView`; Opciones y teclas en `OptionsFlow` (`src/ui/`), compartido por título y pausa. Partida entre actos: `RunCarry` + `GameOverScreen` (`src/game/run.ts`). Zonas y orden de actos: `ZONES`/`ACT_ORDER` en `src/levels/catalog.ts`.
- Etapa especial (`src/game/special/`): `BalloonStage` (pura: el globo, croquetas, palomas y nubes de tormenta, cuota, ovillo), recorridos con semilla en `balloonCourse.ts` (`buildCourse(i)`, `hazardY`), constantes en `balloonConstants.ts`, entrada y premios en `entry.ts` (`specialStageFor`: 50+ croquetas al llegar a Santi). `GameScene.leaveLevel` pasa a `SpecialScene`, que sigue con el acto siguiente o la escena final. Texturas del globo y de los ovillos en `src/ui/balloonArt.ts`. Con los 7 ovillos (`SaveData.ovillos`), `EndingScene` usa el guion `finaleTrue`.
- Efectos (`src/game/fx/`): `ScreenShake` (sacudida de cámara; la escena suma `offset` al scroll; opción `screenShake`) y `DustFx` (polvo al aterrizar, derrapar y cargar el spin dash), constantes en `fxConstants.ts`. `GameScene` los alimenta con los eventos y los cuerpos.
- Guardado: `src/game/save.ts` (puro, recibe un `KeyValueStore`); en juego, `services().profile.data` y `profile.persist()`. Opción "reducir destellos": `reduceFlashes()` (`src/ui/flashes.ts`) en todo lo que titila.
- Agua: `updateWater` (`src/physics/player/water.ts`) cambia la física al entrar/salir; sin ahogo (snorkel). Llegada a Santi: `Arrival` (`src/game/arrival.ts`, pura) + `SantiView`/`TallyPanel`.
- Para probar recorridos de física, escribir tests sobre `buildSandboxLevel()` (ver `tests/levels/sandbox.test.ts`).
- Etapa de pruebas: `UNLOCK_ALL_ACTS` (`src/config.ts`) abre todos los actos en "Elegir acto"; ponerlo en `false` cuando esté todo probado.
- GitHub Pages: el `base` de Vite es `/arenita-thegame/` en build. Pages debe estar configurado con *Source: GitHub Actions*.
