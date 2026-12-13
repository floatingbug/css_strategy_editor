export const DEFAULT_PLAYER_COLOR = '#f59e0b'

const PLAYER_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/

export function isPlayerColor(value: string): boolean {
  return PLAYER_COLOR_PATTERN.test(value)
}
