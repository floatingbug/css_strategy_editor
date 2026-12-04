import { beforeEach, describe, expect, it, vi } from 'vitest'

const pixiMock = vi.hoisted(() => {
  class Text {
    static instances: Text[] = []

    readonly text: string
    readonly style: Record<string, unknown>
    readonly position = { set: vi.fn() }
    readonly destroy = vi.fn()

    constructor(options: { text: string; style: Record<string, unknown> }) {
      this.text = options.text
      this.style = { ...options.style }
      Text.instances.push(this)
    }
  }

  return { Text }
})

vi.mock('pixi.js', () => ({ Text: pixiMock.Text }))

import { PlaceholderLabel } from './PlaceholderLabel'

describe('PlaceholderLabel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    pixiMock.Text.instances = []
  })

  it('erzeugt den Text mit dem Platzhalterinhalt und Stil', () => {
    new PlaceholderLabel('Kartenfläche')

    const text = pixiMock.Text.instances[0]!

    expect(text.text).toBe('Kartenfläche')
    expect(text.style).toMatchObject({
      fill: 0xdbe6f5,
      fontSize: 16,
      align: 'center',
      wordWrap: true,
    })
  })

  it('zentriert den Text und begrenzt den Zeilenumbruch', () => {
    const label = new PlaceholderLabel('Kartenfläche')

    label.layout(400, 200)

    const text = pixiMock.Text.instances[0]!

    expect(text.position.set).toHaveBeenCalledWith(200, 100)
    expect(text.style.wordWrapWidth).toBe(352)
  })

  it('begrenzt den Zeilenumbruch auf mindestens ein Pixel', () => {
    const label = new PlaceholderLabel('Kartenfläche')

    label.layout(20, 10)

    expect(pixiMock.Text.instances[0]!.style.wordWrapWidth).toBe(1)
  })

  it('zerstört den Text inklusive Stil', () => {
    const label = new PlaceholderLabel('Kartenfläche')

    label.destroy()

    expect(pixiMock.Text.instances[0]!.destroy).toHaveBeenCalledWith({ style: true })
  })
})
