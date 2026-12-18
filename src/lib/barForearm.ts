import type { Exercise } from '../types'
import type { Guide } from '../data/guides'

// Bilateral cable-bar variants from the Alaksfit sequence. These are not aliases of one-arm or dumbbell movements.
export const BAR_FOREARM = [
  {
    "name": "Flexión de muñeca con barra en polea de pie",
    "setup": "De pie frente a la polea, sujeta la barra con las dos manos. Coloca los codos flexionados cerca del tronco, con el cable entrando desde arriba como en el reel.",
    "steps": [
      "Flexiona las muñecas en un recorrido corto, sin mover los codos.",
      "Vuelve despacio. Registra la carga indicada en la polea."
    ],
    "errors": [
      "Tirar con los hombros",
      "Compensar moviendo los codos"
    ]
  },
  {
    "name": "Extensión de muñeca con barra en polea de pie",
    "setup": "Coloca la polea abajo y ponte frente a ella. Sujeta la barra con las palmas hacia abajo y los codos cerca del cuerpo.",
    "steps": [
      "Eleva los nudillos sin levantar los codos.",
      "Baja con control. Registra la carga indicada en la polea."
    ],
    "errors": [
      "Flexionar el codo para subir",
      "Usar impulso"
    ]
  },
  {
    "name": "Rotación de antebrazo con barra en polea baja",
    "setup": "Frente a la polea baja, utiliza una barra de agarre libre, sin atar las manos. Mantén los codos cerca del tronco.",
    "steps": [
      "Cambia la orientación de las palmas con control y vuelve despacio.",
      "Usa solo el rango que permita tu agarre sin forzar la muñeca. Registra la carga indicada en la polea."
    ],
    "errors": [
      "Forzar el giro con una barra que no se mueve",
      "Mover el hombro para compensar"
    ]
  },
  {
    "name": "Flexión de muñeca con barra detrás del cuerpo en polea baja",
    "setup": "Ponte de espaldas a una polea baja. Sujeta la barra con las dos manos detrás de los muslos, con los brazos largos y sin tirar de los hombros hacia atrás.",
    "steps": [
      "Mueve la barra con las muñecas en un recorrido corto.",
      "Regresa despacio y conserva el agarre. Registra la carga indicada en la polea."
    ],
    "errors": [
      "Balancear el tronco",
      "Subir la barra doblando los codos"
    ]
  }
] satisfies Array<Guide & {name:string}>

export function missingBarForearm(catalog: readonly Pick<Exercise,'name'>[]) {
  const known = new Set(catalog.map(x=>x.name))
  return BAR_FOREARM.filter(x=>!known.has(x.name)).map(x=>({
    name:x.name, equipment:'Polea con barra', muscle_primary:'Antebrazo', muscles_secondary:[],
    load_type:'total' as const, min_increment_kg:0.5, rep_min:12, rep_max:15, rest_seconds:60,
    available:true, avoid_in_plans:true, fixed_note:'Variante bilateral opcional. Empieza con carga ligera y detente si aparece dolor.',
  }))
}
