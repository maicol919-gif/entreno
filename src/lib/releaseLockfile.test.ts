import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('package lock release metadata', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { name: string; version: string }
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8')) as {
    name: string
    version: string
    packages: Record<string, { name?: string; version?: string; resolved?: string }>
  }

  it('only uses the app release version for the lock root and the root package', () => {
    expect(lock.name).toBe(pkg.name)
    expect(lock.version).toBe(pkg.version)
    expect(lock.packages['']).toMatchObject({ name: pkg.name, version: pkg.version })
  })

  it('preserves npm dependency versions named by their exact resolved tarballs', () => {
    const mismatches: string[] = []
    let checked = 0
    for (const [path, entry] of Object.entries(lock.packages)) {
      if (!path || !entry.resolved?.startsWith('https://registry.npmjs.org/')) continue
      const tarball = new URL(entry.resolved).pathname.split('/').pop() ?? ''
      const packageName = tarball.match(/^(.+)-(\d+\.\d+\.\d+(?:[-+][\w.+-]+)?)\.tgz$/)
      if (!packageName) continue
      checked += 1
      if (entry.version !== packageName[2]) mismatches.push(path + ': ' + entry.version + ' ≠ ' + packageName[2])
    }
    expect(checked).toBeGreaterThan(100)
    expect(mismatches).toEqual([])
  })
})
