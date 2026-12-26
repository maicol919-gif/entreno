/** Download only the intended owner's training tables, never auth or Salud data. */
export const TRAINING_BACKUP_TABLES = [
  ['exercises', ['id']], ['routine_days', ['id']], ['routine_items', ['id']],
  ['sessions', ['id']], ['sets', ['id']], ['session_exercise_notes', ['session_id', 'exercise_id']],
  ['cardio_logs', ['id']], ['body_weight', ['user_id', 'date']], ['settings', ['user_id']],
  ['exercise_feedback', ['id']],
] as const

export type TrainingBackupTable = typeof TRAINING_BACKUP_TABLES[number][0]
export type BackupRow = Record<string, unknown>
export type BackupPage = { rows: BackupRow[] | null; count: number | null; error: { message: string } | null }
type ReadPage = (table: TrainingBackupTable, keys: readonly string[], start: number, end: number) => Promise<BackupPage>

export async function collectTrainingBackup(account: string, readPage: ReadPage, sameAccount: () => Promise<boolean>, pageSize = 500) {
  if (!account || !Number.isSafeInteger(pageSize) || pageSize <= 0) throw new Error('No se pudo iniciar el respaldo.')
  const out: Record<string, BackupRow[]> = {}
  for (const [table, keys] of TRAINING_BACKUP_TABLES) {
    const rows: BackupRow[] = []
    const seen = new Set<string>()
    let expected: number | null = null
    while (true) {
      if (!await sameAccount()) throw new Error('La cuenta cambió durante el respaldo.')
      const result = await readPage(table, keys, rows.length, rows.length + pageSize - 1)
      if (!await sameAccount()) throw new Error('La cuenta cambió durante el respaldo.')
      if (result.error || !Array.isArray(result.rows) || result.count == null || !Number.isSafeInteger(result.count) || result.count < 0) {
        throw new Error('No se pudo leer ' + table + '.')
      }
      if (expected !== null && result.count !== expected) throw new Error('Los datos cambiaron durante el respaldo. Inténtalo de nuevo.')
      expected = result.count
      if (result.rows.length > pageSize || rows.length + result.rows.length > expected) throw new Error('No se pudo comprobar el respaldo de ' + table + '.')
      for (const row of result.rows) {
        if (row.user_id !== account || !keys.every(key => typeof row[key] === 'string' && row[key] !== '')) {
          throw new Error('No se pudo comprobar la propiedad o integridad de ' + table + '.')
        }
        const identity = JSON.stringify(keys.map(key => row[key]))
        if (seen.has(identity)) throw new Error('Los datos cambiaron durante el respaldo. Inténtalo de nuevo.')
        seen.add(identity)
        rows.push(row)
      }
      if (rows.length === expected) break
      if (!result.rows.length) throw new Error('El respaldo de ' + table + ' no está completo.')
    }
    out[table] = rows
  }
  if (!await sameAccount()) throw new Error('La cuenta cambió durante el respaldo.')
  return out
}
