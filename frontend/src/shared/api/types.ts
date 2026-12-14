/**
 * Alias-Schicht auf die aus `contracts/openapi.bundled.yaml` generierten Typen.
 * Typen nicht hier definieren – `schema.d.ts` mit `npm run gen:api` neu erzeugen.
 */
import type { components } from './schema'

type Schemas = components['schemas']

export type User = Schemas['User']
export type SignInResponse = Schemas['SignInResponse']
export type MessageResponse = Schemas['Message']
export type ConfirmEmailChangeResponse = Schemas['ConfirmEmailChangeResponse']
export type AccountUpdateResult = Schemas['AccountUpdateResult']
export type Team = Schemas['Team']
export type TeamMember = Schemas['TeamMember']
export type TeamCreateRequest = Schemas['TeamCreateRequest']
export type TeamUpdateRequest = Schemas['TeamUpdateRequest']
export type TeamMemberAddRequest = Schemas['TeamMemberAddRequest']
export type StrategySummary = Schemas['StrategySummary']
export type Strategy = Schemas['Strategy']
export type StrategyCreateRequest = Schemas['StrategyCreateRequest']
export type StrategyStepUpdateRequest = Schemas['StrategyStepUpdateRequest']
export type StrategyPlayerUpdateRequest = Schemas['StrategyPlayerUpdateRequest']
export type StrategyPositionUpdateRequest = Schemas['StrategyPositionUpdateRequest']
export type StrategyBotCreateRequest = Schemas['StrategyBotCreateRequest']
export type StrategyBotUpdateRequest = Schemas['StrategyBotUpdateRequest']
export type StrategyPurchaseRequest = Schemas['StrategyPurchaseRequest']
export type StrategyPurchaseItem = Schemas['StrategyPurchaseItem']
export type EquipmentCatalog = Schemas['EquipmentCatalog']
export type EquipmentCategory = Schemas['EquipmentCategory']
export type EquipmentItem = Schemas['EquipmentItem']
export type EquipmentPurchase = Schemas['EquipmentPurchase']
