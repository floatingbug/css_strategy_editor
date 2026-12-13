import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ObjectId } from 'mongodb';

import migrateStrategyDocument from '../scripts/migrateStrategyDocument.js';
import type { LegacyStrategyDocument } from '../scripts/migrateStrategyDocument.js';

const now = new Date();

function legacyDocument(): LegacyStrategyDocument {
    return {
        _id: 'strategy-1',
        ownerId: new ObjectId(),
        name: 'Legacy',
        mapId: 'de_mirage',
        team: {
            id: 'team-1',
            side: 'T',
            players: [
                {
                    id: 'player-1',
                    name: 'Alice',
                    color: '#f59e0b',
                    utilities: ['smoke', 'flash'],
                },
            ],
        },
        bots: [{ id: 'bot-1', name: 'CT 1' }],
        steps: [
            {
                id: 'step-1',
                name: 'Setup',
                order: 0,
                playerPositions: [{ playerId: 'player-1', position: { x: 0.2, y: 0.3 } }],
                botPositions: [],
                utilities: [
                    {
                        id: 'utility-1',
                        type: 'flash' as never,
                        position: { x: 0.4, y: 0.4 },
                        playerId: null,
                    },
                ],
            },
        ],
        createdAt: now,
        updatedAt: now,
        version: 1,
    };
}

test('migriert Legacy-Dokumente auf PlayerStates', () => {
    const migrated = migrateStrategyDocument(legacyDocument());
    const step = migrated.steps[0]!;

    assert.deepEqual(
        migrated.team.players.map((player) => Object.keys(player).sort()),
        [['color', 'id', 'name']]
    );

    assert.deepEqual(step.playerStates, [
        {
            playerId: 'player-1',
            health: 100,
            armor: 0,
            money: 800,
            helmet: false,
            defuseKit: false,
            weapons: [],
            utilities: [
                { type: 'smoke', amount: 1 },
                { type: 'flashbang', amount: 1 },
            ],
            activeWeaponId: null,
        },
    ]);

    assert.deepEqual(step.botStates, [
        {
            botId: 'bot-1',
            health: 100,
            armor: 0,
            money: 800,
            helmet: false,
            defuseKit: false,
            weapons: [],
            utilities: [],
            activeWeaponId: null,
        },
    ]);

    assert.deepEqual(step.utilities, [
        {
            id: 'utility-1',
            type: 'flashbang',
            position: { x: 0.4, y: 0.4 },
            playerId: null,
        },
    ]);
    assert.deepEqual(step.actions, []);
});

test('Migration ist idempotent', () => {
    const first = migrateStrategyDocument(legacyDocument());
    const second = migrateStrategyDocument({
        ...legacyDocument(),
        team: first.team,
        steps: first.steps,
    });

    assert.deepEqual(second, first);
});
