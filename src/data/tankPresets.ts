import type { UnitSystem } from '../types'
import { boxVolumeLitres, inchesToCm } from '../lib/units'

export interface TankPreset {
  id: string
  label: string
  system: UnitSystem
  lengthCm: number
  widthCm: number
  heightCm: number
}

const metric = (l: number, w: number, h: number): TankPreset => ({
  id: `m-${l}x${w}x${h}`,
  label: `${l} × ${w} × ${h} cm (${Math.round(boxVolumeLitres(l, w, h))} L)`,
  system: 'metric',
  lengthCm: l,
  widthCm: w,
  heightCm: h,
})

const imperial = (name: string, l: number, w: number, h: number): TankPreset => {
  const [lc, wc, hc] = [l, w, h].map(inchesToCm)
  return {
    id: `i-${l}x${w}x${h}`,
    label: `${name} (${l} × ${w} × ${h} in)`,
    system: 'imperial',
    lengthCm: lc,
    widthCm: wc,
    heightCm: hc,
  }
}

/** Common retail tank sizes. Imperial names follow the usual US labels. */
export const TANK_PRESETS: TankPreset[] = [
  metric(30, 30, 30),
  metric(45, 27, 30),
  metric(60, 30, 36),
  metric(60, 45, 45),
  metric(80, 35, 40),
  metric(90, 45, 45),
  metric(100, 40, 50),
  metric(120, 45, 50),
  metric(150, 50, 60),
  metric(180, 60, 60),
  imperial('5 gallon', 16, 8, 10),
  imperial('10 gallon', 20, 10, 12),
  imperial('20 gallon high', 24, 12, 16),
  imperial('20 gallon long', 30, 12, 12),
  imperial('29 gallon', 30, 12, 18),
  imperial('40 gallon breeder', 36, 18, 16),
  imperial('55 gallon', 48, 13, 21),
  imperial('75 gallon', 48, 18, 21),
  imperial('90 gallon', 48, 18, 24),
  imperial('125 gallon', 72, 18, 21),
]
