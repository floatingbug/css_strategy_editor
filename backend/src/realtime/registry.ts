import type { AppServer } from '../types/socket.js';

let server: AppServer | null = null;

/**
 * Hält den laufenden Socket.IO-Server für HTTP-Handler bereit, die fachliche
 * Änderungen an andere Clients im selben Strategy-Room melden müssen.
 */
export function setSocketServer(io: AppServer): void {
    server = io;
}

export function getSocketServer(): AppServer | null {
    return server;
}
