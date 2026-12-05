import assets from './animatedGuideAssets.json'

export interface AnimatedGuide {
  readonly guideName: string
  readonly video: string
  readonly poster: string
  readonly description: string
  readonly width: number
  readonly height: number
  readonly variantNote?: string
}

export const ANIMATED_GUIDES: readonly AnimatedGuide[] = assets

// Explicit compatibility only. An exercise from the same muscle group is not
// a substitute when the equipment, grip, or execution changes.
const byName = new Map<string, AnimatedGuide>()
for (const row of assets) {
  for (const name of [row.guideName, ...row.aliases]) {
    if (byName.has(name)) throw new Error(`Guía animada duplicada: ${name}`)
    byName.set(name, row)
  }
}

export function getAnimatedGuide(exerciseName: string): AnimatedGuide | undefined {
  return byName.get(exerciseName.trim().normalize('NFC'))
}
