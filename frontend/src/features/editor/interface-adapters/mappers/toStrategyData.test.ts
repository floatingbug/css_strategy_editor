import { describe, expect, it } from 'vitest'

import type { Strategy as StrategyDto } from '@/shared/api/types'

import { toStrategyData } from './toStrategyData'

function strategyDto(overrides: Partial<StrategyDto> = {}): StrategyDto {
  return {
    id: 'strategy-1',
    name: 'Dust2 Execute',
    mapId: 'de_dust2',
    team: {
      id: 'team-1',
      side: 'CT',
      players: [
        { id: 'player-1', name: 'Entry', color: '#38bdf8' },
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
        playerStates: [
          {
            playerId: 'player-1',
            health: 100,
            armor: 0,
            money: 800,
            helmet: false,
            defuseKit: false,
            weapons: [{ weaponId: 'glock', ammoInMagazine: 20, ammoInReserve: 120 }],
            utilities: [{ type: 'smoke', amount: 1 }],
            activeWeaponId: 'glock',
          },
        ],
        botStates: [],
        actions: [{ type: 'buy_weapon', playerId: 'player-1', weaponId: 'glock' }],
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

describe('toStrategyData', () => {
  it('wandelt den API-DTO in reine Strategiedaten um', () => {
    const dto = strategyDto()
    const data = toStrategyData(dto)

    expect(data).toEqual({
      id: 'strategy-1',
      name: 'Dust2 Execute',
      mapId: 'de_dust2',
      team: {
        id: 'team-1',
        side: 'CT',
        players: [
          { id: 'player-1', name: 'Entry', color: '#38bdf8' },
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
          playerStates: [
            {
              playerId: 'player-1',
              health: 100,
              armor: 0,
              money: 800,
              helmet: false,
              defuseKit: false,
              weapons: [{ weaponId: 'glock', ammoInMagazine: 20, ammoInReserve: 120 }],
              utilities: [{ type: 'smoke', amount: 1 }],
              activeWeaponId: 'glock',
            },
          ],
          botStates: [],
          actions: [{ type: 'buy_weapon', playerId: 'player-1', weaponId: 'glock' }],
        },
        {
          id: 'step-2',
          name: 'Execute',
          order: 2,
          playerPositions: [{ playerId: 'player-2', position: { x: 0.6, y: 0.4 } }],
          botPositions: [],
          utilities: [],
          playerStates: [],
          botStates: [],
          actions: [],
        },
      ],
      createdAt: '2026-12-12T10:00:00.000Z',
      updatedAt: '2026-12-12T11:00:00.000Z',
      version: 3,
    })
  })

  it('übernimmt keine DTO-Referenzen', () => {
    const dto = strategyDto()
    const data = toStrategyData(dto)

    expect(data).not.toBe(dto)
    expect(data.team).not.toBe(dto.team)
    expect(data.team.players).not.toBe(dto.team.players)
    expect(data.team.players[0]).not.toBe(dto.team.players[0])
    expect(data.bots).not.toBe(dto.bots)
    expect(data.bots[0]).not.toBe(dto.bots[0])
    expect(data.steps).not.toBe(dto.steps)
    expect(data.steps[0]).not.toBe(dto.steps[0])
    expect(data.steps[0]?.playerPositions).not.toBe(dto.steps[0]?.playerPositions)
    expect(data.steps[0]?.playerPositions[0]?.position).not.toBe(
      dto.steps[0]?.playerPositions[0]?.position,
    )
    expect(data.steps[0]?.utilities).not.toBe(dto.steps[0]?.utilities)
    expect(data.steps[0]?.utilities[0]).not.toBe(dto.steps[0]?.utilities[0])
    expect(data.steps[0]?.utilities[0]?.position).not.toBe(dto.steps[0]?.utilities[0]?.position)
  })

  it('übernimmt null-Spielerpositionen', () => {
    const data = toStrategyData(
      strategyDto({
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

    expect(data.steps[0]?.playerPositions[0]?.position).toBeNull()
  })

  it('übernimmt null-Botpositionen', () => {
    const data = toStrategyData(
      strategyDto({
        steps: [
          {
            id: 'step-1',
            name: 'Setup',
            order: 0,
            playerPositions: [],
            botPositions: [{ botId: 'bot-1', position: null }],
            utilities: [],
          },
        ],
      }),
    )

    expect(data.steps[0]?.botPositions[0]?.position).toBeNull()
  })

  it('wandelt leere Listen korrekt um', () => {
    const data = toStrategyData(
      strategyDto({
        bots: [],
        steps: [],
        team: { id: 'team-1', side: 'T', players: [] },
      }),
    )

    expect(data.bots).toEqual([])
    expect(data.steps).toEqual([])
    expect(data.team.players).toEqual([])
    expect(data.team.side).toBe('T')
  })
})
