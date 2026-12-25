import { SIDE_PLANK } from '../lib/addSessionExercise'
import { BENCH_KNEE_ELBOW, DECLINE_CRUNCH, ONE_ARM_PREACHER, SEATED_CALF, LINEAR_LEG_PRESS, ROMAN_CHAIR_LEGS, REVERSE_CRUNCH, VERTICAL_SCISSORS, SEATED_PEDAL } from '../lib/manualExercise'
import { BAR_FOREARM } from '../lib/barForearm'
import { apexForearm } from '../lib/apexForearm'
import { GOBLET_SQUAT_NAME } from '../lib/exerciseNames'

export interface Guide {
  setup: string
  steps: string[]
  errors: string[]
  /** Consulta para buscar videos de técnica en YouTube (por defecto: nombre del ejercicio). */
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
    setup: "Arrodíllate sobre una colchoneta y coloca la rueda bajo los hombros. Aprieta abdomen y glúteos.",
    steps: ["Lleva la rueda adelante solo hasta donde puedas mantener el tronco firme.", "Vuelve despacio sin sentarte sobre los talones antes de recuperar la rueda."],
    errors: ["Arquear la zona lumbar", "Dejarte caer para ganar recorrido"],
  },
  [ROMAN_CHAIR_LEGS]: {
    setup:'Apoya antebrazos en los soportes, espalda contra el respaldo y sujeta las empuñaduras. Mantén piernas estiradas sin bloquear rígidamente las rodillas.',
    steps:['Estabiliza hombros y pelvis, eleva las piernas con control sin balancearte ni tirar de los brazos.','Sube solo hasta donde puedas mantener la espalda apoyada sin dolor; exhala al elevar.','Baja lentamente sin arquear la zona lumbar; registra repeticiones completas.'],
    errors:['Balancearte','Arquear la zona lumbar','Forzar altura o continuar si hay dolor','Doblar las rodillas para convertirlo en otra variante'],
    query:'captains chair straight leg raise supported back technique',
  },
  "Elevaciones de piernas colgado": {
    setup: "Agarra una barra fija con las manos aproximadamente al ancho de los hombros. Empieza quieto.",
    steps: ["Eleva las piernas con control y vuelve despacio sin balancearte.", "Flexiona las rodillas si necesitas acortar la palanca. No fuerces el recorrido."],
    errors: ["Impulsarte con un balanceo", "Soltar la bajada o seguir con molestias en el hombro"],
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
    setup: "Arrodíllate mirando hacia la polea alta y sujeta un extremo de la cuerda a cada lado de la cara.",
    steps: ["Acerca las costillas a la pelvis flexionando el tronco, con las caderas cerca de la vertical de las rodillas.", "Vuelve despacio sin tirar con los brazos."],
    errors: ["Hacer toda la acción como una bisagra de cadera", "Desplazar las manos para tirar del peso"],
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
    setup: 'Banco a 30° (nota la inclinación que uses). Pies firmes, omóplatos retraídos, mancuernas a la altura del pecho alto.',
    steps: ['Empuja hacia arriba y ligeramente hacia dentro.', 'Baja controlado en 2 s hasta que las mancuernas queden a los lados del pecho.', 'Mantén antebrazos verticales.'],
    errors: ['Banco demasiado inclinado (>45°, trabaja hombro)', 'Codos abiertos a 90°', 'Arquear la espalda en exceso'],
  },
  'Press inclinado Smith': {
    setup: 'Banco inclinado a 30° con la barra a la altura del pecho alto. Omóplatos juntos, pies firmes.',
    steps: ['Desbloquea la barra y baja en 2 s hasta rozar la parte alta del pecho.', 'Empuja en línea recta sin bloquear codos.'],
    errors: ['Banco mal centrado (la barra cae al cuello)', 'Rebotar en el pecho', 'Levantar glúteos'],
  },
  'Fondos libres': {
    setup: 'En la máquina de fondos asistidos elige la ayuda (kg). Menos ayuda = más difícil; la meta es 0 kg. Inclina ligeramente el torso hacia delante para enfatizar el pecho.',
    steps: ['Baja en 2 s hasta que los hombros queden a la altura de los codos (o cómodo en el hombro).', 'Empuja sin bloquear codos.', 'Hombros abajo y lejos de las orejas.'],
    errors: ['Bajar demasiado (dolor en hombro)', 'Balancear el cuerpo', 'Encogerse de hombros'],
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
    setup: 'Agarre un poco más ancho que los hombros, muslos fijos bajo el rodillo, torso ligeramente inclinado hacia atrás.',
    steps: ['Baja la barra hacia la parte alta del pecho llevando los codos hacia abajo y atrás.', 'Aprieta dorsales 1 s.', 'Sube controlado hasta estirar completamente.'],
    errors: ['Tirar con los brazos en vez de con la espalda', 'Balancear el torso', 'Bajar la barra detrás de la nuca'],
  },
  'Elevación posterior sentado': {
    setup: 'Sentado con el torso inclinado hacia delante, mancuernas ligeras bajo las rodillas.',
    steps: ['Abre los brazos hacia los lados con codos ligeramente flexionados.', 'Sube hasta la altura de los hombros.', 'Baja en 2 s.'],
    errors: ['Usar demasiado peso y balancear', 'Retraer omóplatos en exceso (trabaja espalda, no deltoides posterior)'],
  },
  'Elevación posterior cruzada polea baja': {
    setup: 'Polea baja, cada mano toma el cable contrario (cruzado). Ligero flexión de codos.',
    steps: ['Abre los brazos hacia atrás y afuera en arco, hasta la altura del hombro.', 'Pausa breve.', 'Vuelve lento sin soltar tensión.'],
    errors: ['Tirar con los codos muy flexionados (se convierte en remo)', 'Inclinar el tronco para ayudarte'],
  },
  'Elevación lateral polea baja': {
    setup: 'De lado a la polea baja, agarra el cable con la mano lejana. Torso quieto, codo ligeramente flexionado.',
    steps: ['Sube el brazo hacia el lado hasta la altura del hombro (o un poco menos).', 'Pausa 1 s.', 'Baja en 2–3 s.'],
    errors: ['Balancear el tronco', 'Subir con el trapecio (hombros arriba)', 'Subir por encima del hombro con la muñeca más alta que el codo'],
  },
  'Elevación unilateral isométrica': {
    setup: 'Elevación lateral de un brazo con pausa isométrica arriba. Si la haces de otra forma, anota los detalles en la nota fija del ejercicio.',
    steps: ['Sube el brazo hacia el lado hasta la altura del hombro.', 'Mantén 1–2 s sin balancear.', 'Baja lento en 2 s.'],
    errors: ['Usar impulso', 'Subir el hombro', 'Soltar el peso rápido'],
  },
  'Press militar mancuernas': {
    setup: 'Sentado con respaldo, mancuernas a la altura de las orejas, antebrazos verticales.',
    steps: ['Empuja hacia arriba hasta casi extender.', 'Baja controlado en 2 s hasta la altura de las orejas.', 'Abdomen firme.'],
    errors: ['Arquear en exceso la zona lumbar', 'Codos muy abiertos o muy pegados', 'Bloquear los codos arriba'],
  },
  'Press militar Smith': {
    setup: 'Banco vertical (o casi), barra a la altura de la barbilla. Pies firmes.',
    steps: ['Empuja la barra hacia arriba en línea recta.', 'Baja en 2 s hasta la altura de la barbilla.'],
    errors: ['Banco mal posicionado: la barra pasa delante o detrás de tu línea', 'Arquear la espalda', 'Bajar demasiado'],
  },
  'Elevación a mentón (trapecio)': {
    setup: 'Agarre algo más ancho que los hombros (barra o polea), de pie.',
    steps: ['Sube la barra pegada al cuerpo con los codos por encima de las muñecas, hasta la altura del esternón.', 'Baja controlado.'],
    errors: ['Subir demasiado alto (molestia en hombro)', 'Agarre estrecho', 'Balancear el cuerpo'],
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
    setup: 'De pie frente a la polea baja, un brazo, codo pegado al costado.',
    steps: ['Sube el agarre hacia el hombro sin mover el codo.', 'Aprieta 1 s.', 'Baja en 2–3 s hasta extender.'],
    errors: ['Echar el codo hacia delante', 'Inclinar el tronco'],
  },
  'Curl de pie polea a dos manos': {
    setup: 'De pie frente a la polea baja con barra o cuerda, codos pegados.',
    steps: ['Sube hasta la altura del pecho sin mover los codos.', 'Aprieta arriba.', 'Baja controlado.'],
    errors: ['Balanceo con la cadera', 'Soltar tensión abajo'],
  },
  'Curl de bíceps sentado mancuernas': {
    setup: 'Siéntate erguido en el banco, con los pies firmes y una mancuerna por mano. Si usas respaldo, ponlo casi vertical.',
    steps: ['Flexiona los codos con las palmas hacia arriba, sin balancear el tronco.', 'Baja con control. Puedes mover los dos brazos como muestra el vídeo o alternarlos.'],
    errors: ['Arquear la espalda para levantar el peso', 'Adelantar los codos', 'Acortar el recorrido por exceso de peso'],
  },
  'Curl concentrado en máquina': {
    setup: 'Ajusta el asiento para que la parte alta de los brazos quede apoyada en la almohadilla (tipo banco predicador).',
    steps: ['Sube hasta la contracción máxima.', 'Baja lento en 2–3 s sin soltar tensión.', 'No bloquees del todo abajo si te molesta el codo.'],
    errors: ['Levantar los codos de la almohadilla', 'Rebotar abajo'],
  },
  'Press francés barra Z': {
    setup: 'Tumbado en banco, barra Z con agarre cerrado, brazos casi verticales.',
    steps: ['Baja la barra hacia la frente (o ligeramente detrás de la cabeza) flexionando solo los codos.', 'Extiende sin abrir los codos.'],
    errors: ['Abrir los codos', 'Mover los hombros', 'Bajar demasiado rápido'],
  },
  'Extensión tríceps polea alta (una mano)': {
    setup: 'Frente a la polea alta, un brazo, codo pegado al cuerpo.',
    steps: ['Extiende el codo hasta casi bloquear.', 'Aprieta 1 s.', 'Sube controlado hasta ~90°.'],
    errors: ['Mover el codo hacia delante', 'Inclinar el tronco para empujar'],
  },
  'Prensa de piernas': {
    setup: 'Pies a la anchura de los hombros, a media altura de la plataforma. Espalda baja pegada al respaldo.',
    steps: ['Baja en 2 s hasta unos 90° de rodilla (sin que la espalda baja se despegue).', 'Empuja sin bloquear las rodillas.', 'Semanas 1–3: termina con 3–4 repeticiones en reserva.'],
    errors: ['Rodillas hacia dentro', 'Despegar la zona lumbar', 'Bloquear las rodillas arriba'],
  },
  'Sentadilla Smith': {
    setup: 'Pies ligeramente adelantados respecto a la barra, anchura de hombros. Barra sobre el trapecio. Anota la posición de los pies.',
    steps: ['Baja en 2 s controlado hasta paralelo (o hasta donde mantengas la espalda neutra).', 'Empuja con todo el pie.', 'Semanas 1–3: RIR 3.'],
    errors: ['Rodillas hacia dentro', 'Despegar talones', 'Perder la espalda neutra'],
  },
  'Sentadilla abierta Smith': {
    setup: 'Pies más anchos que los hombros, puntas ligeramente hacia fuera, barra alta en espalda.',
    steps: ['Baja controlado con rodillas siguiendo la línea de los pies.', 'Sube empujando el suelo.'],
    errors: ['Rodillas colapsando hacia dentro', 'Inclinar el torso'],
  },
  'Sentadilla búlgara': {
    setup: 'Pie trasero apoyado en el banco, pie delantero a un paso largo. Mancuernas a los lados.',
    steps: ['Baja recto hasta que el muslo delantero quede casi paralelo.', 'Sube empujando con el talón delantero.', 'Entra desde la semana 8.'],
    errors: ['Pie delantero demasiado cerca', 'Inclinar mucho el torso', 'Dejar caer la rodilla hacia dentro'],
  },
  'Extensión de cuádriceps': {
    setup: 'Ajusta el respaldo para que la rodilla quede alineada con el eje de la máquina. Rodillo sobre los tobillos.',
    steps: ['Extiende las rodillas hasta casi bloquear.', 'Aprieta 1 s.', 'Baja en 2–3 s.'],
    errors: ['Usar impulso', 'Levantar los glúteos del asiento'],
  },
  'Curl femoral sentado': {
    setup: 'Ajusta el respaldo y el rodillo (sobre los tobillos). Muslos fijos.',
    steps: ['Flexiona las rodillas llevando los talones hacia abajo y atrás.', 'Aprieta 1 s.', 'Sube lento en 2–3 s.'],
    errors: ['Levantar las caderas del asiento', 'Usar impulso'],
  },
  'Hip thrust': {
    setup: 'Espalda alta apoyada en el banco, pies a la anchura de caderas. Barra o peso sobre la cadera.',
    steps: ['Empuja con los talones hasta alinear rodillas-cadera-hombros.', 'Aprieta glúteos 1 s arriba.', 'Baja en 2 s.'],
    errors: ['Hiperextender la zona lumbar', 'Pies demasiado lejos o cerca', 'Subir con empuje de espalda baja'],
  },
  'Peso muerto rumano con mancuernas': {
    setup: 'De pie con una mancuerna en cada mano, pies firmes y rodillas ligeramente flexionadas.',
    steps: ['Lleva la cadera hacia atrás y deja que las mancuernas bajen cerca de las piernas, con los brazos largos.', 'Detente cuando notes tensión en la parte posterior del muslo sin perder la espalda neutra. Empuja el suelo para volver a ponerte de pie.'],
    errors: ['Convertir el gesto en una sentadilla', 'Separar las mancuernas de las piernas', 'Forzar la bajada hasta el suelo'],
  },
  'Peso muerto rumano barra': {
    setup: 'Barra a la altura de las caderas, pies a la anchura de caderas, rodillas ligeramente flexionadas.',
    steps: ['Lleva la cadera hacia atrás con la espalda neutra.', 'Baja hasta sentir el estiramiento de isquios (por debajo de rodilla o antes).', 'Sube empujando la cadera hacia delante.', 'Entra desde la semana 8: empieza con 2 series y mucho control.'],
    errors: ['Redondear la espalda', 'Flexionar demasiado las rodillas (se vuelve sentadilla)', 'Alejar la barra del cuerpo'],
  },
  'Encogimiento aductor': {
    setup: 'Máquina de aductores: ajusta el rango para que empieces cómodo (no muy abierto).',
    steps: ['Cierra las piernas controlado.', 'Pausa 1 s.', 'Abre en 2–3 s sin soltar la tensión.'],
    errors: ['Abrir demasiado el rango inicial', 'Rebotar'],
  },
  [LINEAR_LEG_PRESS]: {
    setup:'Ajusta el respaldo y los topes de seguridad. Apoya espalda y pelvis, pies enteros sobre la plataforma, con rodillas alineadas con los pies.',
    steps:['Libera los seguros tras comprobar el control del carro. Baja despacio hasta un rango cómodo y sin despegar la pelvis.', 'Empuja la plataforma de forma controlada, sin bloquear las rodillas.', 'Registra solo los kg de discos añadidos por lado; asegura los topes al terminar.'],
    errors:['Redondear la zona lumbar','Levantar talones','Cerrar las rodillas o bloquearlas','Forzar profundidad dolorosa'],
    query:'linear inclined plate loaded leg press technique',
  },
  [SEATED_CALF]: {
    setup: 'Siéntate, rodillas flexionadas cerca de 90°, almohadillas sobre los muslos y antepiés apoyados con talones libres. Ajusta el tope para liberar el seguro sin esfuerzo brusco.',
    steps: ['Eleva los talones con control sin cambiar el ángulo de rodilla.', 'Pausa brevemente arriba y baja despacio hasta un estiramiento cómodo.', 'Registra solo los discos añadidos por lado; no la resistencia inicial indicada en la máquina.'],
    errors: ['Rebotar','Mover las rodillas o levantar la cadera','Forzar un rango doloroso'],
    query:'seated plate loaded calf raise technique',
  },
  'Elevación gemelo máquina': {
    setup: 'Punta de los pies en el borde de la plataforma, talones libres.',
    steps: ['Baja el talón estirando todo lo posible (pausa 1 s abajo).', 'Sube lo más alto posible y aprieta 1 s.', 'Registra el peso TOTAL para poder compararlo.'],
    errors: ['Rebotar', 'Rango corto', 'Doblar las rodillas'],
  },
  'Crunch': {
    setup: 'Tumbado, rodillas flexionadas, manos al lado de la cabeza (sin tirar del cuello).',
    steps: ['Enrolla el tronco llevando las costillas hacia la pelvis.', 'Exhala arriba, pausa 1 s.', 'Baja lento.'],
    errors: ['Tirar del cuello', 'Subir con el impulso de las piernas'],
  },
  [REVERSE_CRUNCH]: {
    setup:'Túmbate boca arriba con rodillas flexionadas, brazos apoyados al lado del cuerpo.',
    steps:['Acerca las rodillas al pecho y enrolla suavemente la pelvis sin impulso.', 'Baja lentamente hasta el punto en que mantengas el control lumbar.'],
    errors:['Balancear las piernas','Forzar la zona lumbar','Levantar el cuello'],
  },
  [VERTICAL_SCISSORS]: {
    setup:'Túmbate boca arriba, brazos apoyados y piernas elevadas; conserva un rango cómodo.',
    steps:['Alterna una pierna más alta y la otra más baja sin perder el control de la pelvis.', 'Reduce la amplitud o flexiona ligeramente las rodillas si notas tensión lumbar; detente si aparece dolor.'],
    errors:['Arquear la zona lumbar','Bajar ambas piernas demasiado','Moverte por impulso'],
  },
  [SEATED_PEDAL]: {
    setup:'Siéntate sobre un banco estable y apoya las manos a los lados, sin cargar los hombros.',
    steps:['Con el tronco estable alterna flexión y extensión de las piernas como un pedaleo suave.', 'Mantén un recorrido pequeño al principio y detente si aparecen molestias en espalda, cadera u hombros.'],
    errors:['Balancear el tronco','Forzar el recorrido','Encoger los hombros'],
  },
  'Abdominales estilo bicicleta': {
    setup: 'Tumbado, lumbar pegada al suelo, manos tras la cabeza.',
    steps: ['Lleva un codo hacia la rodilla contraria mientras estiras la otra pierna.', 'Alterna a ritmo controlado.'],
    errors: ['Tirar del cuello', 'Ir demasiado rápido', 'Despegar la zona lumbar'],
  },
  'Sentadilla Perfect Squat': {
    setup: 'Hombros bajo las hombreras y pies en la plataforma a la anchura de los hombros, puntas ligeramente hacia fuera. Espalda recta y abdomen firme.',
    steps: ['Baja controlado en 2 s hasta que los muslos queden paralelos.', 'Sube empujando con todo el pie, sin bloquear las rodillas.', 'Semanas 1-3 de piernas: termina con 3 o más repeticiones en reserva.'],
    errors: ['Rodillas hacia dentro', 'Despegar los talones', 'Rango corto o rebotar abajo'],
    query: 'Perfect Squat máquina sentadilla técnica',
  },
  'Flexión de muñeca mancuerna sentado': {
    setup: 'Siéntate y apoya el antebrazo en el muslo, con la palma hacia arriba y la mano justo fuera del borde de la rodilla.',
    steps: ['Con el antebrazo apoyado, eleva la mano doblando solo la muñeca.', 'Vuelve despacio sin aflojar el agarre.'],
    errors: ['Levantar el antebrazo', 'Dejar resbalar la mancuerna hacia los dedos'],
    query: 'flexión de muñeca con mancuerna sentado antebrazo apoyado',
  },
  'Glute Trainer': {
    setup: 'Ajusta la máquina para que el pie quede apoyado en la plataforma y la cadera alineada con el eje del movimiento.',
    steps: ['Empuja con el talón extendiendo la cadera.', 'Aprieta el glúteo 1 s arriba.', 'Vuelve controlado en 2 s sin soltar tensión.'],
    errors: ['Arquear la zona lumbar para llegar más lejos', 'Usar impulso', 'Soltar el peso de golpe'],
    query: 'glute trainer máquina glúteo técnica',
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
    setup: "Pies en los apoyos, rodillas ligeramente flexionadas, espalda recta, agarre neutro.",
    steps: ["Tira del agarre hacia el abdomen.","Junta las escápulas sin inclinar el torso.","Vuelve estirando los brazos con control."],
    errors: ["Balancear el torso","Redondear la espalda","Tirar con los hombros"],
    query: "remo sentado polea baja técnica",
  },
  'Pec deck inverso': {
    setup: "Siéntate de cara al respaldo, pecho pegado, brazos a la altura de los hombros y agarres de frente.",
    steps: ["Abre los brazos hacia atrás llevando los codos.","Aprieta 1 s atrás.","Vuelve en 2 s."],
    errors: ["Usar demasiado peso y encoger el trapecio","Echar la espalda atrás","Rango corto"],
    query: "pec deck inverso hombro posterior técnica",
  },
  'Face pull polea': {
    setup: "Polea a la altura de la cara con cuerda. Da un paso atrás con el peso suspendido.",
    steps: ["Tira hacia la cara separando las manos a los lados de las orejas.","Junta las escápulas 1 s.","Vuelve controlado."],
    errors: ["Tirar con el peso demasiado alto","Inclinarse hacia atrás","Codos por debajo de las manos"],
    query: "face pull polea técnica",
  },
  'Extensión tríceps cuerda (empuje abajo)': {
    setup: "Polea alta con cuerda, codos pegados a las costillas, torso erguido.",
    steps: ["Empuja hacia abajo y separa la cuerda al final.","Aprieta el tríceps 1 s.","Sube sin mover los codos."],
    errors: ["Despegar los codos","Inclinar el cuerpo sobre el peso","Rango corto arriba"],
    query: "extensión tríceps cuerda polea técnica",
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
    setup: "Un pie adelante y otro atrás, barra sobre el trapecio y torso erguido.",
    steps: ["Baja recto hasta que la rodilla de atrás casi toque el suelo.","Empuja con el pie delantero.","Termina las series de una pierna y cambia."],
    errors: ["Paso demasiado corto","Rodilla delantera hacia dentro","Inclinar el torso"],
    query: "zancada Smith técnica",
  },
  'Gemelo en prensa': {
    setup: "Apoya toda la espalda en el respaldo y ajusta el asiento para alcanzar la plataforma con las rodillas casi extendidas, sin bloquearlas. Apoya los antepiés con firmeza en el borde inferior y deja libres los talones.",
    steps: ["Eleva los talones sin despegar los antepiés.","Haz una pausa breve arriba sin cambiar el ángulo de las rodillas.","Baja los talones despacio hasta un estiramiento cómodo."],
    errors: ["Empujar extendiendo las rodillas","Apoyar solo la punta de los dedos","Rebotar al bajar"],
    query: "gemelo en prensa Matrix plataforma fija técnica",
  },
  'Gemelo en Smith': {
    setup: "Puntas de los pies sobre un escalón o disco, barra sobre los trapecios y rodillas casi extendidas.",
    steps: ["Sube todo lo que puedas sobre las puntas.","Aprieta 1 s.","Baja hasta estirar bien."],
    errors: ["Doblar las rodillas","Rango corto","Rebotar"],
    query: "elevación gemelo Smith técnica",
  },
  'Plancha': {
    setup: "Antebrazos en el suelo, cuerpo en línea recta de cabeza a talones.",
    steps: ["Aprieta abdomen y glúteos.","Respira con calma.","Mantén los segundos indicados."],
    errors: ["Caderas caídas o muy altas","Contener la respiración","Cuello caído"],
    query: "plancha abdominal técnica",
  },
  'Crunch en polea': {
    setup: "De rodillas frente a la polea alta con cuerda junto a la cabeza.",
    steps: ["Enrolla el torso llevando los codos hacia las rodillas.","Aprieta el abdomen 1 s.","Sube controlado."],
    errors: ["Tirar con los brazos","Doblarse desde la cadera","Usar impulso"],
    query: "crunch polea alta técnica",
  },
  'Elevación de piernas tumbado': {
    setup: "Tumbado boca arriba, zona lumbar pegada al suelo, manos bajo los glúteos si lo necesitas.",
    steps: ["Sube las piernas juntas hasta la vertical.","Baja en 2-3 s sin tocar el suelo.","Mantén la lumbar pegada."],
    errors: ["Arquear la zona lumbar","Balancear","Bajar de golpe"],
    query: "elevación de piernas tumbado abdomen",
  },
  'Abductor máquina': {
    setup: "Siéntate con la espalda apoyada y las almohadillas por fuera de las rodillas. Si te resulta cómodo, puedes inclinarte un poco hacia delante, con ambos lados de la cadera apoyados y sin girar el tronco. La postura recta sigue siendo válida.",
    steps: ["Abre las piernas hasta el rango cómodo.","Aprieta 1 s.","Vuelve en 2 s sin chocar las pesas."],
    errors: ["Rebotar","Despegar la cadera del asiento","Peso excesivo con rango corto"],
    query: "abductor máquina técnica",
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
    setup: "Ajusta el asiento hasta que el eje de los brazos de la máquina quede a la altura de tus hombros. Apoya los pies y coloca las almohadillas contra la parte exterior de los brazos, justo por encima de los codos. Mantén los codos un poco flexionados y empieza con poco peso.",
    steps: ["Eleva los brazos de lado guiando con los codos y sin subir los hombros hacia las orejas. Llega aproximadamente a la altura de los hombros, o antes si no es cómodo.","Aprieta 1 s.","Vuelve en 2 s."],
    errors: ["Encoger el trapecio","Usar impulso","Rango corto"],
    query: "elevación lateral máquina técnica",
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
    setup: 'En el suelo, apoya los antebrazos con los codos debajo de los hombros y coloca las puntas de los pies firmes.',
    steps: ['Eleva las rodillas y mantén hombros, cadera y tobillos alineados.', 'Respira durante el esfuerzo. Apoya las rodillas con control al terminar.'],
    errors: ['Hundir la zona lumbar', 'Levantar demasiado la cadera', 'Contener la respiración'],
    query: 'plancha frontal antebrazos técnica',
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
}

export function videoSearchUrl(name: string, query?: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query ?? `${name} técnica correcta`)}`
}

/** Videos de YouTube verificados (existen y permiten insertarse). Sin entrada = enlace de búsqueda. */
export const VIDEOS: Record<string, string> = {
  'Press de pecho máquina horizontal': 'iKX82NwLArk',
  'Press banca inclinado mancuernas': 'sL6xN9EVDfE',
  'Press inclinado Smith': 'O8L2eiGejQs',
  'Fondos libres': 'R2n9TW9yHBo',
  'Remo unilateral banco en polea': 'C7rxEp-078I',
  'Remo pecho en banco mancuernas': '8hQ-mB5G0EE',
  'Jalón al pecho': 'Bhpcj8gFVJs',
  'Elevación posterior sentado': 'RG_41P2hP0s',
  'Elevación posterior cruzada polea baja': 'vO-cQxJjMDc',
  'Elevación lateral polea baja': 'OXLuvI4GF7E',
  'Press militar mancuernas': 'bTqxQNOxhXE',
  'Press militar Smith': 'pAcFnjAH-TA',
  'Elevación a mentón (trapecio)': '0iPRIc8ttWM',
  'Encogimiento de hombros mancuernas': 'nZMqsAbKuVE',
  'Curl martillo': 'mPvlpDWIoDA',
  'Curl martillo alterno de pie': 'RHdacbwKbTo',
  'Curl de pie polea a dos manos': 'oawJQjIDZOk',
  'Curl a una mano polea baja': '6zrTd3FCgDk',
  'Curl de bíceps sentado mancuernas': '96O5mvyblQM',
  'Curl concentrado en máquina': 'DufMqfRy2Gg',
  'Extensión tríceps polea alta (una mano)': 'dRkTreltpnc',
  'Prensa de piernas': 'ccDlOeZ90hs',
  'Sentadilla Smith': 'mrQRLWGdvNg',
  'Sentadilla búlgara': 'q398FG9-oXY',
  'Extensión de cuádriceps': 'MyeQ1zCcfas',
  'Curl femoral sentado': 'CBCPBnMzsMI',
  'Peso muerto rumano barra': '1-aX-gHduwI',
  'Encogimiento aductor': 'Bafpsi0ERiI',
  'Elevación gemelo máquina': 'HObKQtrmU9g',
  'Abdominales estilo bicicleta': 'dYxamPVcKvk',
}
