# Arenita y Alaska, vuelta a casa

Plataformas 2D de alta velocidad para el navegador, inspirado en los clásicos de 16 bits. Arenita (una gata) y Alaska (una perra) tienen que volver desde la otra punta de Paraná, Entre Ríos, hasta el barrio Vicoer, donde las espera Santi.

![Pantalla de título](docs/capturas/titulo.png)

## Jugar

**Online:** https://santiagormrz.github.io/arenita-thegame/ (se publica sola con cada cambio en `main`).

Funciona en navegadores de PC (Chrome, Edge, Firefox y Safari actuales) y en celulares y tablets. En la PC se juega con teclado o con un gamepad de Xbox o PlayStation; en el celular, con el pulgar izquierdo en cualquier lugar de la mitad izquierda como analógico y tocando la mitad derecha para saltar (acostado: el primer toque pone pantalla completa). Para que abra siempre como juego, sin barras del navegador, agregalo a la pantalla de inicio desde el menú del navegador. La partida se guarda en el navegador.

### Controles

| Acción | Teclado | Gamepad |
|---|---|---|
| Moverse | Flechas o WASD | Cruceta o palanca izquierda |
| Saltar | Z, Espacio o J | A / B / X (Cruz / Círculo / Cuadrado) |
| Rodar | Abajo mientras corrés | Abajo |
| Spin dash | Quieta: Abajo y saltar varias veces, soltar Abajo | Igual |
| Mirar arriba o abajo | Arriba o Abajo, quieta | Igual |
| Pausa / aceptar | Enter o Esc | Start |
| Pantalla completa | F | — |

**Jugador 2:** puede manejar a Alaska con el teclado numérico (4, 6, 8 y 5 para moverse; 0 para saltar) o con un segundo gamepad. Si deja de tocar los controles un rato, Alaska vuelve a moverse sola.

Las teclas se pueden cambiar en **Opciones**. Ahí también están los volúmenes, **Reducir destellos** (cambia los titileos rápidos por una transparencia fija) y **Sacudir la pantalla** (se puede apagar).

### Cómo se juega

- **Croquetas:** juntalas. Si te golpean con al menos una, se caen y sobrevivís. Si te golpean sin ninguna, perdés una vida. Con cada 100 croquetas ganás una vida.
- **Bolsitas de alimento (monitores):** rompelas saltando encima o rodando contra ellas. Dan croquetas, un collar escudo, pantuflas veloces, una estrellita de invencibilidad o una vida.
- **Tazones:** son los puntos de control. Al pasar se llenan de croquetas y ahí volvés a aparecer.
- **Alaska:** te sigue, ataca enemigos y a veces ladra para marearlos. Cuando aparece una pelota, se distrae.
- **Santi:** te espera al final de cada acto con un tazón. Llegar rápido y con muchas croquetas suma puntos.
- **Etapa especial:** llegá a Santi con **50 croquetas o más** y subís al globo aerostático. Juntá las croquetas que pide la cuota y esquivá palomas y nubes de tormenta para ganar un **ovillo de lana**. Cada ovillo da un continue. Con los siete se ve el final verdadero.

### Zonas

Son siete zonas: Costanera, Barrancas, Túnel, Centro, Techos, Vicoer y la Casa. Cada una tiene dos actos (la Casa, uno solo) y un jefe al final.

| | |
|---|---|
| ![Costanera](docs/capturas/costanera.png) | ![Barrancas](docs/capturas/barrancas.png) |
| ![Túnel](docs/capturas/tunel.png) | ![Centro](docs/capturas/centro.png) |
| ![Techos](docs/capturas/techos.png) | ![Vicoer](docs/capturas/vicoer.png) |
| ![Casa](docs/capturas/casa.png) | ![Jefe final](docs/capturas/jefe.png) |
| ![Etapa especial](docs/capturas/especial.png) | ![Final](docs/capturas/final.png) |

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:5173
```

```bash
npm run check    # typecheck + lint + tests + build
```

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción en `dist/` |
| `npm test` | Tests (Vitest) |
| `npm run levels:build` | Regenera los actos (`public/levels/*.tmj`) desde `scripts/levels/` |
| `npm run sprites:export` | Exporta los sprites a PNG en `sprites-export/` |

### Atajos de prueba

- F1: información de depuración.
- F2: modo vuelo.
- F3: visor de sprites.
- F4: ir al jefe.
- R: reiniciar el acto.
- Elegir un acto:
  - 1 y 2: Costanera
  - 3 y 4: Barrancas
  - 5 y 6: Túnel
  - 7 y 8: Centro
  - 9 y -: Techos
  - = y [: Vicoer
  - ]: Casa
- `\`: etapa especial.
- 0: sandbox.

**Stack:** Vite + TypeScript + Phaser 3, con física propia a paso fijo de 60 Hz. Los niveles son mapas de Tiled y salen de scripts.

- Diseño: [`docs/GDD.md`](docs/GDD.md)
- Plan y estado: [`docs/PLAN.md`](docs/PLAN.md)
- Decisiones: [`docs/DECISIONES.md`](docs/DECISIONES.md)
- Formato de los niveles: [`docs/NIVELES.md`](docs/NIVELES.md)
- Sprites: [`docs/SPRITES.md`](docs/SPRITES.md)

## Créditos

Todo el arte, la música y los efectos de sonido son originales y se generan por código. No se usan recursos de otros juegos.

Idea: Santi. Desarrollado con Claude Code.
