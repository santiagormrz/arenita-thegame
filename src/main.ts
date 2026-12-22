import Phaser from 'phaser';
import { BACKGROUND_COLOR, CANVAS_HEIGHT, CANVAS_WIDTH } from './config';
import { InputManager } from './core/input/InputManager';
import { installIntegerScaling } from './core/scaling';
import { services, setServices } from './core/services';
import { installSystemKeys } from './core/systemKeys';
import { BootScene } from './scenes/BootScene';
import { DebugScene } from './scenes/DebugScene';
import { SceneKey } from './scenes/keys';
import { GameScene, type GameSceneData } from './scenes/GameScene';
import { SpriteViewerScene } from './scenes/SpriteViewerScene';

setServices({
  input: InputManager.createForBrowser(),
  debug: { visible: false, lines: [], fly: false, resetRequested: false, bossRequested: false },
});

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: CANVAS_WIDTH,
  height: CANVAS_HEIGHT,
  backgroundColor: BACKGROUND_COLOR,
  pixelArt: true,
  roundPixels: true,
  antialias: false,
  disableContextMenu: true,
  // El input de juego lo maneja InputManager; Phaser no necesita escuchar el teclado.
  input: { keyboard: false, gamepad: false, mouse: true, touch: true },
  audio: { disableWebAudio: false },
  scale: { mode: Phaser.Scale.NONE, autoCenter: Phaser.Scale.NO_CENTER },
  fps: { target: 60, smoothStep: false },
  scene: [BootScene, GameScene, SpriteViewerScene, DebugScene],
  banner: false,
});

installIntegerScaling(game);
installSystemKeys({
  fullscreen: () => game.scale.toggleFullscreen(),
  debug: () => {
    const { debug } = services();
    debug.visible = !debug.visible;
  },
  fly: () => {
    const { debug } = services();
    debug.fly = !debug.fly;
  },
  sprites: () => {
    const scenes = game.scene;
    if (scenes.isActive(SceneKey.SpriteViewer)) {
      scenes.stop(SceneKey.SpriteViewer);
      scenes.resume(SceneKey.Game);
    } else if (scenes.isActive(SceneKey.Game)) {
      scenes.pause(SceneKey.Game);
      scenes.run(SceneKey.SpriteViewer);
      scenes.getScene(SceneKey.Debug).scene.bringToTop();
    }
  },
  reset: () => {
    services().debug.resetRequested = true;
  },
  boss: () => {
    services().debug.bossRequested = true;
  },
  act1: () => playLevel('costanera-1'),
  act2: () => playLevel('costanera-2'),
  sandbox: () => playLevel('sandbox'),
});

/** Salta a un nivel (atajo de prueba hasta que haya menú en la Fase 9). */
function playLevel(level: string): void {
  const scenes = game.scene;
  if (!scenes.isActive(SceneKey.Game) && !scenes.isPaused(SceneKey.Game)) return;
  scenes.stop(SceneKey.SpriteViewer);
  const data: GameSceneData = { level };
  scenes.getScene(SceneKey.Game).scene.restart(data);
}
