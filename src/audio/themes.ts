/**
 * Temas originales del juego (compuestos para Arenita; nada tomado de otros juegos).
 * Pistas escritas en corcheas salvo indicación (ver `parseTrack`); "|" separa compases.
 */
import { buildSong, repeat, type Song, type SongDef } from './song';

/** Acordes como tríadas (graves, para arpegios) y su bajo. */
const CHORDS: Readonly<Record<string, { arp: readonly string[]; root: string; fifth: string; third: string }>> = {
  C: { arp: ['C4', 'E4', 'G4'], root: 'C3', fifth: 'G2', third: 'E3' },
  D: { arp: ['D4', 'F#4', 'A4'], root: 'D3', fifth: 'A2', third: 'F#3' },
  E: { arp: ['E4', 'G#4', 'B4'], root: 'E2', fifth: 'B2', third: 'G#2' },
  E7: { arp: ['E4', 'G#4', 'D5'], root: 'E2', fifth: 'B2', third: 'G#2' },
  Em: { arp: ['E4', 'G4', 'B4'], root: 'E2', fifth: 'B2', third: 'G2' },
  F: { arp: ['F4', 'A4', 'C5'], root: 'F2', fifth: 'C3', third: 'A2' },
  G: { arp: ['G3', 'B3', 'D4'], root: 'G2', fifth: 'D3', third: 'B2' },
  A: { arp: ['A3', 'C#4', 'E4'], root: 'A2', fifth: 'E3', third: 'C#3' },
  Am: { arp: ['A3', 'C4', 'E4'], root: 'A2', fifth: 'E3', third: 'C3' },
  B7: { arp: ['B3', 'D#4', 'A4'], root: 'B2', fifth: 'F#2', third: 'D#3' },
  Cm: { arp: ['C4', 'Eb4', 'G4'], root: 'C3', fifth: 'G2', third: 'Eb3' },
  Ab: { arp: ['Ab3', 'C4', 'Eb4'], root: 'Ab2', fifth: 'Eb3', third: 'C3' },
  Fm: { arp: ['F3', 'Ab3', 'C4'], root: 'F2', fifth: 'C3', third: 'Ab2' },
  Dm: { arp: ['D4', 'F4', 'A4'], root: 'D3', fifth: 'A2', third: 'F2' },
  Bb: { arp: ['Bb3', 'D4', 'F4'], root: 'Bb2', fifth: 'F2', third: 'D3' },
  Gm: { arp: ['G3', 'Bb3', 'D4'], root: 'G2', fifth: 'D3', third: 'Bb2' },
};

function chord(name: string): (typeof CHORDS)[string] {
  const c = CHORDS[name];
  if (!c) throw new Error(`Acorde desconocido: ${name}`);
  return c;
}

/**
 * Cada compás puede tener un acorde o dos ("F/G": medio compás cada uno). Devuelve, para cada
 * corchea del compás, el acorde que suena.
 */
function barChords(bar: string, perBar: number): string[] {
  const parts = bar.split('/');
  return Array.from({ length: perBar }, (_, i) => parts[Math.floor((i * parts.length) / perBar)] ?? bar);
}

/** Arpegio en corcheas: `perBar` corcheas por compás, subiendo y bajando por la tríada. */
function arpeggio(chords: readonly string[], perBar: number): string {
  return chords
    .map((bar) =>
      barChords(bar, perBar)
        .map((name, i) => {
          const [a = '', b = '', c = ''] = chord(name).arp;
          return [a, b, c, b][i % 4];
        })
        .join(' '),
    )
    .join(' | ');
}

/** Bajo de chamamé en 3/4: fundamental (negra), quinta y tercera. */
function waltzBass(chords: readonly string[]): string {
  return chords.map((n) => `${chord(n).root} - ${chord(n).fifth} - ${chord(n).third} -`).join(' | ');
}

/** Bajo en 4/4 que alterna fundamental y quinta en negras. */
function rockBass(chords: readonly string[]): string {
  return chords
    .map((bar) =>
      barChords(bar, 4)
        .map((n, i) => `${i % 2 === 0 ? chord(n).root : chord(n).fifth} -`)
        .join(' '),
    )
    .join(' | ');
}

/** Bajo en corcheas que bombea (jefe, invencible). */
function drivingBass(chords: readonly string[]): string {
  return chords
    .map((n) => {
      const { root, fifth } = chord(n);
      return `${root} ${root} ${fifth} ${root} ${root} ${fifth} ${root} ${fifth}`;
    })
    .join(' | ');
}

// ---------------------------------------------------------------------------
// Costanera: chamamé al atardecer, en Sol mayor y 3/4.

const COSTANERA_CHORDS = ['G', 'G', 'C', 'D', 'Em', 'C', 'D', 'G', 'G', 'B7', 'Em', 'E7', 'Am', 'D', 'G', 'G'];
const COSTANERA: SongDef = {
  bpm: 152,
  loop: true,
  tracks: [
    {
      instrument: 'lead',
      text: `D5 - B4 - G4 A4 | B4 - - - D5 - | E5 - D5 - C5 B4 | A4 - - - . . |
             G4 - B4 - E5 - | E5 - D5 C5 D5 E5 | D5 - C5 - A4 F#4 | G4 - - - . . |
             B4 - D5 - G5 - | F#5 - D#5 - B4 - | E5 - G5 - B5 - | G#5 - - - E5 - |
             A5 - G5 - E5 C5 | D5 - F#5 - A5 - | G5 - D5 - B4 - | G4 - - - . .`,
    },
    {
      instrument: 'harmony',
      text: `. . G4 - . . | . . G4 - B4 - | . . G4 - E4 - | F#4 - - - . . |
             . . G4 - B4 - | C5 - B4 A4 G4 A4 | B4 - A4 - F#4 D4 | B3 - - - . . |
             . . B4 - D5 - | D#5 - B4 - F#4 - | . . E5 - G5 - | E5 - - - B4 - |
             C5 - E5 - C5 A4 | A4 - D5 - F#5 - | D5 - B4 - G4 - | D4 - - - . .`,
    },
    { instrument: 'arp', text: arpeggio(COSTANERA_CHORDS, 6) },
    { instrument: 'bass', text: waltzBass(COSTANERA_CHORDS) },
    { instrument: 'kick', text: repeat('k . . . . . | . . . . . .', 8) },
    { instrument: 'snare', text: repeat('. . s . s . | . . s . s h', 8) },
    { instrument: 'hat', text: repeat('. h . h . h', 16) },
  ],
};

// ---------------------------------------------------------------------------
// Barrancas: corrida a media mañana por el parque, en Fa mayor y 4/4, con aire de rasguido.

const BARRANCAS_CHORDS = ['F', 'C', 'Dm', 'Bb', 'F', 'C', 'Bb/C', 'F', 'Dm', 'Am', 'Bb', 'C', 'F', 'Dm', 'Bb/C', 'F'];
const BARRANCAS: SongDef = {
  bpm: 144,
  loop: true,
  tracks: [
    {
      instrument: 'lead',
      text: `F5 - A5 - C6 - A5 - | G5 - - - E5 - C5 - | D5 - F5 - A5 - F5 - | D5 - - - . . . . |
             F5 - A5 - C6 - D6 - | E6 - D6 - C6 - G5 - | Bb5 - A5 - G5 - E5 - | F5 - - - - - . . |
             A5 - F5 - D5 - F5 - | E5 - - - C5 - E5 - | F5 - D5 - Bb4 - D5 - | E5 - G5 - C6 - - - |
             A5 - C6 - A5 - F5 - | D6 - C6 - A5 - F5 - | D5 - F5 - E5 - G5 - | F5 - - - - - . .`,
    },
    {
      instrument: 'harmony',
      text: `A4 - C5 - F5 - C5 - | E5 - - - C5 - G4 - | A4 - D5 - F5 - D5 - | Bb4 - - - . . . . |
             A4 - C5 - F5 - A5 - | C6 - G5 - E5 - E5 - | F5 - F5 - E5 - C5 - | C5 - - - - - . . |
             F5 - D5 - A4 - D5 - | C5 - - - A4 - C5 - | D5 - Bb4 - F4 - Bb4 - | C5 - E5 - G5 - - - |
             F5 - A5 - F5 - C5 - | A5 - A5 - F5 - D5 - | Bb4 - D5 - C5 - E5 - | C5 - - - - - . .`,
    },
    { instrument: 'arp', text: arpeggio(BARRANCAS_CHORDS, 8) },
    { instrument: 'bass', text: rockBass(BARRANCAS_CHORDS) },
    { instrument: 'kick', text: repeat('k . . k k . . .', 16) },
    { instrument: 'snare', text: repeat('. . s . . . s s', 16) },
    { instrument: 'hat', text: repeat('h h h h h h h h', 16) },
  ],
};

// ---------------------------------------------------------------------------
// Túnel: Re menor, rápido y de manejo, con el bajo galopando.

/** Un acorde por compás de la melodía (cada uno dura dos compases del arpegio y el bajo). */
const TUNEL_CHORDS = ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Dm', 'Gm', 'A', 'Bb', 'C', 'Am', 'Dm', 'Gm', 'C', 'A', 'A'].flatMap((c) => [c, c]);
const TUNEL: SongDef = {
  bpm: 156,
  loop: true,
  tracks: [
    {
      instrument: 'lead',
      text: `D5 - F5 - A5 - F5 - D5 - . . A4 - D5 - | F5 - - - D5 - A4 - D5 - - - . . . . | D5 - F5 - Bb5 - F5 - D5 - F5 - Bb4 - D5 - | E5 - G5 - C6 - G5 - E5 - - - . . . . |
             A5 - - - F5 - D5 - A5 - F5 - D6 - - - | C6 - A5 - F5 - D5 - . . D5 - F5 - A5 - | Bb5 - - - G5 - D5 - G5 - Bb5 - D6 - - - | C#6 - - - A5 - E5 - C#5 - E5 - A5 - - - |
             D6 - - - Bb5 - F5 - D5 - F5 - Bb5 - F5 - | E5 - G5 - C6 - - - G5 - E5 - C5 - - - | A4 - C5 - E5 - A5 - - - E5 - C5 - - - | D5 - F5 - A5 - D6 - - - . . . . . . |
             G5 - Bb5 - D6 - Bb5 - G5 - D5 - G4 - Bb4 - | C5 - E5 - G5 - C6 - G5 - E5 - C5 - - - | E5 - - - A5 - C#6 - E6 - - - C#6 - A5 - | E5 - - - - - - - . . . . A4 - C#5 -`,
    },
    { instrument: 'arp', text: arpeggio(TUNEL_CHORDS, 8) },
    { instrument: 'bass', text: drivingBass(TUNEL_CHORDS) },
    { instrument: 'kick', text: repeat('k . k . k . k .', 32) },
    { instrument: 'snare', text: repeat('. . s . . . s .', 32) },
    { instrument: 'hat', text: repeat('h h h h h h h o', 32) },
  ],
};

// ---------------------------------------------------------------------------
// Centro: Fa mayor, con onda; el bajo camina y la batería sincopa.

const CENTRO_CHORDS = ['F', 'Dm', 'Gm', 'C', 'F', 'Dm', 'Bb', 'C', 'Bb', 'C', 'Am', 'Dm', 'Gm', 'C', 'F', 'F'];
const CENTRO: SongDef = {
  bpm: 138,
  loop: true,
  tracks: [
    {
      instrument: 'lead',
      text: `F5 - A5 - C6 - A5 G5 | F5 - D5 - A4 - - - | G5 - Bb5 - D6 - Bb5 G5 | G5 - E5 - C5 - - - |
             A5 - A5 - C6 - A5 - | D6 - - - A5 - F5 - | Bb5 - D6 - F5 - Bb5 - | C6 - - - G5 - E5 - |
             D5 - F5 - Bb5 - F5 - | E5 - G5 - C6 - G5 - | A5 - - - E5 - C5 - | D5 - F5 - A5 - - - |
             Bb5 - - - G5 - D5 - | E5 - G5 - C6 - G5 - | A5 - - - F5 - C5 - | F5 - - - - - . .`,
    },
    { instrument: 'arp', text: arpeggio(CENTRO_CHORDS, 8) },
    { instrument: 'bass', text: rockBass(CENTRO_CHORDS) },
    { instrument: 'kick', text: repeat('k . . k . . k .', 16) },
    { instrument: 'snare', text: repeat('. . s . . . s .', 16) },
    { instrument: 'hat', text: repeat('h h o h h h o h', 16) },
  ],
};

// ---------------------------------------------------------------------------
// Techos: Mi menor, de noche; el bajo empuja como en una persecución por los tejados.

const TECHOS_CHORDS = ['Em', 'C', 'G', 'D', 'Em', 'C', 'Am', 'B7', 'C', 'D', 'G', 'Em', 'Am', 'C', 'B7', 'Em'];
const TECHOS: SongDef = {
  bpm: 144,
  loop: true,
  tracks: [
    {
      instrument: 'lead',
      text: `E5 - G5 - B5 - G5 E5 | E5 - C5 - G4 - - - | D5 - G5 - B5 - D6 - | A5 - F#5 - D5 - - - |
             B5 - - - G5 - E5 - | C6 - - - G5 - E5 - | A5 - C6 - E6 - C6 A5 | B5 - - - D#5 - F#5 - |
             G5 - E5 - C5 - E5 - | F#5 - A5 - D6 - A5 - | G5 - - - D5 - B4 - | E5 - G5 - B5 - - - |
             C6 - - - A5 - E5 - | E5 - G5 - C6 - G5 - | F#5 - - - D#5 - B4 - | E5 - - - - - . .`,
    },
    { instrument: 'arp', text: arpeggio(TECHOS_CHORDS, 8) },
    { instrument: 'bass', text: drivingBass(TECHOS_CHORDS) },
    { instrument: 'kick', text: repeat('k . . k . . k .', 16) },
    { instrument: 'snare', text: repeat('. . s . . . s .', 16) },
    { instrument: 'hat', text: repeat('h o h o h o h o', 16) },
  ],
};

// ---------------------------------------------------------------------------
// Vicoer: Sol mayor, de mañana en el barrio: tranquilo y cálido, ya casi en casa.

const VICOER_CHORDS = ['G', 'Em', 'C', 'D', 'G', 'Em', 'Am', 'D', 'C', 'D', 'G', 'Em', 'Am', 'D', 'G', 'G'];
const VICOER: SongDef = {
  bpm: 132,
  loop: true,
  tracks: [
    {
      instrument: 'lead',
      text: `G5 - B5 - D6 - B5 G5 | E5 - G5 - B5 - - - | C6 - G5 - E5 - G5 - | F#5 - A5 - D6 - - - |
             B5 - - - G5 - D5 - | E5 - G5 - B5 - G5 E5 | A5 - C6 - E6 - C6 A5 | D6 - - - A5 - F#5 - |
             E5 - G5 - C6 - G5 - | F#5 - A5 - D6 - A5 - | G5 - - - B5 - D6 - | E6 - - - B5 - G5 - |
             C6 - - - A5 - E5 - | D5 - F#5 - A5 - D6 - | B5 - - - G5 - D5 - | G5 - - - - - . .`,
    },
    { instrument: 'arp', text: arpeggio(VICOER_CHORDS, 8) },
    { instrument: 'bass', text: rockBass(VICOER_CHORDS) },
    { instrument: 'kick', text: repeat('k . . . k . . .', 16) },
    { instrument: 'snare', text: repeat('. . s . . . s .', 16) },
    { instrument: 'hat', text: repeat('h . h . h . h o', 16) },
  ],
};

// ---------------------------------------------------------------------------
// Casa: Fa mayor, cálido pero con ganas (la última zona).

const CASA_CHORDS = ['F', 'C', 'Dm', 'Bb', 'F', 'C', 'Bb', 'C', 'Dm', 'Bb', 'F', 'C', 'Bb', 'C', 'F', 'F'];
const CASA: SongDef = {
  bpm: 138,
  loop: true,
  tracks: [
    {
      instrument: 'lead',
      text: `F5 - A5 - C6 - A5 F5 | E5 - G5 - C6 - - - | D5 - F5 - A5 - F5 D5 | D5 - F5 - Bb5 - - - |
             C6 - A5 - F5 - A5 - | G5 - - - E5 - C5 - | F5 - Bb5 - D6 - Bb5 - | C6 - - - G5 - E5 - |
             F5 - A5 - D6 - A5 F5 | Bb5 - - - F5 - D5 - | A5 - C6 - F6 - C6 A5 | G5 - - - C6 - E6 - |
             D6 - - - Bb5 - F5 - | E5 - G5 - C6 - E6 - | F6 - - - C6 - A5 - | F5 - - - - - . .`,
    },
    { instrument: 'arp', text: arpeggio(CASA_CHORDS, 8) },
    { instrument: 'bass', text: rockBass(CASA_CHORDS) },
    { instrument: 'kick', text: repeat('k . . . k . k .', 16) },
    { instrument: 'snare', text: repeat('. . s . . . s .', 16) },
    { instrument: 'hat', text: repeat('h . h . h . h o', 16) },
  ],
};

// ---------------------------------------------------------------------------
// Jefe final: Re menor, más rápido que el de los otros jefes.

const FINAL_BOSS_CHORDS = ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Dm', 'A', 'A'];
const FINAL_BOSS: SongDef = {
  bpm: 176,
  loop: true,
  tracks: [
    {
      instrument: 'lead',
      text: `D5 - F5 - A5 - F5 D5 | A5 - D6 - A5 - - - | Bb4 - D5 - F5 - D5 Bb4 | C5 - E5 - G5 - - - |
             F5 - F5 - A5 F5 D5 F5 | D6 - A5 - F5 - D5 - | C#5 - E5 - A5 - E5 - | A4 - C#5 - E5 - - -`,
    },
    { instrument: 'arp', text: arpeggio(FINAL_BOSS_CHORDS, 8) },
    { instrument: 'bass', text: drivingBass(FINAL_BOSS_CHORDS) },
    { instrument: 'kick', text: repeat('k . k k k . k .', 8) },
    { instrument: 'snare', text: repeat('. . s . . s s s', 8) },
    { instrument: 'hat', text: repeat('h h h h h h h h', 8) },
  ],
};

// ---------------------------------------------------------------------------
// Final y créditos: Do mayor, tranquilo (en casa).

const ENDING_CHORDS = ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C'];
const ENDING: SongDef = {
  bpm: 96,
  loop: true,
  tracks: [
    {
      instrument: 'lead',
      text: `E5 - - - G5 - - - | D5 - - - B4 - - - | C5 - - - E5 - A5 - | A5 - - - F5 - - - |
             G5 - - - E5 - C5 - | D5 - - - G5 - B5 - | C6 - - - A5 - F5 - | E5 - - - C5 - - -`,
    },
    { instrument: 'arp', text: arpeggio(ENDING_CHORDS, 8) },
    { instrument: 'bass', text: rockBass(ENDING_CHORDS) },
    { instrument: 'hat', text: repeat('h . . . h . . .', 8) },
  ],
};

// ---------------------------------------------------------------------------
// Etapa especial (el globo): Sol mayor, flotando, con arpegio brillante.

const SPECIAL_CHORDS = ['G', 'Em', 'C', 'D', 'G', 'Em', 'Am', 'D'];
const SPECIAL: SongDef = {
  bpm: 120,
  loop: true,
  tracks: [
    {
      instrument: 'lead',
      text: `B5 - - - D6 - B5 - | G5 - - - E5 - - - | E5 - G5 - C6 - - - | A5 - - - F#5 - D5 - |
             G5 - B5 - D6 - - - | E6 - - - B5 - G5 - | A5 - C6 - E6 - C6 - | D6 - - - - - - -`,
    },
    { instrument: 'arp', text: arpeggio(SPECIAL_CHORDS, 8) },
    { instrument: 'bass', text: rockBass(SPECIAL_CHORDS) },
    { instrument: 'hat', text: repeat('h . h . h . h .', 8) },
  ],
};

// ---------------------------------------------------------------------------
// Título: alegre y luminoso, en Do mayor.

const TITLE_CHORDS = ['C', 'Am', 'F', 'G', 'C', 'Am', 'F/G', 'C'];
const TITLE: SongDef = {
  bpm: 126,
  loop: true,
  tracks: [
    {
      instrument: 'lead',
      text: `E5 - G5 - C6 - G5 - | A5 - - - E5 - C5 - | F5 - A5 - C6 - A5 G5 | G5 - - - - - . . |
             E5 - G5 - C6 - D6 - | E6 - D6 - C6 - A5 - | A5 - C6 - B5 - D6 - | C6 - - - - - . .`,
    },
    {
      instrument: 'harmony',
      text: `C5 - E5 - G5 - E5 - | E5 - - - C5 - A4 - | C5 - F5 - A5 - F5 E5 | D5 - - - - - . . |
             C5 - E5 - G5 - B5 - | C6 - - - A5 - E5 - | F5 - A5 - G5 - B5 - | E5 - - - - - . .`,
    },
    { instrument: 'arp', text: arpeggio(TITLE_CHORDS, 8) },
    { instrument: 'bass', text: rockBass(TITLE_CHORDS) },
    { instrument: 'kick', text: repeat('k . . . k . . .', 8) },
    { instrument: 'snare', text: repeat('. . s . . . s .', 8) },
    { instrument: 'hat', text: repeat('h h h h h h h o', 8) },
  ],
};

// ---------------------------------------------------------------------------
// Jefe: La menor, empuja.

const BOSS_CHORDS = ['Am', 'Am', 'F', 'G', 'Am', 'Am', 'E', 'E'];
const BOSS: SongDef = {
  bpm: 164,
  loop: true,
  tracks: [
    {
      instrument: 'lead',
      text: `A4 - C5 - E5 - D5 C5 | C5 - E5 - A4 - - - | F4 - A4 - C5 - A4 F4 | G4 - B4 - D5 - - - |
             E5 - E5 - F5 E5 D5 C5 | D5 - C5 - E5 - A4 - | G#4 - B4 - E5 - D5 - | B4 - G#4 - E4 - - -`,
    },
    { instrument: 'arp', text: arpeggio(BOSS_CHORDS, 8) },
    { instrument: 'bass', text: drivingBass(BOSS_CHORDS) },
    { instrument: 'kick', text: repeat('k . . k k . . .', 8) },
    { instrument: 'snare', text: repeat('. . s . . . s s', 8) },
    { instrument: 'hat', text: repeat('h h h h h h h h', 8) },
  ],
};

// ---------------------------------------------------------------------------
// Invencible: rápido y brillante, en Re mayor.

const INVINCIBLE_CHORDS = ['D', 'G', 'A', 'D'];
const INVINCIBLE: SongDef = {
  bpm: 172,
  loop: true,
  tracks: [
    {
      instrument: 'lead',
      text: `D5 F#5 A5 F#5 D6 A5 F#5 A5 | G5 B5 D6 B5 G6 D6 B5 D6 | A5 C#6 E6 C#6 A6 E6 C#6 E6 | D6 - A5 - F#5 - A5 -`,
    },
    { instrument: 'bass', text: drivingBass(INVINCIBLE_CHORDS) },
    { instrument: 'kick', text: repeat('k . k . k . k .', 4) },
    { instrument: 'snare', text: repeat('. . s . . . s .', 4) },
    { instrument: 'hat', text: repeat('h o h o h o h o', 4) },
  ],
};

// ---------------------------------------------------------------------------
// Fin del juego: Do menor, lento, una sola vez.

const GAME_OVER: SongDef = {
  bpm: 150,
  loop: false,
  tracks: [
    { instrument: 'lead', text: `G4 - Eb4 - C4 - - - | Ab4 - F4 - D4 - - - | G4 - - - B3 - - - | C4 - - - - - - .` },
    { instrument: 'arp', text: arpeggio(['Cm', 'Fm', 'G', 'Cm'], 8) },
    { instrument: 'bass', text: `C3 - - - - - - - | F2 - - - - - - - | G2 - - - G2 - - - | C2 - - - - - - .` },
  ],
};

// ---------------------------------------------------------------------------
// Fin de acto: fanfarria corta en Sol mayor, una sola vez.

const ACT_CLEAR: SongDef = {
  bpm: 150,
  loop: false,
  tracks: [
    { instrument: 'lead', text: `G4 B4 D5 G5 - D5 G5 - | A5 - B5 - C6 - D6 - | G6 - - - - - - .` },
    { instrument: 'harmony', text: `D4 G4 B4 D5 - B4 D5 - | F#5 - G5 - A5 - B5 - | D6 - - - - - - .` },
    { instrument: 'bass', text: `G2 - - - D3 - - - | D3 - - - D3 - - - | G2 - - - - - - .` },
    { instrument: 'kick', text: `k . . . k . . . | k . . . k . k . | k . . . . . . .` },
    { instrument: 'snare', text: `. . s . . . s . | . . s . s s s s | o . . . . . . .` },
  ],
};

const DEFS = {
  title: TITLE,
  costanera: COSTANERA,
  barrancas: BARRANCAS,
  tunel: TUNEL,
  centro: CENTRO,
  techos: TECHOS,
  vicoer: VICOER,
  casa: CASA,
  boss: BOSS,
  finalBoss: FINAL_BOSS,
  ending: ENDING,
  special: SPECIAL,
  invincible: INVINCIBLE,
  gameOver: GAME_OVER,
  actClear: ACT_CLEAR,
} as const satisfies Record<string, SongDef>;

export type SongId = keyof typeof DEFS;
export const SONG_IDS = Object.keys(DEFS) as SongId[];

const cache = new Map<SongId, Song>();

export function song(id: SongId): Song {
  let s = cache.get(id);
  if (!s) {
    s = buildSong(DEFS[id]);
    cache.set(id, s);
  }
  return s;
}

/** Tema de cada zona (las que todavía no tienen el suyo usan el de la Costanera). */
export function zoneSong(zone: string): SongId {
  return zone === 'barrancas' || zone === 'tunel' || zone === 'centro' || zone === 'techos' || zone === 'vicoer' || zone === 'casa' ? zone : 'costanera';
}
