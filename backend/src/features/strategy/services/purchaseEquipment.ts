import { randomUUID } from 'node:crypto';

import { AppError } from '../../../types/errors.js';
import equipmentServices from '../../equipment/services/index.js';
import type { EquipmentPurchase } from '../../equipment/types.js';
import model from '../models/index.js';
import type { StrategyPlayerAction, StrategyResponse, StrategyStep } from '../types.js';
import applyPlayerActions from './applyPlayerActions.js';
import assertStrategyAccess from './assertStrategyAccess.js';
import buildFollowingStep from './buildFollowingStep.js';
import recomputeFollowingSteps from './recomputeFollowingSteps.js';
import toStrategyResponse from './toStrategyResponse.js';

export interface PurchaseItemInput {
    itemId: string;
    amount?: number;
}

function toAction(
    purchase: EquipmentPurchase,
    playerId: string,
    amount: number
): StrategyPlayerAction {
    switch (purchase.type) {
        case 'buy_weapon': {
            if (!purchase.weaponId) {
                throw new Error('Katalog-Waffe ohne ID');
            }

            return { type: 'buy_weapon', playerId, weaponId: purchase.weaponId };
        }

        case 'buy_utility': {
            if (!purchase.utilityType) {
                throw new Error('Katalog-Utility ohne Typ');
            }

            return {
                type: 'buy_utility',
                playerId,
                utilityType: purchase.utilityType,
                ...(amount > 1 ? { amount } : {}),
            };
        }

        case 'buy_armor':
            return { type: 'buy_armor', playerId };

        case 'buy_helmet':
            return { type: 'buy_helmet', playerId };

        case 'buy_defuse_kit':
            return { type: 'buy_defuse_kit', playerId };
    }
}

function buildPurchaseActions(
    step: StrategyStep,
    playerId: string,
    items: readonly PurchaseItemInput[]
): StrategyPlayerAction[] {
    const hasPlayer = (step.playerStates ?? []).some((state) => state.playerId === playerId);

    if (!hasPlayer) {
        throw new AppError(404, 'Player not found in step');
    }

    return items.flatMap((item) => {
        const definition = equipmentServices.findEquipmentItem(item.itemId);

        if (!definition) {
            throw new AppError(400, `Unbekanntes Item ${item.itemId}`);
        }

        const amount = item.amount ?? 1;

        if (!Number.isInteger(amount) || amount < 1) {
            throw new AppError(400, 'Anzahl der Items ist ungültig');
        }

        if (amount > 1 && !definition.purchases.every((purchase) => purchase.type === 'buy_utility')) {
            throw new AppError(400, `Anzahl ist nur für Utilities erlaubt (${item.itemId})`);
        }

        return definition.purchases.map((purchase) => toAction(purchase, playerId, amount));
    });
}

/**
 * Kauft Katalog-Items für einen Spieler: Die Items werden in Kauf-Actions
 * übersetzt, an die Actions des Schritts angehängt und die Folgezustände neu
 * berechnet. Preise prüft `applyPlayerActions` gegen den Zustand des Schritts.
 *
 * Hat der Schritt noch keinen Folgeschritt, entsteht er hier: Der Kauf würde
 * sonst in keinem Zustand sichtbar werden, weil ein Schritt den Zustand vor
 * seinen eigenen Actions hält.
 */
export default async ({
    strategyId,
    userId,
    stepId,
    playerId,
    items,
}: {
    strategyId: string;
    userId: string;
    stepId: string;
    playerId: string;
    items: readonly PurchaseItemInput[];
}): Promise<StrategyResponse> => {
    const followingStepId = `step-${randomUUID()}`;
    let lastConflict: AppError | null = null;

    for (let attempt = 0; attempt < 2; attempt += 1) {
        const strategy = await model.findStrategyById({ strategyId });

        if (!strategy) {
            throw new AppError(404, 'Strategy not found');
        }

        await assertStrategyAccess({ strategy, userId });

        const step = strategy.steps.find((entry) => entry.id === stepId);

        if (!step) {
            throw new AppError(404, 'Step not found');
        }

        const actions = [...(step.actions ?? []), ...buildPurchaseActions(step, playerId, items)];

        applyPlayerActions({
            playerStates: step.playerStates ?? [],
            actions,
        });

        step.actions = actions;

        const ordered = [...strategy.steps].sort((first, second) => first.order - second.order);

        if (ordered.at(-1)?.id === step.id) {
            strategy.steps = [...strategy.steps, buildFollowingStep(strategy, followingStepId)];
        }

        recomputeFollowingSteps(strategy.steps, stepId);

        const document = await model.replaceStrategy({
            strategyId,
            version: strategy.version,
            changes: {
                name: strategy.name,
                mapId: strategy.mapId,
                team: strategy.team,
                bots: strategy.bots,
                steps: strategy.steps,
                updatedAt: new Date(),
            },
        });

        if (document) {
            return toStrategyResponse(document);
        }

        lastConflict = new AppError(409, 'Strategy version conflict');
    }

    throw lastConflict ?? new AppError(409, 'Strategy version conflict');
};
