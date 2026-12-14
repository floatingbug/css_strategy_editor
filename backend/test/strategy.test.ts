import { test, before, after } from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { ObjectId } from 'mongodb';
import type { Collection } from 'mongodb';
import testServerModule from './helpers/testServer.js';
import type { TestServer } from './helpers/testServer.js';
import type { UserDocument } from '../src/types/user.js';
import type { StrategyDocument } from '../src/features/strategy/types.js';
import type { TeamDocument } from '../src/features/team/types.js';

const { startTestServer } = testServerModule;

let server: TestServer;
let strategies: Collection<StrategyDocument>;
let aliceId: ObjectId;
let bobId: ObjectId;
let aliceToken: string;
let bobToken: string;

interface ApiOptions {
    method?: string;
    body?: unknown;
    token?: string;
}

interface ApiResponse {
    status: number;
    body: any;
    text: string;
}

async function api(path: string, { method = 'GET', body, token }: ApiOptions = {}): Promise<ApiResponse> {
    const headers: Record<string, string> = {};

    if (body !== undefined) {
        headers['content-type'] = 'application/json';
    }

    if (token) {
        headers.authorization = `Bearer ${token}`;
    }

    const response = await fetch(server.baseUrl + path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
    });

    const text = await response.text();
    let parsed: any = null;

    if (text) {
        try {
            parsed = JSON.parse(text);
        }
        catch {
            parsed = text;
        }
    }

    return { status: response.status, body: parsed, text };
}

async function createUser(name: string, email: string): Promise<ObjectId> {
    const password = await bcrypt.hash('Passwort1', 4);

    const document: UserDocument = {
        userNumber: name === 'strategy-alice' ? 100001 : 100002,
        name,
        email,
        pendingEmail: null,
        pendingEmailToken: null,
        pendingEmailExpiresAt: null,
        password,
        emailVerified: true,
        emailTokenHash: null,
        emailTokenExpiresAt: null,
        createdAt: new Date(),
    };

    const result = await server.db.collection<UserDocument>('users').insertOne(document);

    return result.insertedId;
}

async function signIn(nameOrEmail: string): Promise<string> {
    const response = await api('/auth/sign-in', {
        method: 'POST',
        body: { nameOrEmail, password: 'Passwort1' },
    });

    assert.equal(response.status, 200, response.text);

    return response.body.accessToken;
}

function team(teamId: string): Record<string, unknown> {
    return {
        id: teamId,
        side: 'T',
    };
}

function createPayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
    return {
        name: 'Mirage A Execute',
        mapId: 'de_mirage',
        team: team('team-1'),
        bots: [{ id: 'bot-1', name: 'CT 1' }],
        steps: [
            {
                id: 'step-1',
                name: 'Setup',
                order: 0,
                playerPositions: [
                    { playerId: String(aliceId), position: { x: 0.25, y: 0.45 } },
                ],
                botPositions: [
                    { botId: 'bot-1', position: { x: 0.75, y: 0.35 } },
                ],
                utilities: [],
            },
        ],
        ...overrides,
    };
}

function updatePayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
    return {
        ...createPayload(overrides),
        team: {
            ...team('team-1'),
            players: [{ id: String(aliceId), name: 'strategy-alice' }],
        },
    };
}

async function createTwoStepStrategy(token: string): Promise<string> {
    const created = await api('/strategies', {
        method: 'POST',
        token,
        body: createPayload({
            steps: [
                {
                    id: 'step-1',
                    name: 'Setup',
                    order: 0,
                    playerPositions: [],
                    botPositions: [],
                    utilities: [],
                },
                {
                    id: 'step-2',
                    name: 'Execute',
                    order: 1,
                    playerPositions: [],
                    botPositions: [],
                    utilities: [],
                },
            ],
        }),
    });

    assert.equal(created.status, 201, created.text);

    return String(created.body.id);
}

function purchase(
    strategyId: string,
    playerId: string,
    items: unknown[],
    token: string = aliceToken
): Promise<ApiResponse> {
    return api(
        `/strategies/${strategyId}/steps/step-1/players/${playerId}/purchases`,
        {
            method: 'POST',
            token,
            body: { items },
        }
    );
}

before(async () => {
    server = await startTestServer();
    strategies = server.db.collection<StrategyDocument>('strategies');

    aliceId = await createUser('strategy-alice', 'strategy-alice@example.com');
    bobId = await createUser('strategy-bob', 'strategy-bob@example.com');
    aliceToken = await signIn('strategy-alice');
    bobToken = await signIn('strategy-bob');

    const now = new Date();

    await server.db.collection<TeamDocument>('teams').insertMany([
        {
            _id: 'team-1',
            name: 'Alice Team',
            ownerId: aliceId,
            members: [{ userId: aliceId, role: 'owner', joinedAt: now }],
            createdAt: now,
            updatedAt: now,
            version: 1,
        },
        {
            _id: 'team-2',
            name: 'Bob Team',
            ownerId: bobId,
            members: [{ userId: bobId, role: 'owner', joinedAt: now }],
            createdAt: now,
            updatedAt: now,
            version: 1,
        },
    ]);
});

after(async () => {
    await server.close();
});

test('Strategy-API', async (t: TestContext) => {
    let strategyId = '';

    await t.test('verlangt Authentifizierung', async () => {
        const response = await api('/strategies');

        assert.equal(response.status, 401);
    });

    await t.test('legt eine Strategie für den eingeloggten Nutzer an', async () => {
        const response = await api('/strategies', {
            method: 'POST',
            token: aliceToken,
            body: createPayload(),
        });

        assert.equal(response.status, 201, response.text);
        assert.match(response.body.id, /^strategy-/);
        assert.equal(response.body.version, 1);
        assert.equal(response.body.ownerId, undefined);
        assert.deepEqual(response.body.team.players, [
            { id: String(aliceId), name: 'strategy-alice', color: '#f59e0b' },
        ]);
        assert.equal(response.body.steps[0].playerPositions[0].playerId, String(aliceId));

        strategyId = response.body.id;

        const document = await strategies.findOne({ _id: strategyId });

        assert.ok(document, 'Strategie wurde nicht gespeichert');
        assert.equal(String(document.ownerId), String(aliceId));
        assert.ok(document.createdAt instanceof Date);
        assert.ok(document.updatedAt instanceof Date);
    });

    await t.test('lehnt vom Client vorgegebene Spieler beim Anlegen ab', async () => {
        const response = await api('/strategies', {
            method: 'POST',
            token: aliceToken,
            body: createPayload({
                team: {
                    ...team('team-1'),
                    players: [{ id: 'fake-player', name: 'Fake' }],
                },
            }),
        });

        assert.equal(response.status, 400);
    });

    await t.test('legt ohne Steps einen Setup-Step mit null-Positionen an', async () => {
        const created = await api('/strategies', {
            method: 'POST',
            token: aliceToken,
            body: createPayload({ steps: [] }),
        });

        assert.equal(created.status, 201, created.text);
        assert.deepEqual(created.body.steps, [
            {
                id: 'step-1',
                name: 'Setup',
                order: 0,
                playerPositions: [{ playerId: String(aliceId), position: null }],
                botPositions: [{ botId: 'bot-1', position: null }],
                playerStates: [
                    {
                        playerId: String(aliceId),
                        health: 100,
                        armor: 0,
                        money: 800,
                        helmet: false,
                        defuseKit: false,
                        weapons: [],
                        utilities: [],
                        activeWeaponId: null,
                    },
                ],
                botStates: [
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
                ],
                utilities: [],
                actions: [],
            },
        ]);

        const moved = await api(
            `/strategies/${created.body.id}/steps/step-1/players/${String(aliceId)}`,
            {
                method: 'PATCH',
                token: aliceToken,
                body: { position: { x: 0.5, y: 0.5 }, version: 1 },
            }
        );

        assert.equal(moved.status, 200, moved.text);
        assert.equal(moved.body.version, 2);
        assert.deepEqual(moved.body.steps[0].playerPositions[0].position, { x: 0.5, y: 0.5 });
    });

    await t.test('legt eine Strategie mit Utilities an', async () => {
        const utilities = [
            {
                id: 'utility-1',
                type: 'smoke',
                position: { x: 0.4, y: 0.6 },
                playerId: String(aliceId),
            },
            {
                id: 'utility-2',
                type: 'molotov',
                position: { x: 0.7, y: 0.3 },
                playerId: null,
            },
        ];

        const response = await api('/strategies', {
            method: 'POST',
            token: aliceToken,
            body: createPayload({
                steps: [
                    {
                        id: 'step-1',
                        name: 'Setup',
                        order: 0,
                        playerPositions: [],
                        botPositions: [],
                        utilities,
                    },
                ],
            }),
        });

        assert.equal(response.status, 201, response.text);
        assert.deepEqual(response.body.steps[0].utilities, utilities);
    });

    await t.test('lehnt Utilities mit unbekanntem Werfer beim Anlegen ab', async () => {
        const response = await api('/strategies', {
            method: 'POST',
            token: aliceToken,
            body: createPayload({
                steps: [
                    {
                        id: 'step-1',
                        name: 'Setup',
                        order: 0,
                        playerPositions: [],
                        botPositions: [],
                        utilities: [
                            {
                                id: 'utility-1',
                                type: 'he',
                                position: { x: 0.4, y: 0.6 },
                                playerId: 'unknown-player',
                            },
                        ],
                    },
                ],
            }),
        });

        assert.equal(response.status, 400);
    });

    await t.test('liest die eigene Strategie', async () => {
        const response = await api(`/strategies/${strategyId}`, { token: aliceToken });

        assert.equal(response.status, 200);
        assert.equal(response.body.id, strategyId);
        assert.equal(response.body.name, 'Mirage A Execute');
    });

    await t.test('verweigert fremde Strategien mit 404', async () => {
        const response = await api(`/strategies/${strategyId}`, { token: bobToken });

        assert.equal(response.status, 404);
    });

    await t.test('listet nur eigene Strategien', async () => {
        const response = await api('/strategies', { token: aliceToken });
        const foreign = await api('/strategies', { token: bobToken });

        assert.equal(response.status, 200);
        assert.ok(response.body.some((strategy: { id: string }) => strategy.id === strategyId));
        assert.equal(foreign.status, 200);
        assert.equal(foreign.body.length, 0);
    });

    await t.test('aktualisiert die Strategie und erhöht die Version', async () => {
        const response = await api(`/strategies/${strategyId}`, {
            method: 'PUT',
            token: aliceToken,
            body: updatePayload({ name: 'Mirage A Execute v2', version: 1 }),
        });

        assert.equal(response.status, 200, response.text);
        assert.equal(response.body.name, 'Mirage A Execute v2');
        assert.equal(response.body.version, 2);

        const document = await strategies.findOne({ _id: strategyId });

        assert.equal(document!.version, 2);
        assert.equal(document!.name, 'Mirage A Execute v2');
    });

    await t.test('lehnt eine veraltete Version mit 409 ab', async () => {
        const response = await api(`/strategies/${strategyId}`, {
            method: 'PUT',
            token: aliceToken,
            body: updatePayload({ name: 'Mirage A Execute v3', version: 1 }),
        });

        assert.equal(response.status, 409);
    });

    await t.test('verschiebt eine Spielerposition', async () => {
        const response = await api(
            `/strategies/${strategyId}/steps/step-1/players/${String(aliceId)}`,
            {
                method: 'PATCH',
                token: aliceToken,
                body: { position: { x: 0.4, y: 0.6 }, version: 2 },
            }
        );

        assert.equal(response.status, 200, response.text);
        assert.equal(response.body.version, 3);

        const position = response.body.steps[0].playerPositions
            .find((entry: { playerId: string }) => entry.playerId === String(aliceId))
            .position;

        assert.deepEqual(position, { x: 0.4, y: 0.6 });

        const document = await strategies.findOne({ _id: strategyId });

        assert.deepEqual(document!.steps[0]!.playerPositions[0]!.position, { x: 0.4, y: 0.6 });
    });

    await t.test('verschiebt eine Bot-Position', async () => {
        const response = await api(`/strategies/${strategyId}/steps/step-1/bots/bot-1`, {
            method: 'PATCH',
            token: aliceToken,
            body: { position: { x: 0.8, y: 0.2 }, version: 3 },
        });

        assert.equal(response.status, 200, response.text);
        assert.equal(response.body.version, 4);
    });

    await t.test('lehnt ungültige Positionen beim Verschieben ab', async () => {
        const response = await api(
            `/strategies/${strategyId}/steps/step-1/players/${String(aliceId)}`,
            {
                method: 'PATCH',
                token: aliceToken,
                body: { position: { x: 1.2, y: 0.6 }, version: 4 },
            }
        );

        assert.equal(response.status, 400);
    });

    await t.test('lehnt unbekannte Spieler beim Verschieben ab', async () => {
        const response = await api(`/strategies/${strategyId}/steps/step-1/players/player-9`, {
            method: 'PATCH',
            token: aliceToken,
            body: { position: { x: 0.4, y: 0.6 }, version: 4 },
        });

        assert.equal(response.status, 404);
    });

    await t.test('lehnt veraltete Versionen beim Verschieben ab', async () => {
        const response = await api(
            `/strategies/${strategyId}/steps/step-1/players/${String(aliceId)}`,
            {
                method: 'PATCH',
                token: aliceToken,
                body: { position: { x: 0.4, y: 0.6 }, version: 3 },
            }
        );

        assert.equal(response.status, 409);
    });

    await t.test('lehnt ungültige Positionen mit 400 ab', async () => {
        const response = await api('/strategies', {
            method: 'POST',
            token: aliceToken,
            body: createPayload({
                steps: [
                    {
                        id: 'step-1',
                        name: 'Setup',
                        order: 0,
                        playerPositions: [
                            { playerId: String(aliceId), position: { x: 1.5, y: 0.5 } },
                        ],
                        botPositions: [],
                        utilities: [],
                    },
                ],
            }),
        });

        assert.equal(response.status, 400);
    });

    await t.test('lehnt unbekannte Spielerreferenzen mit 400 ab', async () => {
        const response = await api('/strategies', {
            method: 'POST',
            token: aliceToken,
            body: createPayload({
                steps: [
                    {
                        id: 'step-1',
                        name: 'Setup',
                        order: 0,
                        playerPositions: [
                            { playerId: 'unknown-player', position: { x: 0.5, y: 0.5 } },
                        ],
                        botPositions: [],
                        utilities: [],
                    },
                ],
            }),
        });

        assert.equal(response.status, 400);
    });

    await t.test('lehnt doppelte Step-IDs mit 400 ab', async () => {
        const response = await api('/strategies', {
            method: 'POST',
            token: aliceToken,
            body: createPayload({
                steps: [
                    {
                        id: 'step-1',
                        name: 'Setup',
                        order: 0,
                        playerPositions: [],
                        botPositions: [],
                        utilities: [],
                    },
                    {
                        id: 'step-1',
                        name: 'Execute',
                        order: 1,
                        playerPositions: [],
                        botPositions: [],
                        utilities: [],
                    },
                ],
            }),
        });

        assert.equal(response.status, 400);
    });

    await t.test('aktualisiert Name und Reihenfolge eines Schritts', async () => {
        const response = await api(`/strategies/${strategyId}/steps/step-1`, {
            method: 'PATCH',
            token: aliceToken,
            body: { name: 'Setup neu', order: 0 },
        });

        assert.equal(response.status, 200, response.text);
        assert.equal(response.body.version, 5);
        assert.equal(response.body.steps[0].name, 'Setup neu');
        assert.equal(response.body.steps[0].order, 0);

        const document = await strategies.findOne({ _id: strategyId });

        assert.equal(document!.version, 5);
        assert.equal(document!.steps[0]!.name, 'Setup neu');
    });

    await t.test('speichert Utilities eines Schritts', async () => {
        const utilities = [
            {
                id: 'utility-1',
                type: 'smoke',
                position: { x: 0.5, y: 0.5 },
                playerId: String(aliceId),
            },
            {
                id: 'utility-2',
                type: 'flashbang',
                position: { x: 0.6, y: 0.4 },
                playerId: null,
            },
        ];

        const response = await api(`/strategies/${strategyId}/steps/step-1`, {
            method: 'PATCH',
            token: aliceToken,
            body: { name: 'Setup neu', order: 0, utilities },
        });

        assert.equal(response.status, 200, response.text);
        assert.equal(response.body.version, 6);
        assert.deepEqual(response.body.steps[0].utilities, utilities);

        const document = await strategies.findOne({ _id: strategyId });

        assert.deepEqual(document!.steps[0]!.utilities, utilities);
    });

    await t.test('behält Utilities bei, wenn sie nicht mitgesendet werden', async () => {
        const response = await api(`/strategies/${strategyId}/steps/step-1`, {
            method: 'PATCH',
            token: aliceToken,
            body: { name: 'Setup neu', order: 0 },
        });

        assert.equal(response.status, 200, response.text);
        assert.equal(response.body.steps[0].utilities.length, 2);
        assert.equal(response.body.steps[0].utilities[0].id, 'utility-1');
    });

    await t.test('lehnt Utilities mit unbekanntem Werfer beim Aktualisieren ab', async () => {
        const response = await api(`/strategies/${strategyId}/steps/step-1`, {
            method: 'PATCH',
            token: aliceToken,
            body: {
                name: 'Setup neu',
                order: 0,
                utilities: [
                    {
                        id: 'utility-9',
                        type: 'he',
                        position: { x: 0.2, y: 0.2 },
                        playerId: 'player-9',
                    },
                ],
            },
        });

        assert.equal(response.status, 400);
    });

    await t.test('lehnt doppelte Utility-IDs beim Aktualisieren ab', async () => {
        const response = await api(`/strategies/${strategyId}/steps/step-1`, {
            method: 'PATCH',
            token: aliceToken,
            body: {
                name: 'Setup neu',
                order: 0,
                utilities: [
                    {
                        id: 'utility-1',
                        type: 'smoke',
                        position: { x: 0.2, y: 0.2 },
                        playerId: null,
                    },
                    {
                        id: 'utility-1',
                        type: 'flashbang',
                        position: { x: 0.3, y: 0.3 },
                        playerId: null,
                    },
                ],
            },
        });

        assert.equal(response.status, 400);
    });

    await t.test('setzt das Startgeld aller Spieler im ersten Schritt', async () => {
        const strategyId = await createTwoStepStrategy(aliceToken);

        const response = await api(`/strategies/${strategyId}/steps/step-1`, {
            method: 'PATCH',
            token: aliceToken,
            body: { name: 'Setup', order: 0, startingMoney: 4000 },
        });

        assert.equal(response.status, 200, response.text);

        for (const state of response.body.steps[0].playerStates) {
            assert.equal(state.money, 4000);
        }

        for (const state of response.body.steps[1].playerStates) {
            assert.equal(state.money, 4000);
        }
    });

    await t.test('lehnt Startgeld in einem späteren Schritt ab', async () => {
        const strategyId = await createTwoStepStrategy(aliceToken);

        const response = await api(`/strategies/${strategyId}/steps/step-2`, {
            method: 'PATCH',
            token: aliceToken,
            body: { name: 'Execute', order: 1, startingMoney: 4000 },
        });

        assert.equal(response.status, 400);
    });

    await t.test('lehnt ungültiges Startgeld ab', async () => {
        const strategyId = await createTwoStepStrategy(aliceToken);

        for (const startingMoney of [-1, 16001, 1000.5]) {
            const response = await api(`/strategies/${strategyId}/steps/step-1`, {
                method: 'PATCH',
                token: aliceToken,
                body: { name: 'Setup', order: 0, startingMoney },
            });

            assert.equal(response.status, 400, `Startgeld ${startingMoney} wurde akzeptiert`);
        }
    });

    await t.test('wendet Actions an und berechnet den Folgeschritt', async () => {
        const created = await api('/strategies', {
            method: 'POST',
            token: aliceToken,
            body: createPayload({
                steps: [
                    {
                        id: 'step-1',
                        name: 'Setup',
                        order: 0,
                        playerPositions: [],
                        botPositions: [],
                        utilities: [],
                    },
                    {
                        id: 'step-2',
                        name: 'Execute',
                        order: 1,
                        playerPositions: [],
                        botPositions: [],
                        utilities: [],
                    },
                ],
            }),
        });

        assert.equal(created.status, 201, created.text);

        const response = await api(`/strategies/${created.body.id}/steps/step-1`, {
            method: 'PATCH',
            token: aliceToken,
            body: {
                name: 'Setup',
                order: 0,
                actions: [
                    {
                        type: 'buy_weapon',
                        playerId: String(aliceId),
                        weaponId: 'glock',
                    },
                ],
            },
        });

        assert.equal(response.status, 200, response.text);

        const state = response.body.steps[1].playerStates.find(
            (entry: { playerId: string }) => entry.playerId === String(aliceId)
        );

        assert.equal(state.money, 600);
        assert.deepEqual(state.weapons, [
            { weaponId: 'glock', ammoInMagazine: 20, ammoInReserve: 120 },
        ]);
        assert.equal(state.activeWeaponId, 'glock');
    });

    await t.test('lehnt Actions ohne genug Geld ab', async () => {
        const created = await api('/strategies', {
            method: 'POST',
            token: aliceToken,
            body: createPayload({
                steps: [
                    {
                        id: 'step-1',
                        name: 'Setup',
                        order: 0,
                        playerPositions: [],
                        botPositions: [],
                        utilities: [],
                    },
                    {
                        id: 'step-2',
                        name: 'Execute',
                        order: 1,
                        playerPositions: [],
                        botPositions: [],
                        utilities: [],
                    },
                ],
            }),
        });

        assert.equal(created.status, 201, created.text);

        const response = await api(`/strategies/${created.body.id}/steps/step-1`, {
            method: 'PATCH',
            token: aliceToken,
            body: {
                name: 'Setup',
                order: 0,
                actions: [
                    {
                        type: 'buy_weapon',
                        playerId: String(aliceId),
                        weaponId: 'awp',
                    },
                ],
            },
        });

        assert.equal(response.status, 400);
    });

    await t.test('kauft Ausrüstung über den Kaufendpunkt', async () => {
        const strategyId = await createTwoStepStrategy(aliceToken);

        const response = await purchase(strategyId, String(aliceId), [
            { itemId: 'smoke' },
            { itemId: 'defuseKit' },
        ]);

        assert.equal(response.status, 200, response.text);

        assert.deepEqual(response.body.steps[0].actions, [
            { type: 'buy_utility', playerId: String(aliceId), utilityType: 'smoke' },
            { type: 'buy_defuse_kit', playerId: String(aliceId) },
        ]);

        const state = response.body.steps[1].playerStates.find(
            (entry: { playerId: string }) => entry.playerId === String(aliceId)
        );

        assert.equal(state.money, 100);
        assert.equal(state.defuseKit, true);
        assert.deepEqual(state.utilities, [{ type: 'smoke', amount: 1 }]);
    });

    await t.test('legt beim Kauf im letzten Schritt einen Folgeschritt an', async () => {
        const created = await api('/strategies', {
            method: 'POST',
            token: aliceToken,
            body: createPayload(),
        });

        assert.equal(created.status, 201, created.text);

        const strategyId = String(created.body.id);

        assert.equal(created.body.steps.length, 1);

        const response = await purchase(strategyId, String(aliceId), [{ itemId: 'smoke' }]);

        assert.equal(response.status, 200, response.text);
        assert.equal(response.body.steps.length, 2);
        assert.equal(response.body.steps[1].order, 1);
        assert.deepEqual(response.body.steps[1].playerPositions, [
            { playerId: String(aliceId), position: { x: 0.25, y: 0.45 } },
        ]);

        const state = response.body.steps[1].playerStates.find(
            (entry: { playerId: string }) => entry.playerId === String(aliceId)
        );

        assert.equal(state.money, 500);
        assert.deepEqual(state.utilities, [{ type: 'smoke', amount: 1 }]);

        const second = await purchase(strategyId, String(aliceId), [{ itemId: 'flashbang' }]);

        assert.equal(second.status, 200, second.text);
        assert.equal(second.body.steps.length, 2);
    });

    await t.test('übersetzt zusammengesetzte Items in mehrere Kauf-Actions', async () => {
        const strategyId = await createTwoStepStrategy(aliceToken);

        await strategies.updateOne(
            { _id: strategyId },
            { $set: { 'steps.0.playerStates.0.money': 2000 } }
        );

        const response = await purchase(strategyId, String(aliceId), [
            { itemId: 'kevlarHelmet' },
        ]);

        assert.equal(response.status, 200, response.text);
        assert.deepEqual(response.body.steps[0].actions, [
            { type: 'buy_armor', playerId: String(aliceId) },
            { type: 'buy_helmet', playerId: String(aliceId) },
        ]);

        const state = response.body.steps[1].playerStates.find(
            (entry: { playerId: string }) => entry.playerId === String(aliceId)
        );

        assert.equal(state.money, 1000);
        assert.equal(state.armor, 100);
        assert.equal(state.helmet, true);
    });

    await t.test('lehnt Käufe ohne genug Geld ab', async () => {
        const strategyId = await createTwoStepStrategy(aliceToken);

        const response = await purchase(strategyId, String(aliceId), [{ itemId: 'awp' }]);

        assert.equal(response.status, 400);
    });

    await t.test('lehnt unbekannte Items ab', async () => {
        const strategyId = await createTwoStepStrategy(aliceToken);

        const response = await purchase(strategyId, String(aliceId), [{ itemId: 'unknown-item' }]);

        assert.equal(response.status, 400);
    });

    await t.test('lehnt einen leeren Warenkorb ab', async () => {
        const strategyId = await createTwoStepStrategy(aliceToken);

        const response = await purchase(strategyId, String(aliceId), []);

        assert.equal(response.status, 400);
    });

    await t.test('lehnt Käufe für unbekannte Spieler ab', async () => {
        const strategyId = await createTwoStepStrategy(aliceToken);

        const response = await purchase(strategyId, 'unknown-player', [{ itemId: 'smoke' }]);

        assert.equal(response.status, 404);
    });

    await t.test('lehnt Käufe in fremden Strategien ab', async () => {
        const strategyId = await createTwoStepStrategy(aliceToken);

        const response = await purchase(
            strategyId,
            String(aliceId),
            [{ itemId: 'smoke' }],
            bobToken
        );

        assert.equal(response.status, 404);
    });

    await t.test('lehnt doppelte Waffenkäufe ab', async () => {
        const strategyId = await createTwoStepStrategy(aliceToken);

        const response = await purchase(strategyId, String(aliceId), [
            { itemId: 'glock' },
            { itemId: 'glock' },
        ]);

        assert.equal(response.status, 400);
    });

    await t.test('lehnt den zweiten Kauf derselben Utility ab', async () => {
        const strategyId = await createTwoStepStrategy(aliceToken);

        const first = await purchase(strategyId, String(aliceId), [{ itemId: 'smoke' }]);

        assert.equal(first.status, 200, first.text);

        const second = await purchase(strategyId, String(aliceId), [{ itemId: 'smoke' }]);

        assert.equal(second.status, 400);

        const stored = await strategies.findOne({ _id: strategyId });

        assert.equal(stored?.steps[0]?.actions?.length, 1);
    });

    await t.test('liefert für Altbestände ohne Utilities eine leere Liste', async () => {
        await strategies.updateOne(
            { _id: strategyId },
            { $unset: { 'steps.0.utilities': 1 } }
        );

        const response = await api(`/strategies/${strategyId}`, { token: aliceToken });

        assert.equal(response.status, 200, response.text);
        assert.deepEqual(response.body.steps[0].utilities, []);
    });

    await t.test('lehnt eine doppelte Reihenfolge mit 400 ab', async () => {
        const created = await api('/strategies', {
            method: 'POST',
            token: aliceToken,
            body: createPayload({
                steps: [
                    {
                        id: 'step-1',
                        name: 'Setup',
                        order: 0,
                        playerPositions: [],
                        botPositions: [],
                        utilities: [],
                    },
                    {
                        id: 'step-2',
                        name: 'Execute',
                        order: 1,
                        playerPositions: [],
                        botPositions: [],
                        utilities: [],
                    },
                ],
            }),
        });

        assert.equal(created.status, 201, created.text);

        const response = await api(`/strategies/${created.body.id}/steps/step-1`, {
            method: 'PATCH',
            token: aliceToken,
            body: { name: 'Setup', order: 1 },
        });

        assert.equal(response.status, 400);
    });

    await t.test('lehnt einen leeren Step-Namen mit 400 ab', async () => {
        const response = await api(`/strategies/${strategyId}/steps/step-1`, {
            method: 'PATCH',
            token: aliceToken,
            body: { name: '   ', order: 0 },
        });

        assert.equal(response.status, 400);
    });

    await t.test('lehnt unbekannte Steps mit 404 ab', async () => {
        const response = await api(`/strategies/${strategyId}/steps/step-9`, {
            method: 'PATCH',
            token: aliceToken,
            body: { name: 'Setup', order: 0 },
        });

        assert.equal(response.status, 404);
    });

    await t.test('meldet fremde Steps als 404', async () => {
        const response = await api(`/strategies/${strategyId}/steps/step-1`, {
            method: 'PATCH',
            token: bobToken,
            body: { name: 'Fremd', order: 0 },
        });

        assert.equal(response.status, 404);
    });

    await t.test('verlangt Authentifizierung für Step-Updates', async () => {
        const response = await api(`/strategies/${strategyId}/steps/step-1`, {
            method: 'PATCH',
            body: { name: 'Setup', order: 0 },
        });

        assert.equal(response.status, 401);
    });

    await t.test('aktualisiert die Farbe eines Spielers', async () => {
        const response = await api(
            `/strategies/${strategyId}/players/${String(aliceId)}`,
            {
                method: 'PATCH',
                token: aliceToken,
                body: { color: '#38bdf8' },
            }
        );

        assert.equal(response.status, 200, response.text);
        assert.equal(response.body.team.players[0].color, '#38bdf8');

        const document = await strategies.findOne({ _id: strategyId });

        assert.equal(document!.team.players[0]!.color, '#38bdf8');
    });

    await t.test('lehnt ein Utility-Loadout im Spieler-Update ab', async () => {
        const response = await api(
            `/strategies/${strategyId}/players/${String(aliceId)}`,
            {
                method: 'PATCH',
                token: aliceToken,
                body: { utilities: ['smoke', 'flashbang'] },
            }
        );

        assert.equal(response.status, 400);
    });

    await t.test('lehnt leere Spieler-Updates mit 400 ab', async () => {
        const response = await api(
            `/strategies/${strategyId}/players/${String(aliceId)}`,
            {
                method: 'PATCH',
                token: aliceToken,
                body: {},
            }
        );

        assert.equal(response.status, 400);
    });

    await t.test('lehnt ungültige Spielerfarben mit 400 ab', async () => {
        const response = await api(
            `/strategies/${strategyId}/players/${String(aliceId)}`,
            {
                method: 'PATCH',
                token: aliceToken,
                body: { color: 'blue' },
            }
        );

        assert.equal(response.status, 400);
    });

    await t.test('lehnt unbekannte Spielerfarben mit 404 ab', async () => {
        const response = await api(`/strategies/${strategyId}/players/player-9`, {
            method: 'PATCH',
            token: aliceToken,
            body: { color: '#38bdf8' },
        });

        assert.equal(response.status, 404);
    });

    await t.test('meldet fremde Spielerfarben als 404', async () => {
        const response = await api(
            `/strategies/${strategyId}/players/${String(aliceId)}`,
            {
                method: 'PATCH',
                token: bobToken,
                body: { color: '#38bdf8' },
            }
        );

        assert.equal(response.status, 404);
    });

    await t.test('legt einen Folgeschritt aus den Actions des Vorgängers an', async () => {
        const created = await api('/strategies', {
            method: 'POST',
            token: aliceToken,
            body: createPayload(),
        });

        assert.equal(created.status, 201, created.text);

        const updated = await api(`/strategies/${created.body.id}/steps/step-1`, {
            method: 'PATCH',
            token: aliceToken,
            body: {
                name: 'Setup',
                order: 0,
                actions: [
                    {
                        type: 'buy_weapon',
                        playerId: String(aliceId),
                        weaponId: 'glock',
                    },
                ],
            },
        });

        assert.equal(updated.status, 200, updated.text);

        const response = await api(`/strategies/${created.body.id}/steps`, {
            method: 'POST',
            token: aliceToken,
        });

        assert.equal(response.status, 201, response.text);
        assert.equal(response.body.steps.length, 2);

        const added = response.body.steps[1];

        assert.match(added.id, /^step-/);
        assert.notEqual(added.id, 'step-1');
        assert.equal(added.name, 'New Step');
        assert.equal(added.order, 1);
        assert.deepEqual(added.playerPositions, [
            { playerId: String(aliceId), position: { x: 0.25, y: 0.45 } },
        ]);
        assert.deepEqual(added.botPositions, [
            { botId: 'bot-1', position: { x: 0.75, y: 0.35 } },
        ]);
        assert.deepEqual(added.utilities, []);
        assert.deepEqual(added.actions, []);

        const state = added.playerStates.find(
            (entry: { playerId: string }) => entry.playerId === String(aliceId)
        );

        assert.equal(state.money, 600);
        assert.deepEqual(state.weapons, [
            { weaponId: 'glock', ammoInMagazine: 20, ammoInReserve: 120 },
        ]);
        assert.equal(added.botStates.length, 1);
    });

    await t.test('dupliziert einen Schritt mit neuer ID und eigenen Utilities', async () => {
        const created = await api('/strategies', {
            method: 'POST',
            token: aliceToken,
            body: createPayload({
                steps: [
                    {
                        id: 'step-1',
                        name: 'Execute',
                        order: 0,
                        playerPositions: [
                            { playerId: String(aliceId), position: { x: 0.4, y: 0.6 } },
                        ],
                        botPositions: [],
                        utilities: [
                            {
                                id: 'utility-1',
                                type: 'smoke',
                                position: { x: 0.2, y: 0.2 },
                                playerId: String(aliceId),
                            },
                        ],
                        actions: [
                            {
                                type: 'buy_utility',
                                playerId: String(aliceId),
                                utilityType: 'smoke',
                            },
                            {
                                type: 'throw_utility',
                                playerId: String(aliceId),
                                utilityType: 'smoke',
                                placedUtilityId: 'utility-1',
                            },
                        ],
                    },
                    {
                        id: 'step-2',
                        name: 'Plant',
                        order: 1,
                        playerPositions: [],
                        botPositions: [],
                        utilities: [],
                    },
                ],
            }),
        });

        assert.equal(created.status, 201, created.text);

        const response = await api(`/strategies/${created.body.id}/steps/step-1/duplicate`, {
            method: 'POST',
            token: aliceToken,
        });

        assert.equal(response.status, 201, response.text);
        assert.equal(response.body.steps.length, 3);

        const original = response.body.steps[0];
        const duplicate = response.body.steps[1];
        const following = response.body.steps[2];

        assert.equal(original.id, 'step-1');
        assert.equal(original.order, 0);
        assert.equal(original.utilities[0].id, 'utility-1');
        assert.match(duplicate.id, /^step-/);
        assert.notEqual(duplicate.id, 'step-1');
        assert.equal(duplicate.name, 'Execute Copy');
        assert.equal(duplicate.order, 1);
        assert.deepEqual(duplicate.playerPositions, original.playerPositions);
        assert.notEqual(duplicate.utilities[0].id, 'utility-1');
        assert.equal(duplicate.utilities[0].type, 'smoke');
        assert.deepEqual(duplicate.utilities[0].position, { x: 0.2, y: 0.2 });
        assert.equal(duplicate.actions[1].placedUtilityId, duplicate.utilities[0].id);
        assert.equal(following.id, 'step-2');
        assert.equal(following.order, 2);
    });

    await t.test('löscht einen Schritt und berechnet Reihenfolge und Zustände neu', async () => {
        const created = await api('/strategies', {
            method: 'POST',
            token: aliceToken,
            body: createPayload({
                steps: [
                    {
                        id: 'step-1',
                        name: 'Setup',
                        order: 0,
                        playerPositions: [],
                        botPositions: [],
                        utilities: [],
                    },
                    {
                        id: 'step-2',
                        name: 'Execute',
                        order: 1,
                        playerPositions: [],
                        botPositions: [],
                        utilities: [],
                    },
                    {
                        id: 'step-3',
                        name: 'Plant',
                        order: 2,
                        playerPositions: [],
                        botPositions: [],
                        utilities: [],
                    },
                ],
            }),
        });

        assert.equal(created.status, 201, created.text);

        const updated = await api(`/strategies/${created.body.id}/steps/step-1`, {
            method: 'PATCH',
            token: aliceToken,
            body: {
                name: 'Setup',
                order: 0,
                actions: [
                    {
                        type: 'buy_weapon',
                        playerId: String(aliceId),
                        weaponId: 'glock',
                    },
                ],
            },
        });

        assert.equal(updated.status, 200, updated.text);

        const response = await api(`/strategies/${created.body.id}/steps/step-2`, {
            method: 'DELETE',
            token: aliceToken,
        });

        assert.equal(response.status, 200, response.text);
        assert.deepEqual(
            response.body.steps.map((step: { id: string; order: number }) => [
                step.id,
                step.order,
            ]),
            [
                ['step-1', 0],
                ['step-3', 1],
            ]
        );

        const state = response.body.steps[1].playerStates.find(
            (entry: { playerId: string }) => entry.playerId === String(aliceId)
        );

        assert.equal(state.money, 600);
    });

    await t.test('verhindert das Löschen des letzten Schritts', async () => {
        const created = await api('/strategies', {
            method: 'POST',
            token: aliceToken,
            body: createPayload(),
        });

        assert.equal(created.status, 201, created.text);

        const response = await api(`/strategies/${created.body.id}/steps/step-1`, {
            method: 'DELETE',
            token: aliceToken,
        });

        assert.equal(response.status, 400);
    });

    await t.test('meldet unbekannte Schritte beim Duplizieren und Löschen als 404', async () => {
        const duplicate = await api(`/strategies/${strategyId}/steps/step-9/duplicate`, {
            method: 'POST',
            token: aliceToken,
        });
        const deleted = await api(`/strategies/${strategyId}/steps/step-9`, {
            method: 'DELETE',
            token: aliceToken,
        });

        assert.equal(duplicate.status, 404);
        assert.equal(deleted.status, 404);
    });

    await t.test('verlangt Authentifizierung für die Step-Verwaltung', async () => {
        const created = await api(`/strategies/${strategyId}/steps`, { method: 'POST' });
        const duplicated = await api(
            `/strategies/${strategyId}/steps/step-1/duplicate`,
            { method: 'POST' }
        );
        const deleted = await api(`/strategies/${strategyId}/steps/step-1`, {
            method: 'DELETE',
        });

        assert.equal(created.status, 401);
        assert.equal(duplicated.status, 401);
        assert.equal(deleted.status, 401);
    });

    await t.test('meldet fremdes Löschen als 404', async () => {
        const response = await api(`/strategies/${strategyId}`, {
            method: 'DELETE',
            token: bobToken,
        });

        assert.equal(response.status, 404);
    });

    await t.test('löscht die eigene Strategie', async () => {
        const response = await api(`/strategies/${strategyId}`, {
            method: 'DELETE',
            token: aliceToken,
        });

        assert.equal(response.status, 204);

        const document = await strategies.findOne({ _id: strategyId });

        assert.equal(document, null);

        const missing = await api(`/strategies/${strategyId}`, { token: aliceToken });

        assert.equal(missing.status, 404);
    });

    await t.test('behält die Owner-Zuordnung bei bob', async () => {
        const aliceStrategy = await api('/strategies', {
            method: 'POST',
            token: aliceToken,
            body: createPayload({ name: 'Alice Strategy' }),
        });
        const bobStrategy = await api('/strategies', {
            method: 'POST',
            token: bobToken,
            body: createPayload({
                name: 'Bob Strategy',
                team: team('team-2'),
                steps: [
                    {
                        id: 'step-1',
                        name: 'Setup',
                        order: 0,
                        playerPositions: [
                            { playerId: String(bobId), position: { x: 0.5, y: 0.5 } },
                        ],
                        botPositions: [],
                        utilities: [],
                    },
                ],
            }),
        });

        assert.equal(aliceStrategy.status, 201);
        assert.equal(bobStrategy.status, 201, bobStrategy.text);
        assert.deepEqual(bobStrategy.body.team.players, [
            { id: String(bobId), name: 'strategy-bob', color: '#f59e0b' },
        ]);

        const aliceDocument = await strategies.findOne({ _id: aliceStrategy.body.id });
        const bobDocument = await strategies.findOne({ _id: bobStrategy.body.id });

        assert.equal(String(aliceDocument!.ownerId), String(aliceId));
        assert.equal(String(bobDocument!.ownerId), String(bobId));
    });
});
