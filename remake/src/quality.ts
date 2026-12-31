export type QualityLevel = 'low' | 'medium' | 'high' | 'ultra'
export const qualityOrder: readonly QualityLevel[] = ['low', 'medium', 'high', 'ultra']

export interface QualityPreset {
  level: QualityLevel
  label: string
  shadowCascades: 0 | 2 | 3
  heroShadows: 0 | 1 | 2
  shadowMapSize: number
  shadowMaxFar: number
  shadowSplits: readonly number[]
  shadowRadius: number
  lod1Build: number
  lod1Keep: number
  lod2Build: number
  lod2Keep: number
  impostorRadius: number
  treeLod0Enter: number
  treeLod0Exit: number
  propScale: number
  sprigMaxDistance: number
  grassReach: number
  grassLimit: number
  actorScale: number
  aoDefault: boolean
  bloomDefault: boolean
}

export const qualityPresets: Record<QualityLevel, QualityPreset> = {
  low: {
    level: 'low',
    label: 'Low',
    shadowCascades: 0,
    heroShadows: 0,
    shadowMapSize: 1024,
    shadowMaxFar: 130,
    shadowSplits: [1],
    shadowRadius: 1.5,
    lod1Build: 3,
    lod1Keep: 4,
    lod2Build: 9,
    lod2Keep: 11,
    impostorRadius: 5,
    treeLod0Enter: 55,
    treeLod0Exit: 65,
    propScale: 0.65,
    sprigMaxDistance: 45,
    grassReach: 18,
    grassLimit: 700,
    actorScale: 0.7,
    aoDefault: false,
    bloomDefault: false,
  },
  medium: {
    level: 'medium',
    label: 'Medium',
    shadowCascades: 2,
    heroShadows: 1,
    shadowMapSize: 1024,
    shadowMaxFar: 190,
    shadowSplits: [0.18, 1],
    shadowRadius: 1.75,
    lod1Build: 4,
    lod1Keep: 5,
    lod2Build: 11,
    lod2Keep: 13,
    impostorRadius: 7,
    treeLod0Enter: 72,
    treeLod0Exit: 84,
    propScale: 0.85,
    sprigMaxDistance: 65,
    grassReach: 25,
    grassLimit: 1400,
    actorScale: 0.85,
    aoDefault: false,
    bloomDefault: false,
  },
  high: {
    level: 'high',
    label: 'High',
    shadowCascades: 2,
    heroShadows: 2,
    shadowMapSize: 1536,
    shadowMaxFar: 225,
    shadowSplits: [0.16, 1],
    shadowRadius: 2,
    lod1Build: 5,
    lod1Keep: 6,
    lod2Build: 13,
    lod2Keep: 15,
    impostorRadius: 9,
    treeLod0Enter: 90,
    treeLod0Exit: 105,
    propScale: 1,
    sprigMaxDistance: 85,
    grassReach: 32,
    grassLimit: 2100,
    actorScale: 1,
    aoDefault: false,
    bloomDefault: false,
  },
  ultra: {
    level: 'ultra',
    label: 'Ultra',
    shadowCascades: 3,
    heroShadows: 2,
    shadowMapSize: 1536,
    shadowMaxFar: 310,
    shadowSplits: [0.10, 0.32, 1],
    shadowRadius: 2.5,
    lod1Build: 6,
    lod1Keep: 7,
    lod2Build: 15,
    lod2Keep: 17,
    impostorRadius: 11,
    treeLod0Enter: 120,
    treeLod0Exit: 138,
    propScale: 1.25,
    sprigMaxDistance: 115,
    grassReach: 42,
    grassLimit: 2100,
    actorScale: 1.25,
    aoDefault: true,
    bloomDefault: true,
  },
}

export function parseQuality(search: string): QualityLevel | undefined {
  const value = new URLSearchParams(search).get('quality')?.toLowerCase()
  if (value === 'low' || value === 'medium' || value === 'high' || value === 'ultra') return value
  return undefined
}

export function createDynamicScaler(options?: { minScale?: number; steps?: readonly number[] }) {
  const minScale = options?.minScale ?? 0.5
  const steps = options?.steps ?? [0.65, 0.72, 0.80, 0.90, 1.0]
  let scale = 1
  let ema = 0
  let over = 0
  let under = 0
  let cooldown = 0
  return {
    get scale() {
      return scale
    },
    reset(nextScale = 1) {
      scale = Math.max(minScale, Math.min(1, nextScale))
      ema = 0
      over = 0
      under = 0
      cooldown = 0
    },
    sample(frameMs: number, dtSec: number, maxScale: number, enabled: boolean): number {
      const cap = Math.max(minScale, Math.min(1, maxScale))
      if (!enabled) {
        scale = cap
        over = 0
        under = 0
        return scale
      }
      if (scale > cap) scale = cap
      if (!(frameMs > 0 && frameMs < 45)) return scale
      ema = ema === 0 ? frameMs : ema * 0.88 + frameMs * 0.12
      cooldown += Math.max(0, dtSec)
      if (ema > 17.5) {
        over++
        under = 0
        if (over >= 20 && cooldown >= 1.5) {
          let lower = minScale
          for (let i = steps.length - 1; i >= 0; i--) {
            if (steps[i]! < scale - 0.005) {
              lower = Math.max(minScale, steps[i]!)
              break
            }
          }
          scale = lower
          over = 0
          cooldown = 0
        }
      } else if (ema < 13.0) {
        under++
        over = 0
        if (under >= 45 && cooldown >= 2.5) {
          let higher = cap
          for (let i = 0; i < steps.length; i++) {
            if (steps[i]! > scale + 0.005) {
              higher = Math.min(cap, steps[i]!)
              break
            }
          }
          scale = higher
          under = 0
          cooldown = 0
        }
      } else {
        over = Math.max(0, over - 1)
        under = Math.max(0, under - 1)
      }
      return scale
    },
  }
}
