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
    "setup": "Variante del reel de Alaksfit: frente a la polea baja, usa la barra con las dos palmas hacia arriba y los codos cerca del tronco. El nombre histórico se conserva; el movimiento es rodar la barra con dedos y muñecas, no girar las palmas hacia abajo.",
    "steps": [
      "Deja que la barra ruede de forma controlada hacia los dedos, sin perder el contacto ni soltarla.",
      "Cierra los dedos sobre la barra y flexiona las muñecas para recuperarla hacia las palmas, con un recorrido cómodo. Los codos pueden acompañar ligeramente, sin tirar con los hombros.",
      "Regresa despacio, mantén las palmas arriba y usa una carga ligera. Registra la carga indicada en la polea."
    ],
    "errors": [
      "Soltar la barra o forzar el giro del antebrazo",
      "Convertir el gesto en un curl con impulso o mover los hombros",
      "Continuar si aparece dolor"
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
