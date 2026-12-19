import Phaser from 'phaser';
import { BACKGROUND_COLOR, GAME_HEIGHT, GAME_WIDTH } from './config';
import { InputManager } from './core/input/InputManager';
import { installIntegerScaling } from './core/scaling';
import { services, setServices } from './core/services';
import { installSystemKeys } from './core/systemKeys';
import { BootScene } from './scenes/BootScene';
import { DebugScene } from './scenes/DebugScene';
import { SandboxScene } from './scenes/SandboxScene';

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
  scene: [BootScene, SandboxScene, DebugScene],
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
  reset: () => {
    services().debug.resetRequested = true;
  },
});
