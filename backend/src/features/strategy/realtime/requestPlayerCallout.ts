import type { AppSocket } from '../../../types/socket.js';
import { findCallout } from '../../map/services/findCallout.js';
import { strategyRoom } from './messages.js';
import type { PlayerCalloutResponse, PlayerMovePayload } from './messages.js';
import { validatePlayerMovePayload } from './validatePlayerMove.js';

/**
 * Liefert den Callout für eine Position, ohne zu persistieren oder zu
 * broadcasten. Wird für die bereits geladene Startposition verwendet.
 */
export default function requestPlayerCallout(
    socket: AppSocket,
    payload: PlayerMovePayload,
    ack?: (response: PlayerCalloutResponse) => void
): void {
    if (!ack) {
        return;
    }

    const reason = validatePlayerMovePayload(payload);

    if (reason) {
        ack({ callout: null, calloutMatchType: null });
        return;
    }

    if (
        !socket.rooms.has(strategyRoom(payload.strategyId))
        || payload.strategyId !== socket.data.strategyId
        || !socket.data.mapId
    ) {
        ack({ callout: null, calloutMatchType: null });
        return;
    }

    const callout = findCallout(socket.data.mapId, payload.position);

    ack({
        callout: callout?.area.name ?? null,
        calloutMatchType: callout?.matchType ?? null,
    });
}
