import { AppError } from '../../../types/errors.js';
import type { AppServer, AppSocket } from '../../../types/socket.js';
import { findCallout } from '../../map/services/findCallout.js';
import services from '../services/index.js';
import type { StrategyPosition } from '../types.js';
import { SocketEvent, strategyRoom } from './messages.js';
import type { BotMovePayload } from './messages.js';
import rejectBotMove from './rejectBotMove.js';
import { validateBotMovePayload } from './validateBotMove.js';

async function findCurrentPosition(
    payload: BotMovePayload,
    userId: string
): Promise<StrategyPosition | null> {
    try {
        const strategy = await services.getStrategy({
            strategyId: payload.strategyId,
            userId,
        });
        const step = strategy.steps.find((entry) => entry.id === payload.stepId);

        return step?.botPositions.find((entry) => entry.botId === payload.botId)?.position
            ?? null;
    }
    catch {
        return null;
    }
}

/**
 * Persistiert die finale Bot-Position und bestätigt sie allen Clients im Room.
 */
export default async function commitBotPosition(
    io: AppServer,
    socket: AppSocket,
    payload: BotMovePayload
): Promise<void> {
    const reason = validateBotMovePayload(payload);

    if (reason) {
        rejectBotMove(socket, payload, reason);
        return;
    }

    if (
        !socket.rooms.has(strategyRoom(payload.strategyId))
        || payload.strategyId !== socket.data.strategyId
    ) {
        rejectBotMove(socket, payload, 'Not joined to strategy');
        return;
    }

    try {
        const position = await services.commitBotPosition({
            strategyId: payload.strategyId,
            userId: socket.data.userId,
            stepId: payload.stepId,
            botId: payload.botId,
            position: payload.position,
        });
        const callout = socket.data.mapId
            ? findCallout(socket.data.mapId, position)
            : null;

        io.to(strategyRoom(payload.strategyId)).emit(SocketEvent.BotPositionUpdated, {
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

        rejectBotMove(socket, payload, message, currentPosition);
    }
}
