import { joinSentences, percent, type HelpTexts, type KeyLabels, type RuleFacts } from '../help';

const capture = ({ settings }: RuleFacts) =>
  `Capturar va por puntos: un edificio tiene ${settings.capturePoints} (la Base ${settings.hqCapturePoints}) y cada turno la unidad le resta su vida ÷ 10. Si se mueve o la destruyen, se pierde lo avanzado. Al llegar a 0 pasa a ser tuyo.`;

const counterattack = ({ on }: RuleFacts) =>
  on('counterattack')
    ? 'Al atacar, si el defensor sobrevive y te alcanza, responde con la vida que le queda. Las unidades a distancia ni contraatacan ni reciben contraataque.'
    : 'No hay contraataque: atacar primero sale gratis.';

const veterancy = ({ settings, on }: RuleFacts) =>
  on('veterancy')
    ? `Veteranía: una unidad que destruye enemigos gana estrellas (1, 3 y 6 bajas). Cada estrella da +${percent(settings.vetBonus)} % de acierto y de defensa: a una veterana dañada le compensa curarse antes que comprar otra. Al unir dos unidades se queda la más veterana.`
    : '';

const steadyDamage = ({ settings }: RuleFacts) =>
  settings.damageModel === 'steady'
    ? `Daño firme: un ataque hace casi lo que dice la previsión (cuanta más vida tiene tu unidad, más daño), con un poco de suerte a favor, hasta un ${percent(settings.damageLuck)} % más. El bosque, la montaña y los edificios protegen según la vida que le queda al defensor: a una unidad casi destruida apenas la salvan.`
    : '';

const attackBonuses = ({ settings, on }: RuleFacts) =>
  joinSentences(
    on('critical')
      ? `Críticos: atacas con un ${percent(settings.criticalBonus)} % más de daño en pinza (al lado del enemigo, con una unidad tuya justo al otro lado)${on('elevation') ? ' o desde dos niveles más arriba' : ''}. La previsión lo avisa.`
      : '',
    on('bounty') ? `Botín: al destruir una unidad cobras el ${percent(settings.bounty)} % de su precio.` : '',
    on('flank')
      ? `Flanqueo: contra una unidad que ya ha recibido un ataque ese día aciertas un ${percent(settings.flankBonus)} % más. Ataca en grupo.`
      : '',
    on('noHealUnderFire')
      ? 'Bajo fuego: una unidad que ha recibido un ataque ese día no se cura esa noche (lleva una señal roja abajo a la izquierda).'
      : '',
  );

const armyLimits = ({ settings, on }: RuleFacts) =>
  joinSentences(
    settings.commandPoints !== null
      ? `Puntos de mando: tu ejército no puede pasar de ${settings.commandPoints}${settings.commandPerBuilding > 0 ? ` más ${settings.commandPerBuilding} por cada edificio tuyo: al conquistar puedes tener más ejército, y al perder terreno no repones hasta el tope de antes` : ''}. La infantería ocupa 1 y los vehículos y aviones grandes hasta 5 (lo pone al comprar).`
      : '',
    on('rout')
      ? 'Sin ejército: si te quedas sin unidades y no puedes comprar ninguna (ni con lo que cobrarás al acabar el día), pierdes.'
      : '',
    on('upkeep')
      ? `Mantenimiento: cada ronda pagas el ${percent(settings.upkeep)} % del precio de tus unidades. Si no te llega, no pagas más.`
      : '',
  );

const ambush = ({ on }: RuleFacts) =>
  on('ambush') && !on('noFog')
    ? 'Puedes atravesar tus unidades. Con niebla, el bosque solo se ve desde al lado: si tu camino choca con un enemigo escondido, la unidad se para antes (¡emboscada!) y pierde el turno.'
    : '';

// [CAMBIO] Los edificios propios ven a su alrededor (radios en src/core/content/buildings.json).
const buildingVision = ({ on }: RuleFacts) =>
  on('noFog')
    ? ''
    : 'Tus edificios también vigilan a su alrededor: la Base y la fortaleza 3 casillas, las fábricas y los aeropuertos 2, las ciudades y los pozos 1.';

const weather = ({ on }: RuleFacts) =>
  on('weather')
    ? 'Clima: cada pocos días cambia el tiempo (arriba, junto al día; al pasar por encima ves sus efectos y el pronóstico). La lluvia frena a los vehículos, la nieve a todo lo que va por tierra y las tormentas a los aviones; el mal tiempo quita visión y puntería a los dos bandos.'
    : '';

/** En el orden en que salen en la ayuda. */
const ruleLines = (facts: RuleFacts): string[] => [
  capture(facts),
  counterattack(facts),
  steadyDamage(facts),
  veterancy(facts),
  attackBonuses(facts),
  armyLimits(facts),
  ambush(facts),
  buildingVision(facts),
  weather(facts),
];

export const help: HelpTexts = {
  title: 'Cómo se juega',
  goalTitle: 'Objetivo',
  goalIntro: 'Gana quien conquista la Base enemiga.',
  ruleLines,
  goalBasics: (keys: KeyLabels) => [
    'Cada edificio tuyo da dinero al final de cada ronda. Con él compras unidades en fábricas, ciudades y aeropuertos libres.',
    'Sobre un edificio propio, tus unidades se reparan al empezar la ronda. El camión de suministros repara a los vehículos y aviones de al lado.',
    `Órdenes: con una unidad (o un grupo) elegida, «Orden: atacar, capturar o defender allí» en su rueda (clic derecho), o clic derecho directamente en la casilla (con el teclado, ${keys.orderAttack}, ${keys.orderCapture} o ${keys.orderDefend}) y luego la casilla. Para ir a un sitio en varios turnos, toca una casilla libre fuera de su alcance: avanza ya y cada turno sigue sola (moverla tú lo cancela). La unidad lleva la letra de su orden (A, C, D; I si va a un sitio en varios turnos) y una bandera azul marca la casilla a la que va, con el dibujo de la unidad o, si va con su escuadra, la tecla de la escuadra. Al señalar una unidad con orden ves lo que hará al terminar el turno: una flecha clara con el camino, un marco rojo sobre la unidad a la que va a atacar o uno dorado sobre el edificio que va a capturar («Ver órdenes» o ${keys.intents}: las de todas). Al terminar cada turno, las que tienen orden y no has usado la cumplen solas; al cumplirla se quedan quietas esperando otra. «Cancelar orden» (o ${keys.orderCancel}) la quita. Para elegir varias: un recuadro arrastrando con el botón izquierdo, Mayúsculas + clic o doble clic en una (todas las de su tipo); con el dedo, «Elegir varias» en la rueda (mantener pulsado). Con varias, un clic en una casilla las lleva allí y en un enemigo le atacan; su barra da órdenes y «Formar escuadra» (Alfa, Bravo...). Ctrl + número hace con lo elegido el grupo de esa tecla y el número solo lo vuelve a elegir (dos veces, la cámara va hasta él). Para elegir una escuadra entera: su tecla (1-9) o «Elegir su escuadra» en la rueda de una de sus unidades. Una escuadra con la misma orden va en formación: las rápidas esperan a las lentas (salvo para atacar algo a tiro) y, cerca del destino o del enemigo, cada una lucha por su cuenta. Una orden a toda la escuadra es de la escuadra; a solo algunas de sus unidades, esas van por su cuenta y, al cumplirla, vuelven solas a la orden de la escuadra. Si empiezas a capturar a mano con una unidad que tenía orden, sigue capturando hasta acabar.`,
  ],
  colorsTitle: 'Colores del mapa',
  // Los colores y los controles de la vista 3D: solo lo que hace hoy (lo que tenia el 2D y aun falta, en docs/IDEAS.md).
  colors: (_keys: KeyLabels) => [
    ['#2e7dff', 'Adonde puede ir la unidad elegida (losas azules con borde claro)'],
    ['#ff4d45', 'Hasta donde ataca (marco rojo; una diana en los enemigos a tiro)'],
    [
      '#d8262a',
      'Ver amenaza: a donde llegan los enemigos (velo rojo con borde); al señalar una unidad tuya, una flecha roja desde cada enemigo que podría atacarla',
    ],
    [
      '#ffd447',
      'La casilla señalada (cuatro esquinas amarillas); al parar el ratón, su ficha dice su defensa, lo que cuesta entrar y lo que da',
    ],
  ],
  controlsTitle: 'Controles',
  unitsTitle: 'Unidades',
  topicNotes: {
    goal: 'Cómo se gana y las reglas de la partida',
    colors: 'Lo que marca cada color en el tablero',
    controls: 'Teclado, ratón y dedos',
    units: 'Precio, datos y quién es cada una',
  },
  head: ['Acción', 'Teclado', 'Ratón / táctil'],
  controls: (keys: KeyLabels) => [
    ['Elegir una unidad', '—', 'Clic en ella'],
    [
      'Elegir varias',
      '—',
      'Recuadro arrastrando con el botón izquierdo; Mayúsculas + clic suma o quita una; doble clic: todas las de ese tipo que se ven. Con varias, un clic las lleva allí o ataca a un enemigo',
    ],
    [
      'Moverla',
      '—',
      'Clic en una casilla azul (al pasar por encima, la flecha del camino y su fantasma donde llega; el camino sigue al ratón)',
    ],
    [
      'Atacar, capturar, unir, subir',
      '—',
      'Con la unidad elegida, clic en el objetivo: un enemigo en rojo, un edificio (va y captura), un transporte (sube) o una unidad igual (se une)',
    ],
    [
      'Previsión de un ataque',
      'Alt: la tarjeta con todo',
      'Al pasar por encima del enemigo: una chapa con el daño sobre él (dorada si lo más probable es destruirlo, con calavera y % si puede caer) y otra con el contraataque a los pies de tu unidad; su barra de vida enseña a rayas lo que perdería',
    ],
    [
      'Comprar',
      '—',
      'Clic en una fábrica, ciudad o aeropuerto tuyo libre: a la derecha sale lo que fabrica, con su precio, y un clic (o Enter) compra. Lo que no puedes pagar sale apagado con lo que falta; abajo, la señalada dice cómo se mueve, su alcance, contra qué es fuerte y débil y con cuánto te quedas',
    ],
    [
      'Capturar si ya está encima, reparar, desembarcar',
      'Enter (la señalada)',
      'Las fichas junto a la unidad elegida: solo salen si hay algo así que hacer',
    ],
    ['Esperar', '—', 'Sola: al moverla, si ya no puede hacer nada más; si puede, al dejarla (clic fuera, clic en ella u otra unidad)'],
    ['Órdenes, escuadras, esperar ahí, disolver', '—', 'La rueda: clic derecho (o mantener pulsado) en la unidad o en el grupo'],
    [
      'Orden en una casilla',
      keys.orderHere,
      'Clic derecho en la casilla con algo elegido: atacar al enemigo, capturar el edificio o defender ahí',
    ],
    ['Soltar la unidad', keys.cancel, 'Clic en ella otra vez'],
    ['Deshacer el último movimiento', `Ctrl+Z (o ${keys.cancel} con ella elegida)`, '«Deshacer» en la rueda'],
    ['Siguiente unidad sin mover', keys.nextUnit, '«N sin mover», bajo «Acabar turno»'],
    ['Datos de una casilla', 'Alt (todos)', 'Abajo a la izquierda, al señalarla con el ratón (con el dedo, al tocarla)'],
    ['Ver a dónde llegan los enemigos', keys.threat, '«Ver amenaza enemiga» en la pausa (arriba a la derecha)'],
    ['Mover la cámara', 'Flechas / WASD', 'Arrastrar con el botón central, el ratón en el borde o arrastrar con el dedo'],
    ['Girar la cámara', '—', 'Arrastrar con el botón derecho'],
    ['Zoom', `${keys.zoomIn} / ${keys.zoomOut}`, 'Rueda'],
    [
      'Minimapa',
      `${keys.minimap} (abrir o cerrar)`,
      'Clic o arrastrar en él: la cámara va allí. El recuadro blanco es lo que se ve. Con el ratón encima crece; con el dedo, el primer toque lo agranda y el siguiente lleva la cámara',
    ],
    [
      'Acabar turno',
      keys.endTurn,
      'Botón de abajo a la derecha. Con unidades sin mover, la primera vez saltan para que las veas y pide otra pulsación («¿Terminar?»)',
    ],
    [
      'Dos personas en esta pantalla',
      'Enter (en el aviso)',
      'Rival «Otra persona» en Escaramuza: al acabar tu turno la partida se tapa hasta que la otra pulsa «Empezar mi turno». Cada una ve solo lo suyo y encuentra la cámara donde la dejó',
    ],
  ],

  close: 'Cerrar',
};
