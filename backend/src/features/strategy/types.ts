import type { ObjectId } from 'mongodb';

export type TeamSide = 'T' | 'CT';

export interface StrategyPosition {
    x: number;
    y: number;
}

export interface StrategyTeamPlayer {
    id: string;
    name: string;
    color?: string;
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
    position: StrategyPosition | null;
}

export type StrategyUtilityType = 'smoke' | 'flashbang' | 'he' | 'molotov' | 'incendiary' | 'decoy';

export interface StrategyWeaponInventory {
    weaponId: string;
    ammoInMagazine: number;
    ammoInReserve: number;
}

export interface StrategyUtilityInventory {
    type: StrategyUtilityType;
    amount: number;
}

/**
 * Vollständiger Spielerzustand zu Beginn eines Schritts. Die Werte werden aus
 * den Actions des vorherigen Schritts abgeleitet und nicht manuell gepflegt.
 */
export interface StrategyPlayerState {
    playerId: string;
    health: number;
    armor: number;
    money: number;
    helmet: boolean;
    defuseKit: boolean;
    weapons: StrategyWeaponInventory[];
    utilities: StrategyUtilityInventory[];
    activeWeaponId: string | null;
}

/**
 * Bots verwenden dieselben veränderlichen Werte wie Spieler, werden aber über
 * ihre eigene stabile Bot-ID referenziert.
 */
export interface StrategyBotState {
    botId: string;
    health: number;
    armor: number;
    money: number;
    helmet: boolean;
    defuseKit: boolean;
    weapons: StrategyWeaponInventory[];
    utilities: StrategyUtilityInventory[];
    activeWeaponId: string | null;
}

export interface StrategyThrowUtilityAction {
    type: 'throw_utility';
    playerId: string;
    utilityType: StrategyUtilityType;
    placedUtilityId?: string;
}

export interface StrategyFireWeaponAction {
    type: 'fire_weapon';
    playerId: string;
    weaponId: string;
    shots: number;
}

export interface StrategyTakeDamageAction {
    type: 'take_damage';
    playerId: string;
    healthDamage: number;
    armorDamage: number;
}

export interface StrategyReloadAction {
    type: 'reload';
    playerId: string;
    weaponId: string;
}

export interface StrategyBuyWeaponAction {
    type: 'buy_weapon';
    playerId: string;
    weaponId: string;
}

export interface StrategyBuyUtilityAction {
    type: 'buy_utility';
    playerId: string;
    utilityType: StrategyUtilityType;
    amount?: number;
}

export interface StrategyBuyArmorAction {
    type: 'buy_armor';
    playerId: string;
}

export interface StrategyBuyHelmetAction {
    type: 'buy_helmet';
    playerId: string;
}

export interface StrategyBuyDefuseKitAction {
    type: 'buy_defuse_kit';
    playerId: string;
}

export type StrategyPlayerAction =
    | StrategyThrowUtilityAction
    | StrategyFireWeaponAction
    | StrategyTakeDamageAction
    | StrategyReloadAction
    | StrategyBuyWeaponAction
    | StrategyBuyUtilityAction
    | StrategyBuyArmorAction
    | StrategyBuyHelmetAction
    | StrategyBuyDefuseKitAction;

/**
 * Eine auf der Map platzierte Utility. Nicht zu verwechseln mit dem
 * Utility-Inventar eines Spielerzustands.
 */
export interface StrategyUtility {
    id: string;
    type: StrategyUtilityType;
    position: StrategyPosition;
    landingPosition?: StrategyPosition;
    playerId: string | null;
}

export interface StrategyStep {
    id: string;
    name: string;
    order: number;
    playerPositions: StrategyPlayerPosition[];
    botPositions: StrategyBotPosition[];
    playerStates: StrategyPlayerState[];
    botStates: StrategyBotState[];
    utilities: StrategyUtility[];
    actions: StrategyPlayerAction[];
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

export interface StrategyStepUpdateInput {
    name: string;
    order: number;
    startingMoney?: number;
    utilities?: StrategyUtility[];
    actions?: StrategyPlayerAction[];
}

export interface StrategyPlayerUpdateInput {
    color?: string;
}

export interface StrategyBotCreateInput {
    name: string;
}

export interface StrategyBotUpdateInput {
    name: string;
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
