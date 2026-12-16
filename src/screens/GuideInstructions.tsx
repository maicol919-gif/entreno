import type { ReactNode } from 'react'
import type { Guide } from '../data/guides'

/** Use the same complete setup and execution notes in the workout and the library. */
export default function GuideInstructions({guide,details}: {guide:Guide;details?:ReactNode}) {
  return <>
    <h4>Preparación</h4>
    <p>{guide.setup}</p>
    {details}
    <h4>Ejecución paso a paso</h4>
    <ol>{guide.steps.map((step,index)=><li key={index}>{step}</li>)}</ol>
    <h4>Evita</h4>
    <ul>{guide.errors.map((error,index)=><li key={index}>{error}</li>)}</ul>
  </>
}
