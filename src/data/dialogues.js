// ============================================================================
// Todos los diálogos, decisiones (buenas y malas con Corazón Roto),
// mensajes de penalización, juego de roles de Dioses Griegos, fragmentos
// exactos de los 7 sobres negros y validador REAL de la carta (Misión 6).
// - En el picnic con 40°C toman mate juntos en la Plaza Costanera.
// - El nombre de ella se escribe SIEMPRE exactamente "Hannah".
// ============================================================================

import { CONFIG } from './config.js';

const SUKI = CONFIG.gato.nombre;

const m = (t, e = 'neutral') => ['m', t, e];
const mp = (t) => ['mp', t, 'calma'];
const h = (t, e = 'feliz') => ['h', t, e];
const n = (t) => ['n', t];

export const BROKEN_HEART_TEXTS = {
  defaultBanner: 'A Hannah no le gustó lo que respondiste… Por ahí no era; tendrás que buscar otra forma de llegar a tu objetivo.',
  missionFailedTitle: 'Se rompieron los 3 corazones de paciencia',
  missionFailedBody: 'Perdiste los 3 corazones de intento en esta misión. Respirá hondo y volvé a empezar este nivel recogiendo todo con calma.',
  retryButton: 'Reiniciar misión',
};

export const FRAGMENTOS = [
  'Me honrarías',
  'con la dulce melodía',
  'de tu amor,',
  'permitiéndome ser',
  'el poeta que escribe',
  'nuestra historia',
  'como tu devoto amante.',
];

// Validador REAL de la carta escrita en la Misión 6
export function validateLetter(rawText) {
  const text = String(rawText || '').trim();
  const clean = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  const reject = (detail) => ({
    ok: false,
    reason: detail,
    banner: 'Hannah rechazó la carta por estar mal escrita o sin afecto real. Buscá otra hoja limpia y reescribila.',
    hannahReply: [
      h('…', 'duda'),
      h('¿En serio me escribiste esto? Parece que escribiste cualquier cosa… No me gustó. Vas a tener que volver a escribirla.', 'enojada'),
      mp(`(${detail} Tengo que agarrar una hoja en blanco nueva y volver al escritorio a escribirle algo sincero).`),
    ],
  });

  if (text.length < 45) {
    return reject('Quedó vacía o demasiado corta.');
  }

  const badPatterns = [
    /\b(asdf|qwer|zxcv|hjkl|bla\s*bla|cualquier\s*cosa|relleno|test|prueba|aburrido|tonta|fea|idiota|estupid|no\s*se\s*que\s*poner|lorem\s*ipsum)\b/i,
    /(.)\1{4,}/,
  ];
  for (const rx of badPatterns) {
    if (rx.test(clean)) {
      return reject('Contiene teclas al azar ("asdf"), repeticiones o frases de relleno.');
    }
  }

  const words = clean.match(/[a-zñ]{2,}/g) || [];
  if (words.length < 10) {
    return reject('Tiene muy pocas palabras reales.');
  }

  const lettersOnly = words.join('');
  const vowels = (lettersOnly.match(/[aeiou]/g) || []).length;
  const vowelRatio = vowels / Math.max(1, lettersOnly.length);
  const smashWords = words.filter((w) => /[bcdfghjklmnñpqrstvwxyz]{5,}/.test(w) || (w.length >= 5 && !/[aeiou]/.test(w)));
  if (smashWords.length >= 1 || vowelRatio < 0.28 || vowelRatio > 0.72) {
    return reject('Hay combinaciones de letras sin sentido tecleadas al azar.');
  }

  const uniqueWords = new Set(words);
  if (uniqueWords.size < 7 || uniqueWords.size / words.length < 0.45) {
    return reject('Repite las mismas palabras sin decir nada real.');
  }

  const warmKeywords = [
    'hannah', 'vos', 'cielo', 'atardecer', 'naranja', 'facu', 'tp', 'apunte', 'picnic',
    'mate', 'calor', 'plaza', 'costanera', 'risa', 'sonrisa', 'mirada',
    'quiero', 'gustas', 'encanta', 'especial', 'linda', 'hermosa', 'feliz',
    'juntos', 'momento', 'recuerdo', 'corazon', 'cariño', 'carino', 'importante',
    'conocerte', 'gracias', 'acompañ', 'acompan', 'historia', 'abrazo', 'sincero',
  ];
  const warmHits = warmKeywords.filter((kw) => clean.includes(kw)).length;
  if (warmHits < 2) {
    return reject('No menciona a Hannah, ni lo que sentís, ni ningún momento vivido juntos.');
  }

  return {
    ok: true,
    hannahReply: [
      n('Hannah abre el sobre con lacre de corazón y lee cada párrafo en silencio.'),
      h('…', 'sorpresa'),
      h('Mati… qué linda carta. Se siente tan sincera y tan nuestra.', 'feliz'),
      h('La voy a guardar para siempre. Gracias por escribirla con el corazón.', 'complice'),
    ],
  };
}

export const LETTER_PROMPTS = [
  'Querida Hannah: desde aquella foto del atardecer bajo los arcos y las tardes en la facu, cada momento con vos se volvió mi favorito.',
  'Todavía me río acordándome de nuestro picnic en la costanera tomando mate con 40 grados de calor. Con vos cualquier plan es perfecto.',
  'Quería dejarte escrito en papel que me encantás, que tu sonrisa me ilumina el día y que quiero seguir compartiendo todo con vos.',
];

export const DIALOGUES = {
  // ---------------- MISIÓN 1: EL ATARDECER ----------------
  m1: {
    intro: [
      n('El cielo sobre los arcos y la antena empieza a teñirse de fuego y crepúsculo.'),
      m('¡Mirá ese atardecer! Tengo que sacarle una foto urgente para mandársela a Hannah.', 'sorpresa'),
      m('¡Pero dejé mi celular apoyado sobre el banco de madera de la plaza (a la derecha)! Primero tengo que ir a recogerlo esquivando a la gente apurada.', 'nervioso'),
    ],
    needPhoneFirst: [
      mp('¡Todavía no tengo el celular! Está brillando arriba del banco de madera a la derecha. Sin recogerlo no puedo sacar la foto.'),
    ],
    gotPhone: [
      m('¡Celular recuperado del banco! Ahora sí: me ubico en el mirador central frente a los arcos y saco la foto.', 'feliz'),
    ],
    distractionHit: '¡Cuidado! Te cruzaste con un peatón apurado y perdiste unos segundos de luz.',
    afterPhoto: [
      m('¡Salió tremenda la Polaroid! Se la mando ya mismo a Hannah.', 'risa'),
      n('Bzzz. Hannah respondió al instante: 🔥 "¡Es el mirador del canal! Qué fotaza increíble, Mati."'),
      m('¡Le encantó! Ya tengo la excusa perfecta para hablarle mañana en la facu.', 'feliz'),
    ],
  },

  // ---------------- MISIÓN 2: AYUDA EN LA FACU ----------------
  m2: {
    intro: [
      n('Campus de la Facultad. Hannah está repasando junto al banco derecho, pero tus materiales del TP quedaron sueltos por la vereda.'),
      m('Antes de acercarme a Hannah tengo que recoger el 100% de mis apuntes del TP: la hoja del TP, el cuaderno y la lapicera.', 'calma'),
    ],
    missingItems: [
      h('¡Hola, Matías! Traé primero tu hoja del TP, el cuaderno de apuntes y la lapicera que dejaste por el patio así repasamos.', 'feliz'),
    ],
    step1Prompt: 'Paso 1 — Romper el hielo aludiendo al atardecer:',
    step1: [
      {
        t: '"¡Hola, Hannah! Todavía no supero que hayas reconocido el mirador al segundo por mi foto del atardecer."',
        ok: true,
        r: [
          h('¡Es que ese cielo naranja con la antena es inconfundible! La sacaste justo antes de que cayera la noche.', 'feliz'),
        ],
      },
      {
        t: '"Che, ¿vos sos nueva acá o te perdiste de aula?"',
        ok: false,
        banner: 'Cursan juntos hace meses: hacerte el distraído cayó pésimo.',
        r: [h('…Cursamos juntos toda la semana, Matías.', 'enojada')],
      },
    ],
    step2Prompt: 'Paso 2 — Pedir ayuda concreta con los apuntes del TP:',
    step2: [
      {
        t: '"Traje mi hoja del TP y los apuntes, pero me trabé en el cuadro final. ¿Me tirás una punta para destrabarlo?"',
        ok: true,
        r: [
          h('¡Claro! Mirá, si unís estos dos conceptos te cierra redondo…', 'feliz'),
          n('Mientras anota en tu hoja, Hannah te confiesa entre risas que su ritual sagrado es tomar mate caliente hasta cuando hacen 40 grados en verano.'),
          m('¿Mate caliente con 40 grados? Ese dato vale oro.', 'guino'),
        ],
      },
      {
        t: '"Tomá, hacémelo vos entero que yo no tengo ganas de leer."',
        ok: false,
        banner: 'Intentar encajarle tu tarea encima rompió 1 corazón de paciencia.',
        r: [h('Disculpame, pero te ayudo a entenderlo, no te hago la tarea.', 'enojada')],
      },
    ],
    step3Prompt: 'Paso 3 — Pedirle el número para seguir por chat:',
    step3: [
      {
        t: '"Me re salvaste, Hannah. ¿Me pasás tu número así seguimos charlando por chat y te cuento cómo nos fue?"',
        ok: true,
        r: [
          h('Dale, agendame. Te espero por chat entonces.', 'complice'),
        ],
      },
      {
        t: '"Pasame tu número rápido que me tengo que ir."',
        ok: false,
        banner: 'Pedirlo con apuro y cero tacto le sacó todas las ganas.',
        r: [h('Con ese apuro mejor seguí de largo.', 'enojada')],
      },
    ],
  },

  // ---------------- MISIÓN 3: INVITACIÓN A CITA ----------------
  m3: {
    intro: [
      n('Tarde en el parque de la Plaza Costanera. Antes de abrir el chat para invitar a Hannah, hay que preparar bien la salida.'),
      m('Voy a juntar el cartel del pronóstico de 40°C, mi agenda de planes y el mapa de la Plaza Costanera antes de sentarme en el banco a escribirle.', 'calma'),
    ],
    needPrep: [
      mp('Primero tengo que recoger los 3 ítems de preparación en el parque (el pronóstico 40°C, la agenda y el mapa).'),
    ],
    chatStart: '¡Mati! Aprobamos el TP con nota altísima 🎉',
    step1: [
      {
        t: '¡Vamos todavía! Sin tu mano en el campus no llegaba ni a la esquina 🙌',
        ok: true,
        reply: 'Jaja hicimos re buen equipo 😊',
      },
      {
        t: 'Era obvio, hice casi todo yo.',
        ok: false,
        banner: 'Mandarte la parte solo después de que ella te ayudó rompió 1 corazón.',
        reply: '…¿Perdón? Qué poca memoria.',
      },
    ],
    step2: [
      {
        t: 'Anuncian 40°C para el sábado, pero vi una sombra hermosa en la Plaza Costanera. ¿Te pinta un picnic a la tarde?',
        ok: true,
        reply: '¡Un picnic en la Plaza Costanera! Me encanta el plan 🧺☀️',
      },
      {
        t: 'Vení ya a la esquina cinco minutos que después estoy ocupado.',
        ok: false,
        banner: 'Invitarla a las corridas como si fuera un trámite no va.',
        reply: 'Paso, cuando tengas ganas de armar un plan de verdad hablamos.',
      },
    ],
    step3: [
      {
        t: '¿Sábado 17:30? Yo llevo la manta y el equipo completo de mate, haga el calor que haga 🧉',
        ok: true,
        reply: '¡Dijiste la palabra mágica! Con mate voy aunque hagan 40 grados 😍 Nos vemos el sábado',
      },
      {
        t: 'Traé todo vos porque yo voy con las manos vacías.',
        ok: false,
        banner: 'Invitarla vos y pedirle que cargue todo ella cayó pésimo.',
        reply: 'Ah, mirá qué caballero… así no.',
      },
    ],
  },

  // ---------------- MISIÓN 4: LA CITA — PICNIC CON 40°C (SOLO MATE) ----------------
  m4: {
    intro: [
      n('Sábado en la Plaza Costanera. Hacen unos tremendos 40°C de calor y encima llegaste tarde. Hannah te espera seria y molesta bajo los árboles.'),
      m('Llegué tarde con 40°C… Primero me disculpo bien con Hannah, después recojo la manta de picnic y el mate, extiendo la manta y cebamos.', 'nervioso'),
    ],
    latePrompt: 'Hannah se abanica molesta bajo los 40°C: "Veinte minutos esperándote con este calor, Matías…" ¿Qué respondés?',
    lateChoices: [
      {
        t: '"Tenés toda la razón de estar molesta, Hannah. Perdón de verdad por hacerte esperar con estos 40 grados; ya mismo armo todo en la sombra."',
        ok: true,
        r: [
          h('…Bueno, valoro que te disculpes de frente sin excusas raras. Dale, juntá la manta y el mate así nos sentamos.', 'neutral'),
        ],
      },
      {
        t: '"Tampoco es para tanto che, hacete aire con una hoja que recién llego."',
        ok: false,
        banner: 'Minimizar su espera bajo 40°C de calor rompió 1 corazón de paciencia.',
        r: [h('¿Que no es para tanto? Qué falta de registro, Matías.', 'enojada')],
      },
    ],
    needPicnicItems: [
      h('Recogé la manta de picnic y el equipo de mate, y extendé la manta acá en el pasto antes de sentarnos.', 'duda'),
    ],
    ritualPrompt: 'La manta ya está extendida y el sol marca 40°C clavados. Tenés el termo, el mate y la bombilla en la mano:',
    ritualChoices: [
      {
        t: '"Aunque hagan 40°C de calor, el mate con vos no se negocia: te cebo el primero bien espumoso."',
        ok: true,
        r: [
          h('¡JAJAJA sí! ¡Te acordaste de mi ritual del mate a 40 grados!', 'risa'),
          h('Todo el parque tomando agua helada y nosotros felices dándole al mate caliente.', 'risa'),
          m('Con vos me tomo mil termos aunque derrita el asfalto.', 'guino'),
        ],
      },
      {
        t: '"Con 40°C ni loco saco el mate, guardemos el termo y no tomemos nada."',
        ok: false,
        banner: 'En el picnic a 40°C el mate es sagrado para Hannah: negarte rompió 1 corazón.',
        r: [h('¡¿Cómo que guardás el mate?! Si me prometiste unos mates aunque hicieran 40 grados…', 'enojada')],
      },
    ],
  },

  // ---------------- MISIÓN 5: DISTINTOS COQUETEOS ----------------
  m5: {
    intro: [
      n('Paseo al atardecer en la Plaza Costanera. Hay tres detalles especiales por el parque para sorprender a Hannah.'),
      m('Voy a recoger el 100% de los detalles del paseo (la rosa azul, el dije y el frasco de destellos) antes de jugar al ida y vuelta con Hannah.', 'feliz'),
    ],
    missingGestures: [
      h('Terminá de recoger los tres detalles brillantes que viste por el parque y vení conmigo.', 'complice'),
    ],
    flirt1Prompt: 'Le entregás la rosa azul y el dije. Hannah te mira con picardía: "¿Me querés comprar con brillitos?"',
    flirt1: [
      {
        t: '"Los brillitos son una excusa; en realidad quería ganar cinco minutos más mirando cómo te sonrojás."',
        ok: true,
        r: [h('¡Callate que me hacés poner colorada en serio! Jaja.', 'risa')],
      },
      {
        t: '"Sí, estaban en liquidación así que aproveché."',
        ok: false,
        banner: 'Arruinaste un gesto tierno con una respuesta tacaña y sin gracia.',
        r: [h('Qué encanto, eh… Mejor no hubieras dicho nada.', 'enojada')],
      },
    ],
    flirt2Prompt: 'Se quedan riendo frente a la fuente iluminada:',
    flirt2: [
      {
        t: '"Cada vez que salimos me cuesta más despedirme al final de la tarde."',
        ok: true,
        r: [h('A mí me pasa exactamente lo mismo, Mati.', 'feliz')],
      },
      {
        t: '"Bueno, apuremos que tengo sueño."',
        ok: false,
        banner: 'Cortar el coqueteo con un bostezo rompió 1 corazón.',
        r: [h('Uy, perdón por aburrirte entonces…', 'enojada')],
      },
    ],
  },

  // ---------------- MISIÓN 6: LA CARTA ----------------
  m6: {
    intro: [
      n('De vuelta en El Atardecer, donde armaron un rincón con escritorio frente al canal. Hannah tiene una petición especial (!).'),
    ],
    request: [
      h('Mati… quiero pedirte una carta escrita a mano por vos. Con palabras reales de lo que vivimos.', 'complice'),
      m('Prometido. Recojo la hoja de papel en blanco, la lapicera y el sobre con lacre, y me siento en el escritorio a redactarla.', 'feliz'),
    ],
    needSupplies: [
      mp('Todavía me falta recoger el 100% de los materiales: la hoja en blanco, la lapicera y el sobre con lacre.'),
    ],
    needNewSheet: [
      mp('Recogé la nueva hoja en blanco que apareció junto al banco y volvé al escritorio para reescribirla bien.'),
    ],
  },

  // ---------------- MISIÓN 7: DIOSES GRIEGOS ----------------
  m7: {
    intro: [
      n('Parque de la Plaza Costanera al caer la noche. ¡Empieza el juego de roles de Dioses Griegos!'),
      h('Escondí las 4 prendas de tu traje y las 4 del mío entre este Parque, El Atardecer, la Facultad y la Calle del Barrio.', 'risa'),
      h('Cuando tengas TODAS las prendas (4/4 tuyas y 4/4 mías), usá "Vestirse" y "Dar ropa a Hannah" para que pasemos al Olimpo.', 'complice'),
    ],
    stillMissing: (mCount, hCount) => [
      h(`Todavía faltan prendas por recoger: Ropa de Matías (${mCount}/4) y Ropa de Hannah (${hCount}/4).`, 'duda'),
      h('Mirá los nodos con destello (✦) en el mapa: todas están en lugares que ya desbloqueamos.', 'complice'),
    ],
    readyToDress: [
      h('¡Tenés las 8 prendas! Usá los botones "Vestirse" y "Dar ropa a Hannah" para transformarnos.', 'risa'),
    ],
    matiasDressedReaction: [
      n('Con un destello olímpico, Matías viste su túnica, capa azul marino, laurel dorado y sandalias.'),
      m('¡Que tiemble Zeus, que llegó Matías al Olimpo!', 'guino'),
    ],
    hannahDressedReaction: [
      n('Hannah recibe sus 4 prendas y en un giro de luz dorada luce su vestido griego, diadema, cinta flotante y sandalias.'),
      h('¡Me encanta cómo nos queda! Mirá qué dupla divina.', 'feliz'),
    ],
    roleplayStart: [
      h('¡Escuchame, oh Dios de la Capa Azul! ¿Qué juramento hacés hoy ante la Diosa del Crepúsculo?', 'griego'),
    ],
    rp1Prompt: 'Rol Olímpico I — Respondé a la altura del teatro griego:',
    rp1: [
      {
        t: '"¡Juro por los astros del Olimpo custodiar tu risa y cebarte los mejores mates del universo, haga frío o 40 grados!"',
        ok: true,
        r: [h('¡Jajaja, digno de una epopeya homérica! Juramento aceptado.', 'risa')],
      },
      {
        t: '"Qué pavada este disfraz, saquémonos esto ya."',
        ok: false,
        banner: 'Tirar abajo el juego de rol apenas vestidos rompió 1 corazón.',
        r: [h('¿Para decirme eso juntamos las ocho prendas? Qué bajón…', 'enojada')],
      },
    ],
    rp2Prompt: 'Rol Olímpico II — Hannah extiende la mano con solemnidad teatral: "¿Y cuál será nuestra ley suprema en este Olimpo?"',
    rp2: [
      {
        t: '"Que nunca dejemos de jugar, de reírnos juntos ni de mirarnos como esta noche."',
        ok: true,
        r: [h('Aprobada para toda la eternidad, mi dios favorito.', 'feliz')],
      },
      {
        t: '"Mi ley es que yo mando y vos obedecés."',
        ok: false,
        banner: 'Respuesta mandona: la Diosa del Olimpo te fulminó con la mirada.',
        r: [h('En tus sueños, mortal. Probá de nuevo.', 'enojada')],
      },
    ],
  },

  // ---------------- MISIÓN 8: DARSE LA MANO (calle_noche) ----------------
  m8: {
    intro: [
      n('Caminan por la Calle de Noche bajo las farolas encendidas. Las risas del juego de rol dejaron lugar a una calma especial.'),
      m('Recojamos el destello de serenidad del paseo y busquemos el instante exacto para tomar su mano sin apurarla.', 'calma'),
    ],
    rushedChoice: 'Te apuraste de golpe y Hannah retiró la mano sorprendida. Esperá el pulso suave.',
    afterHand: [
      h('Qué lindo se siente caminar así de la mano con vos.', 'feliz'),
      m('Encajan perfecto.', 'calma'),
    ],
  },

  // ---------------- MISIÓN 9: EL PRIMER "TE QUIERO" (calle_noche) ----------------
  m9: {
    intro: [
      n('Siguen recorriendo la Calle de Noche con las manos entrelazadas. Hay una rosa blanca nocturna brillando junto a la baranda.'),
      m('Recojo esa rosa blanca para ella y abro el corazón de verdad, sin esconderme en bromas.', 'calma'),
    ],
    prompt: 'Bajo el farol cálido, Hannah acaricia tu mano y te mira fijo: "Mati… ¿qué sentís cuando estamos así?"',
    choices: [
      {
        t: '"Siento que no quiero estar en ningún otro lugar del mundo. Te quiero, Hannah."',
        ok: true,
        r: [
          h('…', 'sorpresa'),
          h('Yo también te quiero muchísimo, Mati.', 'feliz'),
        ],
      },
      {
        t: '"Siento que me duelen las patas de caminar jaja."',
        ok: false,
        banner: 'Arruinar el primer "te quiero" con un chiste evasivo rompió 1 corazón.',
        r: [h('…Estaba hablándote en serio, Matías.', 'enojada')],
      },
    ],
  },

  // ---------------- MISIÓN 10: EL PRIMER BESO (calle_noche) ----------------
  m10: {
    intro: [
      n('Bajo las guirnaldas de lucecitas de la Calle de Noche, el aire parece detenerse.'),
      m('Activemos los dos destellos cálidos de las farolas y acerquémonos respirando en calma.', 'nervioso'),
    ],
    beforeKissPrompt: 'Las guirnaldas doradas iluminan los ojos de Hannah a pocos centímetros tuyos:',
    beforeKissChoices: [
      {
        t: 'Acompañar su respiración despacio y acercarte con toda la ternura.',
        ok: true,
        r: [h('Mi corazón va a mil…', 'complice')],
      },
      {
        t: 'Apurarte de golpe sin mirar si está lista.',
        ok: false,
        banner: 'Apurarte a los empujones rompió la magia y 1 corazón de paciencia.',
        r: [h('¡Pará, Mati, más despacio!', 'enojada')],
      },
    ],
    afterKiss: [
      h('Fue el primer beso más lindo que pude imaginar.', 'feliz'),
      m('Y el primero de millones.', 'feliz'),
    ],
  },

  // ---------------- MISIÓN 11: EL PRIMER "TE AMO" (calle_noche) ----------------
  m11: {
    intro: [
      n('Una noche inolvidable en el paseo iluminado después de tanto camino recorrido juntos.'),
      m('Encendamos en orden (1 → 2 → 3) nuestras tres memorias luminosas en la vereda nocturna antes de decirle lo que siento.', 'calma'),
    ],
    wrongOrder: 'Encendelas siguiendo el orden de nuestra historia: 1 → 2 → 3.',
    prompt: 'Con las tres luces encendidas bajo el cielo estrellado, Hannah toma tus dos manos:',
    choices: [
      {
        t: '"Hannah, sos mi persona favorita en la vida. Te amo con todo mi corazón."',
        ok: true,
        r: [
          h('…', 'sorpresa'),
          h('Te amo, Mati. Desde aquel primer cielo naranja.', 'feliz'),
        ],
      },
      {
        t: '"La verdad que zafás bastante como compañía, che."',
        ok: false,
        banner: 'Frase fría e hiriente en el cierre del Acto I: se rompió 1 corazón.',
        r: [h('¿"Zafás"? Qué feo escuchar eso ahora…', 'enojada')],
      },
    ],
  },

  // ---------------- MISIÓN 12: LOS 7 SOBRES NEGROS Y EL ANILLO ----------------
  m12: {
    intro: [
      n('Llegó el gran clímax: la propuesta de noviazgo. Repartiste 7 sobres negros por el mapa con los versos de tu poema.'),
      m('Tengo que recoger los 7 sobres negros en los nodos con destello (✦), ordenar la frase en el Visor de Puzzle, encontrar el anillo oculto acá en el Mirador y entregárselo a Hannah.', 'nervioso'),
    ],
    cluesList: [
      'Sobre negro 1: Acá en El Atardecer, junto al aparato izquierdo.',
      'Sobre negro 2: En la Facultad, cerca del banco izquierdo.',
      'Sobre negro 3: En la Calle del Barrio, junto al árbol central.',
      'Sobre negro 4: En la Plaza Costanera, cerca de la fuente.',
      'Sobre negro 5: En la Plaza Costanera, junto al banco derecho.',
      'Sobre negro 6: En la Calle de Noche, bajo el farol izquierdo.',
      'Sobre negro 7: En la Calle de Noche, bajo el farol derecho.',
    ],
    incompleteProposal: [
      h('Sé que estás preparando algo enorme… terminá de juntar los 7 sobres negros, armar el poema y buscar lo que escondiste.', 'complice'),
    ],
    foundRing: [
      n('Bajo el arco central destella el anillo dorado con diamante y flores.'),
      m('¡Tengo el poema completo y el anillo! Ahora sí, voy con Hannah.', 'feliz'),
    ],
    proposalPrompt: 'Hannah lee emocionada la frase completa de los 7 sobres negros y ve brillar el anillo en tu mano:',
    proposalChoices: [
      {
        t: '"Hannah, ¿querés ser mi novia y que sigamos escribiendo esta historia juntos?"',
        ok: true,
        r: [h('¡SÍ! ¡Mil veces sí, amor!', 'risa')],
      },
      {
        t: '"Bueno, agarrá el anillo rápido antes de que me arrepienta jaja."',
        ok: false,
        banner: 'Hacer ese chiste en plena propuesta de noviazgo rompió 1 corazón.',
        r: [h('¡Mati! No me arruines el momento más lindo, ¡decímelo bien!', 'enojada')],
      },
    ],
  },

  // ---------------- ACTO II ----------------
  a1: {
    intro: [
      n('Acto II — Hannah está enojada en la vereda del barrio por un descuido tuyo.'),
      m('Si intento abrazarla de prepo se va a enojar más. Primero hablo con calma, preparo el mate en casa y traigo chipitas del kiosco.', 'nervioso'),
    ],
    hugTooSoon: [
      h('Todavía no. Primero demostrame que me escuchás de verdad.', 'enojada'),
    ],
    step1Prompt: 'Hannah cruza los brazos: "Sentí que hoy estuve pintada todo el día, Mati."',
    step1: [
      {
        t: '"Perdón de corazón, tenés razón. Dejame preparar el mate y traer unas chipitas calentitas para hablar tranquilos."',
        ok: true,
        r: [h('…Bueno. Traé el mate y las chipitas y charlamos.', 'neutral')],
      },
      {
        t: '"¡Qué exagerada sos! Ya fue, dame un abrazo y olvidate."',
        ok: false,
        banner: 'Invalidar su enojo y forzar el abrazo rompió 1 corazón.',
        r: [h('Con esa actitud ni te acerques.', 'enojada')],
      },
    ],
    closing: [
      h('Gracias por el mate, las chipitas y sobre todo por escucharme sin apurarme. Ahora sí, abrazame fuerte.', 'feliz'),
    ],
  },

  a2: {
    intro: [
      n('Tarde gris de lluvia en la Plaza Costanera. Hannah está triste sentada en el banco.'),
      m('Primero la escucho, después voy al Kiosco El Faro a buscar su chocolate con leche y almendras (sin caer en los amargos trampa) y me quedo acompañándola.', 'calma'),
    ],
    listenPrompt: 'Hannah mira el piso mojado: "Hoy me salió todo mal y tengo una angustia encima…"',
    listenChoices: [
      {
        t: '"No tenés que forzar una sonrisa conmigo. Voy al kiosco por tu chocolate con leche y almendras y vengo a hacerte compañía en silencio."',
        ok: true,
        r: [h('Gracias, amor… Sí, el de leche con almendras. Acordate que el 70% amargo y los de licor no me gustan.', 'triste')],
      },
      {
        t: '"Cortala con la tristeza che, tampoco se murió nadie."',
        ok: false,
        banner: 'Minimizar su angustia rompió 1 corazón de paciencia.',
        r: [h('Qué poco empático cuando estoy mal…', 'triste')],
      },
    ],
    wrongChocoBanner: '¡Opción trampa! A Hannah no le gusta ni el 70% cacao amargo ni los bombones con licor: elegí el Chocolate con leche y almendras.',
    closing: [
      h('Tu compañía en silencio y el chocolate me cambiaron la tarde. Te amo.', 'feliz'),
    ],
  },

  a3: {
    intro: [
      n('¡Llegó el camión de Fletes Don Ramón para la mudanza al nuevo hogar!'),
      h('Confirmá con Don Ramón, juntemos los 4 muebles (cama, mesa, lámpara y cuadro del atardecer) y carguemos el camión.', 'risa'),
    ],
    truckPrompt: 'Don Ramón te saluda junto al camión: "¿Todo listo para arrancar con la mudanza, maestro?"',
    truckChoices: [
      {
        t: '"¡Listísimo, Don Ramón! Juntamos los cuatro muebles y los acomodamos prolijos en la caja."',
        ok: true,
        r: [['ramon', '¡De una! Traigan todo que abro las puertas traseras.']],
      },
      {
        t: '"Meta todo apilado así nomás aunque se raye la mesa."',
        ok: false,
        banner: 'Querer cargar los muebles del hogar sin cuidado rompió 1 corazón.',
        r: [h('¡Ni se te ocurra rayar nuestros muebles nuevos!', 'enojada')],
      },
    ],
    closing: [
      h('Mirá qué cálido quedó nuestro departamento con todos los muebles y el cuadro del atardecer.', 'feliz'),
    ],
  },

  a4: {
    intro: [
      n(`En el nuevo Hogar solo falta alguien muy especial: adoptar a ${SUKI} en el Refugio Patitas.`),
      h(`Primero pasá por el Kiosco a buscar el kit de ${SUKI}, colocá su camita, comedero y agua acá en la alfombra, y después vamos al Refugio.`, 'feliz'),
    ],
    atShelterPrompt: `En el Refugio Patitas, ${SUKI} te observa desde el almohadón moviendo la colita blanca y negra:`,
    atShelterChoices: [
      {
        t: `Agacharte con calma y ofrecerle tu mano despacio para que ${SUKI} te huela y tome confianza.`,
        ok: true,
        r: [
          n(`${SUKI} huele tu mano, ronronea fuerte y se frota contra vos.`),
          h(`¡Mirá cómo te eligió al instante! Vamos a casa con ${SUKI}.`, 'risa'),
        ],
      },
      {
        t: 'Agarrarla brusco del aire sin darle tiempo.',
        ok: false,
        banner: `Asustar a ${SUKI} en el refugio rompió 1 corazón de paciencia.`,
        r: [h(`¡Despacio, Mati! Con los gatitos hay que tener dulzura.`, 'enojada')],
      },
    ],
    closing: [
      h(`Mirá a ${SUKI} estrenando su camita violeta… Nuestro hogar ya está completo.`, 'feliz'),
    ],
  },

  ep: {
    intro: [
      n(`Noche serena en el Hogar. El cuadro del atardecer ilumina la pared, el mate humea sobre la mesa y ${SUKI} duerme tranquila en su camita.`),
      h('Desde aquel celular olvidado en el banco del mirador hasta nuestra casa y Suki… qué linda historia estamos escribiendo.', 'feliz'),
      m('La más linda de todas, Hannah. Te amo.', 'feliz'),
    ],
  },
};
