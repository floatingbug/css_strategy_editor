import type { Position } from '../value-objects/Position'

export class Player {
  constructor(
    readonly id: string,
    readonly mapId: string,
    readonly position: Position,
  ) {}
}
