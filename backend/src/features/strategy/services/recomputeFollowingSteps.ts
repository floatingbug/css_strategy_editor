import type { StrategyStep } from '../types.js';
import applyPlayerActions from './applyPlayerActions.js';

/**
 * Berechnet die Spieler-Snapshots aller Schritte ab der angegebenen Position
 * aus den Actions des jeweils vorherigen Schritts neu. Die übergebenen
 * Schritte müssen bereits nach `order` sortiert sein.
 */
export function recomputeFollowingStepsFromIndex(
    steps: readonly StrategyStep[],
    fromIndex: number
): void {
    for (let position = Math.max(fromIndex + 1, 0); position < steps.length; position += 1) {
        const previous = steps[position - 1];
        const current = steps[position];

        if (!previous || !current || !previous.playerStates?.length) {
            continue;
        }

        const { playerStates } = applyPlayerActions({
            playerStates: previous.playerStates,
            actions: previous.actions ?? [],
        });

        current.playerStates = playerStates;
    }
}

/**
 * Berechnet die Folgezustände ab dem geänderten Schritt neu.
 */
export default function recomputeFollowingSteps(
    steps: readonly StrategyStep[],
    changedStepId: string
): void {
    const ordered = [...steps].sort((first, second) => first.order - second.order);
    const index = ordered.findIndex((step) => step.id === changedStepId);

    if (index === -1) {
        return;
    }

    recomputeFollowingStepsFromIndex(ordered, index);
}
