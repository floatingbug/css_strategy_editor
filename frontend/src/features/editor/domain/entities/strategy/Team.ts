import type { TeamPlayer } from './TeamPlayer'

export type TeamSide = 'T' | 'CT'

export class Team {
  constructor(
    readonly id: string,
    readonly side: TeamSide,
    readonly players: TeamPlayer[] = [],
  ) {}
}
