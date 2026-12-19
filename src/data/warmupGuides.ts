import assets from './warmupGuideAssets.json'
import type { AnimatedGuide } from './animatedGuides'

const byId: ReadonlyMap<string, string> = new Map(Object.entries(assets))

// Reserve the same space before the lazy video or its poster has loaded.
const nonSquareDimensions: Readonly<Record<string, readonly [number, number]>> = {
  'scap-push': [320, 512],
  'elbow-open': [512, 506],
  'scap-glide': [352, 512],
}

/** Solo demos del movimiento exacto. Los alias del catálogo comparten una toma cuando el gesto es idéntico. */
export function getWarmupGuide(id: string, label: string): AnimatedGuide | undefined {
  const slug = byId.get(id)
  if (!slug) return
  const [width, height] = nonSquareDimensions[slug] ?? [512, 512]
  return {
    guideName: label,
    description: 'Demostración: ' + label,
    video: 'warmup-v1/' + slug + '.mp4',
    poster: 'warmup-v1/' + slug + '.webp',
    width,
    height,
  }
}
