import type { AppSocket } from '../../../types/socket.js';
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

    if (!socket.rooms.has(strategyRoom(payload.strategyId))) {
        rejectPlayerMove(socket, payload, 'Not joined to strategy');
        return;
    }

    socket.to(strategyRoom(payload.strategyId)).emit(SocketEvent.PlayerPositionUpdated, {
        ...payload,
        callout: null,
        confirmed: false,
    });
}
