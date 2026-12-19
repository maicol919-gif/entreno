export interface GeneralWarmupStep {
  id: string
  label: string
  cue: string
  seconds: number
}

export interface GeneralWarmupPlan {
  minutes: 3 | 5
  focus?: 'leg-mobility' | 'shoulder-mobility'
  steps: GeneralWarmupStep[]
}

export interface GeneralWarmupInput {
  targetMinutes?: number | null
  legDay?: boolean
  shoulderDay?: boolean
  firstExerciseName?: string | null
  firstMuscle?: string | null
  routineGroups?: readonly string[] | null
  /** Stable number of previous sessions of this routine; not tied to calendar dates. */
  rotationIndex: number
}

type Focus = 'push' | 'pull' | 'lower' | 'mixed'
type Move = readonly [id: string, label: string, cue: string]

const pools: Record<Focus, readonly Move[]> = {
  push: [
    ['easy-press','Empuje al frente sin carga','De pie, coloca las manos frente al pecho, con las palmas enfrentadas y los codos por debajo de los hombros. Empuja las dos manos hacia delante sin bloquear los codos. Vuelve despacio al pecho, sin arquear la espalda.'],
    ['elbow-open','Abre y cierra los codos','De pie, deja los codos doblados delante de las costillas. Sepáralos un poco hacia los lados sin subirlos ni llevarlos detrás del cuerpo. Vuelve a acercarlos y repite sin rebotar.'],
    ['hands-extend','Extiende y flexiona los codos','De pie, pega los codos a los costados y dobla los brazos. Estira los antebrazos hacia abajo sin mover los codos ni bloquearlos. Dobla de nuevo con calma; mantén las manos sueltas.'],
    ['shoulder-roll','Círculos cortos de hombros','De pie y con los brazos sueltos, sube un poco ambos hombros, llévalos suavemente atrás y bájalos. Haz círculos pequeños; a mitad del minuto cambia el sentido. No gires el cuello.'],
    ['scap-push','Alcance corto al frente','De pie, deja los pies firmes y los codos bajos. Extiende una mano un poco al frente y vuelve; alterna con la otra. Mantén el tronco quieto y evita subir el hombro hacia la oreja.'],
    ['forearm-turn','Giros de antebrazos','De pie, dobla los codos y mantenlos pegados a los costados. Gira los antebrazos para mirar las palmas y luego el dorso de las manos. Muévete despacio sin retorcer las muñecas ni despegar los codos.'],
    ['wrist-open','Abre y cierra las manos','Con los codos bajos y las muñecas rectas, separa los dedos como un abanico. Cierra las manos sin apretar y vuelve a abrirlas. Mantén los hombros sueltos.'],
  ],
  pull: [
    ['easy-row','Remo corto sin carga','De pie, adelanta un poco las manos con las palmas enfrentadas. Dobla los codos y llévalos hacia las costillas, sin pasarlos de largo. Vuelve al frente despacio, con la espalda quieta.'],
    ['scap-glide','Junta y suelta los omóplatos','De pie, deja los brazos colgando. Acerca ligeramente los omóplatos entre sí sin sacar el pecho ni subir los hombros. Vuelve a soltarlos y repite sin forzar al final.'],
    ['easy-curl','Flexiona los codos sin carga','Coloca los brazos a los costados con las palmas hacia delante. Dobla los codos para acercar las manos al pecho sin balancearte. Baja despacio sin estirar del todo de golpe.'],
    ['shoulder-set','Sube y suelta los hombros','Con los brazos colgando, eleva ligeramente los hombros hacia las orejas. Haz una pausa corta y bájalos despacio a la posición inicial. No inclines la cabeza ni aprietes las manos.'],
    ['pull-turn','Giros suaves de palmas','Flexiona los codos con las manos frente a la cintura. Gira las palmas hacia arriba y luego hacia el suelo, moviendo solo el antebrazo. Mantén los codos bajos y vuelve al centro sin forzar.'],
    ['elbow-pull','Tirón alterno con codos bajos','Empieza con las manos un poco por delante y los codos bajos. Lleva un codo hacia las costillas sin girar el tronco y vuelve. Repite con el otro brazo, dejando el hombro suelto.'],
    ['grip-release','Estira y relaja los dedos','Deja los codos doblados y las muñecas rectas. Estira y separa los dedos un instante, luego vuelve a relajarlos. No cierres el puño con fuerza.'],
  ],
  lower: [
    ['ankle-rock','Talones y puntas','De pie, con los pies separados de forma cómoda, apoya el peso en la parte delantera y despega un poco los talones. Baja los talones y levanta las puntas sin mover los talones. Alterna despacio; puedes apoyarte para mantener el equilibrio.'],
    ['mini-squat','Sentadilla corta sin peso','Coloca los pies a un ancho cómodo. Lleva un poco la cadera atrás y dobla las rodillas apenas, con los talones en el suelo. Sube con calma y repite sin buscar profundidad.'],
    ['calf-rise','Elevación de talones','De pie, reparte el peso entre ambos pies. Eleva los dos talones a la vez sin saltar, haz una pausa breve y bájalos despacio. Puedes apoyarte ligeramente si lo necesitas.'],
    ['weight-shift','Cambia el peso entre los pies','Coloca los pies a un ancho cómodo y deja las rodillas sueltas. Lleva un poco más de peso hacia un pie sin despegar el otro. Regresa al centro y cambia de lado, sin inclinarte mucho.'],
    ['soft-knee','Flexiones cortas de rodillas','De pie y con ambos pies firmes, dobla un poco las rodillas como si bajaras unos centímetros. Vuelve a ponerte erguido sin bloquearlas bruscamente. Mantén los talones en el suelo.'],
    ['toe-lift','Elevación de puntas','Con los pies al ancho que te resulte cómodo, deja los talones apoyados. Levanta ambas puntas unos centímetros y bájalas despacio. Hazlo con apoyo ligero si pierdes estabilidad.'],
    ['stagger','Balanceo corto adelante y atrás','Adelanta un pie medio paso y deja ambos apoyados. Desplaza un poco el peso hacia delante y vuelve sobre el pie de atrás, sin forzar la cadera. A mitad del minuto, cambia el pie adelantado.'],
  ],
  mixed: [
    ['mixed-shoulders','Sube y relaja los hombros','De pie, con los brazos sueltos, sube un poco ambos hombros. Suéltalos lentamente hasta la posición natural, sin mover el cuello. Repite con un recorrido pequeño.'],
    ['mixed-ankles','Movilidad suave de tobillos','De pie y con los pies firmes, sube lentamente ambos talones. Haz una pausa corta arriba y baja con control. Puedes apoyarte con una mano si necesitas equilibrio.'],
    ['mixed-push','Empujes cortos al frente','Con los pies firmes, coloca ambas manos cerca del pecho. Empuja una mano hacia delante por debajo del hombro y vuelve. Alterna sin girar el cuerpo ni bloquear el codo.'],
    ['mixed-knees','Flexión corta de rodillas','De pie, deja los pies firmes y las rodillas sueltas. Flexiona un poco para bajar unos centímetros y vuelve a subir. Mantén el recorrido cómodo, sin prisa ni rebote.'],
    ['mixed-pull','Remo alterno sin peso','Adelanta ligeramente las manos con los codos bajos. Lleva un codo hacia las costillas y vuelve a extender el brazo. Alterna sin girar el tronco ni pasar el codo detrás del cuerpo.'],
    ['mixed-shift','Cambia el peso de lado a lado','De pie, separa los pies sin forzar la postura. Pasa parte del peso al pie derecho, vuelve al centro y repite a la izquierda. Mantén los dos pies en el suelo y el movimiento pequeño.'],
    ['mixed-wrists','Giros de palmas y manos','Flexiona los codos y colócalos junto al cuerpo. Gira ambos antebrazos para mirar primero las palmas y luego el dorso de las manos. Mantén las muñecas alineadas y las manos relajadas.'],
  ],
}

const legMobility: readonly Move[] = [
  ['ankle-knee-over-foot','Movilidad de tobillo con apoyo','Apoya una mano y adelanta un pie. Lleva la rodilla suavemente hacia los dedos sin levantar el talón. Haz 6–8 repeticiones por lado sin rebotes.'],
  ['hip-mobility-supported','Movilidad de cadera con apoyo','Apoya una mano y separa los pies a un ancho cómodo. Flexiona un poco una rodilla y lleva la cadera suavemente hacia ese lado. Vuelve al centro y cambia de lado, 5–6 veces por lado. Acorta el recorrido u omite el paso si sientes pinchazo.'],
]

const shoulderMobility: readonly Move[] = [
  ['warmup-cable-external-rotation','Rotación externa de hombro ligera','Coloca la polea a la altura del codo, con un agarre individual. Ponte de lado con el brazo que trabaja más lejos de la polea. Con el codo doblado y cerca del costado, lleva la mano hacia fuera sin girar el tronco; vuelve despacio. Haz 6–8 repeticiones por lado con carga mínima.'],
  ['warmup-cable-internal-rotation','Rotación interna de hombro ligera','Con la polea a la altura del codo, gira para que el brazo que trabaja quede más cerca de la máquina. Dobla el codo junto al costado y lleva la mano hacia el abdomen sin mover el codo. Vuelve despacio; haz 6–8 repeticiones por lado con carga mínima.'],
]

// Each entry is one fixed warmup, not a menu. The shorter plan uses its first three steps.
const [outerRotation, innerRotation] = shoulderMobility
const shoulderPresets = {
  press: [
    [pools.push[3], outerRotation, pools.push[0], innerRotation, pools.push[4]],
    [pools.push[4], innerRotation, pools.pull[1], outerRotation, pools.push[0]],
  ],
  raises: [
    [pools.push[1], outerRotation, pools.pull[1], innerRotation, pools.push[3]],
    [pools.pull[3], innerRotation, pools.push[4], outerRotation, pools.push[1]],
  ],
} satisfies Record<string, readonly (readonly Move[])[]>

function muscleFocus(muscle: string | null | undefined): Focus | null {
  const name = muscle?.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase() ?? ''
  if (/cuadrice|cuadricep|isquio|femoral|glute|gemelo|pantorrilla|aductor|abductor|tibial|pierna/.test(name)) return 'lower'
  if (/pecho|pectoral|hombro|deltoide|tricep/.test(name)) return 'push'
  if (/espalda|dorsal|bicep|trapecio|antebrazo/.test(name)) return 'pull'
  return null
}

const index = (value: number, size: number) => ((value % size) + size) % size

/** A short low-effort dynamic warmup is an app default, not a medical prescription or the uniquely optimal sequence.
 * General aerobic activity need not be mandatory (specific-only warmup is a studied option: PMID 25153744).
 */
export function buildGeneralWarmup({ targetMinutes, legDay, shoulderDay, firstExerciseName, firstMuscle, routineGroups, rotationIndex }: GeneralWarmupInput): GeneralWarmupPlan {
  const minutes = targetMinutes != null && targetMinutes < 90 ? 3 : 5
  const groups = [...new Set((routineGroups ?? []).map(muscleFocus).filter(focus => focus != null))]
  const focus: Focus = muscleFocus(firstMuscle) ?? (groups.length === 1 ? groups[0] : 'mixed')
  const secondary: Focus = groups.find(group => group !== focus) ?? focus
  const rotation = Number.isSafeInteger(rotationIndex) ? rotationIndex : 0
  if (legDay || focus === 'lower') {
    const pool = pools.lower
    const movements = [...legMobility, ...Array.from({ length: minutes - 2 }, (_, i) =>
      pool[(index(rotation, pool.length) * 2 + i) % pool.length])]
    return { minutes, focus: 'leg-mobility', steps: movements.map(([id, label, cue]) => ({ id, label, cue, seconds: 60 })) }
  }
  if (shoulderDay) {
    const family = /elevaci[oó]n|p[aá]jar|face[ -]pull|pec deck inverso/i.test(firstExerciseName ?? '') ? 'raises' : 'press'
    const presets = shoulderPresets[family]
    const movements = presets[index(rotation,presets.length)].slice(0,minutes)
    return { minutes, focus: 'shoulder-mobility', steps: movements.map(([id, label, cue]) => ({ id, label, cue, seconds: 60 })) }
  }
  const steps = Array.from({ length: minutes }, (_, i) => {
    const pool = pools[i % 2 === 0 || focus === 'mixed' ? focus : secondary]
    const [id, label, cue] = pool[(index(rotation, pool.length)*2 + i) % pool.length]
    return { id, label, cue, seconds: 60 }
  })
  return { minutes, steps }
}
