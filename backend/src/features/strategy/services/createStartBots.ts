import { randomUUID } from 'node:crypto';

import type { StrategyBot } from '../types.js';

/**
 * Erzeugt beim Anlegen einer Strategie einen Start-Bot pro Team-Spieler.
 * Die Namen sind bewusst neutral und werden im Editor nur angezeigt.
 */
export default function createStartBots(count: number): StrategyBot[] {
    const botCount = Math.max(Math.trunc(count), 0);

    return Array.from({ length: botCount }, (_, index) => ({
        id: `bot-${randomUUID()}`,
        name: `Bot ${index + 1}`,
    }));
}
