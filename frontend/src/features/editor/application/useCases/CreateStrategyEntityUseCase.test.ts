import { describe, expect, it } from 'vitest'

import type { StrategyData } from '../models/StrategyData'
import { Bot } from '../../domain/entities/strategy/Bot'
import { Step } from '../../domain/entities/strategy/Step'
import { Strategy } from '../../domain/entities/strategy/Strategy'
import { Team } from '../../domain/entities/strategy/Team'
import { TeamPlayer } from '../../domain/entities/strategy/TeamPlayer'
import { BotPosition } from '../../domain/valueObjects/BotPosition'
import { PlayerPosition } from '../../domain/valueObjects/PlayerPosition'
import { Position } from '../../domain/valueObjects/Position'
import { Utility } from '../../domain/valueObjects/Utility'
import { CreateStrategyEntityUseCase } from './CreateStrategyEntityUseCase'

function strategyData(overrides: Partial<StrategyData> = {}): StrategyData {
  return {
    id: 'strategy-1',
    name: 'Dust2 Execute',
    mapId: 'de_dust2',
    team: {
      id: 'team-1',
      side: 'CT',
      players: [
        { id: 'player-1', name: 'Entry', color: '#38bdf8', utilities: ['smoke', 'flash'] },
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
        utilities: [
          { id: 'utility-1', type: 'smoke', position: { x: 0.4, y: 0.6 }, playerId: 'player-1' },
        ],
      },
      {
        id: 'step-2',
        name: 'Execute',
        order: 2,
        playerPositions: [{ playerId: 'player-2', position: { x: 0.6, y: 0.4 } }],
        botPositions: [],
        utilities: [],
      },
    ],
    createdAt: '2026-12-12T10:00:00.000Z',
    updatedAt: '2026-12-12T11:00:00.000Z',
    version: 3,
    ...overrides,
  }
}

describe('CreateStrategyEntityUseCase', () => {
  const useCase = new CreateStrategyEntityUseCase()

  it('erzeugt die vollständige Strategy-Entity', () => {
    const entity = useCase.execute(strategyData())

    expect(entity).toBeInstanceOf(Strategy)
    expect(entity.id).toBe('strategy-1')
    expect(entity.name).toBe('Dust2 Execute')
    expect(entity.mapId).toBe('de_dust2')
    expect(entity.version).toBe(3)

    expect(entity.team).toBeInstanceOf(Team)
    expect(entity.team.side).toBe('CT')
    expect(entity.team.players[0]).toBeInstanceOf(TeamPlayer)
    expect(entity.team.players[0]?.name).toBe('Entry')
    expect(entity.team.players[0]?.color).toBe('#38bdf8')
    expect(entity.team.players[0]?.utilities).toEqual(['smoke', 'flash'])
    expect(entity.team.players[1]?.color).toBe('#f59e0b')

    expect(entity.bots[0]).toBeInstanceOf(Bot)
    expect(entity.bots[0]?.name).toBe('Bot 1')

    expect(entity.steps[0]).toBeInstanceOf(Step)
    expect(entity.steps[0]?.playerPositions[0]).toBeInstanceOf(PlayerPosition)
    expect(entity.steps[0]?.playerPositions[0]?.position).toBeInstanceOf(Position)
    expect(entity.steps[0]?.playerPositions[0]?.position?.x).toBeCloseTo(0.25)
    expect(entity.steps[0]?.playerPositions[0]?.position?.y).toBeCloseTo(0.75)
    expect(entity.steps[0]?.botPositions[0]).toBeInstanceOf(BotPosition)
    expect(entity.steps[0]?.botPositions[0]?.position).toBeInstanceOf(Position)
    expect(entity.steps[0]?.utilities[0]).toBeInstanceOf(Utility)
    expect(entity.steps[0]?.utilities[0]?.type).toBe('smoke')
    expect(entity.steps[0]?.utilities[0]?.position).toBeInstanceOf(Position)
    expect(entity.steps[0]?.utilities[0]?.playerId).toBe('player-1')
  })

  it('erzeugt für null-Positionen keine Position', () => {
    const entity = useCase.execute(
      strategyData({
        steps: [
          {
            id: 'step-1',
            name: 'Setup',
            order: 0,
            playerPositions: [{ playerId: 'player-1', position: null }],
            botPositions: [],
            utilities: [],
          },
        ],
      }),
    )

    const position = entity.steps[0]?.playerPositions[0]

    expect(position).toBeInstanceOf(PlayerPosition)
    expect(position?.position).toBeNull()
  })

  it('erzeugt leere Listen korrekt', () => {
    const entity = useCase.execute(
      strategyData({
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
