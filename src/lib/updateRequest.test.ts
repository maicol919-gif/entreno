import { describe, expect, it } from 'vitest'
import { exactAppScope, ownWorkboxCaches } from './updateRequest'
describe('PWA cache isolation',()=>{
  it('limits destructive fallback to exact Entreno Workbox cache names',()=>{
    const scope = exactAppScope('/entreno/','https://example.test')
    expect(scope).toBe('https://example.test/entreno/')
    const cacheNames=['workbox-precache-v2-'+scope,'workbox-runtime-'+scope,
      'workbox-precache-v2-https://example.test/','workbox-runtime-https://example.test/nutricion/',
      'unrelated-'+scope,'workbox-other-'+scope,'workbox-precache-v2-https://example.test/entreno/other/']
    expect(ownWorkboxCaches(cacheNames,scope)).toEqual(cacheNames.slice(0,2))
  })
})
