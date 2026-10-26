import type { UnitSystem } from '../types'

export const CM_PER_INCH = 2.54
export const LITRES_PER_US_GALLON = 3.785411784

export const cmToInches = (cm: number) => cm / CM_PER_INCH
export const inchesToCm = (inches: number) => inches * CM_PER_INCH
export const litresToGallons = (litres: number) => litres / LITRES_PER_US_GALLON
export const gallonsToLitres = (gallons: number) => gallons * LITRES_PER_US_GALLON
/** Flow conversions share the volume ratio: L/h ↔ US gallons per hour. */
export const lphToGph = litresToGallons
export const gphToLph = gallonsToLitres
export const celsiusToFahrenheit = (c: number) => (c * 9) / 5 + 32

/** Volume of a rectangular box in litres (1 L = 1000 cm³). */
export function boxVolumeLitres(lengthCm: number, widthCm: number, heightCm: number): number {
  if (!(lengthCm > 0 && widthCm > 0 && heightCm > 0)) return 0
  return (lengthCm * widthCm * heightCm) / 1000
}

export function roundTo(value: number, decimals = 0): number {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

export interface UnitLabels {
  length: string
  volume: string
  flow: string
}

export function unitLabels(units: UnitSystem): UnitLabels {
  return units === 'metric'
    ? { length: 'cm', volume: 'L', flow: 'L/h' }
    : { length: 'in', volume: 'gal', flow: 'GPH' }
}

// Converters between the canonical metric values and whatever the user sees.
export const lengthToDisplay = (cm: number, units: UnitSystem) =>
  units === 'metric' ? cm : cmToInches(cm)
export const lengthFromDisplay = (value: number, units: UnitSystem) =>
  units === 'metric' ? value : inchesToCm(value)
export const volumeToDisplay = (litres: number, units: UnitSystem) =>
  units === 'metric' ? litres : litresToGallons(litres)
export const volumeFromDisplay = (value: number, units: UnitSystem) =>
  units === 'metric' ? value : gallonsToLitres(value)
export const flowToDisplay = (lph: number, units: UnitSystem) =>
  units === 'metric' ? lph : lphToGph(lph)
export const flowFromDisplay = (value: number, units: UnitSystem) =>
  units === 'metric' ? value : gphToLph(value)

/** Whole numbers for metric, one decimal for imperial (inches and gallons are coarser). */
const displayDecimals = (units: UnitSystem) => (units === 'metric' ? 0 : 1)

export function formatLength(cm: number, units: UnitSystem): string {
  return `${roundTo(lengthToDisplay(cm, units), displayDecimals(units))} ${unitLabels(units).length}`
}

export function formatVolume(litres: number, units: UnitSystem): string {
  return `${roundTo(volumeToDisplay(litres, units), displayDecimals(units))} ${unitLabels(units).volume}`
}

export function formatFlow(lph: number, units: UnitSystem): string {
  return `${Math.round(flowToDisplay(lph, units))} ${unitLabels(units).flow}`
}

export function formatTemperature(celsius: number, units: UnitSystem): string {
  return units === 'metric'
    ? `${roundTo(celsius, 1)} °C`
    : `${Math.round(celsiusToFahrenheit(celsius))} °F`
}

/** "24–26 °C" or "75–79 °F". */
export function formatTemperatureRange(minC: number, maxC: number, units: UnitSystem): string {
  const [min, max] = units === 'metric'
    ? [roundTo(minC, 1), roundTo(maxC, 1)]
    : [Math.round(celsiusToFahrenheit(minC)), Math.round(celsiusToFahrenheit(maxC))]
  return min === max ? `${min} ${units === 'metric' ? '°C' : '°F'}` : `${min}–${max} ${units === 'metric' ? '°C' : '°F'}`
}
