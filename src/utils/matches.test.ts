import { describe, expect, it } from 'vitest'
import { compareMatchupRecency, getConsecutiveGames } from './matches'

describe('getConsecutiveGames', () => {
  it('counts every game across consecutive weeks regardless of day', () => {
    const matches = [
      { date: '2026-11-27', player1: 'Alice', player2: 'Bob' },
      { date: '2026-11-22', player1: 'Alice', player2: 'Bob' },
      { date: '2026-11-22', player1: 'Alice', player2: 'Carol' },
      { date: '2026-11-20', player1: 'Alice', player2: 'Carol' },
    ]

    expect(getConsecutiveGames(matches).get('Alice')).toBe(4)
  })
})

describe('compareMatchupRecency', () => {
  it('prefers plans whose most recent matchup happened longer ago', () => {
    expect(compareMatchupRecency('2026-12-12', '2026-12-05')).toBeGreaterThan(0)
    expect(compareMatchupRecency('2026-12-05', '2026-12-12')).toBeLessThan(0)
  })
})
