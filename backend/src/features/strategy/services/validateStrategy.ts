import { AppError } from '../../../types/errors.js';
import type { StrategyInput, StrategyPosition } from '../types.js';
import applyPlayerActions from './applyPlayerActions.js';
import validateUtilities from './validateUtilities.js';
import { validateBotStates, validatePlayerStates } from './validateStates.js';

function assert(condition: unknown, message: string): asserts condition {
    if (!condition) {
        throw new AppError(400, message);
    }
}

function assertPosition(position: StrategyPosition, label: string): void {
    assert(
        Number.isFinite(position.x)
        && position.x >= 0
        && position.x <= 1
        && Number.isFinite(position.y)
        && position.y >= 0
        && position.y <= 1,
        `${label} muss normalisierte Koordinaten zwischen 0 und 1 enthalten`
    );
}

function assertUnique(values: string[], label: string): void {
    assert(new Set(values).size === values.length, `${label} müssen eindeutig sein`);
}

export default function validateStrategyInput(input: StrategyInput): void {
    assert(input.name.trim().length > 0, 'name darf nicht leer sein');
    assert(input.mapId.trim().length > 0, 'mapId darf nicht leer sein');

    assert(input.team.side === 'T' || input.team.side === 'CT', 'team.side ist ungültig');
    assertUnique(input.team.players.map((player) => player.id), 'Player-IDs');

    for (const player of input.team.players) {
        assert(player.id.trim().length > 0, 'Player-ID darf nicht leer sein');
        assert(player.name.trim().length > 0, 'Player-Name darf nicht leer sein');
    }

    assertUnique(input.bots.map((bot) => bot.id), 'Bot-IDs');

    for (const bot of input.bots) {
        assert(bot.id.trim().length > 0, 'Bot-ID darf nicht leer sein');
        assert(bot.name.trim().length > 0, 'Bot-Name darf nicht leer sein');
    }

    assertUnique(input.steps.map((step) => step.id), 'Step-IDs');
    assertUnique(input.steps.map((step) => String(step.order)), 'Step-Reihenfolge');

    const playerIds = new Set(input.team.players.map((player) => player.id));
    const botIds = new Set(input.bots.map((bot) => bot.id));

    for (const step of input.steps) {
        assert(step.id.trim().length > 0, 'Step-ID darf nicht leer sein');
        assert(step.name.trim().length > 0, 'Step-Name darf nicht leer sein');
        assert(Number.isInteger(step.order) && step.order >= 0, 'Step-order ist ungültig');

        assertUnique(
            step.playerPositions.map((entry) => entry.playerId),
            `Spielerpositionen in ${step.id}`
        );
        assertUnique(
            step.botPositions.map((entry) => entry.botId),
            `Bot-Positionen in ${step.id}`
        );

        for (const entry of step.playerPositions) {
            assert(playerIds.has(entry.playerId), `Unbekannter Spieler ${entry.playerId} in ${step.id}`);

            if (entry.position !== null) {
                assertPosition(entry.position, `Position von ${entry.playerId}`);
            }
        }

        for (const entry of step.botPositions) {
            assert(botIds.has(entry.botId), `Unbekannter Bot ${entry.botId} in ${step.id}`);

            if (entry.position !== null) {
                assertPosition(entry.position, `Position von ${entry.botId}`);
            }
        }

        validatePlayerStates(step.playerStates ?? [], playerIds, step.id);
        validateBotStates(step.botStates ?? [], botIds, step.id);

        validateUtilities(step.utilities ?? [], playerIds, step.id);

        applyPlayerActions({
            playerStates: step.playerStates ?? [],
            actions: step.actions ?? [],
        });
    }
}
