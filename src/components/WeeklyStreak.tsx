import { useEffect, useState } from 'react'
import { fetchMatches, type MatchRecord } from '../services/matches'

type WeeklyStreak = {
  games: number
  lastWeekWithoutMatch: string
}

const getWeekKey = (date: string) => {
  const day = new Date(`${date}T00:00:00Z`)
  const mondayOffset = (day.getUTCDay() + 6) % 7
  day.setUTCDate(day.getUTCDate() - mondayOffset)
  return day.toISOString().slice(0, 10)
}

const getPreviousWeekKey = (weekKey: string) => {
  const week = new Date(`${weekKey}T00:00:00Z`)
  week.setUTCDate(week.getUTCDate() - 7)
  return week.toISOString().slice(0, 10)
}

function getWeeklyStreak(matches: Pick<MatchRecord, 'date'>[]): WeeklyStreak {
  const gamesByWeek = new Map<string, number>()
  matches.forEach((match) => {
    const week = getWeekKey(match.date)
    gamesByWeek.set(week, (gamesByWeek.get(week) ?? 0) + 1)
  })

  const latestWeek = [...gamesByWeek.keys()].sort().at(-1)
  if (!latestWeek) return { games: 0, lastWeekWithoutMatch: '' }

  let games = 0
  let week = latestWeek
  while (gamesByWeek.has(week)) {
    games += gamesByWeek.get(week) ?? 0
    week = getPreviousWeekKey(week)
  }

  return { games, lastWeekWithoutMatch: week }
}

function WeeklyStreak() {
  const [streak, setStreak] = useState<WeeklyStreak | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchMatches()
      .then((matches) => setStreak(getWeeklyStreak(matches)))
      .catch(() => setError('Unable to load weekly streak.'))
  }, [])

  if (error) return <span className="weekly-streak weekly-streak-error" role="status">{error}</span>
  if (!streak) return null

  const gameLabel = streak.games === 1 ? 'game' : 'games'
  return (
    <span
      className="weekly-streak"
      title={streak.lastWeekWithoutMatch ? `Last week without a game: ${streak.lastWeekWithoutMatch}` : 'No games recorded'}
    >
      {streak.games} {gameLabel} streak <span className="streak-fire" aria-hidden="true">🔥</span>
    </span>
  )
}

export default WeeklyStreak
