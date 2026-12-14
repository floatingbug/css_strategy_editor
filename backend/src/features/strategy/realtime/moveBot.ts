import type { AppSocket } from '../../../types/socket.js';
import { findCallout } from '../../map/services/findCallout.js';
import { SocketEvent, strategyRoom } from './messages.js';
import type { BotMovePayload } from './messages.js';
import rejectBotMove from './rejectBotMove.js';
import { validateBotMovePayload } from './validateBotMove.js';

/**
 * Überträgt eine nicht persistierte Bot-Vorschau an die anderen Clients im
 * Room. Der Sender erhält erst bei `bot:move:end` die verbindliche Position.
 */
export default function moveBot(socket: AppSocket, payload: BotMovePayload): void {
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

    const callout = socket.data.mapId
        ? findCallout(socket.data.mapId, payload.position)
        : null;

    socket.to(strategyRoom(payload.strategyId)).emit(SocketEvent.BotPositionUpdated, {
        ...payload,
        callout: callout?.area.name ?? null,
        calloutMatchType: callout?.matchType ?? null,
        confirmed: false,
    });
}
