const BEST_SCORE_KEY = 'nessa:voyage-best'

export function readBestScore(): number {
  try {
    return Number(localStorage.getItem(BEST_SCORE_KEY)) || 0
  } catch {
    return 0
  }
}

/** Saves `score` if it beats the stored best; returns the previous best. */
export function recordScore(score: number): number {
  const previous = readBestScore()
  if (score > previous) {
    try {
      localStorage.setItem(BEST_SCORE_KEY, String(score))
    } catch {
      // Non-essential.
    }
  }
  return previous
}
