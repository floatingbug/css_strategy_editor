import type { ObjectId } from 'mongodb';

export type TeamSide = 'T' | 'CT';

export interface StrategyPosition {
    x: number;
    y: number;
}

export interface StrategyTeamPlayer {
    id: string;
    name: string;
}

export interface StrategyTeam {
    id: string;
    side: TeamSide;
    players: StrategyTeamPlayer[];
}

export interface StrategyBot {
    id: string;
    name: string;
}

export interface StrategyPlayerPosition {
    playerId: string;
    position: StrategyPosition | null;
}

export interface StrategyBotPosition {
    botId: string;
    position: StrategyPosition;
}

export interface StrategyStep {
    id: string;
    name: string;
    order: number;
    playerPositions: StrategyPlayerPosition[];
    botPositions: StrategyBotPosition[];
}

export interface StrategyTeamInput {
    id: string;
    side: TeamSide;
}

export interface StrategyCreateInput {
    name: string;
    mapId: string;
    team: StrategyTeamInput;
    bots: StrategyBot[];
    steps: StrategyStep[];
}

export interface StrategyInput {
    name: string;
    mapId: string;
    team: StrategyTeam;
    bots: StrategyBot[];
    steps: StrategyStep[];
}

export interface StrategyUpdateInput extends StrategyInput {
    version: number;
}

export interface StrategyDocument {
    _id: string;
    ownerId: ObjectId;
    name: string;
    mapId: string;
    team: StrategyTeam;
    bots: StrategyBot[];
    steps: StrategyStep[];
    createdAt: Date;
    updatedAt: Date;
    version: number;
}

export type StrategyCore = Omit<StrategyDocument, 'ownerId'>;

export interface StrategyResponse {
    id: string;
    name: string;
    mapId: string;
    team: StrategyTeam;
    bots: StrategyBot[];
    steps: StrategyStep[];
    createdAt: string;
    updatedAt: string;
    version: number;
}

export interface StrategySummary {
    id: string;
    name: string;
    mapId: string;
    updatedAt: string;
    version: number;
}
