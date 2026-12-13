import { DEFAULT_PLAYER_COLOR } from '../../valueObjects/PlayerColor'

export class TeamPlayer {
  constructor(
    readonly id: string,
    readonly name: string,
    readonly color: string = DEFAULT_PLAYER_COLOR,
  ) {}
}
