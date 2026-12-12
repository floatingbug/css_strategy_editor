import type { AppServer, AppSocket } from '../../../types/socket.js';
import { SocketEvent, strategyRoom } from './messages.js';
import commitPlayerPosition from './commitPlayerPosition.js';
import joinStrategy from './joinStrategy.js';
import movePlayer from './movePlayer.js';
import requestPlayerCallout from './requestPlayerCallout.js';

export default function registerStrategyRealtime(io: AppServer, socket: AppSocket): void {
    socket.on(SocketEvent.JoinStrategy, (payload, ack) => {
        void joinStrategy(socket, payload, ack);
    });

    socket.on(SocketEvent.LeaveStrategy, (payload) => {
        if (typeof payload?.strategyId === 'string' && payload.strategyId) {
            void socket.leave(strategyRoom(payload.strategyId));

            if (socket.data.strategyId === payload.strategyId) {
                socket.data.strategyId = undefined;
                socket.data.mapId = undefined;
            }
        }
    });

    socket.on(SocketEvent.PlayerMove, (payload) => {
        movePlayer(socket, payload);
    });

    socket.on(SocketEvent.PlayerMoveEnd, (payload) => {
        void commitPlayerPosition(io, socket, payload);
    });

    socket.on(SocketEvent.PlayerCalloutRequest, (payload, ack) => {
        requestPlayerCallout(socket, payload, ack);
    });
}
