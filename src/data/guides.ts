import { SIDE_PLANK } from '../lib/addSessionExercise'
import { BENCH_KNEE_ELBOW, DECLINE_CRUNCH, ONE_ARM_PREACHER, SEATED_CALF, LINEAR_LEG_PRESS, ROMAN_CHAIR_LEGS, REVERSE_CRUNCH, VERTICAL_SCISSORS, SEATED_PEDAL } from '../lib/manualExercise'
import { BAR_FOREARM } from '../lib/barForearm'
import { apexForearm } from '../lib/apexForearm'
import { GOBLET_SQUAT_NAME } from '../lib/exerciseNames'

export interface Guide {
  setup: string
  steps: string[]
  errors: string[]
  /** Descripción histórica de la técnica; no genera accesos externos. */
  query?: string
}

import additionalGuides from './supplementalGuides.json'

export const GUIDES: Record<string, Guide> = {
  ...additionalGuides,
  "Giro ruso con kettlebell": {
    setup: "Siéntate con rodillas flexionadas, pies apoyados y la kettlebell cerca del pecho. Inclínate un poco hacia atrás sin redondear la espalda.",
    steps: ["Gira el pecho a un lado con control, vuelve al centro y alterna. Mantén los pies apoyados y el peso cerca del cuerpo.", "Registra el peso total de la kettlebell y las repeticiones que hiciste."],
    errors: ["Balancear la pesa con los brazos", "Forzar el giro o seguir si aparece dolor"],
  },
  ...Object.fromEntries(BAR_FOREARM.map(({name,...guide}) => [name, guide])),
  ...Object.fromEntries(apexForearm.map(ex => [ex.name, ex.guide])),
  [SIDE_PLANK]: {
    setup: "De lado, antebrazo en el suelo y codo debajo del hombro. Junta los pies o escalónalos para ganar estabilidad.",
    steps: ["Eleva la cadera hasta alinear hombro, cadera y tobillo. Respira con normalidad.", "Mantén el mismo tiempo en el otro lado. Registra segundos por lado; los dos lados cuentan como una serie."],
    errors: ["Dejar caer o rotar la cadera", "Cargar el hombro fuera de la línea del codo o continuar si molesta"],
  },
  "Rueda abdominal": {
    "setup": "Arrodíllate sobre una colchoneta y toma la rueda con ambas manos debajo de los hombros. Mantén pelvis y costillas controladas antes de iniciar.",
    "steps": [
      "Rueda hacia delante lentamente, manteniendo abdomen y glúteos activos y dejando que brazos y cadera acompañen.",
      "Detente antes de que la zona lumbar se arquee. Un recorrido corto bien controlado es suficiente.",
      "Recupera la rueda con suavidad hasta la posición inicial sin tirar de los hombros ni sentarte antes de tiempo."
    ],
    "errors": [
      "Dejarte caer o arquear la zona lumbar para ganar recorrido",
      "Forzar el alcance si molesta el hombro",
      "Volver mediante un tirón brusco o sentarte sobre talones antes de recuperar"
    ]
  },
  [ROMAN_CHAIR_LEGS]: {
    "setup": "Sube a los apoyos de la estación, coloca ambos antebrazos en los soportes, codos aproximadamente debajo de los hombros, espalda contra el respaldo y manos sujetando las asas. Deja los hombros relajados y ambas piernas largas sin bloquear rígidamente las rodillas.",
    "steps": [
      "Parte con el cuerpo estable y las piernas quietas. Eleva ambas piernas estiradas de forma lenta, sin impulsarlas desde un balanceo.",
      "Exhala durante la subida y detente en la altura que puedas controlar con la espalda apoyada; no es obligatorio llegar a la horizontal.",
      "Baja lentamente manteniendo la tensión y el control de la pelvis. Si necesitas doblar mucho las rodillas, utiliza la variante correspondiente en lugar de confundirlas."
    ],
    "errors": [
      "Separar la espalda del respaldo, dejarte caer o arquear la zona lumbar",
      "Cargar los hombros tirando de los brazos o balancearte",
      "Forzar una altura dolorosa o cambiar a elevación de rodillas sin indicar la variante"
    ]
  },
  "Elevaciones de piernas colgado": {
    "setup": "Usa una barra fija y un apoyo firme para alcanzarla. Sujeta aproximadamente al ancho de los hombros y deja las piernas quietas. Mantén los hombros controlados sin dejarte caer sobre ellos.",
    "steps": [
      "Eleva las piernas con control sin usar el balanceo del cuerpo; exhala al subir.",
      "Detente a una altura que puedas controlar sin molestar hombros o espalda. Acorta la palanca flexionando un poco las rodillas si es necesario.",
      "Baja despacio antes de repetir. No confundas este soporte colgado de manos con el ejercicio en silla romana con antebrazos y espalda apoyados."
    ],
    "errors": [
      "Tomar impulso con las piernas o soltar la bajada",
      "Forzar la posición del hombro",
      "Aumentar el recorrido arqueando la zona lumbar"
    ]
  },
  "Press inclinado con mancuernas agarre neutro": {
    setup: "Inclina el banco moderadamente y apoya cabeza, espalda y glúteos. Sujeta las mancuernas con las palmas enfrentadas, a ambos lados del pecho.",
    steps: ["Empuja sin cambiar el agarre y sin que las mancuernas choquen.", "Baja con control al rango que te sea cómodo."],
    errors: ["Girar las palmas hacia los pies", "Arquear la zona lumbar o levantar la cabeza"],
  },
  "Encogimiento de hombros polea baja": {
    setup: "De pie frente a la polea baja, sujeta la barra con las palmas hacia atrás y deja largos los brazos.",
    steps: ["Eleva los hombros sin doblar los codos.", "Baja con control sin hacer círculos de hombros."],
    errors: ["Convertirlo en un remo al mentón", "Mover la cabeza para acortar la distancia"],
  },
  "Curl femoral unilateral sentado": {
    setup: "Alinea la rodilla de trabajo con el eje, con el rodillo por detrás de la parte baja de la pierna. Mantén la otra pierna libre.",
    steps: ["Flexiona solo la rodilla de trabajo llevando el talón hacia abajo y atrás.", "Regresa sin levantar la cadera ni dejar caer el peso."],
    errors: ["Empujar con la otra pierna", "Levantar la cadera del asiento"],
  },
  "Extensión de muñeca polea baja": {
    setup: "Siéntate cerca de la polea baja. Apoya el antebrazo en el muslo y sujeta el asa con la palma hacia el suelo.",
    steps: ["Eleva los nudillos sin mover el antebrazo ni el codo.", "Vuelve despacio sin perder la tensión del cable.", "Termina las repeticiones de ese lado, cambia de mano y usa el mismo peso si lo controlas igual."],
    errors: ["Mover codo u hombro", "Girar la palma hacia arriba"],
  },
  "Crunch en polea con cuerda": {
    "setup": "Usa una polea alta con cuerda. Arrodíllate mirando hacia la polea, sujeta un extremo a cada lado de la cara y coloca las caderas cerca de la vertical de las rodillas.",
    "steps": [
      "Exhala y enrolla el tronco acercando las costillas a la pelvis sin tirar de la cuerda con los brazos.",
      "Detente en una flexión cómoda y haz una pausa breve, manteniendo estable la cadera.",
      "Regresa despacio al punto inicial sin enderezar el tronco más de lo que controles."
    ],
    "errors": [
      "Tirar con los brazos para mover la carga",
      "Doblarse únicamente desde la cadera",
      "Balancearte o forzar la flexión"
    ]
  },
  "Press cerrado con mancuernas": {
    setup: "Túmbate en un banco plano con pies firmes. Sostén las dos mancuernas juntas a la altura del pecho y con las palmas enfrentadas.",
    steps: ["Empuja ambas hacia arriba con los codos cerca del torso.", "Baja con control sin separar las mancuernas bruscamente."],
    errors: ["Abrir los codos o separar los pesos como en un press convencional", "Despegar los glúteos del banco"],
  },
  "Flexión de muñeca polea baja": {
    setup: "Siéntate cerca de la polea baja, apoya el antebrazo en el muslo y sujeta el asa con la palma hacia arriba.",
    steps: ["Acerca la palma hacia el antebrazo moviendo solo la muñeca.", "Regresa despacio manteniendo el antebrazo apoyado.", "Usa una carga que te permita repetir sin mover el codo y sigue las repeticiones del plan, sin forzar el fallo."],
    errors: ["Mover codo u hombro", "Girar el antebrazo"],
  },
  "Elevación posterior mancuernas": {
    setup: "De pie, flexiona un poco las rodillas e inclina el torso desde la cadera. Sujeta dos mancuernas con los brazos hacia el suelo.",
    steps: ["En estos pájaros, abre ambos brazos hacia fuera con los codos suaves, sin ponerte de pie.", "Baja con control sin cambiar la inclinación del torso."],
    errors: ["Usar impulso de la cadera", "Doblar demasiado los codos"],
  },
  "Subida a escalón bajo con apoyo": {
    setup: "Usa un escalón estable y bajo. Apoya toda la planta del pie de arriba y sujétate a una baranda fija.",
    steps: ["Sube empujando con el pie que ya está en el escalón.", "Baja con control y conserva el apoyo de la mano."],
    errors: ["Impulsarse con el pie de abajo", "Apoyar solo la punta en el escalón"],
  },
  "Curl concentrado con mancuerna": {
    setup: "Siéntate con los pies firmes y apoya la parte baja del brazo de trabajo contra la cara interna del muslo.",
    steps: ["Con la palma hacia arriba, flexiona el codo sin separarlo del muslo.", "Baja lentamente antes de cambiar de brazo."],
    errors: ["Apoyar la muñeca en lugar del brazo", "Balancear el tronco"],
  },
  "Curl martillo en polea con cuerda": {
    setup: "Ponte frente a la polea baja. Sujeta un extremo de la cuerda en cada mano con las palmas enfrentadas.",
    steps: ["Flexiona los codos sin adelantar los brazos ni mover el tronco.", "Baja con control sin soltar la tensión."],
    errors: ["Usar impulso de cadera", "Girar las muñecas para terminar"],
  },
  "Sentadilla abierta con mancuerna": {
    setup: "Abre los pies más que el ancho de los hombros y orienta las puntas un poco hacia fuera. Sujeta una mancuerna al pecho.",
    steps: ["Baja flexionando las rodillas en la misma dirección que las puntas.", "Vuelve a subir sin despegar los talones."],
    errors: ["Dejar que las rodillas caigan hacia dentro", "Dejar que el peso se aleje del torso"],
  },
  "Remo a una mano con mancuerna": {
    setup: "Apoya una mano y la rodilla del mismo lado en un banco plano. Afirma el otro pie en el suelo y coge la mancuerna con la mano libre.",
    steps: ["Lleva el codo hacia la cadera con la espalda estable.", "Baja con control sin girar el tronco; cambia de lado al terminar la serie."],
    errors: ["Girar el torso para subir la mancuerna", "Encoger el hombro o dar un tirón"],
  },
  "Abducción de cadera de pie en polea": {
    setup: "Ponte de lado a una polea baja y engancha la tobillera a la pierna más alejada. Sujétate a un punto firme.",
    steps: ["Abre esa pierna hacia el lado sin girar el tronco y con el pie orientado al frente.", "Vuelve despacio sin perder la tensión."],
    errors: ["Inclinar el cuerpo para abrir más", "Girar el pie hacia arriba y llevar la pierna hacia delante"],
  },
  "Extensión de muñeca mancuerna sentado": {
    setup: "Siéntate con el antebrazo sobre el muslo y la mano fuera del borde de la rodilla. Sujeta una mancuerna con la palma hacia abajo.",
    steps: ["Extiende la muñeca sin levantar el antebrazo.", "Vuelve despacio sin soltar el agarre."],
    errors: ["Levantar el antebrazo o girar la palma", "Forzar el recorrido"],
  },
  "Aducción de cadera en polea": {
    setup: "Coloca una tobillera en la pierna más cercana a la polea baja y sujétate a un punto fijo.",
    steps: ["Con el tronco estable, lleva esa pierna hacia dentro; cruza un poco por delante si controlas el recorrido.", "Déjala volver despacio sin perder la tensión del cable."],
    errors: ["Girar la pelvis para arrastrar el cable", "Balancear el tronco o flexionar mucho la rodilla"],
  },
  [GOBLET_SQUAT_NAME]: {
    setup: "Sujeta una mancuerna vertical cerca del pecho con las dos manos. Coloca los pies en una postura cómoda. No necesitas banco.",
    steps: ["Sostén una mancuerna junto al pecho. Sin banco, flexiona caderas y rodillas con todo el pie apoyado.", "Detente a una profundidad que controles y vuelve a ponerte de pie sin rebote."],
    errors: ["Despegar los talones o cerrar las rodillas", "Forzar la profundidad", "Alejar la mancuerna del pecho"],
  },
  "Sentadilla a banco con mancuerna": {
    setup: "Ponte delante de un banco firme, con espacio para sentarte hacia atrás. Sostén una mancuerna vertical junto al pecho.",
    steps: ["Flexiona caderas y rodillas sin despegar los talones.", "Toca el banco suavemente y vuelve a ponerte de pie sin rebotar."],
    errors: ["Dejarse caer o impulsarse desde el banco", "Dejar que las rodillas se junten"],
  },
  'Extensión de tríceps tumbado con mancuernas': {
    setup: 'Túmbate en un banco plano con pies firmes, una mancuerna en cada mano y palmas enfrentadas.',
    steps: ['Con los brazos orientados arriba, dobla los codos para llevar las mancuernas a los lados de la cabeza.', 'Extiende los codos con control, manteniendo los brazos en su sitio.'],
    errors: ['Convertirlo en press bajando los brazos al pecho', 'Separar mucho los codos', 'Perder el agarre neutro'],
  },
  'Dead bug con deslizamiento de talón': {
    setup: 'Boca arriba con las rodillas flexionadas, ambos pies apoyados y brazos verticales.',
    steps: ['Desliza un talón alejándolo sin despegarlo del suelo ni mover el otro pie.', 'Vuelve despacio sin arquear la espalda y cambia de lado.'],
    errors: ['Levantar el pie que desliza', 'Girar o inclinar la pelvis', 'Forzar el recorrido si resulta incómodo'],
  },
  'Plancha frontal inclinada': {
    setup: 'Apoya ambos antebrazos sobre un banco firme, con los codos debajo de los hombros y las puntas de los pies en el suelo.',
    steps: ['Mantén una línea desde los hombros hasta los talones y respira con normalidad.', 'Sostén la posición sin mover la pelvis ni hundir la zona lumbar.'],
    errors: ['Mirar hacia arriba', 'Levantar la cadera como en una V', 'Retener la respiración'],
  },
  'Press sentado con mancuernas agarre neutro': {
    setup: 'Siéntate contra un respaldo casi vertical y apoya los pies. Coloca las mancuernas a los lados de la cabeza con las palmas enfrentadas.',
    steps: ['Empuja hacia arriba con los codos debajo de las muñecas y algo por delante del torso.', 'Baja sin abrir el agarre ni arquear la espalda, hasta un rango cómodo.'],
    errors: ['Girar las palmas al subir', 'Despegar la espalda del respaldo', 'Empujar demasiado hacia delante'],
  },
  'Extensión unilateral de cuádriceps': {
    setup: 'Ajusta el respaldo para que la rodilla que trabaja quede a la altura del eje. Pon el rodillo delante de la parte baja de la tibia, justo por encima del tobillo.',
    steps: ['Apoya la espalda y la cadera en el asiento. Agarra las asas laterales y deja la otra pierna apoyada, fuera del recorrido del rodillo.', 'Extiende sin impulso hasta tu límite cómodo y vuelve más despacio, sin dejar caer la carga. Cambia de lado al acabar la serie.'],
    errors: ['Usar ambas piernas', 'Despegar la cadera del asiento', 'Dar impulso o forzar el final del recorrido'],
  },
  'Elevación posterior mancuernas con apoyo': {
    setup: 'Apoya el pecho en un banco inclinado y afirma los pies en el suelo. Deja colgar ambas mancuernas con los codos un poco flexionados.',
    steps: ['Abre los brazos hacia los lados manteniendo la flexión de los codos, sin elevar los hombros hacia las orejas.', 'Baja con control sin separar el pecho del respaldo.'],
    errors: ['Flexionar mucho los codos y convertirlo en remo', 'Levantar el pecho del banco', 'Elevar la vista y forzar el cuello'],
  },
  'Curl de bíceps con barra Z': {
    setup: 'De pie con ambos pies firmes, sujeta la barra Z con las palmas hacia arriba sobre las curvas, a un ancho cómodo.',
    steps: ['Flexiona los codos y eleva la barra sin mover el tronco.', 'Baja con control sin dejar caer la barra ni forzar la extensión.'],
    errors: ['Usar impulso de cadera', 'Adelantar los codos al final', 'Doblar las muñecas para terminar'],
  },
  'Press plano con mancuernas': {
    setup: 'Usa un banco horizontal. Apoya cabeza, hombros y glúteos en el banco, con ambos pies firmes en el suelo.',
    steps: ['Con las muñecas rectas, empuja las dos mancuernas sobre el pecho sin chocar arriba.', 'Baja con control a los lados del pecho, con los codos en diagonal al torso, hasta donde el hombro esté cómodo.'],
    errors: ['Levantar la cabeza o los glúteos del banco', 'Abrir los codos a 90° respecto al torso', 'Doblar las muñecas para sostener el peso'],
  },
  'Press de pecho máquina horizontal': {
    setup: 'Ajusta el asiento para que los agarres queden a la altura de la mitad del pecho. Espalda y cabeza apoyadas, omóplatos juntos y hacia abajo.',
    steps: ['Empuja hasta casi extender, sin bloquear codos.', 'Baja en 2 s hasta sentir estiramiento del pecho (codos ~45–60° del torso).', 'Pausa breve abajo y vuelve a empujar.'],
    errors: ['Despegar la espalda del respaldo', 'Subir los hombros hacia las orejas', 'Rebotar abajo'],
  },
  'Press banca inclinado mancuernas': {
    "setup": "Inclina el banco moderadamente (por ejemplo alrededor de 30°, anotando el ajuste que uses). Apoya cabeza, espalda alta, glúteos y ambos pies; coloca las mancuernas cerca de los lados del pecho alto, con muñecas alineadas.",
    "steps": [
      "Empuja las mancuernas hacia arriba y ligeramente hacia dentro, sin hacerlas chocar.",
      "Baja de forma controlada con los antebrazos aproximadamente verticales y los codos en diagonal al torso.",
      "Detén la bajada en un estiramiento cómodo; puedes acortar el recorrido si el hombro molesta."
    ],
    "errors": [
      "Usar una inclinación que te obligue a encoger los hombros o arquear la espalda",
      "Abrir demasiado los codos o doblar las muñecas",
      "Forzar la bajada o perder los apoyos"
    ]
  },
  'Press inclinado Smith': {
    "setup": "Coloca un banco moderadamente inclinado bajo el Smith. Ajusta su posición para que la barra baje hacia el pecho alto, no hacia el cuello, y configura los topes de seguridad. Apoya pies, cabeza, espalda y glúteos.",
    "steps": [
      "Desbloquea la barra en una posición estable. Baja lentamente, con muñecas alineadas y codos en diagonal respecto al torso.",
      "Detente a una profundidad cómoda sin necesidad de tocar el pecho y sin despegarte del banco.",
      "Empuja la barra por su recorrido guiado sin hiperextender los codos. Asegura la barra al finalizar."
    ],
    "errors": [
      "Banco mal centrado o sin topes de seguridad",
      "Rebotar en el pecho o bajar hacia el cuello",
      "Abrir los codos de más, levantar glúteos o forzar el hombro"
    ]
  },
  'Fondos libres': {
    "setup": "Esta ficha histórica corresponde a fondos asistidos, como muestra la animación. Ajusta la plataforma y la asistencia de la máquina; más kg de ayuda hacen el gesto más fácil. Sujeta las barras y coloca las rodillas o pies según el apoyo que tenga tu equipo.",
    "steps": [
      "Con el cuerpo estable, flexiona los codos y baja de forma controlada, inclinando ligeramente el torso si te resulta cómodo.",
      "Detén el descenso antes de notar molestias en el hombro; no busques una profundidad predeterminada.",
      "Empuja las barras suavemente para regresar arriba, sin encoger los hombros. Registra la asistencia indicada por esta ficha, no el peso corporal."
    ],
    "errors": [
      "Confundir kg de asistencia con kg añadidos",
      "Bajar demasiado o balancearte",
      "Forzar el hombro o incorporarte a la plataforma sin controlar el mecanismo"
    ]
  },
  'Remo unilateral máquina': {
    setup: 'Pecho apoyado en la almohadilla (anota la posición). Agarre neutro, hombros relajados.',
    steps: ['Lleva el codo hacia la cadera, no hacia atrás.', 'Aprieta la espalda 1 s.', 'Estira completo controlado en 2 s.'],
    errors: ['Tirar con el bíceps', 'Despegar el pecho', 'Torcer el tronco'],
  },
  'Remo unilateral banco en polea': {
    setup: 'Apoyado en el banco (mano y rodilla/pie), espalda neutra, polea baja.',
    steps: ['Tira el codo hacia la cadera.', 'Aprieta el dorsal 1 s arriba.', 'Baja el peso en 2 s estirando el hombro sin rotar el tronco.'],
    errors: ['Rotar el torso para levantar más peso', 'Redondear la espalda', 'Encoger el hombro'],
  },
  'Remo pecho en banco mancuernas': {
    setup: 'Tumbado boca abajo en banco inclinado con el pecho apoyado; mancuernas colgando.',
    steps: ['Lleva los codos hacia atrás y arriba, aprieta omóplatos.', 'Pausa 1 s arriba.', 'Baja controlado hasta estirar.'],
    errors: ['Levantar el pecho del banco', 'Usar impulso', 'Codos demasiado abiertos (mueve hombro posterior en vez de dorsal)', 'Pies sin apoyo que resbalan: apóyalos contra la base o pata del banco; si no hay dónde, usa remo en máquina o jalón (marca "Me incomodó" y la app te propone reemplazos)'],
  },
  'Jalón al pecho agarre neutro': {
    setup: 'Ajusta el apoyo sobre los muslos, pon los pies en el suelo y agarra los dos mangos con las palmas enfrentadas.',
    steps: ['Lleva los codos hacia abajo con el tronco estable.', 'Acerca el asa por delante hacia la parte alta del pecho, sin golpearlo.', 'Regresa despacio, manteniendo el control del cable.'],
    errors: ['Balancear el tronco para levantar más peso', 'Doblar las muñecas', 'Forzar el recorrido del hombro'],
    query: 'jalón al pecho con agarre neutro cerrado técnica',
  },
  'Jalón al pecho': {
    "setup": "Ajusta el apoyo sobre los muslos, pies firmes y manos sobre la barra algo más separadas que los hombros. Sujeta con palmas hacia delante y deja el tronco estable, con una inclinación ligera si te resulta cómoda.",
    "steps": [
      "Tira de la barra por delante hacia el pecho alto llevando los codos hacia abajo.",
      "Detén el recorrido antes de tener que inclinarte más hacia atrás o forzar los hombros.",
      "Devuelve la barra lentamente hasta el alcance cómodo de los brazos. Mantén pelvis y muslos apoyados."
    ],
    "errors": [
      "Bajar la barra detrás de la nuca",
      "Balancear el tronco o dar un tirón",
      "Forzar el estiramiento por encima de la cabeza o cambiar el agarre a mitad de serie"
    ]
  },
  'Elevación posterior sentado': {
    "setup": "Siéntate en el borde de un banco estable con ambos pies apoyados e inclina el torso desde las caderas, conservando la espalda neutra. Sujeta las mancuernas bajo los hombros con codos suaves.",
    "steps": [
      "Abre ambos brazos en arco sin cambiar el ángulo del codo y mantén el torso estable.",
      "Eleva hasta la altura que controles sin encoger los hombros ni forzar la articulación.",
      "Baja despacio hasta que vuelvan a quedar bajo los hombros."
    ],
    "errors": [
      "Convertirlo en remo doblando mucho los codos",
      "Balancear el tronco o encoger los hombros",
      "Forzar que los brazos alcancen una altura concreta"
    ]
  },
  'Elevación posterior cruzada polea baja': {
    "setup": "Sitúate entre las dos torres de polea baja, cada mano tomando un asa del lado contrario. Da espacio para mover los cables y deja los codos ligeramente flexionados.",
    "steps": [
      "Abre los brazos en arco hacia los lados manteniendo el tronco estable y casi el mismo ángulo de codo.",
      "Termina cuando puedas sentir el movimiento del deltoides posterior sin llevar los brazos más atrás de lo cómodo.",
      "Vuelve lentamente delante del cuerpo sin soltar los cables ni dejar que choquen las placas."
    ],
    "errors": [
      "Tirar con los codos muy flexionados (convertirlo en remo)",
      "Inclinar el torso para mover más carga",
      "Cruzar los cables de modo que se enreden o forzar el hombro"
    ]
  },
  'Elevación lateral polea baja': {
    "setup": "De lado a la polea baja, toma el asa con la mano más alejada. Apoya ambos pies, mantén el tronco estable y deja una ligera flexión de codo; no necesitas inclinarte desde la cintura.",
    "steps": [
      "Eleva el brazo hacia el lado y ligeramente por delante del cuerpo, guiando con el codo.",
      "Detente aproximadamente a la altura del hombro o antes según tu rango cómodo; no fuerces la mano por encima del codo.",
      "Baja de forma lenta y repite sin balanceo. Termina el lado antes de cambiar."
    ],
    "errors": [
      "Balancear el tronco o usar impulso",
      "Encoger el hombro",
      "Forzar altura, girar la muñeca o continuar con dolor"
    ]
  },
  'Elevación unilateral isométrica': {
    "setup": "De pie, toma una mancuerna con una mano, rodillas suaves, brazo a un lado y codo ligeramente flexionado. Mantén equilibrados hombros y pelvis.",
    "steps": [
      "Eleva el brazo con control hasta una altura cómoda, sin encoger el hombro.",
      "Mantén una pausa breve en esa posición respirando; conserva la altura sin inclinarte.",
      "Baja despacio. Termina las repeticiones de ese lado y cambia."
    ],
    "errors": [
      "Balancear el tronco para levantar o mantener la mancuerna",
      "Subir el hombro hacia la oreja",
      "Mantener una altura que cause molestias o contener la respiración"
    ]
  },
  'Press militar mancuernas': {
    "setup": "Siéntate contra un respaldo casi vertical, con pies firmes y una mancuerna a cada lado de la cabeza. Alinea muñecas con antebrazos y coloca los codos ligeramente por delante del torso en un ángulo cómodo.",
    "steps": [
      "Empuja las mancuernas arriba suavemente; mantén el cuello relajado y las costillas controladas, sin arquear la espalda.",
      "Detén la subida en un punto que controles sin hiperextender los codos.",
      "Baja las mancuernas en dos segundos hasta la altura que puedas alcanzar sin molestias en el hombro; no fuerces que bajen a las orejas."
    ],
    "errors": [
      "Abrir los codos o bajar el peso más de lo que tolera el hombro",
      "Arquear la espalda o sacar las costillas",
      "Golpear las mancuernas o lanzar el peso"
    ]
  },
  'Press militar Smith': {
    "setup": "Centra un banco casi vertical debajo de la barra y coloca los topes para impedir que baje por debajo de un recorrido cómodo. Siéntate con espalda apoyada, pies firmes y manos a una anchura que mantenga los antebrazos aproximadamente verticales.",
    "steps": [
      "Desbloquea la barra controlándola y empuja hacia arriba por delante de la cabeza.",
      "Baja despacio hasta la altura inicial o antes si el hombro lo necesita. No fuerces que la barra toque la barbilla.",
      "Mantén costillas y cabeza estables, y vuelve a bloquear la barra cuando acabes."
    ],
    "errors": [
      "Posicionar el banco de modo que la barra pase por detrás de la nuca",
      "No usar topes o forzar un recorrido doloroso",
      "Arquear la zona lumbar, rebotar o bloquear bruscamente los codos"
    ]
  },
  'Elevación a mentón (trapecio)': {
    "setup": "De pie, agarra la barra o la polea de forma cómoda, con las manos separadas aproximadamente al ancho de los hombros o algo más. Mantén rodillas suaves, tronco estable y muñecas alineadas.",
    "steps": [
      "Eleva la barra pegada al cuerpo llevando los codos hacia los lados.",
      "Detén la subida en una altura cómoda sin forzar que llegue al mentón ni elevar los codos por encima del hombro.",
      "Baja despacio sin balancear el cuerpo. Si la variante te causa molestia de hombro, detén el ejercicio."
    ],
    "errors": [
      "Agarre muy estrecho que fuerce muñeca u hombro",
      "Elevar los codos demasiado o forzar la altura del mentón",
      "Usar impulso o inclinar el tronco"
    ]
  },
  'Encogimiento de hombros mancuernas': {
    setup: 'De pie con mancuernas a los lados, brazos rectos.',
    steps: ['Sube los hombros directamente hacia las orejas.', 'Pausa 1 s arriba.', 'Baja lento.'],
    errors: ['Rotar los hombros', 'Flexionar los codos', 'Mover la cabeza hacia delante'],
  },
  'Curl martillo': {
    setup: 'De pie: apoya bien los pies y mantén las rodillas suaves. Opción sentado: usa un banco con el respaldo casi vertical, apoya la espalda y planta ambos pies en el suelo. En ambas posiciones, sostiene una mancuerna en cada mano con las palmas enfrentadas, deja los codos junto al cuerpo y mueve ambos brazos a la vez.',
    steps: ['Sube las mancuernas sin mover los codos.', 'Aprieta arriba.', 'Baja en 2 s hasta extender.'],
    errors: ['Balancear el tronco', 'Adelantar los codos', 'Bajar de golpe'],
  },
  'Curl martillo sentado': {
    setup: 'Siéntate con los pies apoyados y el respaldo casi vertical. Sostén las mancuernas con las palmas enfrentadas y los codos junto al cuerpo.',
    steps: ['Flexiona ambos codos a la vez sin llevarlos hacia delante.', 'Vuelve despacio sin girar las muñecas ni usar impulso.'],
    errors: ['Balancear el tronco', 'Subir los hombros', 'Girar las palmas'],
    query: 'curl martillo sentado bilateral agarre neutro técnica',
  },
  'Curl martillo alterno de pie': {
    setup: 'De pie, mancuernas con agarre neutro, un brazo a la vez.',
    steps: ['Sube un brazo mientras el otro se mantiene extendido.', 'Baja controlado antes de subir el otro.'],
    errors: ['Balancear el cuerpo', 'Mover el codo hacia delante'],
  },
  'Curl a una mano polea baja': {
    "setup": "Colócate frente a una polea baja con un asa individual y los pies estables. Sujeta con la palma hacia arriba, muñeca alineada y codo cerca del costado.",
    "steps": [
      "Flexiona ese codo acercando el asa al hombro sin mover la parte alta del brazo.",
      "Haz una pausa breve y baja lentamente hasta una extensión cómoda, sin dejar que las placas choquen.",
      "Acaba ese lado y luego repite en el otro, manteniendo el mismo patrón."
    ],
    "errors": [
      "Adelantar el codo o inclinar el tronco",
      "Doblar la muñeca para completar la repetición",
      "Cambiar el agarre o usar impulso"
    ]
  },
  'Curl de pie polea a dos manos': {
    "setup": "Ponte frente a una polea baja con una barra o agarre bilateral y ambos pies firmes. Sujeta el accesorio con un agarre que mantenga las muñecas alineadas; deja los codos cerca de los costados.",
    "steps": [
      "Flexiona los codos para acercar la barra hacia el pecho, sin mover la cadera ni los hombros.",
      "Haz una pausa corta en la parte alta que controles.",
      "Baja despacio hasta una extensión cómoda sin dejar caer las placas ni aflojar el agarre."
    ],
    "errors": [
      "Usar impulso con la cadera o echar el tronco hacia atrás",
      "Adelantar los codos para subir más",
      "Doblar las muñecas o soltar de golpe la tensión"
    ]
  },
  'Curl de bíceps sentado mancuernas': {
    setup: 'Siéntate erguido en el banco, con los pies firmes y una mancuerna por mano. Si usas respaldo, ponlo casi vertical.',
    steps: ['Flexiona los codos con las palmas hacia arriba, sin balancear el tronco.', 'Baja con control. Puedes mover los dos brazos como muestra el vídeo o alternarlos.'],
    errors: ['Arquear la espalda para levantar el peso', 'Adelantar los codos', 'Acortar el recorrido por exceso de peso'],
  },
  'Curl concentrado en máquina': {
    "setup": "Ajusta el asiento para que los brazos se apoyen con comodidad en la almohadilla y los codos estén alineados con los ejes de giro si la máquina los indica. Sujeta los agarres con las muñecas rectas.",
    "steps": [
      "Flexiona los codos sin despegar la parte alta de los brazos y sin usar la espalda.",
      "Haz una pausa breve al final del rango que controles.",
      "Baja en dos a tres segundos, manteniendo la tensión y sin forzar la extensión del codo."
    ],
    "errors": [
      "Levantar los codos de la almohadilla",
      "Rebotar abajo o dejar caer la carga",
      "Doblar las muñecas o inclinar el cuerpo"
    ]
  },
  'Press francés barra Z': {
    setup: 'Tumbado en banco, barra Z con agarre cerrado, brazos casi verticales.',
    steps: ['Baja la barra hacia la frente (o ligeramente detrás de la cabeza) flexionando solo los codos.', 'Extiende sin abrir los codos.'],
    errors: ['Abrir los codos', 'Mover los hombros', 'Bajar demasiado rápido'],
  },
  'Extensión tríceps polea alta (una mano)': {
    "setup": "De pie frente a la polea alta, usa un asa individual o el extremo de cuerda que corresponda a la máquina. Coloca el codo cerca del costado con la muñeca alineada, tronco firme y pies apoyados.",
    "steps": [
      "Extiende el codo hacia abajo sin desplazar el hombro; suelta aire al empujar.",
      "Detente al extender de forma controlada sin hiperextender el codo.",
      "Regresa lentamente dejando que se flexione el codo, sin adelantarse ni perder el control. Completa ese lado antes de cambiar."
    ],
    "errors": [
      "Convertirlo en un empuje de hombro adelantando el codo",
      "Inclinar el cuerpo sobre la carga",
      "Rebotar o girar la muñeca"
    ]
  },
  'Prensa de piernas': {
    "setup": "Ajusta el asiento y el rango de inicio. Apoya espalda y pelvis en el respaldo y coloca ambos pies completos sobre la plataforma, con una separación cómoda y las rodillas orientadas como los pies.",
    "steps": [
      "Desciende de forma lenta y controlada, flexionando las rodillas y las caderas sin despegar la pelvis.",
      "Empuja con toda la planta del pie; termina el movimiento sin hiperextender las rodillas. Suelta el aire al empujar.",
      "Regresa hasta un punto que controles, no hasta una profundidad fija. Conserva el mismo rango y el mismo equipo al comparar cargas."
    ],
    "errors": [
      "Despegar la pelvis o redondear la zona lumbar",
      "Cerrar las rodillas o levantar los talones",
      "Bloquear las rodillas, rebotar o forzar la profundidad"
    ]
  },
  'Sentadilla Smith': {
    "setup": "Coloca la barra sobre la parte alta de la espalda, no el cuello, con pies ajustados a la trayectoria del Smith y una separación cómoda. Configura los topes de seguridad por debajo del rango que puedes controlar; prueba el recorrido con poca carga.",
    "steps": [
      "Activa el abdomen e inicia a la vez la flexión de cadera y rodillas. Deja que las rodillas sigan la orientación de los pies.",
      "Baja despacio hasta un rango cómodo, con talones apoyados y espalda neutra; el paralelo no es obligatorio.",
      "Empuja el suelo con todo el pie y vuelve a ponerte de pie sin rebote. Asegura la barra al acabar."
    ],
    "errors": [
      "Apoyar la barra en el cuello o no colocar los topes",
      "Dejar que las rodillas colapsen hacia dentro o despegar talones",
      "Forzar una profundidad que cambie la posición de la pelvis o cause dolor"
    ]
  },
  'Sentadilla abierta Smith': {
    "setup": "Coloca la barra sobre la parte alta de la espalda y ajusta los topes. Separa los pies más que en tu sentadilla habitual, con puntas ligeramente hacia fuera, pero solo tanto como puedas mantener estable y cómodo.",
    "steps": [
      "Flexiona rodillas y cadera despacio; las rodillas acompañan la orientación de las puntas.",
      "Detente cuando pierdas el control o no puedas mantener la planta completa apoyada; no busques una apertura extrema.",
      "Empuja con todo el pie para volver arriba y coloca de nuevo los seguros."
    ],
    "errors": [
      "Separar los pies más de lo que permite tu movilidad",
      "Colapsar las rodillas hacia dentro o levantar talones",
      "Redondear la espalda, rebotar o forzar profundidad dolorosa"
    ]
  },
  'Sentadilla búlgara': {
    "setup": "Colócate delante de un banco estable y apoya atrás el empeine de una pierna. Adelanta el otro pie lo necesario para que puedas bajar sin perder el equilibrio. Sujeta las mancuernas a los lados solo si controlas la postura.",
    "steps": [
      "Flexiona la cadera y la rodilla delanteras bajando de forma controlada, con el pie delantero completo en el suelo.",
      "Detén la bajada a una profundidad cómoda; no es necesario que el muslo sea paralelo ni que la rodilla trasera llegue al suelo.",
      "Empuja con el pie delantero para volver arriba y conserva la pelvis orientada al frente. Acaba el lado antes de cambiar."
    ],
    "errors": [
      "Usar la pierna trasera para impulsarte",
      "Colapsar la rodilla delantera o perder el equilibrio",
      "Forzar el rango si hay molestias de cadera o rodilla"
    ]
  },
  'Extensión de cuádriceps': {
    "setup": "Ajusta asiento y respaldo para alinear las rodillas con el eje de giro de la máquina. Coloca el rodillo delante de la parte baja de las tibias, por encima de los tobillos. Apoya espalda y cadera y sujeta las asas.",
    "steps": [
      "Extiende ambas rodillas levantando el rodillo sin impulso y exhala durante la subida.",
      "Detente antes de hiperextender o forzar la articulación; elige un rango que puedas repetir con control.",
      "Regresa lentamente a la posición inicial, manteniendo la pelvis en el asiento y sin golpear las placas."
    ],
    "errors": [
      "Rodillo demasiado bajo o encima de los pies",
      "Despegar la cadera del asiento",
      "Impulsar el peso, rebotar o forzar el final del recorrido"
    ]
  },
  'Curl femoral sentado': {
    "setup": "Ajusta el respaldo para que las rodillas queden cerca del eje de giro. Coloca el rodillo detrás de la parte baja de las piernas, justo por encima de los tobillos, y fija los muslos con la almohadilla sin presionar las rótulas. Mantén espalda y pelvis apoyadas.",
    "steps": [
      "Flexiona las rodillas llevando ambos talones hacia abajo y atrás, de forma simultánea.",
      "Detente en un rango de flexión cómodo sin levantar las caderas. Haz una pausa breve sin rebote.",
      "Deja que las piernas vuelvan despacio sin perder los apoyos ni soltar las placas."
    ],
    "errors": [
      "No alinear las rodillas con el eje o ajustar mal el rodillo",
      "Levantar las caderas o mover la espalda para tirar",
      "Soltar la carga de golpe o forzar el recorrido"
    ]
  },
  'Hip thrust': {
    "setup": "La animación representa la variante en Smith: coloca un banco estable para apoyar la parte alta de la espalda y la barra acolchada sobre la pelvis. Ajusta los topes y coloca los pies firmes a la anchura cómoda de caderas.",
    "steps": [
      "Empuja con la planta de ambos pies, extiende la cadera y eleva la pelvis sin tirar con la espalda.",
      "Haz una pausa breve con los glúteos contraídos; termina antes de arquear la zona lumbar.",
      "Baja despacio a un rango controlado y asegura la barra antes de salir. Si utilizas otra máquina, emplea su ficha específica para no mezclar las unidades de carga."
    ],
    "errors": [
      "Colocar la barra directamente sobre el abdomen",
      "Hiperextender la zona lumbar o usar impulso",
      "Mover los pies o las rodillas de lado a lado",
      "Confundir el mecanismo o los registros con el Hip thrust Technogym de discos"
    ]
  },
  'Peso muerto rumano con mancuernas': {
    setup: 'De pie con una mancuerna en cada mano, pies firmes y rodillas ligeramente flexionadas.',
    steps: ['Lleva la cadera hacia atrás y deja que las mancuernas bajen cerca de las piernas, con los brazos largos.', 'Detente cuando notes tensión en la parte posterior del muslo sin perder la espalda neutra. Empuja el suelo para volver a ponerte de pie.'],
    errors: ['Convertir el gesto en una sentadilla', 'Separar las mancuernas de las piernas', 'Forzar la bajada hasta el suelo'],
  },
  'Peso muerto rumano barra': {
    "setup": "De pie con la barra delante de los muslos, pies firmes a la anchura cómoda de las caderas, rodillas ligeramente flexionadas y brazos largos. Mantén la espalda neutra y la barra cerca del cuerpo.",
    "steps": [
      "Inicia el descenso llevando la cadera hacia atrás; la barra baja cerca de las piernas y las rodillas apenas cambian de ángulo.",
      "Para en cuanto notes tensión de la parte posterior del muslo y antes de perder la posición. No necesitas llegar al suelo ni sobrepasar las rodillas.",
      "Empuja el suelo y extiende la cadera hasta estar erguido sin echarte hacia atrás. La profundidad y velocidad se mantienen controladas en cada repetición."
    ],
    "errors": [
      "Convertir la bisagra en una sentadilla",
      "Alejar la barra o redondear la espalda para bajar más",
      "Arquear la zona lumbar al terminar o forzar un estiramiento doloroso"
    ]
  },
  'Encogimiento aductor': {
    "setup": "Siéntate en la máquina de aducción. Ajusta la apertura inicial a un rango cómodo; coloca las almohadillas en la cara interna de las piernas, apoya espalda y pelvis y sujétate a las asas.",
    "steps": [
      "Cierra las piernas contra las almohadillas sin juntar los pies mediante un giro de pelvis. Exhala al cerrar.",
      "Haz una pausa breve en el punto final cómodo, sin chocar las almohadillas.",
      "Regresa lentamente dejando que la máquina abra las piernas solo hasta el rango ajustado, sin despegarte del asiento."
    ],
    "errors": [
      "Abrir demasiado el rango inicial",
      "Rebotar o dejar caer las placas",
      "Torcer el tronco o despegar la cadera"
    ]
  },
  [LINEAR_LEG_PRESS]: {
    "setup": "En la prensa con carro inclinado y discos, ajusta el respaldo y los topes antes de cargar. Distribuye los discos de forma simétrica. Apoya espalda y pelvis, con toda la planta de ambos pies sobre la plataforma y las rodillas orientadas como los pies.",
    "steps": [
      "Empuja ligeramente el carro para tenerlo bajo control antes de liberar sus seguros; comprueba el procedimiento indicado en la máquina.",
      "Deja que el carro se acerque despacio, flexionando caderas y rodillas solo hasta donde mantengas los apoyos y no haya dolor.",
      "Empuja con todo el pie y exhala al subir, sin hiperextender las rodillas. No cambies la colocación para ganar recorrido.",
      "Al acabar, coloca y comprueba los seguros antes de salir. Registra solo los discos añadidos en kg por lado; la resistencia inicial nominal de 47 kg se muestra por separado."
    ],
    "errors": [
      "Quitar los seguros sin controlar el carro o salir sin bloquearlo",
      "Despegar la pelvis, levantar los talones o cerrar las rodillas",
      "Cargar lados desiguales o forzar el recorrido",
      "Sumar la carga inicial al campo de discos por lado"
    ]
  },
  [SEATED_CALF]: {
    "setup": "Siéntate con los muslos bajo las almohadillas, justo por encima de las rodillas, y ajusta la altura de estas. Apoya los antepiés de forma amplia en la plataforma, deja libres los talones y mantén la flexión de rodilla próxima a 90°.",
    "steps": [
      "Eleva los talones un poco para tener control de la palanca antes de liberar el tope, según las instrucciones de la máquina.",
      "Empuja a través de los antepiés y eleva los talones, sin mover las rodillas ni la cadera. Suelta el aire al subir.",
      "Baja de forma progresiva hasta notar un estiramiento cómodo en las pantorrillas. Mantén el mismo ángulo de rodilla y no rebotes.",
      "Al terminar, eleva ligeramente y vuelve a colocar el tope antes de salir. Registra solo discos añadidos por lado; la resistencia nominal inicial de 43 kg va separada."
    ],
    "errors": [
      "Apoyar las almohadillas sobre la rótula",
      "Rebotar o extender las rodillas para ganar altura",
      "Dejar resbalar los antepiés o forzar el estiramiento",
      "Salir sin asegurar la palanca o sumar la carga inicial al registro de discos"
    ]
  },
  'Elevación gemelo máquina': {
    "setup": "Ajusta el equipo de pie para que puedas apoyar ambos antepiés con firmeza en la plataforma y dejar los talones libres. Utiliza los apoyos de hombros o las asas de la máquina y mantén las rodillas casi extendidas, sin bloquearlas rígidamente.",
    "steps": [
      "Eleva ambos talones despacio mediante el tobillo, sin impulso de la rodilla ni de la cadera.",
      "Haz una pausa breve arriba y vuelve a bajar hasta un estiramiento cómodo, manteniendo los antepiés firmes.",
      "Registra el peso total según la unidad de esta ficha; no confundas la carga con la variante de discos por lado."
    ],
    "errors": [
      "Forzar la dorsiflexión o elevarte hasta perder el equilibrio",
      "Rebotar o convertirlo en una flexión de rodilla",
      "Colocar solo las puntas de los dedos en el apoyo"
    ]
  },
  'Crunch': {
    setup: 'Tumbado, rodillas flexionadas, manos al lado de la cabeza (sin tirar del cuello).',
    steps: ['Enrolla el tronco llevando las costillas hacia la pelvis.', 'Exhala arriba, pausa 1 s.', 'Baja lento.'],
    errors: ['Tirar del cuello', 'Subir con el impulso de las piernas'],
  },
  [REVERSE_CRUNCH]: {
    "setup": "Túmbate boca arriba con brazos a los lados, manos y hombros apoyados. Flexiona rodillas y caderas hasta una posición cómoda; mantén el cuello relajado.",
    "steps": [
      "Exhala y acerca las rodillas al pecho enrollando suavemente la pelvis para despegar un poco la zona del sacro del suelo.",
      "Detente antes de que el movimiento requiera un impulso. La parte alta de la espalda y la cabeza permanecen apoyadas.",
      "Desenrolla la pelvis despacio y vuelve al punto inicial, sin extender las piernas de golpe ni arquear la espalda."
    ],
    "errors": [
      "Balancear las piernas o impulsar las rodillas",
      "Levantar el cuello o cargar los brazos",
      "Forzar la zona lumbar para ganar recorrido"
    ]
  },
  [VERTICAL_SCISSORS]: {
    "setup": "Túmbate boca arriba en la colchoneta, brazos apoyados al lado del cuerpo, cabeza relajada. Eleva ambas piernas con una extensión cómoda de rodillas.",
    "steps": [
      "Eleva una pierna mientras la otra baja de forma alterna, desplazándolas en un plano vertical sin cruzarlas.",
      "Conserva la pelvis estable y respira con calma durante todo el movimiento.",
      "Reduce la amplitud o flexiona ligeramente las rodillas en cuanto la espalda baja quiera arquearse. Detente si aparece dolor."
    ],
    "errors": [
      "Bajar demasiado o dejar caer las dos piernas",
      "Arquear la espalda para ampliar el movimiento",
      "Usar impulso y perder la posición de la pelvis"
    ]
  },
  [SEATED_PEDAL]: {
    "setup": "Siéntate cerca del borde de un banco estable y apoya las manos a ambos lados para estabilizarte. Conserva el tronco erguido o levemente inclinado atrás sin encoger los hombros y las piernas elevadas solo si las controlas.",
    "steps": [
      "Acerca una rodilla mientras extiendes la otra pierna, alternando de forma suave como un pedaleo.",
      "Mantén los brazos de apoyo estables, la pelvis quieta y el tronco sin balanceos. No hace falta estirar por completo las rodillas.",
      "Recorta el recorrido cuando pierdas control o notes molestias en espalda, cadera u hombros."
    ],
    "errors": [
      "Balancear el tronco o patear con impulso",
      "Forzar el estiramiento de piernas o arquear la zona lumbar",
      "Cargar los hombros, hundir el pecho o apoyar las manos en un banco inestable"
    ]
  },
  'Abdominales estilo bicicleta': {
    "setup": "Túmbate boca arriba, flexiona las rodillas y apoya suavemente las manos detrás de la cabeza sin tirar del cuello. Eleva un poco los hombros si puedes mantener la espalda baja estable.",
    "steps": [
      "Acerca de forma controlada una rodilla al hombro contrario rotando el pecho, mientras extiendes la otra pierna.",
      "Vuelve al centro y cambia de lado sin balancear la pelvis. Respira con normalidad.",
      "Acorta la extensión de la pierna si la espalda baja se arquea, y detente si aparece dolor."
    ],
    "errors": [
      "Tirar de la cabeza para tocar la rodilla",
      "Girar solo el cuello o acelerar con impulso",
      "Extender demasiado la pierna perdiendo el control lumbar"
    ]
  },
  'Sentadilla Perfect Squat': {
    "setup": "Ajusta la máquina y localiza su seguro. Coloca los hombros bajo las hombreras y ambos pies firmes en la plataforma con una separación cómoda. Mantén el tronco estable sin forzar la espalda contra una postura incómoda.",
    "steps": [
      "Controla la palanca antes de retirar el seguro. Flexiona caderas y rodillas a la vez, manteniendo las rodillas en la dirección natural de los pies.",
      "Baja despacio hasta un recorrido que controles con la planta completa apoyada. No es obligatorio alcanzar el paralelo.",
      "Empuja la plataforma con todo el pie y regresa sin bloquear bruscamente las rodillas. Vuelve a colocar el seguro antes de salir."
    ],
    "errors": [
      "Despegar talones o cerrar las rodillas",
      "Rebotar al fondo o forzar la profundidad",
      "Perder los apoyos o liberar el seguro sin controlar la máquina"
    ]
  },
  'Flexión de muñeca mancuerna sentado': {
    setup: 'Siéntate y apoya el antebrazo en el muslo, con la palma hacia arriba y la mano justo fuera del borde de la rodilla.',
    steps: ['Con el antebrazo apoyado, eleva la mano doblando solo la muñeca.', 'Vuelve despacio sin aflojar el agarre.'],
    errors: ['Levantar el antebrazo', 'Dejar resbalar la mancuerna hacia los dedos'],
    query: 'flexión de muñeca con mancuerna sentado antebrazo apoyado',
  },
  'Glute Trainer': {
    "setup": "En esta variante de máquina con apoyo de espalda, plataforma de pies y sujeción acolchada sobre la pelvis, coloca ambos pies firmes y la sujeción según indica la máquina. Ajusta el rango y el seguro con poca carga.",
    "steps": [
      "Con hombros apoyados y abdomen firme, empuja la plataforma y eleva la pelvis mediante la extensión de cadera.",
      "Termina en un punto cómodo donde puedas apretar los glúteos sin arquear la espalda; mantén una pausa corta.",
      "Baja de forma lenta, manteniendo los pies apoyados y el control de la pelvis. Comprueba el seguro antes de quitar la sujeción."
    ],
    "errors": [
      "Colocar la sujeción sobre el abdomen en lugar de la pelvis",
      "Hiperextender la espalda para elevar más",
      "Usar impulso, despegar los pies o quitar la sujeción con carga suspendida"
    ]
  },
  [ONE_ARM_PREACHER]: {
    setup: 'Colócate detrás de un banco estable con el respaldo inclinado. Apoya la parte alta del brazo sobre el respaldo, mantén el hombro quieto y sostiene una mancuerna con la palma hacia arriba.',
    steps: ['Flexiona el codo sin levantar el brazo del respaldo.', 'Baja con control sin forzar la extensión del codo.', 'Haz las repeticiones del otro brazo antes de cerrar la serie.'],
    errors: ['Levantar el hombro', 'Despegar el brazo del respaldo', 'Dejar caer la mancuerna'],
    query: 'curl predicador unilateral mancuerna respaldo banco inclinado técnica',
  },
  [BENCH_KNEE_ELBOW]: {
    setup: 'Apoya ambos antebrazos sobre un banco plano que no se mueva. Estira las piernas con las puntas de los pies en el suelo.',
    steps: ['Acerca una rodilla al codo del mismo lado sin buscar tocarlo.', 'Regresa despacio y apoya el pie antes de cambiar de lado. Cuenta cada lado como una repetición.', 'Mantén un recorrido cómodo. Si aparece molestia, para.'],
    errors: ['Saltar entre lados', 'Girar el tronco para juntar rodilla y codo', 'Forzar el recorrido'],
    query: 'plancha inclinada banco antebrazos rodilla codo mismo lado',
  },
  [DECLINE_CRUNCH]: {
    setup: 'Usa un banco abdominal estable, con poca inclinación al empezar. Sujeta los pies en los rodillos y cruza los brazos sobre el pecho.',
    steps: ['Suelta el aire y acerca las costillas a la pelvis, despegando solo la parte alta de la espalda.', 'Baja despacio hasta recuperar el apoyo.', 'Mantén un recorrido corto, sin convertirlo en una incorporación completa.'],
    errors: ['Tirar del cuello', 'Subir con impulso', 'Forzar el recorrido con la espalda baja'],
    query: 'crunch abdominal banco declinado pies sujetos técnica',
  },
  'Curl predicador con barra Z': {
    setup: 'Brazos apoyados por completo en el cojín del banco predicador, hombros abajo. Barra Z precargada (10, 15, 20, 25 o 30 kg).',
    steps: ['Sube la barra sin despegar los brazos del cojín.', 'Aprieta el bíceps arriba.', 'Baja en 2-3 s hasta casi extender, sin soltarla de golpe abajo.'],
    errors: ['Levantar los codos del cojín', 'Rebotar abajo', 'Extender del todo de golpe (riesgo para el tendón del bíceps)'],
    query: 'curl predicador barra Z técnica',
  },
  'Remo Hammer máquina': {
    setup: "Pecho apoyado en el cojín, agarres a la altura del pecho. Ajusta el asiento para que los brazos salgan rectos hacia delante.",
    steps: ["Tira llevando los codos hacia atrás, pegados al cuerpo.","Junta las escápulas 1 s.","Vuelve en 2 s sin soltar el peso."],
    errors: ["Despegar el pecho del cojín","Encoger los hombros","Tirones con impulso"],
    query: "remo Hammer Strength máquina técnica",
  },
  'Remo sentado en polea baja': {
    "setup": "Siéntate frente a la polea baja con ambos pies en los apoyos, rodillas ligeramente flexionadas, tronco estable y agarre neutro. Ajusta la posición para no redondear la espalda al alcanzar el asa.",
    "steps": [
      "Tira de forma controlada hacia el abdomen llevando los codos cerca del cuerpo, sin balancearte.",
      "Haz una breve pausa manteniendo el torso en la misma posición y los hombros relajados.",
      "Devuelve el asa despacio hasta un alcance cómodo, sin soltar la carga ni forzar los hombros hacia delante."
    ],
    "errors": [
      "Reclinarte para levantar más peso",
      "Redondear la zona lumbar o elevar los hombros",
      "Dar un tirón o mover la muñeca"
    ]
  },
  'Pec deck inverso': {
    "setup": "Siéntate de cara al respaldo, pecho y pies apoyados. Ajusta el asiento para que los agarres queden aproximadamente a la altura de los hombros o un poco más abajo y el punto de partida no fuerce los brazos hacia delante. Deja los codos suaves.",
    "steps": [
      "Abre ambos brazos en arco, sin convertirlo en un remo y manteniendo el contacto del pecho con el respaldo.",
      "Termina a una posición que controles sin encoger los hombros ni forzar el brazo hacia atrás.",
      "Regresa de forma lenta sin dejar caer las placas."
    ],
    "errors": [
      "Usar impulso o despegar el pecho del respaldo",
      "Flexionar mucho los codos para tirar",
      "Forzar amplitud o continuar si aparece dolor"
    ]
  },
  'Face pull polea': {
    "setup": "Ajusta la polea aproximadamente a la altura de la cara, coloca una cuerda y toma un extremo con cada mano. Da un paso atrás con pies firmes y codos cómodamente estirados delante del cuerpo.",
    "steps": [
      "Tira de la cuerda hacia la cara, llevando las manos a ambos lados de la cabeza y los codos hacia fuera.",
      "Termina con los hombros controlados y las muñecas alineadas, sin obligarte a una rotación extrema.",
      "Regresa lentamente con los brazos hacia delante sin inclinar el tronco ni soltar el peso."
    ],
    "errors": [
      "Convertir el gesto en un remo tirando con las manos juntas",
      "Arquear la espalda o echarte hacia atrás",
      "Forzar los codos o el giro si el hombro molesta"
    ]
  },
  'Extensión tríceps cuerda (empuje abajo)': {
    "setup": "De pie frente a una polea alta, coloca la cuerda y agarra un extremo con cada mano. Deja los codos junto al torso, pies estables, muñecas alineadas y hombros relajados.",
    "steps": [
      "Empuja los extremos de la cuerda hacia abajo extendiendo los codos; separa ligeramente las manos al final si el agarre lo permite.",
      "Termina sin hiperextender los codos ni elevar los hombros.",
      "Regresa de forma lenta a una flexión cómoda de los codos sin adelantar los brazos."
    ],
    "errors": [
      "Despegar los codos del torso",
      "Inclinar el cuerpo sobre la carga",
      "Rebotar o forzar el recorrido"
    ]
  },
  'Extensión tríceps sobre la cabeza con cuerda': {
    setup: "Coloca la polea en posición alta, aproximadamente a la altura de la cabeza y engancha la cuerda. Sujeta sus extremos con agarre neutro, da un paso hacia delante y ponte de espaldas al cable con un pie adelantado. Mantén las manos detrás de la cabeza, los codos flexionados apuntando hacia delante y el abdomen firme.",
    steps: ["Extiende los brazos hacia delante y arriba.","Aprieta el tríceps estirado.","Vuelve hasta notar el estiramiento sin mover los codos."],
    errors: ["Abrir los codos","Arquear la zona lumbar","Rebotar abajo"],
    query: "extensión tríceps sobre la cabeza polea cuerda",
  },
  'Press cerrado Smith': {
    setup: "Centra un banco plano bajo la barra guiada y coloca los topes de seguridad para que puedas salir si no terminas la repetición. Ajusta tu posición para que la barra baje a la parte baja del pecho. Agarra la barra aproximadamente al ancho de hombros, con las muñecas rectas, los pies firmes y los glúteos en el banco.",
    steps: ["Baja la barra al pecho bajo, codos cerca del cuerpo.","Empuja hasta casi extender.","Baja en 2 s."],
    errors: ["Manos demasiado juntas (muñecas)","Rebotar en el pecho","Levantar los glúteos"],
    query: "press cerrado Smith tríceps técnica",
  },
  'Zancada Smith': {
    "setup": "Configura los topes, coloca la barra sobre el trapecio y un pie por delante del otro, con suficiente distancia y anchura para mantener el equilibrio. Comprueba el recorrido guiado sin mucha carga.",
    "steps": [
      "Flexiona ambas rodillas controlando el descenso y deja que la rodilla delantera siga los dedos del pie.",
      "Baja solo hasta donde puedas mantener todo el pie delantero apoyado y la pelvis estable.",
      "Empuja usando el pie delantero y vuelve arriba sin rebotes. Termina un lado y cambia."
    ],
    "errors": [
      "Forzar que la rodilla trasera toque el suelo",
      "Perder apoyo del pie delantero o cerrar la rodilla",
      "Mover la barra sin haber ajustado los topes"
    ]
  },
  'Gemelo en prensa': {
    setup: "Apoya toda la espalda en el respaldo y ajusta el asiento para alcanzar la plataforma con las rodillas casi extendidas, sin bloquearlas. Apoya los antepiés con firmeza en el borde inferior y deja libres los talones.",
    steps: ["Eleva los talones sin despegar los antepiés.","Haz una pausa breve arriba sin cambiar el ángulo de las rodillas.","Baja los talones despacio hasta un estiramiento cómodo."],
    errors: ["Empujar extendiendo las rodillas","Apoyar solo la punta de los dedos","Rebotar al bajar"],
    query: "gemelo en prensa Matrix plataforma fija técnica",
  },
  'Gemelo en Smith': {
    "setup": "Con el Smith asegurado, ajusta la barra sobre los trapecios. Empieza con los dos pies en el suelo; si utilizas un apoyo elevado, debe ser firme y específico para este uso. Coloca los topes antes de cargar. Rodillas casi extendidas.",
    "steps": [
      "Eleva los talones lentamente apoyando bien los antepiés y manteniendo el ángulo de rodilla.",
      "Haz una pausa corta arriba sin encoger los hombros.",
      "Baja despacio a un rango cómodo, sin rebotar ni perder el apoyo. Asegura la barra antes de salir."
    ],
    "errors": [
      "Usar un disco suelto o escalón que pueda moverse",
      "Rebotar o doblar y estirar las rodillas",
      "Forzar el estiramiento o no usar los seguros"
    ]
  },
  'Plancha': {
    "setup": "Apoya los antebrazos con los codos debajo de los hombros y coloca las puntas de ambos pies firmes en el suelo. Mantén el cuello alineado con el tronco.",
    "steps": [
      "Eleva las rodillas, activa suavemente abdomen y glúteos y alinea hombros, cadera y talones.",
      "Respira de forma regular durante el tiempo previsto, sin hundir ni elevar la pelvis.",
      "Finaliza apoyando las rodillas de forma controlada antes de perder la postura."
    ],
    "errors": [
      "Hundir la zona lumbar o levantar demasiado la cadera",
      "Contener la respiración o mirar hacia arriba",
      "Mantener la plancha con dolor o pérdida de alineación"
    ]
  },
  'Crunch en polea': {
    "setup": "Usa una polea alta con cuerda. Arrodíllate mirando hacia la polea, sujeta un extremo a cada lado de la cara y coloca las caderas cerca de la vertical de las rodillas.",
    "steps": [
      "Exhala y enrolla el tronco acercando las costillas a la pelvis sin tirar de la cuerda con los brazos.",
      "Detente en una flexión cómoda y haz una pausa breve, manteniendo estable la cadera.",
      "Regresa despacio al punto inicial sin enderezar el tronco más de lo que controles."
    ],
    "errors": [
      "Tirar con los brazos para mover la carga",
      "Doblarse únicamente desde la cadera",
      "Balancearte o forzar la flexión"
    ]
  },
  'Elevación de piernas tumbado': {
    "setup": "Túmbate boca arriba con los brazos a los lados o las manos bajo la pelvis si necesitas apoyo. Mantén cabeza y hombros en la colchoneta, piernas juntas y abdomen activo.",
    "steps": [
      "Eleva ambas piernas con las rodillas cómodamente extendidas, sin arrancar el movimiento con impulso.",
      "Detén la subida cuando puedas controlar la pelvis; no necesitas llevar las piernas a una vertical exacta.",
      "Baja lentamente hasta el punto previo a arquear la espalda. Acorta el recorrido o flexiona ligeramente las rodillas si hace falta control."
    ],
    "errors": [
      "Balancear las piernas para subir",
      "Arquear la zona lumbar o bajar demasiado",
      "Forzar la vertical si genera dolor o contener la respiración"
    ]
  },
  'Abductor máquina': {
    "setup": "Siéntate con ambos lados de la pelvis apoyados, coloca las almohadillas en la cara exterior de las piernas y ajusta la separación inicial a una postura cómoda. Mantén los pies en sus apoyos y sujeta las asas. La postura erguida y con respaldo es válida; si te inclinas ligeramente, conserva la pelvis apoyada.",
    "steps": [
      "Abre las piernas empujando las almohadillas hacia los lados con un movimiento controlado de cadera. Exhala durante la apertura.",
      "Detente en un punto cómodo que no requiera girar ni despegar la pelvis. Haz una pausa breve.",
      "Cierra las piernas de forma lenta hasta el inicio, sin que choquen las placas."
    ],
    "errors": [
      "Abrir más mediante un giro del tronco o rebote",
      "Despegar la cadera del asiento",
      "Forzar amplitud o usar una carga que te haga perder el control"
    ]
  },
  'Aperturas en polea': {
    setup: "Usa dos poleas en posición media: coloca ambas a la altura de tus hombros (no arriba ni abajo). Pon un asa individual en cada cable y la misma carga ligera en ambos lados. Ponte en el centro con la espalda hacia las torres, una mano en cada asa y las palmas enfrentadas al empezar a cerrar. Da un paso corto hacia delante, con un pie adelantado, las rodillas suaves y los codos ligeramente doblados.",
    steps: ["Parte con los brazos abiertos a los lados, sin llevar los codos por detrás del tronco. Mantén los hombros abajo y las muñecas rectas.", "Suelta el aire y junta las manos en arco delante del esternón, como si abrazaras algo. Mantén casi el mismo ángulo de los codos; no empujes las asas.", "Haz una pausa breve y vuelve en dos o tres segundos. Detén la apertura donde notes un estiramiento cómodo en el pecho, no un pinchazo en el hombro."],
    errors: ["Poner las dos poleas a alturas distintas o usar cargas distintas", "Convertir la apertura en un press doblando y estirando mucho los codos", "Encoger los hombros, arquear la espalda o abrir de más para mover más peso"],
    query: "aperturas en polea a la altura de los hombros técnica",
  },
  'Pec deck (aperturas)': {
    setup: "Ajusta el asiento hasta que las asas o almohadillas queden a la altura del pecho y los codos a la altura de los hombros o un poco más abajo. Apoya espalda y pies. Usa las asas como en el vídeo o apoya los antebrazos si tu versión tiene almohadillas. Ajusta el tope inicial hacia delante si al abrir te lleva los brazos por detrás del torso.",
    steps: ["Junta los brazos delante del pecho.","Aprieta 1 s.","Vuelve controlado sin pasar del estiramiento cómodo."],
    errors: ["Encoger los hombros","Rango muy largo atrás","Rebotar"],
    query: "pec deck aperturas técnica",
  },
  'Curl inclinado mancuernas': {
    setup: "Banco inclinado (45-60°), brazos colgando, hombros atrás.",
    steps: ["Sube sin mover los codos hacia delante.","Aprieta arriba.","Baja en 2-3 s hasta casi extender."],
    errors: ["Adelantar los codos","Balancear","Soltar abajo"],
    query: "curl inclinado mancuernas técnica",
  },
  'Elevación lateral mancuernas': {
    setup: "De pie, mancuernas a los lados, ligera flexión de codos.",
    steps: ["Abre hacia los lados, no hacia delante. Sube hasta la altura de los hombros o un poco menos si te resulta más cómodo.","Baja en unos 2 s sin balancearte.","Sube el peso solo cuando controles todas las repeticiones con el mismo recorrido."],
    errors: ["Balancear el cuerpo","Subir por encima de los hombros","Encoger el trapecio"],
    query: "elevación lateral mancuernas técnica",
  },
  'Elevación lateral máquina': {
    "setup": "Ajusta el asiento para que los ejes de la máquina queden aproximadamente a la altura de los hombros y apoya ambos pies. En esta versión con almohadillas apóyalas sobre la parte externa del brazo justo por encima de los codos y conserva una ligera flexión de codo.",
    "steps": [
      "Eleva ambos brazos hacia los lados guiando con los codos sin encoger los hombros.",
      "Detente aproximadamente a la altura del hombro o antes si ese es tu rango cómodo. Haz una pausa breve.",
      "Vuelve despacio sin cambiar la postura ni dejar caer el peso."
    ],
    "errors": [
      "Subir con impulso o encoger los hombros",
      "Cambiar demasiado la posición de codos o muñecas",
      "Forzar la altura o continuar con dolor"
    ]
  },
  'Press de hombros máquina': {
    setup: "Ajusta el asiento para que las asas empiecen a la altura de los hombros o ligeramente por encima. Mantén la espalda apoyada y los pies firmes. Usa agarre neutro (palmas enfrentadas) si la máquina lo permite y no te molesta; mantén las muñecas alineadas con los antebrazos.",
    steps: ["Empuja hacia arriba sin bloquear los codos.","Baja en dos segundos hasta la altura inicial o hasta donde controles el hombro sin molestias.","Mantén las costillas abajo y el cuello relajado."],
    errors: ["Arquear la zona lumbar","Encoger los hombros hacia las orejas","Rebotar abajo"],
    query: "Matrix prensa de hombros máquina técnica",
  },
  'Crunch abdominal máquina': {
    setup: "Ajusta el asiento hasta apoyar cómodamente pies y pelvis. Coloca los antebrazos en las almohadillas antes de coger las asas altas.",
    steps: ["Suelta el aire y acerca las costillas a la pelvis sin tirar de las asas.","Haz una pausa breve sin levantar la cadera.","Vuelve despacio sin perder el contacto con los apoyos."],
    errors: ["Tirar con los brazos","Doblarse desde la cadera en vez de enrollar","Usar impulso"],
    query: "Matrix contracción abdominal máquina crunch",
  },
  'Dead bug (toques de talón)': {
    setup: 'Túmbate boca arriba, rodillas flexionadas sobre las caderas y brazos apuntando al techo. Mantén la espalda baja cómoda contra el suelo y respira.',
    steps: ['Activa el abdomen al exhalar.', 'Baja un talón hacia el suelo sin estirar por completo la pierna; vuelve y alterna.', 'Usa solo el recorrido en que la pelvis permanece estable y no aparece el traqueteo de ingle/cadera.'],
    errors: ['Arquear la espalda para bajar más', 'Acelerar o contener la respiración', 'Continuar si aparece molestia o traqueteo doloroso'],
    query: 'dead bug heel taps técnica fisioterapia',
  },
  'Plancha frontal': {
    "setup": "Apoya los antebrazos con los codos debajo de los hombros y coloca las puntas de ambos pies firmes en el suelo. Mantén el cuello alineado con el tronco.",
    "steps": [
      "Eleva las rodillas, activa suavemente abdomen y glúteos y alinea hombros, cadera y talones.",
      "Respira de forma regular durante el tiempo previsto, sin hundir ni elevar la pelvis.",
      "Finaliza apoyando las rodillas de forma controlada antes de perder la postura."
    ],
    "errors": [
      "Hundir la zona lumbar o levantar demasiado la cadera",
      "Contener la respiración o mirar hacia arriba",
      "Mantener la plancha con dolor o pérdida de alineación"
    ]
  },
  'Pallof press con pausa': {
    setup: 'Ponte de lado a una polea o banda, con el anclaje a la altura del pecho y las manos juntas delante del esternón.',
    steps: ['Extiende los brazos sin girar el tronco ni la cadera.', 'Sostén la posición brevemente sin contener la respiración. Regresa al pecho con control y cambia de lado.'],
    errors: ['Dejar que el cable gire el cuerpo', 'Empujar fuera del rango cómodo del hombro', 'Acortar la pausa al subir el peso'],
    query: 'Pallof press con pausa antirrotación técnica',
  },
  'Pallof press de pie': {
    setup: 'Coloca una polea o banda a la altura del pecho. Ponte de lado al anclaje, pies firmes y agarre cerca del esternón. Elige una resistencia muy ligera.',
    steps: ['Exhala y aprieta suavemente el abdomen.', 'Empuja las manos al frente solo hasta el rango cómodo del hombro, evitando que el tronco gire.', 'Regresa despacio y completa el lado contrario.'],
    errors: ['Elegir demasiada resistencia', 'Girar o inclinar el torso', 'Forzar el hombro o el recorrido'],
    query: 'Pallof press de pie técnica correcta',
  },
  'Hip thrust Technogym de discos': {
    "setup": "Regula el apoyo de espalda, la plataforma y la almohadilla pélvica según las opciones disponibles de la máquina. Coloca la espalda alta en el respaldo y toda la planta de ambos pies sobre la plataforma, con separación cómoda. La almohadilla debe quedar sobre la pelvis, no el abdomen. Antes de empezar, comprueba los discos y el mecanismo de seguridad según las indicaciones de la máquina.",
    "steps": [
      "Activa el abdomen, mantén las costillas controladas y la barbilla ligeramente recogida. Empieza con la cadera flexionada dentro de un rango cómodo.",
      "Empuja la plataforma con ambos pies y eleva la pelvis de forma sostenida, con las rodillas siguiendo la dirección de los pies.",
      "Termina al alinear aproximadamente el tronco y los muslos. Contrae los glúteos sin extender de más la zona lumbar; no fuerces el recorrido si molesta la cadera.",
      "Desciende lentamente, sin rebotes ni perder el apoyo de espalda o pies. Respira y vuelve a elevar con control.",
      "Asegura la palanca según las instrucciones de la máquina antes de salir. Registra únicamente los kg de discos añadidos en el soporte único, sin multiplicarlos ni sumar una resistencia inicial desconocida."
    ],
    "errors": [
      "Colocar la almohadilla sobre el abdomen",
      "Arquear la zona lumbar para ganar altura",
      "Levantar los talones o cerrar las rodillas hacia dentro",
      "Rebotar o forzar la profundidad y seguir ante dolor",
      "Contar dos veces los discos del soporte único"
    ]
  },
}
