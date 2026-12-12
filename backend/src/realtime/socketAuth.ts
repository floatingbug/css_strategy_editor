import type { ExtendedError } from 'socket.io';
import config from '../config/index.js';
import type { AuthPayload } from '../types/auth.js';
import type { AppSocket } from '../types/socket.js';
import { verifyToken } from '../utils/jwt.js';

/**
 * Prüft den Access-Token aus dem Socket.IO-Handshake. Ohne gültigen Token
 * wird die Verbindung abgelehnt.
 */
export default function socketAuth(
    socket: AppSocket,
    next: (err?: ExtendedError) => void
): void {
    const token = socket.handshake.auth?.token;

    if (typeof token !== 'string' || token.length === 0) {
        next(new Error('Missing authorization token'));
        return;
    }

    try {
        const decoded = verifyToken(token, config.jwtAccessSecret) as AuthPayload;

        socket.data.userId = decoded.id;
        next();
    }
    catch {
        next(new Error('Invalid token'));
    }
}
