import { describe, expect, it } from 'vitest'

import { getGridLines } from './gridLines'

describe('getGridLines', () => {
  it('berechnet die Linienpositionen im Abstand', () => {
    expect(getGridLines(400, 200, 64)).toEqual({
      vertical: [64, 128, 192, 256, 320, 384],
      horizontal: [64, 128, 192],
    })
  })

  it('liefert keine Linien, wenn die Fläche kleiner als der Abstand ist', () => {
    expect(getGridLines(64, 32, 64)).toEqual({ vertical: [], horizontal: [] })
  })

  it('liefert bei ungültigem Abstand keine Linien', () => {
    expect(getGridLines(400, 200, 0)).toEqual({ vertical: [], horizontal: [] })
    expect(getGridLines(400, 200, -64)).toEqual({ vertical: [], horizontal: [] })
  })

  it('legt keine Linie auf die rechte oder untere Kante', () => {
    expect(getGridLines(128, 128, 64)).toEqual({
      vertical: [64],
      horizontal: [64],
    })
  })
})
