import { existsSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ANIMATED_GUIDES, getAnimatedGuide } from './animatedGuides'
import { GUIDES } from './guides'

describe('guías animadas propias', () => {
  it('comparte el remo bilateral solo entre variantes compatibles del catálogo', () => {
    const row = getAnimatedGuide('Remo sentado en polea baja')
    expect(row).toBeDefined()
    for (const name of ['Remo sentado polea agarre neutro', 'Remo sentado a dos manos en polea baja']) {
      expect(getAnimatedGuide(name)).toBe(row)
    }
    expect(getAnimatedGuide('Remo Hammer máquina')?.video).toBe('hammer-machine-row-v1.mp4')
    expect(getAnimatedGuide('Remo Hammer máquina')).not.toBe(row)
    expect(getAnimatedGuide('Remo con mancuerna')).not.toBe(getAnimatedGuide('Remo a una mano con mancuerna'))
    expect(getAnimatedGuide('Aperturas en polea')).not.toBe(getAnimatedGuide('Pec deck (aperturas)'))
    expect(getAnimatedGuide('Crunch abdominal máquina')?.video).toBe('crunch-abdominal-maquina-v4.mp4')
    expect(getAnimatedGuide('Crunch abdominal máquina')?.variantNote).toContain('agarres altos')
    expect(getAnimatedGuide('Crunch abdominal en máquina')).toBe(getAnimatedGuide('Crunch abdominal máquina'))
    expect(getAnimatedGuide('Remo pecho en banco mancuernas')?.video).toBe('remo-pecho-apoyado-mancuernas-v2.mp4')
    expect(getAnimatedGuide('Remo pecho en banco mancuernas')).not.toBe(row)
    expect(getAnimatedGuide('Jalón al pecho')).not.toBe(row)
  })

  it('ofrece el martillo sentado en la misma ficha sin presentar el vídeo de pie como sentado', () => {
    expect(GUIDES['Curl martillo'].setup).toMatch(/Opción sentado:.*respaldo casi vertical.*palmas enfrentadas.*ambos brazos a la vez/)
    expect(getAnimatedGuide('Curl martillo')).toMatchObject({
      video: 'curl-martillo-bilateral-v2.mp4',
      variantNote: expect.stringContaining('bilateral de pie'),
    })
    expect(getAnimatedGuide('Curl martillo sentado')?.video).toBe('hammer-seated-neutral-bilateral-v1.mp4')
    expect(GUIDES['Curl martillo alterno de pie'].setup).not.toContain('Opción sentado')
    expect(getAnimatedGuide('Curl martillo alterno de pie')?.video).toBe('curl-martillo-alterno-de-pie-v2.mp4')
  })

  it('muestra la versión de face pull con el anclaje alineado con la cara', () => {
    expect(GUIDES['Face pull polea'].setup).toContain('altura de la cara')
    expect(getAnimatedGuide('Face pull polea')).toMatchObject({
      video: 'face-pull-cable-v2.mp4',
      poster: 'face-pull-cable-v2.webp',
      width: 512,
      height: 512,
    })
  })

  it('solo muestra las variantes de equipo, postura y agarre que realmente representa', () => {
    for (const incompatible of ['Hip thrust Smith', 'Jalón máquina unilateral', 'Elevación gemelo sentado']) {
      expect(getAnimatedGuide(incompatible), incompatible).toBeUndefined()
    }
    expect(getAnimatedGuide('Glute Trainer')?.variantNote).toContain('Nautilus')
    expect(getAnimatedGuide('Extensión tríceps polea alta (una mano)')?.variantNote).toContain('individual')
    expect(getAnimatedGuide('Curl de bíceps con barra Z')?.video).toBe('curl-biceps-barra-z-rigida-v3.mp4')
    expect(getAnimatedGuide('Curl de bíceps con barra Z')).not.toBe(getAnimatedGuide('Curl martillo'))
    expect(getAnimatedGuide('Elevación posterior mancuernas con apoyo')?.video).toBe('elevacion-posterior-apoyo-cuello-neutro-v3.mp4')
    expect(getAnimatedGuide('Elevación posterior mancuernas con apoyo')).not.toBe(getAnimatedGuide('Remo pecho en banco mancuernas'))
    expect(getAnimatedGuide('Extensión unilateral de cuádriceps')?.video).toBe('extension-unilateral-cuadriceps-control-v3.mp4')
    expect(getAnimatedGuide('Extensión unilateral de cuádriceps')).not.toBe(getAnimatedGuide('Extensión de cuádriceps'))
    expect(getAnimatedGuide('Curl de bíceps sentado mancuernas')?.video).toBe('curl-sentado-mancuernas-v2.mp4')
    expect(getAnimatedGuide('Curl de bíceps sentado mancuernas')).not.toBe(getAnimatedGuide('Curl inclinado mancuernas'))
    expect(getAnimatedGuide('Press sentado con mancuernas agarre neutro')?.video).toBe('press-sentado-neutro-recorrido-completo-v2.mp4')
    expect(getAnimatedGuide('Press sentado con mancuernas agarre neutro')).not.toBe(getAnimatedGuide('Press militar mancuernas'))
    expect(getAnimatedGuide('Extensión de tríceps tumbado con mancuernas')?.video).toBe('extension-triceps-tumbado-mancuernas-v2.mp4')
    expect(getAnimatedGuide('Extensión de tríceps tumbado con mancuernas')).not.toBe(getAnimatedGuide('Press francés barra Z'))
    expect(getAnimatedGuide("Sentadilla a banco con mancuerna")?.video).toBe('sentadilla-banco-mancuerna-v2.mp4')
    expect(getAnimatedGuide("Sentadilla a banco con mancuerna")).not.toBe(getAnimatedGuide("Sentadilla Smith"))
    expect(getAnimatedGuide("Aducción de cadera en polea")?.video).toBe('aduccion-cadera-polea-v2.mp4')
    expect(getAnimatedGuide("Aducción de cadera en polea")).not.toBe(getAnimatedGuide("Encogimiento aductor"))
    expect(getAnimatedGuide("Extensión de muñeca mancuerna sentado")?.video).toBe('extension-muneca-mancuerna-sentado-v2.mp4')
    expect(getAnimatedGuide("Extensión de muñeca mancuerna sentado")).not.toBe(getAnimatedGuide("Flexión de muñeca polea baja"))
    expect(getAnimatedGuide("Abducción de cadera de pie en polea")?.video).toBe('abduccion-cadera-polea-pie-v2.mp4')
    expect(getAnimatedGuide("Abducción de cadera de pie en polea")).not.toBe(getAnimatedGuide("Aducción de cadera en polea"))
    expect(getAnimatedGuide("Remo a una mano con mancuerna")?.video).toBe('remo-unilateral-mancuerna-v2.mp4')
    expect(getAnimatedGuide("Remo a una mano con mancuerna")).not.toBe(getAnimatedGuide("Remo unilateral banco en polea"))
    expect(getAnimatedGuide("Curl femoral sentado")?.video).toBe('curl-femoral-sentado-v2.mp4')
    expect(getAnimatedGuide("Curl femoral sentado")).not.toBe(getAnimatedGuide("Curl femoral unilateral sentado"))
    expect(getAnimatedGuide("Abductor máquina")?.video).toBe('abductor-maquina-v2.mp4')
    expect(getAnimatedGuide("Abductor máquina")).not.toBe(getAnimatedGuide("Encogimiento aductor"))
    expect(getAnimatedGuide("Sentadilla búlgara")?.video).toBe('sentadilla-bulgara-v2.mp4')
    expect(getAnimatedGuide("Sentadilla búlgara")).not.toBe(getAnimatedGuide("Sentadilla a banco con mancuerna"))
    expect(getAnimatedGuide("Sentadilla abierta con mancuerna")?.video).toBe('sentadilla-abierta-mancuerna-v2.mp4')
    expect(getAnimatedGuide("Sentadilla abierta con mancuerna")).not.toBe(getAnimatedGuide("Sentadilla abierta Smith"))
    expect(getAnimatedGuide("Curl a una mano polea baja")?.video).toBe('curl-una-mano-polea-baja-v2.mp4')
    expect(getAnimatedGuide("Curl a una mano polea baja")).not.toBe(getAnimatedGuide("Curl de pie polea a dos manos"))
    expect(getAnimatedGuide("Curl martillo en polea con cuerda")?.video).toBe('curl-martillo-polea-cuerda-v2.mp4')
    expect(getAnimatedGuide("Curl martillo en polea con cuerda")).not.toBe(getAnimatedGuide("Curl martillo"))
    expect(getAnimatedGuide("Curl concentrado con mancuerna")?.video).toBe('curl-concentrado-mancuerna-v2.mp4')
    expect(getAnimatedGuide("Curl concentrado con mancuerna")).not.toBe(getAnimatedGuide("Curl concentrado en máquina"))
    expect(getAnimatedGuide("Sentadilla Smith")?.video).toBe('sentadilla-smith-v3.mp4')
    expect(getAnimatedGuide("Sentadilla Smith")).not.toBe(getAnimatedGuide("Sentadilla abierta Smith"))
    expect(getAnimatedGuide("Curl predicador con barra Z")?.video).toBe('curl-predicador-barra-z-v3.mp4')
    expect(getAnimatedGuide("Curl predicador con barra Z")).not.toBe(getAnimatedGuide("Curl concentrado en máquina"))
    expect(getAnimatedGuide("Press francés barra Z")?.video).toBe('press-frances-barra-z-v2.mp4')
    expect(getAnimatedGuide("Press francés barra Z")).not.toBe(getAnimatedGuide("Extensión de tríceps tumbado con mancuernas"))
    expect(getAnimatedGuide("Elevación a mentón (trapecio)")?.video).toBe('elevacion-menton-barra-z-v2.mp4')
    expect(getAnimatedGuide("Subida a escalón bajo con apoyo")?.video).toBe('subida-escalon-bajo-apoyo-v3.mp4')
    expect(getAnimatedGuide("Hip thrust")?.video).toBe('hip-thrust-smith-v3.mp4')
    expect(getAnimatedGuide("Hip thrust")).not.toBe(getAnimatedGuide("Glute Trainer"))
    expect(getAnimatedGuide("Elevación posterior mancuernas")?.video).toBe('elevacion-posterior-mancuernas-pie-v2.mp4')
    expect(getAnimatedGuide("Elevación posterior mancuernas")).not.toBe(getAnimatedGuide("Elevación posterior mancuernas con apoyo"))
    expect(getAnimatedGuide("Curl concentrado en máquina")?.video).toBe('curl-concentrado-maquina-v2.mp4')
    expect(getAnimatedGuide("Curl concentrado en máquina")).not.toBe(getAnimatedGuide("Curl predicador con barra Z"))
    expect(getAnimatedGuide("Press inclinado Smith")?.video).toBe('press-inclinado-smith-v2.mp4')
    expect(getAnimatedGuide("Press inclinado Smith")).not.toBe(getAnimatedGuide("Press banca inclinado mancuernas"))
    expect(getAnimatedGuide("Fondos libres")?.video).toBe('fondos-asistidos-maquina-v2.mp4')
    expect(getAnimatedGuide("Flexión de muñeca polea baja")?.video).toBe('flexion-muneca-polea-baja-v2.mp4')
    expect(getAnimatedGuide("Flexión de muñeca polea baja")).not.toBe(getAnimatedGuide("Extensión de muñeca polea baja"))
    expect(getAnimatedGuide("Sentadilla abierta Smith")?.video).toBe('sentadilla-abierta-smith-v3.mp4')
    expect(getAnimatedGuide("Sentadilla abierta Smith")).not.toBe(getAnimatedGuide("Sentadilla Smith"))
    expect(getAnimatedGuide("Press cerrado con mancuernas")?.video).toBe('press-cerrado-mancuernas-v2.mp4')
    expect(getAnimatedGuide("Press cerrado con mancuernas")).not.toBe(getAnimatedGuide("Press plano con mancuernas"))
    expect(getAnimatedGuide("Elevación unilateral isométrica")?.video).toBe('elevacion-unilateral-isometrica-v2.mp4')
    expect(getAnimatedGuide("Elevación unilateral isométrica")).not.toBe(getAnimatedGuide("Elevación lateral mancuernas"))
    expect(getAnimatedGuide("Crunch en polea con cuerda")?.video).toBe('crunch-polea-cuerda-v2.mp4')
    expect(getAnimatedGuide("Crunch en polea con cuerda")).not.toBe(getAnimatedGuide("Crunch abdominal máquina"))
    expect(getAnimatedGuide("Press militar Smith")?.video).toBe('press-militar-smith-v3.mp4')
    expect(getAnimatedGuide("Press militar Smith")).not.toBe(getAnimatedGuide("Press inclinado Smith"))
    expect(getAnimatedGuide("Extensión de muñeca polea baja")?.video).toBe('extension-muneca-polea-baja-v2.mp4')
    expect(getAnimatedGuide("Extensión de muñeca polea baja")).not.toBe(getAnimatedGuide("Flexión de muñeca polea baja"))
    expect(getAnimatedGuide("Curl de pie polea a dos manos")?.video).toBe('curl-polea-baja-dos-manos-v2.mp4')
    expect(getAnimatedGuide("Curl de pie polea a dos manos")).not.toBe(getAnimatedGuide("Curl martillo en polea con cuerda"))
    expect(getAnimatedGuide("Sentadilla Perfect Squat")?.video).toBe('sentadilla-perfect-squat-v2.mp4')
    expect(getAnimatedGuide("Sentadilla Perfect Squat")).not.toBe(getAnimatedGuide("Sentadilla Smith"))
    expect(getAnimatedGuide("Dead bug (toques de talón)")?.video).toBe('dead-bug-toques-talon-v2.mp4')
    expect(getAnimatedGuide("Dead bug (toques de talón)")).not.toBe(getAnimatedGuide("Dead bug con deslizamiento de talón"))
    expect(getAnimatedGuide("Curl femoral unilateral sentado")?.video).toBe('curl-femoral-unilateral-sentado-v3.mp4')
    expect(getAnimatedGuide("Curl femoral unilateral sentado")).not.toBe(getAnimatedGuide("Curl femoral sentado"))
    expect(getAnimatedGuide("Encogimiento de hombros polea baja")?.video).toBe('encogimiento-hombros-polea-baja-v2.mp4')
    expect(getAnimatedGuide("Encogimiento de hombros polea baja")).not.toBe(getAnimatedGuide("Elevación a mentón (trapecio)"))
    expect(getAnimatedGuide("Curl inclinado mancuernas")?.video).toBe('curl-inclinado-mancuernas-v2.mp4')
    expect(getAnimatedGuide("Curl inclinado mancuernas")).not.toBe(getAnimatedGuide("Curl de bíceps sentado mancuernas"))
    expect(getAnimatedGuide("Remo unilateral banco en polea")?.video).toBe('remo-unilateral-banco-polea-v2.mp4')
    expect(getAnimatedGuide("Remo unilateral banco en polea")).not.toBe(getAnimatedGuide("Remo a una mano con mancuerna"))
    expect(getAnimatedGuide("Remo unilateral máquina")?.video).toBe('remo-unilateral-maquina-v2.mp4')
    expect(getAnimatedGuide("Remo unilateral máquina")).not.toBe(getAnimatedGuide("Remo unilateral banco en polea"))
    expect(getAnimatedGuide("Elevación posterior sentado")?.video).toBe('elevacion-posterior-sentado-recorrido-v3.mp4')
    expect(getAnimatedGuide("Elevación posterior sentado")).not.toBe(getAnimatedGuide("Elevación posterior mancuernas con apoyo"))
    expect(getAnimatedGuide("Gemelo en prensa")?.video).toBe('gemelo-prensa-matrix-v3.mp4')
    expect(getAnimatedGuide("Gemelo en prensa")?.variantNote).toContain('Matrix de plataforma fija')
    expect(GUIDES['Gemelo en prensa'].setup).toContain('sin bloquearlas')
    expect(getAnimatedGuide("Gemelo en prensa")).not.toBe(getAnimatedGuide("Prensa de piernas"))
    expect(getAnimatedGuide("Press inclinado con mancuernas agarre neutro")?.video).toBe('press-inclinado-mancuernas-neutro-v2.mp4')
    expect(getAnimatedGuide("Press inclinado con mancuernas agarre neutro")).not.toBe(getAnimatedGuide("Press banca inclinado mancuernas"))
    expect(getAnimatedGuide("Abdominales estilo bicicleta")?.video).toBe('abdominales-bicicleta-v2.mp4')
    expect(getAnimatedGuide("Abdominales estilo bicicleta")).not.toBe(getAnimatedGuide("Dead bug (toques de talón)"))
    expect(getAnimatedGuide('Curl martillo alterno de pie')?.video).toBe('curl-martillo-alterno-de-pie-v2.mp4')
    expect(getAnimatedGuide('Curl martillo alterno de pie')).not.toBe(getAnimatedGuide('Curl martillo'))
    expect(getAnimatedGuide('Peso muerto rumano con mancuernas')?.video).toBe('peso-muerto-rumano-mancuernas-v2.mp4')
    expect(getAnimatedGuide('Peso muerto rumano con mancuernas')).not.toBe(getAnimatedGuide('Peso muerto rumano barra'))
    expect(getAnimatedGuide('Press plano con mancuernas')?.video).toBe('press-plano-mancuernas-v3.mp4')
    expect(getAnimatedGuide('Press plano con mancuernas')).not.toBe(getAnimatedGuide('Press banca inclinado mancuernas'))
    expect(getAnimatedGuide('Elevación lateral mancuernas')?.video).toBe('elevacion-lateral-mancuernas-v2.mp4')
    expect(getAnimatedGuide('Elevación lateral mancuernas')).not.toBe(getAnimatedGuide('Elevación lateral polea baja'))
    expect(getAnimatedGuide('Extensión tríceps con cuerda')?.video).toBe('extension-triceps-cuerda-dos-manos-v2.mp4')
    expect(getAnimatedGuide('Extensión tríceps con cuerda')).not.toBe(getAnimatedGuide('Extensión tríceps polea alta (una mano)'))
    expect(getAnimatedGuide('Crunch')?.video).toBe('crunch-suelo-animado-v2.mp4')
    expect(getAnimatedGuide('Crunch abdominal máquina')?.video).toBe('crunch-abdominal-maquina-v4.mp4')
    expect(getAnimatedGuide('Crunch abdominal máquina')?.variantNote).toContain('agarres altos')
    expect(getAnimatedGuide('Jalón al pecho')?.video).toBe('jalon-al-pecho-v2.mp4')
    expect(getAnimatedGuide('Jalón al pecho agarre neutro')?.video).toBe('jalon-neutro-asas-visibles-v3.mp4')
    expect(getAnimatedGuide('Jalón al pecho agarre neutro')?.variantNote).toContain('palmas enfrentadas')
  })

  it('no confunde estabilidad ni pausas del core entre variantes', () => {
    expect(getAnimatedGuide('Plancha frontal')?.video).toBe('plancha-frontal-estable-v2.mp4')
    expect(getAnimatedGuide('Plancha frontal inclinada')?.video).toBe('plancha-frontal-inclinada-v2.mp4')
    expect(getAnimatedGuide('Plancha frontal inclinada')).not.toBe(getAnimatedGuide('Plancha frontal'))
    expect(getAnimatedGuide('Dead bug con deslizamiento de talón')?.video).toBe('dead-bug-deslizamiento-talon-v2.mp4')
    expect(getAnimatedGuide('Dead bug con deslizamiento de talón')).not.toBe(getAnimatedGuide('Dead bug (toques de talón)'))
    expect(getAnimatedGuide('Pallof press de pie')?.video).toBe('pallof-de-pie-vista-oblicua-v2.mp4')
    expect(getAnimatedGuide('Pallof press con pausa')?.video).toBe('pallof-pausa-vista-oblicua-v2.mp4')
    expect(getAnimatedGuide('Pallof press con pausa')?.variantNote).toContain('Pausa')
  })

  it.each([
    ['Giro ruso con kettlebell', 'giro-ruso-kettlebell-v1'],
    ['Rueda abdominal', 'rueda-abdominal-rodillas-v1'],
    ['Elevaciones de piernas colgado', 'elevaciones-piernas-colgado-v1'],
  ])('muestra la animación propia del core para %s', (name, stem) => {
    const guide = getAnimatedGuide(name)
    expect(guide?.video).toBe(stem + '.mp4')
    expect(guide?.poster).toBe(stem + '.webp')
    expect(guide?.description).toBeTruthy()
  })

  it('tiene archivos distintos para cada vídeo con su póster y guía escrita propios', () => {
    expect(ANIMATED_GUIDES.length).toBeGreaterThanOrEqual(23)
    expect(new Set(ANIMATED_GUIDES.map(g => g.video)).size).toBe(ANIMATED_GUIDES.length)
    expect(new Set(ANIMATED_GUIDES.map(g => g.poster)).size).toBe(ANIMATED_GUIDES.length)
    for (const row of ANIMATED_GUIDES) {
      expect(GUIDES[row.guideName]?.steps?.length ?? 0, row.guideName).toBeGreaterThan(0)
      for (const file of [row.video, row.poster]) {
        const path = new URL('../../public/exercise-guides/' + file, import.meta.url)
        expect(existsSync(path), file).toBe(true)
        expect(statSync(path).size, file).toBeLessThan(400 * 1024)
      }
    }
  })
})
