import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import config from '../config/index.js';
import registerStrategyRealtime from '../features/strategy/realtime/index.js';
import type { AppServer } from '../types/socket.js';
import logger from '../utils/logger.js';
import { setSocketServer } from './registry.js';
import socketAuth from './socketAuth.js';

/**
 * Erstellt den Socket.IO-Server am bestehenden HTTP-Server und registriert
 * Authentifizierung sowie die fachlichen Realtime-Handler.
 */
export default function createSocketServer(httpServer: HttpServer): AppServer {
    const cors = config.env === 'production'
        ? config.corsConfig.production
        : config.corsConfig.develop;

    const io: AppServer = new Server(httpServer, {
        cors: {
            origin: cors.origin,
            credentials: true,
            methods: ['GET', 'POST'],
        },
    });

    io.use(socketAuth);
    setSocketServer(io);

    io.on('connection', (socket) => {
        logger.debug({ socketId: socket.id, userId: socket.data.userId }, 'Socket connected');

        registerStrategyRealtime(io, socket);

        socket.on('disconnect', (reason) => {
            logger.debug({ socketId: socket.id, reason }, 'Socket disconnected');
        });
    });

    return io;
}
