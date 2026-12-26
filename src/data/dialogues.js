// ============================================================================
// Todos los diálogos, decisiones (buenas y malas con Corazón Roto),
// mensajes de penalización, juego de roles de Dioses Griegos, fragmentos
// exactos de los 7 sobres negros y validador REAL de la carta (Misión 6).
// - En el picnic con 40°C toman mate juntos en la Plaza Costanera.
// - El nombre de ella se escribe SIEMPRE exactamente "Hannah".
// ============================================================================

import { CONFIG } from './config.js?v=9';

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

  // ---------------- MISIÓN 5: DISTINTOS COQUETEOS + HANNAH APENADA ----------------
  m5: {
    intro: [
      n('Plaza Costanera al caer la tarde. Quedó un silencio tibio después del picnic… y pasa algo inesperado.'),
      n('Hannah toma coraje, se acerca un poquito más y amaga con darte un beso.'),
      m('¡…!', 'sorpresa'),
      n('De puro nervios te congelás como estatua y te corrés medio paso hacia atrás sin querer.'),
      h('…Ah. Perdón. Qué papelón, mejor hagamos de cuenta que no pasó nada.', 'duda'),
      n('Hannah se pone colorada hasta las orejas y se aleja hacia la fuente mirando para otro lado, muy apenada.'),
      mp('¡Nooo, qué torpe soy! No la rechacé por falta de ganas, me ganó el ataque de nervios. Ahora tengo que juntar los 3 detalles y hacerla reír para sacarle la vergüenza.'),
    ],
    missingGestures: [
      h('…Si querés hablarme, mejor primero fijate esas cosas brillantes que viste por el parque.', 'duda'),
    ],
    badLaughBanner: 'Eso la hizo sentir peor… No se trata de reírse de ella, sino con ella. Tendrás que buscar otra forma de sacarle una sonrisa.',
    embarrassmentIntro: 'Hannah sigue apenada mirando el piso junto a la fuente. ¿Cómo rompés el hielo?',
    embarrassmentChoices: [
      {
        t: '"Che, antes de que digas nada: me quedé tildado como computadora de 2005 porque me encantás, no porque no quisiera."',
        ok: true,
        r: [
          h('…¿En serio te tildaste de nervios? Jaja, qué tarado.', 'sorpresa'),
          n('Se le escapa una primera risita nerviosa y baja un poco la tensión.'),
        ],
      },
      {
        t: '"¡Jajaja qué papelón hiciste recién queriendo besarme!"',
        ok: false,
        banner: 'Eso la hizo sentir peor… No se trata de reírse de ella, sino con ella. Tendrás que buscar otra forma de sacarle una sonrisa.',
        r: [h('Qué malo sos… dejame sola un segundo.', 'enojada')],
      },
      {
        t: '"Bueno, ya fue, ni me acuerdo de qué pasó."',
        ok: false,
        banner: 'Fingir frialdad aumentó su vergüenza y rompió 1 corazón de paciencia.',
        r: [h('…Qué incómodo todo, mejor no hablamos.', 'triste')],
      },
    ],
    jokeSpotLabel: 'Imitar tu pose tildada + chiste del mate a 40°C',
    jokeSpotLines: [
      n('Repetés exagerado tu cara de pánico, el pasito torpe hacia atrás y agregás: "¡Sobreviví a un termo de mate a 40°C y me vengo a tildar acá!".'),
      h('¡JAJAJAJA no podés ser tan bobo! Igual te pasaste de tierno.', 'risa'),
    ],
    flirt1Prompt: 'Le entregás la rosa azul y el dije. Hannah te mira ya con picardía: "¿Me querés comprar con brillitos?"',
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
    flirt2Prompt: 'Hannah ya se ríe con ganas junto a la fuente iluminada:',
    flirt2: [
      {
        t: '"Prometo que la próxima vez no me tildo… y me encanta que hayas sido tan valiente."',
        ok: true,
        r: [h('Ayy, sos un sol. Ya se me fue toda la vergüenza.', 'feliz')],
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
      h('Escondí las 4 prendas de tu traje y las 4 del mío entre este Parque, El Atardecer y la Facultad.', 'risa'),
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

  // ---------------- MISIÓN 9: EL PRIMER "TE QUIERO" (calle_noche + destreza) ----------------
  m9: {
    intro: [
      n('Siguen recorriendo la Calle de Noche con las manos entrelazadas. Hannah se adelanta unos pasos sonriendo bajo las farolas.'),
      m('Voy a cruzar la vereda saltando los charcos y maceteros mientras junto las 3 notas de coraje y la rosa blanca para abrirle mi corazón.', 'calma'),
    ],
    dexterityHit: '¡Tropezaste en la vereda nocturna! Saltá con Espacio / W / ↑ (o SALTAR) para llegar con Hannah.',
    dexterityCheers: [
      '¡Vamos, respirá y animate a decírselo!',
      '¡Una nota más de coraje en el bolsillo!',
      '¡Ya casi llegás hasta donde espera Hannah!',
    ],
    dexterityDone: [
      m('¡Tengo las notas de coraje y la rosa blanca! Ahora sí, hablemos de corazón a corazón.', 'feliz'),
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

  // ---------------- MISIÓN 10: EL PRIMER BESO (DEPTO — primer-beso.jpeg) ----------------
  // Bloque editable de la historia de la mentira y la coartada en Misión 10:
  // Modificá `personLiedTo`, `callerLabel`, `theLie`, `alibiDetail` y las opciones
  // en `MISSION10_CUSTOM` (justo abajo) sin tocar el código de la misión.
  m10: {
    intro: [
      n('Departamento de Hannah al atardecer. Afuera cae el cielo naranja tras la ventana, pero adentro hay un secreto importante.'),
      h('Mati… te tengo que confesar algo rápido: le dije una mentira chiquita a mi mamá para poder vernos tranquilos.', 'nervioso'),
      h('Le juré que iba a estar repasando unos apuntes en grupo y que no íbamos a estar solos. ¡Cubrime si llama o pasa algo!', 'complice'),
      m('Tranquila, Hannah. Primero cubramos los 5 puntos del cuarto (cortinas, mesa, puerta, lámpara/celular y la nota de coartada).', 'feliz'),
    ],
    beforeKissPrompt: 'Con todo el cuarto cubierto y la coartada salvada, el silencio del departamento se vuelve cálido y cercano:',
    beforeKissChoices: [
      {
        t: 'Acompañar su respiración despacio y acercarte con toda la ternura.',
        ok: true,
        r: [h('Mi corazón va a mil… qué cómplices que somos.', 'complice')],
      },
      {
        t: 'Apurarte de golpe sin mirar si está lista.',
        ok: false,
        banner: '¡Casi se pierde la magia! Apurarte a los empujones rompió 1 corazón de paciencia.',
        r: [h('¡Pará, Mati, más despacio!', 'enojada')],
      },
    ],
    afterKiss: [
      h('Fue el primer beso más lindo que pude imaginar… y encima sobrevivimos a la coartada.', 'feliz'),
      m('Valió cada segundo cubriendo la escena con vos.', 'feliz'),
    ],
  },

  // ---------------- MISIÓN 11: EL PRIMER "TE AMO" (calle_noche + destreza) ----------------
  m11: {
    intro: [
      n('Una noche inolvidable bajo las guirnaldas del paseo nocturno después de tanto camino recorrido juntos.'),
      m('Hannah me espera más adelante bajo las luces. Voy a sortear los obstáculos del paseo y reunir las 4 chispas de emoción antes de confesarle todo lo que siento.', 'calma'),
    ],
    dexterityHit: '¡Cuidado con el obstáculo del paseo! Calculá el ritmo del salto para no perder el envión.',
    dexterityCheers: [
      '¡Esa chispa brilla como nuestro primer atardecer!',
      '¡Qué lindo ritmo llevás bajo las guirnaldas!',
      '¡Falta poquito para llegar con Hannah!',
    ],
    dexterityDone: [
      n('Llegás junto a Hannah con las 4 chispas de emoción encendidas en el pecho.'),
    ],
    wrongOrder: 'Encendelas siguiendo el orden de nuestra historia: 1 → 2 → 3.',
    prompt: 'Bajo el cielo estrellado y las guirnaldas cálidas, Hannah toma tus dos manos:',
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
      'Sobre negro 3: En la Facultad, bien en el centro del campus.',
      'Sobre negro 4: En la Plaza Costanera, cerca de la fuente.',
      'Sobre negro 5: En la Plaza Costanera, por el camino hacia el banco derecho.',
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
      n('Acto II — Tarde de llovizna tras la ventana. Hannah está enojada junto al sillón por un descuido tuyo.'),
      m('Si intento abrazarla de prepo se va a enojar más. Primero la escucho con calma, preparo el mate en la pava de la cocina (izquierda) y traigo chipitas del kiosco.', 'nervioso'),
    ],
    hugTooSoon: [
      h('Todavía no. Primero demostrame que me escuchás de verdad.', 'enojada'),
    ],
    kettleReady: [
      n('Calentás el agua en la pava sobre la hornalla y armás un mate impecable.'),
      m('Listo el mate calentito.', 'calma'),
    ],
    step1Prompt: 'Hannah cruza los brazos junto al sillón: "Sentí que hoy estuve pintada todo el día, Mati."',
    step1: [
      {
        t: '"Perdón de corazón, tenés razón. Dejame preparar el mate acá en la cocina y traer unas chipitas calentitas para hablar tranquilos en el sillón."',
        ok: true,
        r: [h('…Bueno. Prepará el mate, traé las chipitas a la mesa ratona y charlamos.', 'neutral')],
      },
      {
        t: '"¡Qué exagerada sos! Ya fue, dame un abrazo y olvidate."',
        ok: false,
        banner: 'Invalidar su enojo y forzar el abrazo rompió 1 corazón.',
        r: [h('Con esa actitud ni te acerques.', 'enojada')],
      },
    ],
    closing: [
      h('Gracias por el mate, las chipitas y sobre todo por escucharme sin apurarme. Ahora sí, vení acá y abrazame fuerte.', 'feliz'),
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
      n('¡Día de la mudanza de Matías! Las cajas y muebles quedaron a lo largo de la vereda del edificio y Hannah vino especialmente a darte una mano.'),
      h('¡Vamos, Mati, que hoy sacamos tu mudanza adelante! Yo te acompaño y te voy avisando por la vereda mientras Don Ramón viene en camino con el camión.', 'risa'),
      m('¡Gracias por bancarme hoy, Hannah! Voy saltando las pilas de cajas y juntando todas mis cosas antes de que estacione Ramón.', 'feliz'),
    ],
    cheers: [
      'Hannah: "¡Bien ahí, Mati! ¡Uno menos para cargar!"',
      'Hannah: "¡Qué reflejos! ¡Cuidado con el carrito más adelante!"',
      'Hannah: "¡Esooo! Yo te tengo las cajas livianas en la entrada."',
      'Hannah: "¡Ya casi tenés todas tus cosas juntas!"',
    ],
    stumbleBanner: '¡Te llevaste puesta una pila de cajas en la vereda! Hannah te ayuda a levantarte: saltá un poquito antes.',
    stumbleToasts: [
      'Hannah: "¡Uy, cuidado con esa caja, amor! Saltá a tiempo que yo te guío."',
      'Hannah: "¡Arriba, Mati! No se rompió nada, probá saltar un pasito antes."',
      'Hannah: "¡Ojo el carrito! Respirá que venís re bien."',
    ],
    allGathered: [
      h('¡Juntaste el 100% de tus cosas, Mati! Y mirá quién viene doblando la esquina…', 'risa'),
    ],
    ramonArrives: [
      n('Don Ramón estaciona el camión de Fletes frente a la puerta del edificio de ladrillo.'),
      ['ramon', '¡Buenas, pareja! Llegó el flete justo a tiempo. Veo que la señorita te ayudó a dejar toda tu mudanza impecable en la vereda, Matías.'],
      h('¡Hicimos alto equipo! Mati saltó media cuadra de cajas y ya tiene el cuadro, la mesa, la lámpara, la cama y todas sus cajas listas.', 'feliz'),
      m('Sin la ayuda de Hannah todavía estaría buscando el colchón en la esquina, Don Ramón.', 'risa'),
    ],
    loadPrompt: 'Don Ramón abre la caja trasera del camión para subir las cosas de Matías:',
    loadChoices: [
      'Subir todo directo al camión con Ramón y Hannah',
      'Acomodar yo mismo los muebles en la caja del camión (minijuego opcional)',
    ],
    closing: [
      ['ramon', '¡Todo arriba y bien calzado, maestro! Arrancamos con tu mudanza nomás.'],
      h('Me encantó ayudarte con tu mudanza hoy, Mati. Te va a quedar hermoso tu lugar.', 'feliz'),
      m('Gracias por estar en cada paso conmigo, Hannah.', 'feliz'),
    ],
  },

  a4: {
    intro: [
      n('Entran juntos al Refugio "Patitas". Hay cinco gatitos hermosos esperando mimos y familia antes de Navidad.'),
      ['sofi', `¡Bienvenidos a Patitas! Acérquense a los gatitos: con la tecla F pueden acariciarlos para ganar su confianza, y con E adoptarlos. Hoy se pueden llevar a ${SUKI} y elegir un compañero más para armar su familia antes de Navidad.`],
      h(`¡Mirá lo que son, Mati! Acariciemos a ${SUKI} con F y elijamos también a un hermanito más para llevar a casa.`, 'risa'),
    ],
    npcGuideInitial: [
      ['sofi', `¡Bienvenidos a Patitas! Acérquense a los gatitos: con la tecla F pueden acariciarlos para ganar su confianza, y con E adoptarlos. Hoy se pueden llevar a ${SUKI} y elegir un compañero más para armar su familia antes de Navidad.`],
    ],
    npcMissingSuki: (secondName) => [
      ['sofi', `¡Qué lindo que ya adoptaron a ${secondName}! Ahora acérquense a ${SUKI} (el esmoquin blanco y negro): acarícienla con F y adóptenla con E.`],
    ],
    npcMissingSecond: [
      ['sofi', `¡${SUKI} ya está lista para irse con ustedes! Ahora elijan un compañero más entre el gatito naranja, siamés, calicó o gris (tecla F para acariciar y E para adoptar).`],
    ],
    npcAllAdopted: (secondName) => [
      ['sofi', `¡Felicitaciones! ${SUKI} y ${secondName} ya tienen la mejor familia. Ahora vayan a su Hogar y pasen por el Kiosco El Faro para buscar la cama y la comida de ${SUKI} así le arman su rincón.`],
      h(`¡Gracias, Sofi! Vamos a Hogar para prepararle la cama y la comida a ${SUKI} antes de festejar Navidad.`, 'feliz'),
    ],
    petFirstHint: (catName) => [
      ['sofi', `Antes de adoptar a ${catName}, acerquensé y acarícienlo una vez con la tecla F (o el botón Acariciar) para ganar su confianza.`],
    ],
    petReactions: {
      suki: `¡${SUKI} ronronea feliz, entrecierra los ojitos y apoya la cabecita en tu mano!`,
      naranja: '¡El gatito naranja amasa el piso con las patitas y ronronea re fuerte!',
      siames: '¡El gatito siamés te mira con sus ojitos azules y se frota contra tu rodilla!',
      calico: '¡La gatita calicó da una vueltita contenta pidiendo más mimos!',
      gris: '¡El gatito gris bosteza feliz y se queda pegadito a tu mano!',
    },
    adoptedSukiLines: [
      n(`${SUKI} salta contenta y ya es oficialmente parte de la familia.`),
      h(`¡Bienvenida a la familia, ${SUKI} hermosa!`, 'risa'),
    ],
    adoptedSecondLines: (catName) => [
      n(`¡${catName} también se suma a la familia para hacerle compañía a ${SUKI}!`),
      h(`¡Mirá qué felices están ${SUKI} y ${catName} juntos!`, 'feliz'),
    ],
  },

  casa: {
    intro: (secondName) => [
      n(`Ya están en Hogar junto a ${SUKI}${secondName ? ` y ${secondName}` : ''}, que olfatean cada rincón con curiosidad.`),
      h(`¡Mirá qué lindos quedan acá en casa, Mati! Falta armarle el rincón a ${SUKI}: andá al Kiosco El Faro a buscar su cama y su comida, y acomodémoslas junto a la pared izquierda.`, 'feliz'),
      m(`¡Yendo! Paso por el Kiosco El Faro a traer la cama y la comida de ${SUKI} y las ubico acá en su rincón.`, 'feliz'),
    ],
    boughtBedNeedFood: [
      ['kiosco', `¡Acá tenés la cama acolchada para ${SUKI}! Aprovechá y llevate también su comida acá mismo en el mostrador.`],
    ],
    boughtFoodNeedBed: [
      ['kiosco', `¡Acá tenés la comida rica para ${SUKI}! Aprovechá y llevate también su cama acolchada acá mismo en el mostrador.`],
    ],
    boughtBothAtKiosco: [
      ['kiosco', `¡Qué alegría que adoptaron a ${SUKI}! Ya llevás su cama acolchada y su comida listas para armarle el rincón en Hogar.`],
    ],
    alreadyBoughtItem: (itemName) => [
      ['kiosco', `Ya tenés ${itemName} lista para llevar a Hogar.`],
    ],
    needItemFromKiosco: (missingText) => [
      mp(`Todavía me falta ir al Kiosco "El Faro" a buscar ${missingText} para ${SUKI}. Puedo salir por la puerta o desde el Mapa.`),
    ],
    placedBed: [
      n(`Acomodás la cama violeta acolchada en el rincón de ${SUKI}.`),
      h(`¡Qué suavecita quedó! Ya casi tiene su rincón listo.`, 'risa'),
    ],
    placedFood: [
      n(`Servís el platito de comida rica y agua fresca en el rincón de ${SUKI}.`),
      h(`¡Mirá cómo vino corriendo apenas escuchó las croquetas!`, 'risa'),
    ],
    closing: (secondName) => [
      n(`${SUKI}${secondName ? ` y ${secondName}` : ''} estrenan felices el rincón nuevo en Hogar.`),
      h('Ahora sí nuestro hogar está completo de verdad, Mati. ¡Ya podemos pasar a vivir nuestra primera Navidad juntos!', 'feliz'),
      m('¡Vamos al Nivel de Navidad!', 'feliz'),
    ],
  },

  navidad: {
    intro: [
      n('¡Nochebuena en el departamento decorado con guirnaldas, luces cálidas y el arbolito encendido!'),
      h(`¡Llegó Navidad, Mati! Corramos un minuto juntando al menos 18 regalos, galletas y adornos navideños antes de agarrar la Estrella de Navidad junto a ${SUKI} y nuestro nuevo michi.`, 'risa'),
      m('¡Vamos por esa Estrella de Navidad y nuestra postal!', 'feliz'),
    ],
    cheers: [
      'Hannah: "¡Qué lindo regalo para el arbolito!"',
      'Hannah: "¡Esooo, Mati! ¡Seguí así que ya huele a chocolate caliente!"',
      'Hannah: "¡Mirá cómo festejan los gatitos desde la alfombra!"',
      'Hannah: "¡Ya casi sale la Estrella de Navidad!"',
    ],
    stumbleBanner: '¡Tropezaste con un adorno navideño! Saltá con Espacio / W / ↑ para mantener el ritmo festivo.',
    starSpawnToast: '⭐ ¡Apareció la Estrella de Navidad brillante! ¡Agarrala para cerrar la Nochebuena!',
    closing: [
      n('¡Agarraste la Estrella de Navidad! Cae una nieve suave tras la ventana mientras los dos gatitos ronronean junto al árbol.'),
      h('¡Fue la Nochebuena más linda de mi vida, Mati! Mirá qué hermosa quedó nuestra Postal Navideña… y ahora sí se desbloqueó nuestro Epílogo.', 'feliz'),
    ],
  },

  ep: {
    intro: [
      n(`Epílogo — El cierre de nuestra historia. Las luces navideñas iluminan cálidas el departamento mientras ${SUKI} y su hermanito descansan felices en la alfombra.`),
      h('Desde aquel celular olvidado en el banco del mirador, el picnic a 40 grados, las cartas, el Olimpo, los siete sobres negros y nuestro hogar con los dos michis… gracias por cada paso juntos, Mati.', 'feliz'),
      m('Gracias a vos por hacer mágico cada día, Hannah. Dejemos guardado nuestro mensajito final de dedicatoria para sellar esta historia.', 'feliz'),
    ],
  },
};

// Texto EXACTO y literal de la carta del Epílogo (no modificar)
export const EPILOGUE_LETTER_TEXT = `Querido amorcito:

Te dejo este juego que, si bien lo intenta, no logra reflejar ni un quinto de nuestra historia en estos casi tres años juntos. Fueron años maravillosos, llenos de amor, experiencias nuevas y mucho crecimiento.

Estoy muy feliz y orgullosa de todo lo que estamos construyendo. Pasamos por muchas cosas, tanto buenas como malas, y superamos un montón de obstáculos a lo largo de este camino. Y todavía nos queda muchísimo más por compartir.

Quizás sea un poco apresurado decirlo, pero esta foto con Suki refleja un pequeño destello de esa mini familia que, de a poquito, vamos a ir construyendo.

Te amo. Espero que hayas tenido una hermosa Navidad y que, dentro de poquitos años, podamos pasarla juntitos. ❤️`;

// ============================================================================
// PERSONALIZACIÓN RÁPIDA DE MISIÓN 10 ("El primer beso" — Depto interior)
// Editá acá a quién le mintió Hannah, cuál fue la mentira, la coartada y los
// textos de los 5 puntos interactivos del departamento (primer-beso.jpeg).
// ============================================================================
export const MISSION10_CUSTOM = {
  personLiedTo: 'su mamá',
  callerLabel: 'Mamá de Hannah',
  theLie: 'que estaba repasando apuntes en grupo y no iba a estar sola con Matías',
  alibiDetail: 'Excusa oficial: "Están repasando el trabajo final en la mesa con dos tazas de café y los apuntes abiertos".',
  alertText: '¡Ojo en la ventana! Pasó alguien por la vereda — cerrá o revisá el cuarto rápido.',
  wrongBanner: '¡Casi nos descubren! Así no era… Tendrás que cubrirla mejor para llegar a tu objetivo.',
  suspectMaxBanner: '¡La sospecha llegó al máximo! Casi descubren la mentira de Hannah.',
  needAllSpots: [
    h('Todavía falta cubrir puntos del departamento antes de relajarnos. Revisá la checklist de la escena.', 'nervioso'),
  ],
  needAlibi: [
    h('Primero respondamos el mensaje de chequeo y cubramos la versión que di.', 'duda'),
  ],
  roomSpots: {
    cortinas: {
      label: 'Cerrar las cortinas de la ventana central',
      short: 'Cortinas',
      lines: [
        n('Corrés las cortinas crema de la ventana central para que desde la vereda no se vea el interior.'),
        m('Listo, ahora no nos ve nadie desde afuera.', 'calma'),
      ],
    },
    mesa: {
      label: 'Acomodar la mesa y las dos tazas de café ☕',
      short: 'Tazas de café ☕',
      lines: [
        n('Acomodás las dos tazas de café humeantes sobre la mesa y dejás una hoja de estudio abierta para sostener la coartada.'),
        h('¡Sos un genio! Con las tazas de café y los apuntes así nadie sospecha nada.', 'risa'),
      ],
    },
    puerta: {
      label: 'Revisar mirilla y pasar pestillo en la puerta',
      short: 'Puerta',
      lines: [
        n('Espiás por la mirilla, escuchás el pasillo en silencio y pasás el pestillo con suavidad.'),
        m('Pasillo despejado y puerta asegurada.', 'calma'),
      ],
    },
    luz_celu: {
      label: 'Silenciar celular y bajar la lámpara',
      short: 'Luz y celular',
      lines: [
        n('Ponés los celulares en silencio total y regulás la lámpara de pie para dejar una luz cálida y discreta.'),
        h('Qué paz… ahora el cuarto se siente mucho más nuestro.', 'complice'),
      ],
    },
    nota_coartada: {
      label: 'Agarrar la nota con la coartada de Hannah',
      short: 'Nota cómplice',
      lines: [
        n('Entre los libros encontrás una notita doblada con la letra de Hannah.'),
        mp('Anotado: "Si preguntan, estamos preparando el trabajo final con dos tazas de café sobre la mesa".'),
      ],
    },
  },
  alibiCall: {
    incomingMsg: '¡Llamada/mensaje de Mamá de Hannah!: "Hija, pasé cerca y vi la luz prendida. ¿Estás sola o en grupo con los apuntes?"',
    prompt: '¡Entró un mensaje de chequeo! ¿Cómo cubrís la mentira de Hannah sin contradecirla?',
    choices: [
      {
        t: '"Tranquila, estamos acá repasando el trabajo final sobre la mesa con dos tazas de café y las cortinas corridas por el sol."',
        ok: true,
        r: [
          n('Respuesta recibida: "Ah, buenísimo hija. Avísame cuando terminen, besos."'),
          h('¡Ufff, zafamos impecable! Gracias por cubrirme así, Mati.', 'risa'),
        ],
      },
      {
        t: '"Eh… no sé, estamos solos en el departamento pero no pasa nada."',
        ok: false,
        banner: '¡Casi nos descubren! Contradecir la mentira de Hannah rompió 1 corazón de paciencia.',
        r: [h('¡Mati! ¿Cómo le vas a decir eso? ¡Me re vendiste!', 'enojada')],
      },
      {
        t: '"¿Qué te importa quién está acá adentro?"',
        ok: false,
        banner: 'Contestar mal disparó la sospecha al cielo y rompió 1 corazón.',
        r: [h('¡Con esa respuesta van a venir derecho a tocar el timbre!', 'enojada')],
      },
    ],
  },
};
