import { AppError } from '../../../types/errors.js';
import type { AppServer, AppSocket } from '../../../types/socket.js';
import { findCallout } from '../../map/services/findCallout.js';
import services from '../services/index.js';
import type { StrategyPosition } from '../types.js';
import { SocketEvent, strategyRoom } from './messages.js';
import type { PlayerMovePayload } from './messages.js';
import rejectPlayerMove from './rejectPlayerMove.js';
import { validatePlayerMovePayload } from './validatePlayerMove.js';

async function findCurrentPosition(
    payload: PlayerMovePayload,
    userId: string
): Promise<StrategyPosition | null> {
    try {
        const strategy = await services.getStrategy({
            strategyId: payload.strategyId,
            userId,
        });
        const step = strategy.steps.find((entry) => entry.id === payload.stepId);

        return step?.playerPositions.find((entry) => entry.playerId === payload.playerId)?.position
            ?? null;
    }
    catch {
        return null;
    }
}

/**
 * Persistiert die finale Position und bestätigt sie allen Clients im Room.
 */
export default async function commitPlayerPosition(
    io: AppServer,
    socket: AppSocket,
    payload: PlayerMovePayload
): Promise<void> {
    const reason = validatePlayerMovePayload(payload);

    if (reason) {
        rejectPlayerMove(socket, payload, reason);
        return;
    }

    if (
        !socket.rooms.has(strategyRoom(payload.strategyId))
        || payload.strategyId !== socket.data.strategyId
    ) {
        rejectPlayerMove(socket, payload, 'Not joined to strategy');
        return;
    }

    try {
        const position = await services.commitPlayerPosition({
            strategyId: payload.strategyId,
            userId: socket.data.userId,
            stepId: payload.stepId,
            playerId: payload.playerId,
            position: payload.position,
        });
        const callout = socket.data.mapId
            ? findCallout(socket.data.mapId, position)
            : null;

        io.to(strategyRoom(payload.strategyId)).emit(SocketEvent.PlayerPositionUpdated, {
            ...payload,
            position,
            callout: callout?.area.name ?? null,
            calloutMatchType: callout?.matchType ?? null,
            confirmed: true,
        });
    }
    catch (error) {
        const currentPosition = await findCurrentPosition(payload, socket.data.userId);
        const message = error instanceof AppError ? error.message : 'Move failed';

        rejectPlayerMove(socket, payload, message, currentPosition);
    }
}
