import { describe, expect, it } from 'vitest';
import { midiToFreq, noteToMidi } from '../../src/audio/notes';
import { Sequencer } from '../../src/audio/sequencer';
import { buildSong } from '../../src/audio/song';
import { song, SONG_IDS } from '../../src/audio/themes';
import { parseTrack } from '../../src/audio/track';
import { SFX, sfxDuration, type SfxName } from '../../src/audio/sfxDefs';
import { chooseSong, type MusicState } from '../../src/audio/musicChoice';

describe('notas', () => {
  it('nombre a MIDI y frecuencia', () => {
    expect(noteToMidi('A4')).toBe(69);
    expect(noteToMidi('C4')).toBe(60);
    expect(noteToMidi('F#5')).toBe(78);
    expect(noteToMidi('Bb3')).toBe(58);
    expect(noteToMidi('H2')).toBeNull();
    expect(midiToFreq(69)).toBeCloseTo(440);
    expect(midiToFreq(81)).toBeCloseTo(880);
  });
});

describe('pistas', () => {
  it('notas, ligaduras, silencios y percusión', () => {
    const t = parseTrack('C4 - . | E4 k -', 2);
    expect(t.steps).toBe(12);
    expect(t.notes).toEqual([
      { step: 0, length: 4, midi: 60, drum: null },
      { step: 6, length: 2, midi: 64, drum: null },
      { step: 8, length: 4, midi: null, drum: 'kick' },
    ]);
  });

  it('una nota inválida avisa', () => {
    expect(() => parseTrack('C4 X9')).toThrow(/X9/);
  });

  it('todas las pistas de una canción miden lo mismo', () => {
    expect(() => buildSong({ bpm: 120, loop: true, tracks: [{ instrument: 'lead', text: 'C4 -' }, { instrument: 'bass', text: 'C3' }] })).toThrow();
  });

  it('todos los temas del juego se arman bien', () => {
    for (const id of SONG_IDS) {
      const s = song(id);
      expect(s.steps, id).toBeGreaterThan(0);
      expect(s.tracks.length, id).toBeGreaterThan(1);
    }
  });
});

describe('secuenciador', () => {
  const s = buildSong({ bpm: 120, loop: true, tracks: [{ instrument: 'lead', text: 'C4 D4 E4 F4' }] });
  // 120 bpm: semicorchea = 0,125 s; cada palabra (corchea) = 0,25 s; el tema dura 1 s.

  it('entrega cada nota una sola vez, en su momento', () => {
    const q = new Sequencer(s, 10);
    const a = q.collect(10.3);
    const b = q.collect(10.8);
    expect(a.map((n) => n.time)).toEqual([10, 10.25]);
    expect(b.map((n) => n.midi)).toEqual([64, 65]);
    expect(q.collect(10.8)).toEqual([]);
  });

  it('repite las canciones con loop', () => {
    const q = new Sequencer(s, 0);
    const notes = q.collect(2.1);
    expect(notes).toHaveLength(9);
    expect(notes[4]?.time).toBeCloseTo(1);
    expect(q.ended(50)).toBe(false);
  });

  it('las de una sola vez terminan', () => {
    const once = buildSong({ bpm: 120, loop: false, tracks: [{ instrument: 'lead', text: 'C4 D4 E4 F4' }] });
    const q = new Sequencer(once, 0);
    expect(q.collect(5)).toHaveLength(4);
    expect(q.ended(0.5)).toBe(false);
    expect(q.ended(1)).toBe(true);
  });
});

describe('efectos', () => {
  it('están el crunch, el rebote de la pelota y la sorpresa de Alaska, y todos son cortos', () => {
    for (const name of ['crunch', 'ballBounce', 'surprise'] as const) expect(SFX[name].length).toBeGreaterThan(0);
    for (const name of Object.keys(SFX) as SfxName[]) {
      expect(sfxDuration(name), name).toBeLessThan(1);
      for (const seg of SFX[name]) expect(seg.volume, name).toBeLessThanOrEqual(0.5);
    }
  });
});

describe('qué tema suena', () => {
  const base: MusicState = { zone: 'costanera', gameOver: false, arrived: false, bossActive: false, bossPhase: null, invincible: 0 };

  it('zona, invencible, jefe, fin de acto y fin del juego', () => {
    expect(chooseSong(base)).toBe('costanera');
    expect(chooseSong({ ...base, invincible: 100 })).toBe('invincible');
    expect(chooseSong({ ...base, bossActive: true, bossPhase: 'fight' })).toBe('boss');
    expect(chooseSong({ ...base, bossActive: true, bossPhase: 'fight', finalBoss: true })).toBe('finalBoss');
    expect(chooseSong({ ...base, zone: 'casa' })).toBe('casa');
    expect(chooseSong({ ...base, bossActive: true, bossPhase: 'fight', invincible: 5 })).toBe('invincible');
    expect(chooseSong({ ...base, bossActive: true, bossPhase: 'defeated', invincible: 5 })).toBeNull();
    expect(chooseSong({ ...base, arrived: true, invincible: 5 })).toBe('actClear');
    expect(chooseSong({ ...base, gameOver: true, arrived: true })).toBe('gameOver');
  });
});
