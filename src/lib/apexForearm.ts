import type { Exercise, LoadType } from '../types'
import type { Guide } from '../data/guides'

type ForearmVariant = { name: string; equipment: string; load: LoadType; reps: [number, number]; secondary?: string[]; guide: Guide }

export const apexForearm = [
  {name:'Rotación de antebrazo con mancuerna a una mano',equipment:'Mancuernas y banco',load:'per_hand',reps:[10,12],
   guide:{setup:'Apoya el antebrazo en el muslo o banco y deja libre la mano. Empieza con una mancuerna muy ligera.',
    steps:['Gira el antebrazo despacio hacia palma arriba y luego hacia palma abajo, hasta donde controles.', 'Mantén la muñeca recta y el codo quieto. Completa un lado y cambia.'],
    errors:['Doblar la muñeca para compensar','Forzar los extremos del giro']}},
  {name:'Curl inverso con barra Z',equipment:'Barra Z',load:'total',reps:[12,15],secondary:['Bíceps'],
   guide:{setup:'De pie, toma la barra Z con palmas hacia abajo y codos cerca del cuerpo.',
    steps:['Flexiona los codos sin doblar las muñecas.', 'Baja despacio, sin balancear el torso. Registra el peso total.'],
    errors:['Subir los hombros','Impulsar la barra con la espalda']}},
  {name:'Curl de muñeca neutro con mancuernas',equipment:'Mancuernas y banco',load:'per_hand',reps:[10,12],
   guide:{setup:'Apoya los antebrazos y deja las muñecas libres. Sujeta las mancuernas con pulgares hacia arriba.',
    steps:['Eleva suavemente el lado del pulgar sin girar las palmas.', 'Regresa despacio al punto inicial. Puedes hacer ambos lados a la vez.'],
    errors:['Girar la palma hacia arriba','Levantar los codos o forzar el recorrido']}},
  {name:'Extensión de muñeca con barra Z',equipment:'Barra Z y banco',load:'total',reps:[12,15],
   guide:{setup:'Apoya ambos antebrazos con las manos fuera del banco, palmas hacia abajo.',
    steps:['Eleva los nudillos sin levantar los antebrazos.', 'Baja con control. Registra el peso total.'],
    errors:['Levantar el codo','Cargar tanto que tengas que dar un tirón']}},
  {name:'Flexión de muñeca con barra Z',equipment:'Barra Z y banco',load:'total',reps:[12,15],
   guide:{setup:'Apoya ambos antebrazos con las manos fuera del banco, palmas hacia arriba.',
    steps:['Flexiona las muñecas sin levantar los antebrazos.', 'Regresa despacio hasta un rango cómodo. Registra el peso total.'],
    errors:['Abrir los dedos hasta perder el agarre','Levantar el codo']}},
] satisfies ForearmVariant[]

export const isApexForearm = (name: string) => apexForearm.some(ex => ex.name === name)

export function missingApexForearm(catalog: readonly Pick<Exercise,'name'>[]) {
  const names=new Set(catalog.map(e=>e.name))
  return apexForearm.filter(e=>!names.has(e.name)).map(e=>({
    name:e.name, equipment:e.equipment, muscle_primary:'Antebrazo', muscles_secondary: 'secondary' in e ? e.secondary : [],
    load_type:e.load,min_increment_kg:e.load==='per_hand'?1:2.5,rep_min:e.reps[0],rep_max:e.reps[1],rest_seconds:60,
    fixed_note:'Variante opcional. Empieza con una carga ligera y detente si aparece dolor.',
  }))
}
