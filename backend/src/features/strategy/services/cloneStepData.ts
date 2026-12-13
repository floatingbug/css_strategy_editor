import type { StrategyBotState } from '../types.js';

export function clonePosition(position: { x: number; y: number }): { x: number; y: number } {
    return { x: position.x, y: position.y };
}

export function cloneBotState(state: StrategyBotState): StrategyBotState {
    return structuredClone(state);
}
