import { describe, expect, it } from 'vitest'

import { PlayerState } from '../../domain/entities/strategy/PlayerState'
import type { PlayerAction } from '../../domain/valueObjects/PlayerAction'
import { SummarizePlayerPurchasesUseCase } from './SummarizePlayerPurchasesUseCase'

function state(playerId: string, money: number): PlayerState {
  return new PlayerState(playerId, 100, 0, money, false, false, [], [], null)
}

describe('SummarizePlayerPurchasesUseCase', () => {
  const useCase = new SummarizePlayerPurchasesUseCase()

  it('fasst Utilities, Waffen und Ausrüstung des Spielers zusammen', () => {
    const actions: PlayerAction[] = [
      { type: 'buy_utility', playerId: 'player-1', utilityType: 'smoke' },
      { type: 'buy_utility', playerId: 'player-1', utilityType: 'flashbang', amount: 2 },
      { type: 'buy_weapon', playerId: 'player-1', weaponId: 'ak47' },
      { type: 'buy_armor', playerId: 'player-1' },
      { type: 'buy_helmet', playerId: 'player-1' },
      { type: 'buy_defuse_kit', playerId: 'player-1' },
    ]

    const summary = useCase.execute({
      actions,
      playerId: 'player-1',
      currentState: state('player-1', 800),
      nextState: state('player-1', 100),
    })

    expect(summary).toEqual({
      items: [
        { kind: 'utility', id: 'smoke', amount: 1 },
        { kind: 'utility', id: 'flashbang', amount: 2 },
        { kind: 'weapon', id: 'ak47', amount: 1 },
        { kind: 'armor', amount: 1 },
        { kind: 'helmet', amount: 1 },
        { kind: 'defuseKit', amount: 1 },
      ],
      spent: 700,
    })
  })

  it('ignoriert Actions anderer Spieler und Nicht-Kauf-Actions', () => {
    const actions: PlayerAction[] = [
      { type: 'throw_utility', playerId: 'player-1', utilityType: 'smoke' },
      { type: 'take_damage', playerId: 'player-1', healthDamage: 10, armorDamage: 0 },
      { type: 'buy_utility', playerId: 'player-2', utilityType: 'he' },
      { type: 'buy_utility', playerId: 'player-1', utilityType: 'he' },
    ]

    const summary = useCase.execute({
      actions,
      playerId: 'player-1',
      currentState: state('player-1', 800),
      nextState: state('player-1', 500),
    })

    expect(summary).toEqual({
      items: [{ kind: 'utility', id: 'he', amount: 1 }],
      spent: 300,
    })
  })

  it('liefert null, wenn der Spieler nichts gekauft hat', () => {
    const summary = useCase.execute({
      actions: [{ type: 'buy_utility', playerId: 'player-2', utilityType: 'he' }],
      playerId: 'player-1',
      currentState: state('player-1', 800),
      nextState: state('player-1', 800),
    })

    expect(summary).toBeNull()
  })

  it('lässt den Betrag ohne Folgeschritt offen', () => {
    const summary = useCase.execute({
      actions: [{ type: 'buy_utility', playerId: 'player-1', utilityType: 'smoke' }],
      playerId: 'player-1',
      currentState: state('player-1', 800),
      nextState: null,
    })

    expect(summary).toEqual({
      items: [{ kind: 'utility', id: 'smoke', amount: 1 }],
      spent: null,
    })
  })
})
