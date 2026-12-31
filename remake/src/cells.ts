import {world} from './world.js'
// Metres in the original game's x,z plane. Half-open cells include their low edge.
export const cellSize = world.cellSize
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
  private centre?:readonly [number,number]
  private pending?: AbortController
  get resident(): ReadonlyMap<string, T> { return this.current }

  // The published window extends a full cell past the centre cell. Keep a
  // margin for the chassis and its next swept step even if loading stalls.
  covers(x:number,z:number,margin:number){
    if(!this.centre) return false
    const [i,j]=this.centre
    return x-margin>=(i-1)*cellSize&&x+margin<(i+2)*cellSize&&
      z-margin>=(j-1)*cellSize&&z+margin<(j+2)*cellSize
  }

  async move(x: number, z: number, load: (key: string, signal: AbortSignal) => Promise<T>, publish?:()=>void,background?:Promise<void>) {
    const keys = windowAt(x, z)
    this.pending?.abort()
    const request = this.pending = new AbortController()
    try {
      const [entries] = await Promise.all([Promise.all(keys.map(async key => {
        const value = this.current.has(key) ? this.current.get(key)! : await load(key, request.signal)
        return [key, value] as const
      })),background])
      if (request.signal.aborted) return false
      const previous=this.current,centre=this.centre
      this.current=new Map(entries)
      this.centre=cell(x,z)
      // Publish synchronously. A rejected candidate must leave coverage on
      // the window whose collision and meshes are still active.
      try{publish?.()}
      catch(error){
        this.current=previous
        this.centre=centre
        throw error
      }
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
