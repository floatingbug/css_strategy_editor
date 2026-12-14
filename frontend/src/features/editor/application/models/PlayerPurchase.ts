import type { UtilityType } from '../../domain/valueObjects/Utility'

/**
 * Ein Posten, den ein Spieler im aktuellen Schritt gekauft hat. Die IDs werden
 * erst in der UI übersetzt, damit das Modell keine Texte kennt.
 */
export type PurchasedItem =
  | { readonly kind: 'utility'; readonly id: UtilityType; readonly amount: number }
  | { readonly kind: 'weapon'; readonly id: string; readonly amount: number }
  | { readonly kind: 'armor'; readonly amount: number }
  | { readonly kind: 'helmet'; readonly amount: number }
  | { readonly kind: 'defuseKit'; readonly amount: number }

/**
 * Zusammenfassung der Käufe eines Spielers. `spent` ist `null`, wenn sich der
 * Betrag nicht aus den Spielerzuständen ableiten lässt (kein Folgeschritt).
 */
export interface PlayerPurchaseSummary {
  readonly items: readonly PurchasedItem[]
  readonly spent: number | null
}
