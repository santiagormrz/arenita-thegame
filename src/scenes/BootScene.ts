import Phaser from 'phaser';
import { OVERRIDES_DIR, OVERRIDES_MANIFEST, overrideTextureKey, parseOverrides } from '../art/overrides';
import { registerPixelFont } from '../art/registerFont';
import { registerSheet } from '../art/registerSheet';
import { alaskaSheet } from '../art/sprites/alaska';
import { arenitaSheet } from '../art/sprites/arenita';
import { enemiesSheet } from '../art/sprites/enemies';
import { bossSheet } from '../art/sprites/boss';
import { objectsSheet } from '../art/sprites/objects';
import { propsSheet } from '../art/sprites/props';
import { santiSheet } from '../art/sprites/santi';
import { snorkelSheet } from '../art/sprites/snorkel';
import { FIRST_LEVEL, LEVELS } from '../levels/catalog';
import { SceneKey } from './keys';

const MANIFEST_KEY = 'sprite-overrides';

/** Genera los recursos por código (o carga sus PNG de reemplazo) y arranca el juego. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SceneKey.Boot);
  }

  preload(): void {
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      console.warn(`No se pudo cargar ${file.src}; uso el arte generado.`);
    });
    this.load.json(MANIFEST_KEY, OVERRIDES_MANIFEST);
    for (const l of LEVELS) if (l.file) this.load.json(l.id, l.file);
    this.load.once(`filecomplete-json-${MANIFEST_KEY}`, (_key: string, _type: string, data: unknown) => {
      for (const [sheet, file] of parseOverrides(data, (m) => console.warn(m))) {
        this.load.image(overrideTextureKey(sheet), OVERRIDES_DIR + file);
      }
    });
  }

  create(): void {
    registerPixelFont(this);
    registerSheet(this, arenitaSheet());
    registerSheet(this, alaskaSheet());
    registerSheet(this, propsSheet());
    registerSheet(this, objectsSheet());
    registerSheet(this, enemiesSheet());
    registerSheet(this, bossSheet());
    registerSheet(this, santiSheet());
    registerSheet(this, snorkelSheet());
    this.scene.launch(SceneKey.Debug);
    this.scene.start(SceneKey.Game, { level: FIRST_LEVEL });
  }
}
