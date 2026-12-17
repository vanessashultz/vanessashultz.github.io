const SEEN_VOYAGE_KEY = 'nessa:seen-voyage'

/** localStorage can throw (private mode, disabled storage); the voyage must never break because of it. */
export function hasSeenVoyage(): boolean {
  try {
    return localStorage.getItem(SEEN_VOYAGE_KEY) === '1'
  } catch {
    return false
  }
}

export function markVoyageSeen(): void {
  try {
    localStorage.setItem(SEEN_VOYAGE_KEY, '1')
  } catch {
    // Non-essential: worst case the intro shows again next visit.
  }
}
