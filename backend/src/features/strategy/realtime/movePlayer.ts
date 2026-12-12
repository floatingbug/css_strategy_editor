import type { AppSocket } from '../../../types/socket.js';
import { findCallout } from '../../map/services/findCallout.js';
import { SocketEvent, strategyRoom } from './messages.js';
import type { PlayerMovePayload } from './messages.js';
import rejectPlayerMove from './rejectPlayerMove.js';
import { validatePlayerMovePayload } from './validatePlayerMove.js';

/**
 * Überträgt eine nicht persistierte Vorschau an die anderen Clients im Room.
 * Der Sender erhält erst bei `player:move:end` die verbindliche Position.
 */
export default function movePlayer(socket: AppSocket, payload: PlayerMovePayload): void {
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

    const callout = socket.data.mapId
        ? findCallout(socket.data.mapId, payload.position)
        : null;

    socket.to(strategyRoom(payload.strategyId)).emit(SocketEvent.PlayerPositionUpdated, {
        ...payload,
        callout: callout?.area.name ?? null,
        calloutMatchType: callout?.matchType ?? null,
        confirmed: false,
    });
}
