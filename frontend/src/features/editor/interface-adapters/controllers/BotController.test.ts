import { describe, expect, it, vi } from 'vitest'
import { Point } from 'pixi.js'

import { Bot } from '../../domain/entities/strategy/Bot'
import { Position } from '../../domain/valueObjects/Position'
import { MapViewport } from '../../canvas/pixi/MapViewport'
import { BotController } from './BotController'

const viewport = new MapViewport(800, 450, 2048, 2048)

describe('BotController', () => {
  it('rechnet Punkte in normalisierte Positionen um', () => {
    const controller = new BotController({ bot: new Bot('bot-1', 'Enemy 1') })

    expect(controller.toNormalized(new Point(400, 225), viewport)).toEqual(new Position(0.5, 0.5))
  })

  it('klemmt Punkte außerhalb der Karte auf 0..1', () => {
    const controller = new BotController({ bot: new Bot('bot-1', 'Enemy 1') })

    expect(controller.toNormalized(new Point(-500, 900), viewport)).toEqual(new Position(0, 1))
  })

  it('übernimmt Step-Positionen und meldet sie über getPosition', () => {
    const controller = new BotController({ bot: new Bot('bot-1', 'Enemy 1') })
    const position = new Position(0.2, 0.3)

    controller.applyStepPosition(position)

    expect(controller.getPosition()).toBe(position)

    controller.applyStepPosition(null)

    expect(controller.getPosition()).toBeNull()
  })

  it('meldet die finale Position beim Commit', () => {
    const onBotPositionCommit = vi.fn()
    const controller = new BotController({ bot: new Bot('bot-1', 'Enemy 1'), onBotPositionCommit })
    const position = new Position(0.4, 0.6)

    controller.commit(position)

    expect(controller.getPosition()).toBe(position)
    expect(onBotPositionCommit).toHaveBeenCalledWith({ botId: 'bot-1', position })
  })

  it('liefert ID und Namen des Bots', () => {
    const controller = new BotController({ bot: new Bot('bot-1', 'Enemy 1') })

    expect(controller.botId).toBe('bot-1')
    expect(controller.botName).toBe('Enemy 1')
  })
})
