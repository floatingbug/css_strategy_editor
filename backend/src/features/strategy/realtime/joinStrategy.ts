import { AppError } from '../../../types/errors.js';
import type { AppSocket } from '../../../types/socket.js';
import services from '../services/index.js';
import { strategyRoom } from './messages.js';
import type { JoinStrategyResponse, StrategyRoomPayload } from './messages.js';

/**
 * Prüft den Zugriff auf die Strategie und tritt dem Echtzeit-Room bei.
 */
export default async function joinStrategy(
    socket: AppSocket,
    payload: StrategyRoomPayload,
    ack?: (response: JoinStrategyResponse) => void
): Promise<void> {
    const strategyId = typeof payload?.strategyId === 'string' ? payload.strategyId : '';

    if (!strategyId) {
        ack?.({ ok: false, error: 'Invalid payload' });
        return;
    }

    socket.data.strategyId = undefined;
    socket.data.mapId = undefined;

    try {
        const strategy = await services.getStrategy({
            strategyId,
            userId: socket.data.userId,
        });

        await socket.join(strategyRoom(strategyId));

        socket.data.strategyId = strategy.id;
        socket.data.mapId = strategy.mapId;
        ack?.({ ok: true });
    }
    catch (error) {
        const errorMessage = error instanceof AppError && error.status === 404
            ? 'Strategy not found'
            : 'Join failed';

        ack?.({ ok: false, error: errorMessage });
    }
}
