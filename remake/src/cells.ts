// Metres in the original game's x,z plane. Half-open cells include their low edge.
export const cellSize = 96
export function cell(x: number, z: number) {
  if (Math.abs(x) > Number.MAX_SAFE_INTEGER || Math.abs(z) > Number.MAX_SAFE_INTEGER ||
      !Number.isFinite(x) || !Number.isFinite(z)) throw new RangeError('Invalid position')
  return [Math.floor(x / cellSize), Math.floor(z / cellSize)] as const
}

export function windowAt(x: number, z: number) {
  const [i, j] = cell(x, z)
  const keys = [`${i},${j}`]
  for (let a = i - 1; a <= i + 1; a++)
    for (let b = j - 1; b <= j + 1; b++)
      if (a !== i || b !== j) keys.push(`${a},${b}`)
  return keys
}

// Keep the previous window available until all replacements are ready.
// A superseded request cannot publish its results, even if a loader ignores abort.
export class Stream<T> {
  private current = new Map<string, T>()
  private pending?: AbortController
  get resident(): ReadonlyMap<string, T> { return this.current }

  async move(x: number, z: number, load: (key: string, signal: AbortSignal) => Promise<T>) {
    const keys = windowAt(x, z)
    this.pending?.abort()
    const request = this.pending = new AbortController()
    try {
      const entries = await Promise.all(keys.map(async key => {
        const value = this.current.has(key) ? this.current.get(key)! : await load(key, request.signal)
        return [key, value] as const
      }))
      if (request.signal.aborted) return false
      this.current = new Map(entries)
      return true
    } catch (error) {
      if (request.signal.aborted) return false
      request.abort()
      throw error
    } finally {
      if (this.pending === request) this.pending = undefined
    }
  }
}
