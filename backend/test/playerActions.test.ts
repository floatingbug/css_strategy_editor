import { test } from 'node:test';
import assert from 'node:assert/strict';

import applyPlayerActions from '../src/features/strategy/services/applyPlayerActions.js';
import type { StrategyPlayerState } from '../src/features/strategy/types.js';

function state(overrides: Partial<StrategyPlayerState> = {}): StrategyPlayerState {
    return {
        playerId: 'player-1',
        health: 100,
        armor: 0,
        money: 3200,
        helmet: false,
        defuseKit: false,
        weapons: [{ weaponId: 'ak47', ammoInMagazine: 20, ammoInReserve: 90 }],
        utilities: [{ type: 'smoke', amount: 1 }],
        activeWeaponId: 'ak47',
        ...overrides,
    };
}

function apply(actions: Parameters<typeof applyPlayerActions>[0]['actions'], playerState = state()) {
    return applyPlayerActions({ playerStates: [playerState], actions }).playerStates[0]!;
}

test('throw_utility reduziert das Inventar', () => {
    const result = apply([{ type: 'throw_utility', playerId: 'player-1', utilityType: 'smoke' }]);

    assert.deepEqual(result.utilities, []);
});

test('throw_utility ohne Inventar wird abgelehnt', () => {
    assert.throws(() =>
        apply([
            { type: 'throw_utility', playerId: 'player-1', utilityType: 'flashbang' },
        ])
    );
});

test('fire_weapon reduziert die Munition im Magazin', () => {
    const result = apply([
        { type: 'fire_weapon', playerId: 'player-1', weaponId: 'ak47', shots: 10 },
    ]);

    assert.equal(result.weapons[0]!.ammoInMagazine, 10);
});

test('fire_weapon ohne genug Munition wird abgelehnt', () => {
    assert.throws(() =>
        apply([{ type: 'fire_weapon', playerId: 'player-1', weaponId: 'ak47', shots: 30 }])
    );
});

test('reload verschiebt Munition aus dem Reservebestand', () => {
    const result = apply([{ type: 'reload', playerId: 'player-1', weaponId: 'ak47' }]);

    assert.equal(result.weapons[0]!.ammoInMagazine, 30);
    assert.equal(result.weapons[0]!.ammoInReserve, 80);
});

test('take_damage reduziert HP und Armor ohne negativ zu werden', () => {
    const result = apply(
        [
            {
                type: 'take_damage',
                playerId: 'player-1',
                healthDamage: 140,
                armorDamage: 30,
            },
        ],
        state({ armor: 20 })
    );

    assert.equal(result.health, 0);
    assert.equal(result.armor, 0);
});

test('buy_weapon bezahlt die Waffe und setzt die aktive Waffe', () => {
    const result = apply([{ type: 'buy_weapon', playerId: 'player-1', weaponId: 'glock' }]);

    assert.equal(result.money, 3000);
    assert.deepEqual(result.weapons.at(-1), {
        weaponId: 'glock',
        ammoInMagazine: 20,
        ammoInReserve: 120,
    });
    assert.equal(result.activeWeaponId, 'ak47');
});

test('buy_weapon ohne genug Geld wird abgelehnt', () => {
    assert.throws(() =>
        apply([{ type: 'buy_weapon', playerId: 'player-1', weaponId: 'awp' }], state({ money: 100 }))
    );
});

test('buy_utility bezahlt und erhöht den Bestand', () => {
    const result = apply([
        {
            type: 'buy_utility',
            playerId: 'player-1',
            utilityType: 'flashbang',
            amount: 2,
        },
    ]);

    assert.equal(result.money, 2800);
    assert.deepEqual(result.utilities, [
        { type: 'smoke', amount: 1 },
        { type: 'flashbang', amount: 2 },
    ]);
});

test('buy_armor, buy_helmet und buy_defuse_kit setzen die Ausrüstung', () => {
    const result = apply(
        [
            { type: 'buy_armor', playerId: 'player-1' },
            { type: 'buy_helmet', playerId: 'player-1' },
            { type: 'buy_defuse_kit', playerId: 'player-1' },
        ],
        state()
    );

    assert.equal(result.armor, 100);
    assert.equal(result.helmet, true);
    assert.equal(result.defuseKit, true);
    assert.equal(result.money, 1800);
});

test('mutiert die Eingabe nicht', () => {
    const input = state();
    const snapshot = structuredClone(input);

    applyPlayerActions({
        playerStates: [input],
        actions: [
            { type: 'buy_weapon', playerId: 'player-1', weaponId: 'glock' },
            { type: 'take_damage', playerId: 'player-1', healthDamage: 10, armorDamage: 0 },
        ],
    });

    assert.deepEqual(input, snapshot);
});
