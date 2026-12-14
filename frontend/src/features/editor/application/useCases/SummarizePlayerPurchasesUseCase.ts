import type { PlayerState } from '../../domain/entities/strategy/PlayerState'
import type { PlayerAction } from '../../domain/valueObjects/PlayerAction'
import type { PlayerPurchaseSummary, PurchasedItem } from '../models/PlayerPurchase'

export interface SummarizePlayerPurchasesInput {
  readonly actions: readonly PlayerAction[]
  readonly playerId: string
  readonly currentState: PlayerState | null
  readonly nextState: PlayerState | null
}

function toPurchasedItem(action: PlayerAction): PurchasedItem | null {
  switch (action.type) {
    case 'buy_utility':
      return { kind: 'utility', id: action.utilityType, amount: action.amount ?? 1 }

    case 'buy_weapon':
      return { kind: 'weapon', id: action.weaponId, amount: 1 }

    case 'buy_armor':
      return { kind: 'armor', amount: 1 }

    case 'buy_helmet':
      return { kind: 'helmet', amount: 1 }

    case 'buy_defuse_kit':
      return { kind: 'defuseKit', amount: 1 }

    default:
      return null
  }
}

/**
 * Fasst die Kauf-Actions eines Spielers im aktuellen Schritt zusammen. Der
 * ausgegebene Betrag ergibt sich aus dem Unterschied zum Folgeschritt, weil ein
 * Schritt selbst den Zustand vor seinen Actions hält.
 */
export class SummarizePlayerPurchasesUseCase {
  execute({
    actions,
    playerId,
    currentState,
    nextState,
  }: SummarizePlayerPurchasesInput): PlayerPurchaseSummary | null {
    const items: PurchasedItem[] = []

    for (const action of actions) {
      if (action.playerId !== playerId) {
        continue
      }

      const item = toPurchasedItem(action)

      if (item) {
        items.push(item)
      }
    }

    if (items.length === 0) {
      return null
    }

    const spent =
      currentState && nextState ? Math.max(0, currentState.money - nextState.money) : null

    return { items, spent }
  }
}
