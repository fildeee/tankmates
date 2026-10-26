import { describe, expect, it } from 'vitest'
import {
  boxVolumeLitres,
  celsiusToFahrenheit,
  cmToInches,
  flowFromDisplay,
  flowToDisplay,
  formatFlow,
  formatLength,
  formatTemperature,
  formatTemperatureRange,
  formatVolume,
  gallonsToLitres,
  gphToLph,
  inchesToCm,
  lengthFromDisplay,
  lengthToDisplay,
  litresToGallons,
  lphToGph,
  roundTo,
  volumeFromDisplay,
  volumeToDisplay,
} from './units'

describe('unit conversion', () => {
  it('converts lengths', () => {
    expect(inchesToCm(1)).toBeCloseTo(2.54)
    expect(cmToInches(60.96)).toBeCloseTo(24)
  })

  it('converts volumes using US gallons', () => {
    expect(gallonsToLitres(1)).toBeCloseTo(3.785, 3)
    expect(litresToGallons(378.5411784)).toBeCloseTo(100)
  })

  it('converts flow', () => {
    expect(gphToLph(100)).toBeCloseTo(378.54, 2)
    expect(lphToGph(378.5411784)).toBeCloseTo(100)
  })

  it('converts temperature', () => {
    expect(celsiusToFahrenheit(0)).toBe(32)
    expect(celsiusToFahrenheit(25)).toBe(77)
  })

  it('round-trips display values in both systems', () => {
    for (const units of ['metric', 'imperial'] as const) {
      expect(lengthFromDisplay(lengthToDisplay(75, units), units)).toBeCloseTo(75)
      expect(volumeFromDisplay(volumeToDisplay(112, units), units)).toBeCloseTo(112)
      expect(flowFromDisplay(flowToDisplay(650, units), units)).toBeCloseTo(650)
    }
    expect(lengthToDisplay(50, 'metric')).toBe(50)
  })
})

describe('boxVolumeLitres', () => {
  it('computes litres from centimetres', () => {
    expect(boxVolumeLitres(60, 30, 36)).toBeCloseTo(64.8)
  })

  it('returns 0 for missing or invalid dimensions', () => {
    expect(boxVolumeLitres(0, 30, 36)).toBe(0)
    expect(boxVolumeLitres(60, -1, 36)).toBe(0)
    expect(boxVolumeLitres(NaN, 30, 36)).toBe(0)
  })

  it('matches a standard 20 gallon long (30 x 12 x 12 in)', () => {
    const litres = boxVolumeLitres(inchesToCm(30), inchesToCm(12), inchesToCm(12))
    expect(litresToGallons(litres)).toBeCloseTo(18.7, 1)
  })
})

describe('formatting', () => {
  it('rounds to the requested decimals', () => {
    expect(roundTo(1.256, 2)).toBe(1.26)
    expect(roundTo(1.5)).toBe(2)
  })

  it('formats in the chosen unit system', () => {
    expect(formatLength(60, 'metric')).toBe('60 cm')
    expect(formatLength(60.96, 'imperial')).toBe('24 in')
    expect(formatVolume(54, 'metric')).toBe('54 L')
    expect(formatVolume(gallonsToLitres(20), 'imperial')).toBe('20 gal')
    expect(formatFlow(400, 'metric')).toBe('400 L/h')
    expect(formatFlow(gphToLph(100), 'imperial')).toBe('100 GPH')
    expect(formatTemperature(25, 'metric')).toBe('25 °C')
    expect(formatTemperature(25, 'imperial')).toBe('77 °F')
    expect(formatTemperatureRange(24, 26, 'metric')).toBe('24–26 °C')
    expect(formatTemperatureRange(24, 26, 'imperial')).toBe('75–79 °F')
    expect(formatTemperatureRange(25, 25, 'metric')).toBe('25 °C')
  })
})
