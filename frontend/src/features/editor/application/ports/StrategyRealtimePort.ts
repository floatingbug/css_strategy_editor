import type { BotCallout } from '../models/BotCallout'
import type { BotMoveRejectedMessage } from '../models/BotMoveRejectedMessage'
import type { BotPositionUpdatedMessage } from '../models/BotPositionUpdatedMessage'
import type { MoveBotMessage } from '../models/MoveBotMessage'
import type { MovePlayerMessage } from '../models/MovePlayerMessage'
import type { PlayerCallout } from '../models/PlayerCallout'
import type { PlayerMoveRejectedMessage } from '../models/PlayerMoveRejectedMessage'
import type { PlayerPositionUpdatedMessage } from '../models/PlayerPositionUpdatedMessage'

/**
 * Echtzeit-Schnittstelle der Application. Der Port kennt keine konkrete
 * Kommunikationstechnologie; Socket.IO wird erst im Adapter verwendet.
 */
export interface StrategyRealtimePort {
  connect(): void
  disconnect(): void
  joinStrategy(strategyId: string): void
  leaveStrategy(strategyId: string): void
  movePlayer(message: MovePlayerMessage): void
  commitPlayerMove(message: MovePlayerMessage): void
  requestPlayerCallout(message: MovePlayerMessage): Promise<PlayerCallout | null>
  onPlayerPositionUpdated(listener: (message: PlayerPositionUpdatedMessage) => void): () => void
  onPlayerMoveRejected(listener: (message: PlayerMoveRejectedMessage) => void): () => void
  moveBot(message: MoveBotMessage): void
  commitBotMove(message: MoveBotMessage): void
  requestBotCallout(message: MoveBotMessage): Promise<BotCallout | null>
  onBotPositionUpdated(listener: (message: BotPositionUpdatedMessage) => void): () => void
  onBotMoveRejected(listener: (message: BotMoveRejectedMessage) => void): () => void
  onStrategyUpdated(listener: (strategyId: string) => void): () => void
}
