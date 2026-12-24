import Phaser from 'phaser';
import { BACKGROUND_COLOR, CANVAS_HEIGHT, CANVAS_WIDTH } from './config';
import { defaultBindings, withKeyOverrides } from './core/input/bindings';
import { InputManager } from './core/input/InputManager';
import { loadSave, writeSave, type KeyValueStore } from './game/save';
import { installScaling } from './core/scaling';
import { services, setServices } from './core/services';
import { installSystemKeys } from './core/systemKeys';
import { BootScene } from './scenes/BootScene';
import { DebugScene } from './scenes/DebugScene';
import { SceneKey } from './scenes/keys';
import { GameScene, type GameSceneData } from './scenes/GameScene';
import { SpriteViewerScene } from './scenes/SpriteViewerScene';
import { TitleScene } from './scenes/TitleScene';
import { EndingScene } from './scenes/EndingScene';
import { SpecialScene, type SpecialSceneData } from './scenes/SpecialScene';
import { CreditsScene } from './scenes/CreditsScene';
import { newRun } from './game/run';
import { TouchOverlay } from './ui/touchOverlay';

/** localStorage, si el navegador lo deja usar (modo privado o bloqueado: juega sin guardar). */
function browserStore(): KeyValueStore | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const store = browserStore();
const saveData = loadSave(store);
const input = InputManager.createForBrowser();
input.players[0].bindings = withKeyOverrides(defaultBindings(0), saveData.keys);

// `game` se crea más abajo; la pantalla completa se pide recién con un evento del usuario.
let gameRef: Phaser.Game | null = null;
setServices({
  input,
  debug: { visible: false, lines: [], fly: false, resetRequested: false, bossRequested: false },
  profile: { data: saveData, persist: () => void writeSave(store, saveData) },
  fullscreen: {
    toggle: () => gameRef?.scale.toggleFullscreen(),
    active: () => document.fullscreenElement !== null,
    want: (on: boolean) => {
      wantFullscreen = on;
      if (!on && document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    },
  },
  display: { refresh: () => refreshScaling() },
  touch: { active: () => touchOverlay?.visible ?? false },
});
let refreshScaling: () => void = () => undefined;
let touchOverlay: TouchOverlay | null = null;
/** Con controles táctiles, cada toque vuelve a poner pantalla completa salvo que se la apague en Opciones. */
let wantFullscreen = true;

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
  scene: [BootScene, TitleScene, GameScene, SpecialScene, EndingScene, CreditsScene, SpriteViewerScene, DebugScene],
  banner: false,
});

gameRef = game;
// Celular: botones en pantalla; el primer toque pide pantalla completa y apaisado (si el navegador deja).
const gameParent = document.getElementById('game');
if (input.touch && gameParent) {
  touchOverlay = new TouchOverlay(gameParent, input.touch);
  input.touch.onRelease(() => {
    if (wantFullscreen && !document.fullscreenElement) void gameParent.requestFullscreen?.().then(lockLandscape, () => undefined);
  });
}

/** Deja el celular acostado (solo anda en pantalla completa y en algunos navegadores). */
function lockLandscape(): void {
  const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
  void orientation.lock?.('landscape').catch(() => undefined);
}
refreshScaling = installScaling(game, () => services().profile.data.options.pixelPerfect);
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
  act3: () => playLevel('barrancas-1'),
  act4: () => playLevel('barrancas-2'),
  act5: () => playLevel('tunel-1'),
  act6: () => playLevel('tunel-2'),
  act7: () => playLevel('centro-1'),
  act8: () => playLevel('centro-2'),
  act9: () => playLevel('techos-1'),
  act10: () => playLevel('techos-2'),
  act11: () => playLevel('vicoer-1'),
  act12: () => playLevel('vicoer-2'),
  act13: () => playLevel('casa-1'),
  sandbox: () => playLevel('sandbox'),
  special: () => playSpecial(),
});

/** Atajo de prueba: la etapa especial del próximo ovillo (al terminar, vuelve al título). */
function playSpecial(): void {
  const scenes = game.scene;
  if (!scenes.isActive(SceneKey.Title) && !scenes.isActive(SceneKey.Game) && !scenes.isActive(SceneKey.Special)) return;
  for (const k of [SceneKey.Title, SceneKey.Game, SceneKey.SpriteViewer, SceneKey.Special]) scenes.stop(k);
  const data: SpecialSceneData = { index: Math.min(6, services().profile.data.ovillos), carry: newRun(), next: null, ending: false };
  scenes.start(SceneKey.Special, data);
}

/** Atajo de prueba: salta a un nivel desde el juego o desde el título. */
function playLevel(level: string): void {
  const scenes = game.scene;
  const data: GameSceneData = { level, carry: newRun() };
  if (scenes.isActive(SceneKey.Title)) {
    scenes.stop(SceneKey.Title);
    scenes.start(SceneKey.Game, data);
    return;
  }
  if (!scenes.isActive(SceneKey.Game) && !scenes.isPaused(SceneKey.Game)) return;
  scenes.stop(SceneKey.SpriteViewer);
  scenes.getScene(SceneKey.Game).scene.restart(data);
}
