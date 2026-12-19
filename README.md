# Arenita: Vuelta a Casa

Plataformas 2D de alta velocidad para el navegador. Arenita (una gata) y Alaska (una perra) tienen que volver desde la otra punta de Paraná, Entre Ríos, hasta el barrio Vicoer, donde las espera Santi.

> En desarrollo. Ver [`docs/PLAN.md`](docs/PLAN.md) para el estado y [`docs/GDD.md`](docs/GDD.md) para el diseño.

## Jugar
- Online: `https://<usuario>.github.io/arenita-thegame/` (se publica solo en cada push a `main`).
- Controles: flechas/WASD para moverse, Z/Espacio/J para saltar, Enter/Esc pausa, F pantalla completa. Gamepad de Xbox/PlayStation soportado.

## Desarrollo
```bash
npm install
npm run dev      # http://localhost:5173
npm run check    # typecheck + lint + tests + build
```

Stack: Vite + TypeScript + Phaser 3, con física propia a paso fijo. Todo el arte y el audio son originales y se generan por código.
