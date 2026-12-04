import { Text } from 'pixi.js'

import { LABEL_COLOR, LABEL_HORIZONTAL_PADDING, MIN_SIZE } from './constants'

/**
 * Platzhaltertext der Kartenfläche. Kapselt das Pixi-Text-Objekt und dessen Layout.
 */
export class PlaceholderLabel {
  readonly displayObject: Text

  constructor(text: string) {
    this.displayObject = new Text({
      text,
      anchor: 0.5,
      style: {
        fill: LABEL_COLOR,
        fontFamily: 'Instrument Sans Variable, system-ui, sans-serif',
        fontSize: 16,
        align: 'center',
        wordWrap: true,
      },
    })
  }

  layout(width: number, height: number): void {
    this.displayObject.style.wordWrapWidth = Math.max(width - LABEL_HORIZONTAL_PADDING, MIN_SIZE)
    this.displayObject.position.set(width / 2, height / 2)
  }

  destroy(): void {
    this.displayObject.destroy({ style: true })
  }
}
