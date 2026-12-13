import { getSocketServer } from '../../../realtime/registry.js';
import { SocketEvent, strategyRoom } from './messages.js';

/**
 * Meldet anderen Clients, dass sich die gemeinsame Strategie geändert hat.
 * Die Clients laden den aktuellen Stand anschließend über die HTTP-API.
 */
export default function notifyStrategyUpdated(strategyId: string): void {
    getSocketServer()?.to(strategyRoom(strategyId)).emit(SocketEvent.StrategyUpdated, {
        strategyId,
    });
}
