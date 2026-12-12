import { ApiError } from '@/shared/api/apiFetch'

/**
 * Übersetzt API-Fehler in Übersetzungsschlüssel. `conflictKey` erlaubt
 * kontextspezifische 409-Meldungen (z. B. „Mitglied existiert bereits“).
 */
export function getTeamErrorKey(error: unknown, conflictKey = 'teams.errors.conflict'): string {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 400:
        return 'teams.errors.invalidInput'
      case 401:
        return 'teams.errors.unauthorized'
      case 404:
        return 'teams.errors.notFound'
      case 409:
        return conflictKey
      default:
        return 'teams.errors.generic'
    }
  }

  return 'teams.errors.network'
}
