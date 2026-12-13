import type { Bot } from './Bot'
import type { Step } from './Step'
import type { Team } from './Team'

/**
 * Eine Strategie besteht aus Team, Bots und mehreren Schritten.
 */
export class Strategy {
  constructor(
    readonly id: string,
    readonly name: string,
    readonly mapId: string,
    readonly team: Team,
    readonly bots: Bot[],
    readonly steps: Step[],
    readonly createdAt: string,
    readonly updatedAt: string,
    readonly version: number,
  ) {}

  /**
   * Der Schritt, den der Editor beim Öffnen anzeigt: der kleinste nach `order`.
   */
  get firstStep(): Step | null {
    return [...this.steps].sort((first, second) => first.order - second.order)[0] ?? null
  }
}
