/**
 * Guardado en localStorage: progreso (actos terminados), mejores marcas, opciones y teclas.
 * Puro: recibe un `KeyValueStore` (en el navegador, `window.localStorage`) para poder testearlo.
 */
import { ACTIONS, type Action } from '../core/input/actions';

export const SAVE_KEY = 'arenita-vuelta-a-casa';
/** 2: la música de fábrica bajó de 7 a 3 (los guardados v1 con 7 pasan a 3). */
export const SAVE_VERSION = 2;
const OLD_DEFAULT_MUSIC = 7;
/** Cuántos ovillos hay (como `BALLOON.ovillos`). */
export const OVILLOS = 7;

/** Volúmenes en pasos de 0 a VOLUME_STEPS. */
export const VOLUME_STEPS = 10;
/** Volúmenes de fábrica: música al 30 %, efectos al 70 %. */
export const DEFAULT_MUSIC_VOLUME = 3;
export const DEFAULT_SFX_VOLUME = 7;

export interface Options {
  music: number;
  sfx: number;
  /** Evita los titileos rápidos (daño, jefe, avisos en rojo). */
  reduceFlashes: boolean;
  /** Sacudir la pantalla con los golpes fuertes (se puede apagar). */
  screenShake: boolean;
  /** Escalar solo en múltiplos enteros (píxeles parejos, con bordes negros). Si no, llena la pantalla. */
  pixelPerfect: boolean;
}

export interface ActRecord {
  /** Mejor tiempo (frames) y mejor puntaje del acto. */
  bestTime: number;
  bestScore: number;
}

export interface SaveData {
  version: number;
  /** Actos terminados (llegó a Santi). El que sigue a uno terminado queda desbloqueado. */
  cleared: string[];
  records: Record<string, ActRecord>;
  options: Options;
  /** Teclas del jugador 1 cambiadas en Opciones (las que no están, quedan por defecto). */
  keys: Partial<Record<Action, string[]>>;
  /** Ovillos de lana ganados en las etapas especiales (0 a 7); con los 7, el final verdadero. */
  ovillos: number;
}

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function defaultOptions(): Options {
  return { music: DEFAULT_MUSIC_VOLUME, sfx: DEFAULT_SFX_VOLUME, reduceFlashes: false, screenShake: true, pixelPerfect: false };
}

export function emptySave(): SaveData {
  return { version: SAVE_VERSION, cleared: [], records: {}, options: defaultOptions(), keys: {}, ovillos: 0 };
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const clampVolume = (v: unknown, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(VOLUME_STEPS, Math.round(v))) : fallback;
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string') : []);

/** Lee un guardado de cualquier forma (viejo, roto, de otra versión) sin fallar: lo que no sirve queda por defecto. */
export function parseSave(raw: unknown): SaveData {
  const out = emptySave();
  if (!isRecord(raw)) return out;
  out.cleared = [...new Set(strings(raw.cleared))];
  if (isRecord(raw.records)) {
    for (const [id, r] of Object.entries(raw.records)) {
      if (!isRecord(r)) continue;
      const bestTime = typeof r.bestTime === 'number' && r.bestTime > 0 ? Math.round(r.bestTime) : 0;
      const bestScore = typeof r.bestScore === 'number' && r.bestScore >= 0 ? Math.round(r.bestScore) : 0;
      if (bestTime > 0) out.records[id] = { bestTime, bestScore };
    }
  }
  if (isRecord(raw.options)) {
    const o = raw.options;
    const d = defaultOptions();
    out.options = {
      music: (typeof raw.version !== 'number' || raw.version < 2) && o.music === OLD_DEFAULT_MUSIC ? d.music : clampVolume(o.music, d.music),
      sfx: clampVolume(o.sfx, d.sfx),
      reduceFlashes: typeof o.reduceFlashes === 'boolean' ? o.reduceFlashes : d.reduceFlashes,
      screenShake: typeof o.screenShake === 'boolean' ? o.screenShake : d.screenShake,
      pixelPerfect: typeof o.pixelPerfect === 'boolean' ? o.pixelPerfect : d.pixelPerfect,
    };
  }
  if (typeof raw.ovillos === 'number' && Number.isFinite(raw.ovillos)) out.ovillos = Math.max(0, Math.min(OVILLOS, Math.floor(raw.ovillos)));
  if (isRecord(raw.keys)) {
    for (const a of ACTIONS) {
      const codes = strings(raw.keys[a]);
      if (codes.length > 0) out.keys[a] = codes;
    }
  }
  return out;
}

export function loadSave(store: KeyValueStore | null): SaveData {
  if (!store) return emptySave();
  try {
    const text = store.getItem(SAVE_KEY);
    return text === null ? emptySave() : parseSave(JSON.parse(text));
  } catch {
    return emptySave();
  }
}

/** Guarda; si el navegador no deja (modo privado, cuota), sigue sin guardar. */
export function writeSave(store: KeyValueStore | null, data: SaveData): boolean {
  if (!store) return false;
  try {
    store.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

/** Anota un acto terminado y sus marcas. Devuelve qué récords mejoró. */
export function recordClear(data: SaveData, act: string, time: number, score: number): { bestTime: boolean; bestScore: boolean } {
  if (!data.cleared.includes(act)) data.cleared.push(act);
  const prev = data.records[act];
  const bestTime = !prev || time < prev.bestTime;
  const bestScore = !prev || score > prev.bestScore;
  data.records[act] = { bestTime: bestTime ? time : (prev?.bestTime ?? time), bestScore: bestScore ? score : (prev?.bestScore ?? score) };
  return { bestTime, bestScore };
}

/** Un acto está desbloqueado si es el primero o si el anterior está terminado. */
export function isUnlocked(data: SaveData, acts: readonly string[], act: string): boolean {
  const i = acts.indexOf(act);
  if (i <= 0) return i === 0;
  const prev = acts[i - 1];
  return prev !== undefined && data.cleared.includes(prev);
}
