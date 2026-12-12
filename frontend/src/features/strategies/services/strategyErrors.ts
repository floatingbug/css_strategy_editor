import { ApiError } from '@/shared/api/apiFetch'

export function getStrategyErrorKey(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 400:
        return 'strategies.errors.invalidInput'
      case 401:
        return 'strategies.errors.unauthorized'
      case 404:
        return 'strategies.errors.notFound'
      case 409:
        return 'strategies.errors.conflict'
      case 429:
        return 'strategies.errors.rateLimit'
      default:
        return 'strategies.errors.generic'
    }
  }

  return 'strategies.errors.network'
}
