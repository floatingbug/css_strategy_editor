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
}
