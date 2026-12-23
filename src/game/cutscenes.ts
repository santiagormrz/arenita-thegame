import type { CutsceneStep } from './cutscene';

/** Los guiones de las escenas cortas del juego. */
export const CUTSCENES = {
  /** La Aspiradora sale del agua en su lancha (Costanera, acto 2). */
  costaneraBossIntro: [
    { kind: 'say', speaker: 'aspiradora', text: '¡Bip bup! ¿Así que ustedes son las que me andan rompiendo las aspiradoras?' },
    { kind: 'say', speaker: 'aspiradora', text: '¡Esta costanera va a quedar impecable! ¡Sin un solo pelo de gato!' },
    { kind: 'say', speaker: 'alaska', text: '¡Guau! ¡Guau!' },
    { kind: 'say', speaker: 'arenita', text: '¡Mrrrau!' },
  ],
  /** La Aspiradora se escapa volando. */
  costaneraBossOutro: [{ kind: 'say', speaker: 'aspiradora', text: '¡Se me mojaron los circuitos! ¡Esto no termina acá, bichos peludos!' }],
  /** Entre la Costanera y la zona siguiente. */
  costaneraEnd: [
    { kind: 'card', title: '¡Zona Costanera superada!', frames: 150 },
    { kind: 'say', speaker: 'narrador', text: 'La Aspiradora se escapó río arriba, rumbo a las Barrancas.' },
    { kind: 'say', speaker: 'santi', text: '¡Muy bien, chicas! Falta poco para llegar a casa.' },
    { kind: 'say', speaker: 'narrador', text: 'Arenita y Alaska siguen camino a casa por el Parque Urquiza...' },
    { kind: 'card', title: 'Próxima zona: Barrancas', frames: 150 },
  ],
  /** La Aspiradora baja la pendiente en una cortadora de pasto gigante (Barrancas, acto 2). */
  barrancasBossIntro: [
    { kind: 'say', speaker: 'aspiradora', text: '¡Bip! ¡Este parque tiene el pasto demasiado largo! ¡Y demasiados pelos!' },
    { kind: 'say', speaker: 'aspiradora', text: '¡Mi cortadora los va a dejar al ras! ¡Rrrrum!' },
    { kind: 'say', speaker: 'alaska', text: '¡Guau!' },
  ],
  barrancasBossOutro: [{ kind: 'say', speaker: 'aspiradora', text: '¡Se me trabaron las cuchillas! ¡Ya van a ver en el túnel!' }],
  /** Entre Barrancas y la zona siguiente. */
  barrancasEnd: [
    { kind: 'card', title: '¡Zona Barrancas superada!', frames: 150 },
    { kind: 'say', speaker: 'narrador', text: 'La Aspiradora huyó hacia el túnel que pasa por debajo del río.' },
    { kind: 'say', speaker: 'santi', text: '¡Qué lindo está el parque! Sigan así, que ya falta menos.' },
    { kind: 'card', title: 'Próxima zona: Túnel', frames: 180 },
  ],
  tunelBossIntro: [
    { kind: 'say', speaker: 'aspiradora', text: '¡Bip! ¡Túnel despejado, sin gatas ni perras! ¡A toda máquina!' },
    { kind: 'say', speaker: 'aspiradora', text: '¡Mi camión levanta toda la tierra de la ruta! ¡Y a ustedes también!' },
    { kind: 'say', speaker: 'arenita', text: '¡Miau!' },
  ],
  tunelBossOutro: [{ kind: 'say', speaker: 'aspiradora', text: '¡Pinché las cuatro gomas! ¡Me voy por el centro!' }],
  /** Entre el Túnel y la zona siguiente. */
  tunelEnd: [
    { kind: 'card', title: '¡Zona Túnel superada!', frames: 150 },
    { kind: 'say', speaker: 'narrador', text: 'Del otro lado del túnel, La Aspiradora se escapó hacia las calles del centro.' },
    { kind: 'say', speaker: 'santi', text: '¡Salieron enteras del túnel! ¡Qué valientes!' },
    { kind: 'card', title: 'Próxima zona: Centro', frames: 180 },
  ],
  /** El Jefe de la banda desafía a Arenita a correr por los techos (Techos, acto 1). */
  techosRace: [
    { kind: 'say', speaker: 'jefe', text: '¿Así que vos sos la gatita de la que habla todo el barrio? Estos techos son míos.' },
    { kind: 'say', speaker: 'jefe', text: 'Te corro hasta el final. Si ganás, te dejo pasar... si no, a dormir a la calle.' },
    { kind: 'say', speaker: 'arenita', text: '¡Miau!' },
    { kind: 'say', speaker: 'jefe', text: '¡En sus marcas... listos... YA!' },
  ],
  /** El Jefe de la banda espera arriba del tanque de agua (Techos, acto 2). */
  techosBossIntro: [
    { kind: 'say', speaker: 'jefe', text: '¿Otra vez vos? Estos techos tienen dueño, gatita.' },
    { kind: 'say', speaker: 'jefe', text: 'La Aspiradora nos paga en atún para que no pase nadie. ¡Y yo cumplo!' },
    { kind: 'say', speaker: 'alaska', text: '¡Grrr... guau!' },
    { kind: 'say', speaker: 'jefe', text: '¡Y encima trajiste a la perra! ¡Vengan de a dos, entonces!' },
  ],
  /** El Jefe se rinde y se va (Techos, acto 2). */
  techosBossOutro: [
    { kind: 'say', speaker: 'jefe', text: '¡Ay, ay! ¡Está bien, me rindo! Pasen, pasen...' },
    { kind: 'say', speaker: 'jefe', text: 'Igual no se crean: La Aspiradora las espera en su guarida. ¡Ni el atún vale tanto!' },
  ],
  centroBossIntro: [
    { kind: 'say', speaker: 'aspiradora', text: '¡Bip! ¡Próxima parada: ninguna! ¡Este colectivo blindado no frena por nadie!' },
    { kind: 'say', speaker: 'aspiradora', text: '¡Y les tengo conos de sobra para cortarles la calle!' },
    { kind: 'say', speaker: 'arenita', text: '¡Miau!' },
  ],
  centroBossOutro: [{ kind: 'say', speaker: 'aspiradora', text: '¡Me dejaron sin boleto! ¡Me voy por los techos!' }],
  /** Entre el Centro y la zona siguiente. */
  techosEnd: [
    { kind: 'card', title: '¡Zona Techos superada!', frames: 150 },
    { kind: 'say', speaker: 'narrador', text: 'Desde el último techo ya se ven las calles de Vicoer. La Aspiradora corrió a esconderse en su guarida.' },
    { kind: 'say', speaker: 'santi', text: '¡Las vi saltar de techo en techo! ¡Ya casi están en casa!' },
    { kind: 'card', title: 'Próxima zona: Vicoer', frames: 180 },
  ],
  /** La Aspiradora llega a la plaza con la banda y los traiciona (Vicoer, acto 2). */
  vicoerBossIntro: [
    { kind: 'say', speaker: 'aspiradora', text: '¡Bip! ¡Bienvenidas a MI plaza! Con esta súper aspiradora no queda ni una pelusa en el barrio.' },
    { kind: 'say', speaker: 'jefe', text: 'Eso, eso. Y después el barrio es de la banda, como quedamos. ¿No, Aspiradora?' },
    { kind: 'say', speaker: 'aspiradora', text: '¿De la banda? ¡Los gatos sueltan pelos! ¡Todo lo que suelta pelos va a la bolsa!' },
    { kind: 'say', speaker: 'jefe', text: '¡¿Qué?! ¡Muchachos, corran!' },
  ],
  /** Revienta la bolsa: la banda sale libre y se da vuelta. */
  vicoerBossOutro: [
    { kind: 'say', speaker: 'aspiradora', text: '¡Mi bolsa! ¡Mi plaza! ¡Me refugio en la casa y ahí no me sacan más!' },
    { kind: 'say', speaker: 'jefe', text: '¡Nos quiso aspirar a nosotros también! Se terminó el trato con esa lata.' },
    { kind: 'say', speaker: 'jefe', text: 'Gracias, gatita. La banda te debe una. Si nos necesitás, ahí vamos a estar.' },
    { kind: 'say', speaker: 'alaska', text: '¡Guau!' },
  ],
  vicoerEnd: [
    { kind: 'card', title: '¡Zona Vicoer superada!', frames: 150 },
    { kind: 'say', speaker: 'narrador', text: 'La Aspiradora se metió en la casa de Santi. Desde adentro se escucha un zumbido enorme.' },
    { kind: 'say', speaker: 'santi', text: '¡Chicas! ¡Algo se metió en casa y no me deja entrar!' },
    { kind: 'card', title: 'Próxima zona: Casa', frames: 180 },
  ],
  /** El living: La Aspiradora en su forma gigante. */
  casaBossIntro: [
    { kind: 'say', speaker: 'aspiradora', text: '¡Bip! ¡Llegaron tarde! Esta casa ahora es MÍA. Ni un pelo en el sillón, ni una croqueta en el piso.' },
    { kind: 'say', speaker: 'aspiradora', text: '¡Contemplen mi forma final: la Aspiradora GIGANTE! ¡Bip bup bip!' },
    { kind: 'say', speaker: 'alaska', text: '¡Grrr... guau!' },
    { kind: 'say', speaker: 'arenita', text: '¡Mrrrau!' },
  ],
  /** Vencida: se le acaba la batería. */
  casaBossOutro: [
    { kind: 'say', speaker: 'aspiradora', text: '¡Bip... bup... batería baja...! ¡Era una casa tan limpia!' },
    { kind: 'say', speaker: 'jefe', text: 'Te dije que la banda te debía una, gatita. Ahora estamos a mano.' },
    { kind: 'say', speaker: 'jefe', text: 'Y vos, lata: el barrio es de todos. Con pelos y todo.' },
    { kind: 'say', speaker: 'alaska', text: '¡Guau! ¡Guau!' },
  ],
  /** Después de la tabla del último acto (sigue la escena final). */
  casaEnd: [
    { kind: 'card', title: '¡Llegaron a casa!', frames: 150 },
    { kind: 'say', speaker: 'narrador', text: 'Después de cruzar toda Paraná, Arenita y Alaska volvieron a casa.' },
  ],
  /** La escena final: las tres en el living. */
  finale: [
    { kind: 'wait', frames: 60 },
    { kind: 'say', speaker: 'santi', text: '¡Ahí están mis chicas! Qué viaje, ¿eh? Cruzaron la ciudad entera.' },
    { kind: 'say', speaker: 'santi', text: 'Y la casa quedó impecable... bueno, casi. Un poco de pelo nunca le hizo mal a nadie.' },
    { kind: 'say', speaker: 'alaska', text: '¡Guau!' },
    { kind: 'say', speaker: 'arenita', text: 'Prrrr... prrrr...' },
    { kind: 'say', speaker: 'narrador', text: 'Esa tarde, las tres se quedaron en el living, sobre la alfombra, hasta que se hizo de noche.' },
    { kind: 'wait', frames: 90 },
    { kind: 'card', title: 'Fin', frames: 180 },
  ],
  /** Final verdadero: con los siete ovillos de lana de las etapas especiales. */
  finaleTrue: [
    { kind: 'wait', frames: 60 },
    { kind: 'say', speaker: 'santi', text: '¡Ahí están mis chicas! Qué viaje, ¿eh? Cruzaron la ciudad entera.' },
    { kind: 'say', speaker: 'santi', text: '¿Y esto? ¿Siete ovillos de lana, de todos los colores? ¿De dónde los sacaron?' },
    { kind: 'say', speaker: 'alaska', text: '¡Guau! ¡Guau!' },
    { kind: 'say', speaker: 'santi', text: 'Ya sé qué hacer con ellos: les voy a tejer una manta para la alfombra.' },
    { kind: 'say', speaker: 'narrador', text: 'Y así fue: con los siete ovillos, Santi tejió una manta de colores.' },
    { kind: 'say', speaker: 'arenita', text: 'Prrrr... prrrr...' },
    { kind: 'say', speaker: 'narrador', text: 'Desde esa noche, Arenita y Alaska duermen juntas en su manta, soñando con la próxima vuelta por Paraná.' },
    { kind: 'wait', frames: 90 },
    { kind: 'card', title: 'Fin verdadero', subtitle: '¡Gracias por juntar los siete ovillos!', frames: 220 },
  ],
  centroEnd: [
    { kind: 'card', title: '¡Zona Centro superada!', frames: 150 },
    { kind: 'say', speaker: 'narrador', text: 'Cae la noche. La Aspiradora huyó por los techos, donde la espera la banda de gatos.' },
    { kind: 'say', speaker: 'santi', text: '¡Ya falta menos, chicas! ¡Ya casi llegan a Vicoer!' },
    { kind: 'card', title: 'Próxima zona: Techos', frames: 180 },
  ],
} as const satisfies Record<string, readonly CutsceneStep[]>;

export type CutsceneId = keyof typeof CUTSCENES;

/** Nombre que se muestra en la caja de diálogo. */
export const SPEAKER_NAMES = {
  aspiradora: 'La Aspiradora',
  santi: 'Santi',
  arenita: 'Arenita',
  alaska: 'Alaska',
  jefe: 'El Jefe',
  narrador: '',
} as const;
