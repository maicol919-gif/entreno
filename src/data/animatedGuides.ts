export interface AnimatedGuide {
  readonly guideName: string
  readonly video: string
  readonly poster: string
  readonly description: string
  readonly width: number
  readonly height: number
}

const seatedCableRow: AnimatedGuide = {
  guideName: 'Remo sentado en polea baja',
  video: 'remo-polea-baja-v1.mp4',
  poster: 'remo-polea-baja-v1.webp',
  description: 'Remo sentado a dos manos con agarre neutro. El agarre va al abdomen y vuelve lentamente sin mover el torso.',
  width: 640,
  height: 628,
}

const byName = new Map([
  [seatedCableRow.guideName, seatedCableRow],
  ['Remo sentado polea agarre neutro', seatedCableRow],
  ['Remo sentado a dos manos en polea baja', seatedCableRow],
])

export function getAnimatedGuide(exerciseName: string): AnimatedGuide | undefined {
  return byName.get(exerciseName.trim())
}
