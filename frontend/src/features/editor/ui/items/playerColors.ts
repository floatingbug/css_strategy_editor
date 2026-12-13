export interface PlayerColorItem {
  readonly id: string
  readonly value: string
}

export const PLAYER_COLORS: readonly PlayerColorItem[] = [
  { id: 'orange', value: '#f59e0b' },
  { id: 'sky', value: '#38bdf8' },
  { id: 'green', value: '#34d399' },
  { id: 'violet', value: '#a78bfa' },
  { id: 'rose', value: '#fb7185' },
  { id: 'slate', value: '#94a3b8' },
]
