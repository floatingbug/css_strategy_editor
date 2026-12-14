import { test, before, after } from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { ObjectId } from 'mongodb';
import type { Collection } from 'mongodb';
import { io as createClient } from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import testServerModule from './helpers/testServer.js';
import type { TestServer } from './helpers/testServer.js';
import type { UserDocument } from '../src/types/user.js';
import type { StrategyDocument } from '../src/features/strategy/types.js';
import type { TeamDocument } from '../src/features/team/types.js';
import type {
    BotCalloutResponse,
    BotMoveRejectedPayload,
    BotPositionUpdatedPayload,
    ClientToServerEvents,
    JoinStrategyResponse,
    PlayerCalloutResponse,
    PlayerMoveRejectedPayload,
    PlayerPositionUpdatedPayload,
    ServerToClientEvents,
    StrategyUpdatedPayload,
} from '../src/features/strategy/realtime/messages.js';

const { startTestServer } = testServerModule;

type TestSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let server: TestServer;
let strategies: Collection<StrategyDocument>;
let aliceId: ObjectId;
let aliceToken: string;
let bobToken: string;
let strategyId = '';

interface ApiOptions {
    method?: string;
    body?: unknown;
    token?: string;
}

async function api(path: string, { method = 'GET', body, token }: ApiOptions = {}) {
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
    let parsed: unknown = null;

    if (text) {
        try {
            parsed = JSON.parse(text);
        }
        catch {
            parsed = text;
        }
    }

    return { status: response.status, body: parsed as any, text };
}

async function createUser(name: string, email: string, userNumber: number): Promise<ObjectId> {
    const password = await bcrypt.hash('Passwort1', 4);
    const document: UserDocument = {
        userNumber,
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

function movePayload(position = { x: 0.564389, y: 0.745694 }) {
    return {
        strategyId,
        stepId: 'step-1',
        playerId: String(aliceId),
        position,
    };
}

function connect(token: string): Promise<TestSocket> {
    return new Promise((resolve, reject) => {
        const socket: TestSocket = createClient(server.baseUrl, {
            auth: { token },
            transports: ['websocket'],
            forceNew: true,
            reconnection: false,
        });

        socket.on('connect', () => resolve(socket));
        socket.on('connect_error', (error) => {
            socket.close();
            reject(error);
        });
    });
}

function join(socket: TestSocket, targetStrategyId = strategyId): Promise<JoinStrategyResponse> {
    return new Promise((resolve) => {
        socket.emit('strategy:join', { strategyId: targetStrategyId }, resolve);
    });
}

function waitForEvent<T>(
    socket: TestSocket,
    event: keyof ServerToClientEvents,
    timeout = 5000
): Promise<T> {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            socket.off(event as never, handler as never);
            reject(new Error(`Timeout while waiting for ${String(event)}`));
        }, timeout);

        const handler = (payload: T) => {
            clearTimeout(timer);
            socket.off(event as never, handler as never);
            resolve(payload);
        };

        socket.on(event as never, handler as never);
    });
}

function close(...sockets: TestSocket[]): void {
    for (const socket of sockets) {
        socket.close();
    }
}

before(async () => {
    server = await startTestServer();
    strategies = server.db.collection<StrategyDocument>('strategies');

    aliceId = await createUser('realtime-alice', 'realtime-alice@example.com', 100101);
    const bobId = await createUser('realtime-bob', 'realtime-bob@example.com', 100102);
    aliceToken = await signIn('realtime-alice');
    bobToken = await signIn('realtime-bob');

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

    const response = await api('/strategies', {
        method: 'POST',
        token: aliceToken,
        body: {
            name: 'Realtime Mirage',
            mapId: 'de_mirage',
            team: {
                id: 'team-1',
                side: 'T',
            },
            bots: [],
            steps: [
                {
                    id: 'step-1',
                    name: 'Setup',
                    order: 0,
                    playerPositions: [
                        { playerId: String(aliceId), position: { x: 0.25, y: 0.45 } },
                    ],
                    botPositions: [],
                    utilities: [],
                },
            ],
        },
    });

    assert.equal(response.status, 201, response.text);
    strategyId = response.body.id;
});

after(async () => {
    await server.close();
});

test('Realtime-Spielerpositionen', async (t: TestContext) => {
    await t.test('lehnt Verbindungen ohne Token ab', async () => {
        await assert.rejects(connect(''));
    });

    await t.test('lehnt den Beitritt zu fremden Strategien ab', async () => {
        const socket = await connect(bobToken);

        try {
            const response = await join(socket);

            assert.equal(response.ok, false);
            assert.equal(response.error, 'Strategy not found');
        }
        finally {
            close(socket);
        }
    });

    await t.test('broadcastet Vorschauen nur an andere Clients', async () => {
        const sender = await connect(aliceToken);
        const receiver = await connect(aliceToken);

        try {
            assert.deepEqual(await join(sender), { ok: true });
            assert.deepEqual(await join(receiver), { ok: true });

            let senderReceived = false;
            sender.on('player:position-updated', () => {
                senderReceived = true;
            });

            const received = waitForEvent<PlayerPositionUpdatedPayload>(
                receiver,
                'player:position-updated'
            );

            sender.emit('player:move', movePayload());

            const message = await received;

            assert.equal(message.confirmed, false);
            assert.deepEqual(message.position, { x: 0.564389, y: 0.745694 });
            assert.equal(message.callout, 'BombsiteA');
            assert.equal(message.calloutMatchType, 'exact');
            assert.equal(senderReceived, false);

            const document = await strategies.findOne({ _id: strategyId });

            assert.deepEqual(
                document!.steps[0]!.playerPositions[0]!.position,
                { x: 0.25, y: 0.45 }
            );
        }
        finally {
            close(sender, receiver);
        }
    });

    await t.test('persistiert die finale Position und bestätigt sie allen', async () => {
        const sender = await connect(aliceToken);
        const receiver = await connect(aliceToken);

        try {
            assert.deepEqual(await join(sender), { ok: true });
            assert.deepEqual(await join(receiver), { ok: true });

            const senderUpdate = waitForEvent<PlayerPositionUpdatedPayload>(
                sender,
                'player:position-updated'
            );
            const receiverUpdate = waitForEvent<PlayerPositionUpdatedPayload>(
                receiver,
                'player:position-updated'
            );

            sender.emit('player:move:end', movePayload());

            for (const update of await Promise.all([senderUpdate, receiverUpdate])) {
                assert.equal(update.confirmed, true);
                assert.deepEqual(update.position, { x: 0.564389, y: 0.745694 });
                assert.equal(update.callout, 'BombsiteA');
                assert.equal(update.calloutMatchType, 'exact');
            }

            const document = await strategies.findOne({ _id: strategyId });

            assert.deepEqual(
                document!.steps[0]!.playerPositions[0]!.position,
                { x: 0.564389, y: 0.745694 }
            );
            assert.equal(document!.version, 2);
        }
        finally {
            close(sender, receiver);
        }
    });

    await t.test('liefert den Callout für die Startposition per Ack', async () => {
        const socket = await connect(aliceToken);

        try {
            assert.deepEqual(await join(socket), { ok: true });

            const response = await new Promise<PlayerCalloutResponse>((resolve) => {
                socket.emit('player:callout-request', movePayload(), resolve);
            });

            assert.equal(response.callout, 'BombsiteA');
            assert.equal(response.calloutMatchType, 'exact');
        }
        finally {
            close(socket);
        }
    });

    await t.test('liefert außerhalb der Kartensilhouette keinen Callout', async () => {
        const socket = await connect(aliceToken);

        try {
            assert.deepEqual(await join(socket), { ok: true });

            const response = await new Promise<PlayerCalloutResponse>((resolve) => {
                socket.emit(
                    'player:callout-request',
                    movePayload({ x: 0.001, y: 0.001 }),
                    resolve
                );
            });

            assert.equal(response.callout, null);
            assert.equal(response.calloutMatchType, null);
        }
        finally {
            close(socket);
        }
    });

    await t.test('meldet gemeinsame Step-Änderungen an alle Clients im Room', async () => {
        const sender = await connect(aliceToken);
        const receiver = await connect(aliceToken);

        try {
            assert.deepEqual(await join(sender), { ok: true });
            assert.deepEqual(await join(receiver), { ok: true });

            const senderUpdate = waitForEvent<StrategyUpdatedPayload>(
                sender,
                'strategy:updated'
            );
            const receiverUpdate = waitForEvent<StrategyUpdatedPayload>(
                receiver,
                'strategy:updated'
            );

            const response = await api(`/strategies/${strategyId}/steps`, {
                method: 'POST',
                token: aliceToken,
            });

            assert.equal(response.status, 201, response.text);

            for (const update of await Promise.all([senderUpdate, receiverUpdate])) {
                assert.equal(update.strategyId, strategyId);
            }
        }
        finally {
            close(sender, receiver);
        }
    });

    await t.test('lehnt ungültige Positionen mit einer Reject-Nachricht ab', async () => {
        const socket = await connect(aliceToken);

        try {
            assert.deepEqual(await join(socket), { ok: true });

            const rejected = waitForEvent<PlayerMoveRejectedPayload>(
                socket,
                'player:move:rejected'
            );

            socket.emit('player:move:end', movePayload({ x: 1.5, y: 0.5 }));

            const message = await rejected;

            assert.match(message.reason, /0 und 1/);
            assert.equal(message.position, null);
        }
        finally {
            close(socket);
        }
    });

    await t.test('lehnt Bewegungen ohne Room-Beitritt ab', async () => {
        const socket = await connect(aliceToken);

        try {
            const rejected = waitForEvent<PlayerMoveRejectedPayload>(
                socket,
                'player:move:rejected'
            );

            socket.emit('player:move', movePayload());

            const message = await rejected;

            assert.equal(message.reason, 'Not joined to strategy');
        }
        finally {
            close(socket);
        }
    });
});

test('Realtime-Botpositionen', async (t: TestContext) => {
    const created = await api('/strategies', {
        method: 'POST',
        token: aliceToken,
        body: {
            name: 'Realtime Bots Mirage',
            mapId: 'de_mirage',
            team: { id: 'team-1', side: 'T' },
            bots: [{ id: 'bot-1', name: 'Enemy 1' }],
            steps: [
                {
                    id: 'step-1',
                    name: 'Setup',
                    order: 0,
                    playerPositions: [],
                    botPositions: [{ botId: 'bot-1', position: { x: 0.2, y: 0.3 } }],
                    utilities: [],
                },
            ],
        },
    });

    assert.equal(created.status, 201, created.text);

    const botStrategyId = String(created.body.id);

    function botPayload(position = { x: 0.564389, y: 0.745694 }) {
        return {
            strategyId: botStrategyId,
            stepId: 'step-1',
            botId: 'bot-1',
            position,
        };
    }

    async function joinBotStrategy(socket: TestSocket): Promise<void> {
        assert.deepEqual(await join(socket, botStrategyId), { ok: true });
    }

    await t.test('broadcastet Bot-Vorschauen nur an andere Clients', async () => {
        const sender = await connect(aliceToken);
        const receiver = await connect(aliceToken);

        try {
            await joinBotStrategy(sender);
            await joinBotStrategy(receiver);

            let senderReceived = false;
            sender.on('bot:position-updated', () => {
                senderReceived = true;
            });

            const received = waitForEvent<BotPositionUpdatedPayload>(
                receiver,
                'bot:position-updated'
            );

            sender.emit('bot:move', botPayload());

            const message = await received;

            assert.equal(message.confirmed, false);
            assert.equal(message.botId, 'bot-1');
            assert.deepEqual(message.position, { x: 0.564389, y: 0.745694 });
            assert.equal(message.callout, 'BombsiteA');
            assert.equal(message.calloutMatchType, 'exact');
            assert.equal(senderReceived, false);

            const document = await strategies.findOne({ _id: botStrategyId });

            assert.deepEqual(
                document!.steps[0]!.botPositions[0]!.position,
                { x: 0.2, y: 0.3 }
            );
        }
        finally {
            close(sender, receiver);
        }
    });

    await t.test('persistiert die finale Bot-Position und bestätigt sie allen', async () => {
        const sender = await connect(aliceToken);
        const receiver = await connect(aliceToken);

        try {
            await joinBotStrategy(sender);
            await joinBotStrategy(receiver);

            const senderUpdate = waitForEvent<BotPositionUpdatedPayload>(
                sender,
                'bot:position-updated'
            );
            const receiverUpdate = waitForEvent<BotPositionUpdatedPayload>(
                receiver,
                'bot:position-updated'
            );

            sender.emit('bot:move:end', botPayload());

            for (const update of await Promise.all([senderUpdate, receiverUpdate])) {
                assert.equal(update.confirmed, true);
                assert.deepEqual(update.position, { x: 0.564389, y: 0.745694 });
                assert.equal(update.callout, 'BombsiteA');
            }

            const document = await strategies.findOne({ _id: botStrategyId });

            assert.deepEqual(
                document!.steps[0]!.botPositions[0]!.position,
                { x: 0.564389, y: 0.745694 }
            );
        }
        finally {
            close(sender, receiver);
        }
    });

    await t.test('liefert den Callout für eine Bot-Position per Ack', async () => {
        const socket = await connect(aliceToken);

        try {
            await joinBotStrategy(socket);

            const response = await new Promise<BotCalloutResponse>((resolve) => {
                socket.emit('bot:callout-request', botPayload(), resolve);
            });

            assert.equal(response.callout, 'BombsiteA');
            assert.equal(response.calloutMatchType, 'exact');
        }
        finally {
            close(socket);
        }
    });

    await t.test('lehnt ungültige Bot-Positionen mit einer Reject-Nachricht ab', async () => {
        const socket = await connect(aliceToken);

        try {
            await joinBotStrategy(socket);

            const rejected = waitForEvent<BotMoveRejectedPayload>(
                socket,
                'bot:move:rejected'
            );

            socket.emit('bot:move:end', botPayload({ x: 1.5, y: 0.5 }));

            const message = await rejected;

            assert.match(message.reason, /0 und 1/);
            assert.equal(message.position, null);
        }
        finally {
            close(socket);
        }
    });

    await t.test('lehnt Bot-Bewegungen ohne Room-Beitritt ab', async () => {
        const socket = await connect(aliceToken);

        try {
            const rejected = waitForEvent<BotMoveRejectedPayload>(
                socket,
                'bot:move:rejected'
            );

            socket.emit('bot:move', botPayload());

            const message = await rejected;

            assert.equal(message.reason, 'Not joined to strategy');
        }
        finally {
            close(socket);
        }
    });
});
