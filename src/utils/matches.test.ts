import { describe, expect, it } from 'vitest'
import { getConsecutiveGames } from './matches'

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
