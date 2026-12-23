import { describe, expect, it } from 'vitest';
import { emptySave, isUnlocked, loadSave, parseSave, recordClear, SAVE_KEY, writeSave, type KeyValueStore } from '../../src/game/save';

function memory(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

describe('guardado', () => {
  it('sin nada guardado arranca vacío y con opciones por defecto', () => {
    const s = loadSave(memory());
    expect(s.cleared).toEqual([]);
    expect(s.options.sfx).toBeGreaterThan(0);
  });

  it('guarda y vuelve a leer lo mismo', () => {
    const store = memory();
    const s = emptySave();
    recordClear(s, 'costanera-1', 3000, 12000);
    s.options.reduceFlashes = true;
    s.keys.jump = ['KeyK'];
    expect(writeSave(store, s)).toBe(true);
    expect(loadSave(store)).toEqual(s);
  });

  it('un guardado roto o raro no rompe el juego', () => {
    const store = memory();
    store.data.set(SAVE_KEY, '{no es json');
    expect(loadSave(store)).toEqual(emptySave());
    const s = parseSave({ cleared: ['a', 3, 'a'], options: { music: 99, sfx: -4, reduceFlashes: 'si' }, keys: { jump: [], left: ['KeyQ'], volar: ['X'] }, records: { a: { bestTime: -1 } } });
    expect(s.cleared).toEqual(['a']);
    expect(s.options).toEqual({ music: 10, sfx: 0, reduceFlashes: false, screenShake: true, pixelPerfect: false });
    expect(s.keys).toEqual({ left: ['KeyQ'] });
    expect(s.records).toEqual({});
  });

  it('guarda los ovillos entre 0 y 7', () => {
    expect(emptySave().ovillos).toBe(0);
    expect(parseSave({ ovillos: 3 }).ovillos).toBe(3);
    expect(parseSave({ ovillos: 12 }).ovillos).toBe(7);
    expect(parseSave({ ovillos: 'muchos' }).ovillos).toBe(0);
  });

  it('si el navegador no deja guardar, sigue sin fallar', () => {
    const store: KeyValueStore = { getItem: () => null, setItem: () => { throw new Error('cuota'); } };
    expect(writeSave(store, emptySave())).toBe(false);
    expect(writeSave(null, emptySave())).toBe(false);
  });

  it('anota récords solo si mejoran', () => {
    const s = emptySave();
    expect(recordClear(s, 'x', 5000, 100)).toEqual({ bestTime: true, bestScore: true });
    expect(recordClear(s, 'x', 6000, 300)).toEqual({ bestTime: false, bestScore: true });
    expect(s.records.x).toEqual({ bestTime: 5000, bestScore: 300 });
    expect(s.cleared).toEqual(['x']);
  });

  it('desbloquea el acto que sigue a uno terminado', () => {
    const acts = ['a', 'b', 'c'];
    const s = emptySave();
    expect(isUnlocked(s, acts, 'a')).toBe(true);
    expect(isUnlocked(s, acts, 'b')).toBe(false);
    recordClear(s, 'a', 10, 10);
    expect(isUnlocked(s, acts, 'b')).toBe(true);
    expect(isUnlocked(s, acts, 'c')).toBe(false);
    expect(isUnlocked(s, acts, 'zz')).toBe(false);
  });
  it('trae la música al 30 % y los efectos al 70 %; los guardados viejos con la música de fábrica pasan al 30 %', () => {
    expect(emptySave().options).toMatchObject({ music: 3, sfx: 7 });
    expect(parseSave({ version: 1, options: { music: 7, sfx: 7 } }).options.music).toBe(3);
    expect(parseSave({ version: 1, options: { music: 5, sfx: 7 } }).options.music).toBe(5);
    expect(parseSave({ version: 2, options: { music: 7, sfx: 7 } }).options.music).toBe(7);
  });
});
