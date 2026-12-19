import Phaser from 'phaser';
import { BACKGROUND_COLOR, GAME_HEIGHT, GAME_WIDTH } from './config';
import { InputManager } from './core/input/InputManager';
import { installIntegerScaling } from './core/scaling';
import { services, setServices } from './core/services';
import { installSystemKeys } from './core/systemKeys';
import { BootScene } from './scenes/BootScene';
import { DebugScene } from './scenes/DebugScene';
import { SceneKey } from './scenes/keys';
import { SandboxScene } from './scenes/SandboxScene';
import { SpriteViewerScene } from './scenes/SpriteViewerScene';

setServices({
  input: InputManager.createForBrowser(),
  debug: { visible: false, lines: [], fly: false, resetRequested: false },
});

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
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
  scene: [BootScene, SandboxScene, SpriteViewerScene, DebugScene],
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
      scenes.resume(SceneKey.Sandbox);
    } else if (scenes.isActive(SceneKey.Sandbox)) {
      scenes.pause(SceneKey.Sandbox);
      scenes.run(SceneKey.SpriteViewer);
      scenes.getScene(SceneKey.Debug).scene.bringToTop();
    }
  },
  reset: () => {
    services().debug.resetRequested = true;
  },
});
