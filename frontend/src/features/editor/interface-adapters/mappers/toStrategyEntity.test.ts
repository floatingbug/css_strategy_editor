import { describe, expect, it } from 'vitest'

import type { Strategy as StrategyDto } from '@/shared/api/types'

import { Bot } from '../../domain/entities/strategy/Bot'
import { Step } from '../../domain/entities/strategy/Step'
import { Strategy } from '../../domain/entities/strategy/Strategy'
import { Team } from '../../domain/entities/strategy/Team'
import { TeamPlayer } from '../../domain/entities/strategy/TeamPlayer'
import { BotPosition } from '../../domain/valueObjects/BotPosition'
import { PlayerPosition } from '../../domain/valueObjects/PlayerPosition'
import { Position } from '../../domain/valueObjects/Position'
import { toStrategyEntity } from './toStrategyEntity'

function strategyDto(overrides: Partial<StrategyDto> = {}): StrategyDto {
  return {
    id: 'strategy-1',
    name: 'Dust2 Execute',
    mapId: 'de_dust2',
    team: {
      id: 'team-1',
      side: 'CT',
      players: [
        { id: 'player-1', name: 'Entry' },
        { id: 'player-2', name: 'Support' },
      ],
    },
    bots: [{ id: 'bot-1', name: 'Bot 1' }],
    steps: [
      {
        id: 'step-1',
        name: 'Setup',
        order: 1,
        playerPositions: [{ playerId: 'player-1', position: { x: 0.25, y: 0.75 } }],
        botPositions: [{ botId: 'bot-1', position: { x: 0.5, y: 0.5 } }],
      },
      {
        id: 'step-2',
        name: 'Execute',
        order: 2,
        playerPositions: [{ playerId: 'player-2', position: { x: 0.6, y: 0.4 } }],
        botPositions: [],
      },
    ],
    createdAt: '2026-12-12T10:00:00.000Z',
    updatedAt: '2026-12-12T11:00:00.000Z',
    version: 3,
    ...overrides,
  }
}

describe('toStrategyEntity', () => {
  it('wandelt die vollständige Server-Strategie in Domain-Entities um', () => {
    const dto = strategyDto()
    const entity = toStrategyEntity(dto)

    expect(entity).toBeInstanceOf(Strategy)
    expect(entity.id).toBe('strategy-1')
    expect(entity.name).toBe('Dust2 Execute')
    expect(entity.mapId).toBe('de_dust2')
    expect(entity.createdAt).toBe(dto.createdAt)
    expect(entity.updatedAt).toBe(dto.updatedAt)
    expect(entity.version).toBe(3)

    expect(entity.team).toBeInstanceOf(Team)
    expect(entity.team.id).toBe('team-1')
    expect(entity.team.side).toBe('CT')
    expect(entity.team.players).toHaveLength(2)
    expect(entity.team.players[0]).toBeInstanceOf(TeamPlayer)
    expect(entity.team.players[0]?.name).toBe('Entry')
    expect(entity.team.players[1]?.name).toBe('Support')

    expect(entity.bots).toHaveLength(1)
    expect(entity.bots[0]).toBeInstanceOf(Bot)
    expect(entity.bots[0]?.name).toBe('Bot 1')

    expect(entity.steps).toHaveLength(2)
    expect(entity.steps[0]).toBeInstanceOf(Step)
    expect(entity.steps[0]?.id).toBe('step-1')
    expect(entity.steps[0]?.order).toBe(1)
    expect(entity.steps[1]?.id).toBe('step-2')

    expect(entity.steps[0]?.playerPositions[0]).toBeInstanceOf(PlayerPosition)
    expect(entity.steps[0]?.playerPositions[0]?.playerId).toBe('player-1')
    expect(entity.steps[0]?.playerPositions[0]?.position).toBeInstanceOf(Position)
    expect(entity.steps[0]?.playerPositions[0]?.position.x).toBeCloseTo(0.25)
    expect(entity.steps[0]?.playerPositions[0]?.position.y).toBeCloseTo(0.75)

    expect(entity.steps[0]?.botPositions[0]).toBeInstanceOf(BotPosition)
    expect(entity.steps[0]?.botPositions[0]?.botId).toBe('bot-1')
    expect(entity.steps[0]?.botPositions[0]?.position).toBeInstanceOf(Position)
  })

  it('übernimmt keine DTO-Referenzen', () => {
    const dto = strategyDto()
    const entity = toStrategyEntity(dto)

    expect(entity).not.toBe(dto)
    expect(entity.team).not.toBe(dto.team)
    expect(entity.team.players).not.toBe(dto.team.players)
    expect(entity.bots).not.toBe(dto.bots)
    expect(entity.steps).not.toBe(dto.steps)
    expect(entity.steps[0]).not.toBe(dto.steps[0])
    expect(entity.steps[0]?.playerPositions).not.toBe(dto.steps[0]?.playerPositions)
    expect(entity.steps[0]?.playerPositions[0]?.position).not.toBe(
      dto.steps[0]?.playerPositions[0]?.position,
    )
  })

  it('wandelt leere Listen korrekt um', () => {
    const entity = toStrategyEntity(
      strategyDto({
        bots: [],
        steps: [],
        team: { id: 'team-1', side: 'T', players: [] },
      }),
    )

    expect(entity.bots).toEqual([])
    expect(entity.steps).toEqual([])
    expect(entity.team.players).toEqual([])
    expect(entity.team.side).toBe('T')
  })
})
