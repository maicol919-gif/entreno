import assets from './warmupGuideAssets.json'
import type { AnimatedGuide } from './animatedGuides'

const byId: ReadonlyMap<string, string> = new Map(Object.entries(assets))

/** Solo demos del movimiento exacto. Los alias del catálogo comparten una toma cuando el gesto es idéntico. */
export function getWarmupGuide(id: string, label: string): AnimatedGuide | undefined {
  const slug = byId.get(id)
  if (!slug) return
  return {
    guideName: label,
    description: 'Demostración: ' + label,
    video: 'warmup-v1/' + slug + '.mp4',
    poster: 'warmup-v1/' + slug + '.webp',
    width: 512,
    height: 512,
  }
}
