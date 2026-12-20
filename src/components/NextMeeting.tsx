import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { MATCHES, MAPS } from '../data'
import type { MapData } from '../data'
import { formatDate, formatMeetingElapsedTime, formatTimeUntil, getElapsedDays, getElapsedTime, getMeetingStatus } from '../utils/date'
import { compareMatchupRecency, getConsecutiveGames } from '../utils/matches'
import MapWheel from './MapWheel'
import MapVoting from './MapVoting'

const PLAYER_WINDOWS = [
  { value: '3', label: 'Active players (last 3 months)', days: 90 },
  { value: '6', label: 'Players active in last 6 months', days: 180 },
  { value: '12', label: 'Players active in last 12 months', days: 365 },
  { value: 'all', label: 'All players', days: Infinity },
] as const

const getPlayersForWindow = (days: number) => [...new Set(MATCHES.flatMap((match) => [match.player1, match.player2]))]
  .filter((player) => days === Infinity || MATCHES.some((match) => (
    (match.player1 === player || match.player2 === player) && getElapsedDays(match.date) <= days
  )))
  .sort()

const getPairKey = (firstPlayer: string, secondPlayer: string) => [firstPlayer, secondPlayer].sort().join('::')
type SuggestedMatchup = { firstPlayer: string; secondPlayer: string; lastPlayed: string | undefined; map?: MapData }
type MatchupPlan = {
  pairs: SuggestedMatchup[]
  neverPlayedCount: number
  mostRecentLastPlayed: string | undefined
  lastPlayedTotal: number
}

const compareMatchupPlans = (first: MatchupPlan, second: MatchupPlan) => {
  return second.neverPlayedCount - first.neverPlayedCount
    || compareMatchupRecency(first.mostRecentLastPlayed, second.mostRecentLastPlayed)
    || first.lastPlayedTotal - second.lastPlayedTotal
}

const seededOrder = (value: string, seed: number) => {
  let hash = seed
  for (const character of value) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619)
  return hash >>> 0
}

const selectBestMatchups = (
  players: string[],
  latestMatchups: Map<string, string>,
  bannedMatchups: Set<string>,
  randomSeed: number,
): SuggestedMatchup[] => {
  const solve = (remainingPlayers: string[]): MatchupPlan | null => {
    if (remainingPlayers.length === 0) {
      return { pairs: [], neverPlayedCount: 0, mostRecentLastPlayed: undefined, lastPlayedTotal: 0 }
    }

    const [firstPlayer, ...otherPlayers] = remainingPlayers
    let bestPlan: MatchupPlan | null = null
    const partners = [...otherPlayers].sort((first, second) =>
      seededOrder(getPairKey(firstPlayer, first), randomSeed) - seededOrder(getPairKey(firstPlayer, second), randomSeed))

    for (const secondPlayer of partners) {
      const pair = getPairKey(firstPlayer, secondPlayer)
      if (bannedMatchups.has(pair)) continue

      const nextPlan = solve(otherPlayers.filter((player) => player !== secondPlayer))
      if (!nextPlan) continue

      const lastPlayed = latestMatchups.get(pair)
      const plan = {
        pairs: [{ firstPlayer, secondPlayer, lastPlayed }, ...nextPlan.pairs],
        neverPlayedCount: nextPlan.neverPlayedCount + (lastPlayed ? 0 : 1),
        mostRecentLastPlayed: [lastPlayed, nextPlan.mostRecentLastPlayed]
          .filter((date): date is string => Boolean(date))
          .sort()
          .pop(),
        lastPlayedTotal: nextPlan.lastPlayedTotal + (lastPlayed ? Date.parse(`${lastPlayed}T00:00:00Z`) : 0),
      }
      if (!bestPlan || (randomSeed === 0 && compareMatchupPlans(plan, bestPlan) < 0)) bestPlan = plan
    }

    return bestPlan
  }

  return solve(players)?.pairs ?? []
}

const compareByeCandidates = (
  first: SuggestedMatchup[],
  second: SuggestedMatchup[],
) => compareMatchupPlans(
  {
    pairs: first,
    neverPlayedCount: first.filter((matchup) => !matchup.lastPlayed).length,
    mostRecentLastPlayed: first.map((matchup) => matchup.lastPlayed).filter((date): date is string => Boolean(date)).sort().pop(),
    lastPlayedTotal: first.reduce((total, matchup) =>
      total + (matchup.lastPlayed ? Date.parse(`${matchup.lastPlayed}T00:00:00Z`) : 0), 0),
  },
  {
    pairs: second,
    neverPlayedCount: second.filter((matchup) => !matchup.lastPlayed).length,
    mostRecentLastPlayed: second.map((matchup) => matchup.lastPlayed).filter((date): date is string => Boolean(date)).sort().pop(),
    lastPlayedTotal: second.reduce((total, matchup) =>
      total + (matchup.lastPlayed ? Date.parse(`${matchup.lastPlayed}T00:00:00Z`) : 0), 0),
  },
)

function NextMeeting({ isActive }: { isActive: boolean }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [meetingStatus, setMeetingStatus] = useState(getMeetingStatus())

  useEffect(() => {
    const interval = setInterval(() => setMeetingStatus(getMeetingStatus()), 1000)
    return () => clearInterval(interval)
  }, [])
  const [ruleFirstPlayer, setRuleFirstPlayer] = useState('')
  const [ruleSecondPlayer, setRuleSecondPlayer] = useState('')
  const [lockedMatchups, setLockedMatchups] = useState<string[]>([])
  const [bannedMatchups, setBannedMatchups] = useState<string[]>([])
  const [randomSeed, setRandomSeed] = useState(0)
  const [spinningMatchup, setSpinningMatchup] = useState<string | null>(null)
  const [selectedMaps, setSelectedMaps] = useState<Record<string, MapData>>({})
  const [winningMapNames, setWinningMapNames] = useState<string[] | null>(null)
  const playerWindow = searchParams.get('window') ?? '3'
  const selectedWindow = PLAYER_WINDOWS.find((window) => window.value === playerWindow) ?? PLAYER_WINDOWS[0]
  const matrixPlayers = getPlayersForWindow(selectedWindow.days)
  const consecutiveGames = useMemo(() => getConsecutiveGames(MATCHES), [])
  const latestMatchups = useMemo(() => {
    const latest = new Map<string, string>()
    MATCHES.forEach((match) => {
      const pair = getPairKey(match.player1, match.player2)
      if (!latest.has(pair) || match.date > latest.get(pair)!) latest.set(pair, match.date)
    })
    return latest
  }, [])
  const recentPlayers = useMemo(() => matrixPlayers.slice(0, 4), [matrixPlayers])
  const savedPlayers = window.sessionStorage.getItem('kt-cps-selected-attendees')
  const savedMeetingDate = window.sessionStorage.getItem('kt-cps-selected-attendees-meeting-date')
  const hasSavedSelectedPlayers = useRef(savedPlayers !== null && savedMeetingDate === meetingStatus.meetingDate)
  const meetingDateRef = useRef(meetingStatus.meetingDate)
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>(() => {
    return savedPlayers !== null && savedMeetingDate === meetingStatus.meetingDate
      ? savedPlayers.split('\n').filter((player) => recentPlayers.includes(player))
      : recentPlayers
  })
  const [newbiePlayers, setNewbiePlayers] = useState<string[]>(() => {
    const savedNewbies = window.sessionStorage.getItem('kt-cps-newbie-attendees')
    const savedNewbieMeetingDate = window.sessionStorage.getItem('kt-cps-newbie-attendees-meeting-date')
    if (savedNewbies === null || savedNewbieMeetingDate !== meetingStatus.meetingDate) return []

    try {
      const players = JSON.parse(savedNewbies)
      return Array.isArray(players) && players.every((player): player is string => typeof player === 'string')
        ? players
        : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    if (meetingDateRef.current === meetingStatus.meetingDate) return
    meetingDateRef.current = meetingStatus.meetingDate
    hasSavedSelectedPlayers.current = false
    setSelectedPlayers(recentPlayers)
    setNewbiePlayers([])
  }, [meetingStatus.meetingDate, recentPlayers])

  useEffect(() => {
    window.sessionStorage.setItem('kt-cps-selected-attendees', selectedPlayers.join('\n'))
    window.sessionStorage.setItem('kt-cps-selected-attendees-meeting-date', meetingStatus.meetingDate)
  }, [meetingStatus.meetingDate, selectedPlayers])

  useEffect(() => {
    window.sessionStorage.setItem('kt-cps-newbie-attendees', JSON.stringify(newbiePlayers))
    window.sessionStorage.setItem('kt-cps-newbie-attendees-meeting-date', meetingStatus.meetingDate)
  }, [meetingStatus.meetingDate, newbiePlayers])

  const selectedMatrixPlayers = useMemo(() => [
    ...selectedPlayers.filter((player) => matrixPlayers.includes(player)),
    ...newbiePlayers,
  ], [matrixPlayers, newbiePlayers, selectedPlayers])
  const selectedAttendees = useMemo(() => [...selectedPlayers, ...newbiePlayers], [newbiePlayers, selectedPlayers])
  const maxStreak = Math.max(0, ...matrixPlayers.map((player) => consecutiveGames.get(player) ?? 0))
  const attendingPlayers = [...matrixPlayers].sort((firstPlayer, secondPlayer) =>
    (consecutiveGames.get(secondPlayer) ?? 0) - (consecutiveGames.get(firstPlayer) ?? 0)
    || firstPlayer.localeCompare(secondPlayer))
  const availableMaps = useMemo(() => {
    if (winningMapNames !== null) {
      return MAPS.filter((map) => winningMapNames.includes(map.name))
    }
    if (selectedAttendees.length === 0) return []
    return MAPS.filter((map) => map.owners.some((owner) => selectedAttendees.includes(owner)))
  }, [selectedAttendees, winningMapNames])
  const handleAttendanceChange = useCallback((playerNames: string[], changedByUser: boolean) => {
    if (changedByUser || !hasSavedSelectedPlayers.current) {
      setSelectedPlayers(playerNames)
      hasSavedSelectedPlayers.current = true
    }
  }, [])
  const handleWinningMapsChange = useCallback((mapNames: string[]) => {
    setWinningMapNames(mapNames)
  }, [])
  const addNewbiePlayer = () => {
    let index = 1
    let player = `Newbie ${index}`
    while (selectedMatrixPlayers.includes(player)) {
      index += 1
      player = `Newbie ${index}`
    }
    setNewbiePlayers((current) => [...current, player])
  }
  const suggestedMatchups = useMemo(() => {
    const remaining = new Set(selectedMatrixPlayers)
    const suggestions: SuggestedMatchup[] = []
    const eligibleByePlayers = selectedPlayers.filter((player) => remaining.has(player))
    const byeCandidates = remaining.size % 2 === 1
      ? eligibleByePlayers.filter((player) => (consecutiveGames.get(player) ?? 0) === Math.max(
        ...eligibleByePlayers.map((eligiblePlayer) => consecutiveGames.get(eligiblePlayer) ?? 0),
      ))
      : []
    const byePlayer = byeCandidates.length > 0
      ? [...byeCandidates].sort((first, second) => {
        const getCandidateMatchups = (byeCandidate: string) => {
          const candidateRemaining = new Set(remaining)
          candidateRemaining.delete(byeCandidate)
          const candidateSuggestions: SuggestedMatchup[] = []

          lockedMatchups.forEach((pair) => {
            const [firstPlayer, secondPlayer] = pair.split('::')
            if (candidateRemaining.has(firstPlayer) && candidateRemaining.has(secondPlayer)) {
              candidateSuggestions.push({ firstPlayer, secondPlayer, lastPlayed: latestMatchups.get(pair) })
              candidateRemaining.delete(firstPlayer)
              candidateRemaining.delete(secondPlayer)
            }
          })

          candidateSuggestions.push(...selectBestMatchups(
            [...candidateRemaining].sort(),
            latestMatchups,
            new Set(bannedMatchups),
            0,
          ))
          return candidateSuggestions
        }

        return compareByeCandidates(getCandidateMatchups(first), getCandidateMatchups(second))
          || first.localeCompare(second)
      })[0]
      : undefined
    if (byePlayer) remaining.delete(byePlayer)

    lockedMatchups.forEach((pair) => {
      const [firstPlayer, secondPlayer] = pair.split('::')
      if (remaining.has(firstPlayer) && remaining.has(secondPlayer)) {
        suggestions.push({ firstPlayer, secondPlayer, lastPlayed: latestMatchups.get(pair) })
        remaining.delete(firstPlayer)
        remaining.delete(secondPlayer)
      }
    })

    suggestions.push(...selectBestMatchups([...remaining].sort(), latestMatchups, new Set(bannedMatchups), randomSeed))

    return { suggestions, byePlayer, needsReturningPlayer: remaining.size % 2 === 1 }
  }, [bannedMatchups, consecutiveGames, latestMatchups, lockedMatchups, selectedMatrixPlayers, selectedPlayers, randomSeed])

  const matchupsWithMaps = useMemo(() => suggestedMatchups.suggestions.map((matchup) => ({
    ...matchup,
    map: selectedMaps[`${matchup.firstPlayer}-${matchup.secondPlayer}`],
  })), [selectedMaps, suggestedMatchups])

  const addMatchupRule = (type: 'lock' | 'ban') => {
    if (!ruleFirstPlayer || !ruleSecondPlayer || ruleFirstPlayer === ruleSecondPlayer) return
    const pair = getPairKey(ruleFirstPlayer, ruleSecondPlayer)
    if (type === 'lock') {
      setLockedMatchups((current) => current.includes(pair) ? current : [...current, pair])
      setBannedMatchups((current) => current.filter((item) => item !== pair))
    } else {
      setBannedMatchups((current) => current.includes(pair) ? current : [...current, pair])
      setLockedMatchups((current) => current.filter((item) => item !== pair))
    }
    setRuleFirstPlayer('')
    setRuleSecondPlayer('')
  }

  const removeMatchupRule = (pair: string) => {
    setLockedMatchups((current) => current.filter((item) => item !== pair))
    setBannedMatchups((current) => current.filter((item) => item !== pair))
  }

  const handleMapSelect = (map: MapData) => {
    if (!spinningMatchup) return
    setSelectedMaps((current) => ({ ...current, [spinningMatchup]: map }))
  }

  const openWheel = (matchupKey: string) => {
    setSpinningMatchup(matchupKey)
  }

  const randomizeMaps = () => {
    if (availableMaps.length === 0) return

    const mapPool = [...availableMaps]
    for (let index = mapPool.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1))
      ;[mapPool[index], mapPool[randomIndex]] = [mapPool[randomIndex], mapPool[index]]
    }

    setSelectedMaps(Object.fromEntries(suggestedMatchups.suggestions.slice(0, mapPool.length).map((matchup, index) => [
      `${matchup.firstPlayer}-${matchup.secondPlayer}`,
      mapPool[index],
    ])))
  }

  return (
    <div hidden={!isActive}>
      <section className="tab-summary" aria-label="Game night overview">
        <div className="tab-summary-meeting">
          <div className="meeting-title">
            <span>Next Game Night</span>
            <strong>{formatDate(meetingStatus.meetingDate)}</strong>
          </div>
          <div className={meetingStatus.kind === 'started' ? 'countdown live' : 'countdown'} aria-label={meetingStatus.kind === 'started' ? 'Game night in progress' : 'Time until next game night'}>
            {meetingStatus.kind === 'started' ? (
              <>Game Night Started <strong>{formatMeetingElapsedTime(meetingStatus.elapsedMs)} ago</strong></>
            ) : (
              <>Next Game Night in <strong>{formatTimeUntil(meetingStatus.timeUntil)}</strong></>
            )}
          </div>
        </div>
      </section>
      <MapVoting
        onAttendanceChange={handleAttendanceChange}
        onWinningMapsChange={handleWinningMapsChange}
        refreshKey={meetingStatus.meetingDate}
      />

      <div className="matrix-toolbar">
        <span>{matrixPlayers.length} {matrixPlayers.length === 1 ? 'player' : 'players'} shown</span>
        <label>Show players
          <select value={playerWindow} onChange={(event) => { const value = event.target.value; setSearchParams((currentParams) => { const nextParams = new URLSearchParams(currentParams); if (value === '3') nextParams.delete('window'); else nextParams.set('window', value); return nextParams }) }}>
            {PLAYER_WINDOWS.map((window) => <option value={window.value} key={window.value}>{window.label}</option>)}
          </select>
        </label>
      </div>

      <section className="attendees" aria-labelledby="attendees-heading">
        <div><h3 id="attendees-heading">Players Attending</h3><p>Confirmed players appear in one suggested matchup.</p></div>
        <div className="planner-players">
          {attendingPlayers.map((player) => {
            const streak = consecutiveGames.get(player) ?? 0
            const isLongestStreak = streak === maxStreak && streak > 0
            return (
            <label key={player}>
              <input
                type="checkbox"
                checked={selectedPlayers.includes(player)}
                onChange={() => setSelectedPlayers((current) =>
                  current.includes(player)
                    ? current.filter((selected) => selected !== player)
                    : [...current, player]
                )}
              />
              {player}{isLongestStreak && <span className="streak-fire" aria-label="Longest streak">🔥</span>}
              <small className={isLongestStreak ? 'streak-highlight' : ''}>{streak} streak</small>
            </label>
          )})}
          {newbiePlayers.map((player) => (
            <div className="newbie-player" key={player}>
              <span>{player}</span>
              <small>newbie</small>
              <button type="button" aria-label={`Remove ${player}`} onClick={() => setNewbiePlayers((current) => current.filter((newbie) => newbie !== player))}>Remove</button>
            </div>
          ))}
          <button type="button" className="newbie-add-button" onClick={addNewbiePlayer}>+ Add newbie player</button>
        </div>
        <p className="attendee-count">{selectedAttendees.length} players attending</p>
      </section>

      {selectedAttendees.length > 0 && (
        <section className="maps-section" aria-labelledby="maps-heading">
          <header className="section-heading"><h3 id="maps-heading">{winningMapNames !== null ? 'Winning Maps' : 'Available Maps'}</h3><span>{availableMaps.length} available</span></header>
          <div className="available-map-list">{availableMaps.map((map) => <span className="available-map" key={map.name}><strong>{map.name}</strong><small>{map.owners.filter((owner) => selectedAttendees.includes(owner)).join(', ')}</small></span>)}</div>
          {availableMaps.length === 0 && <p className="no-maps">No maps available for selected players.</p>}
        </section>
      )}

      <section className="matchup-planner" aria-labelledby="planner-heading">
        <div className="matchup-rules">
          <strong>Matchup Rules</strong>
          <div className="rule-form">
            <select
              aria-label="First player"
              value={ruleFirstPlayer}
              onChange={(event) => setRuleFirstPlayer(event.target.value)}
            >
              <option value="">First player</option>
              {selectedMatrixPlayers.map((player) => (
                <option value={player} key={player}>{player}</option>
              ))}
            </select>
            <select
              aria-label="Second player"
              value={ruleSecondPlayer}
              onChange={(event) => setRuleSecondPlayer(event.target.value)}
            >
              <option value="">Second player</option>
              {selectedMatrixPlayers.map((player) => (
                <option value={player} key={player}>{player}</option>
              ))}
            </select>
            <button type="button" onClick={() => addMatchupRule('lock')}>Lock matchup</button>
            <button type="button" onClick={() => addMatchupRule('ban')}>Ban matchup</button>
            <button type="button" className="randomize-btn" onClick={() => setRandomSeed((s) => s + 1)}>Randomize</button>
            <button type="button" className="randomize-btn" onClick={randomizeMaps}>Randomize Maps</button>
          </div>
          {[
            ...lockedMatchups.map((pair) => ({ pair, label: 'Locked' })),
            ...bannedMatchups.map((pair) => ({ pair, label: 'Banned' })),
          ].map(({ pair, label }) => {
            const [firstPlayer, secondPlayer] = pair.split('::')
            return (
              <div className="rule" key={pair}>
                <span>{label}</span>
                <b>{firstPlayer} vs {secondPlayer}</b>
                <button type="button" onClick={() => removeMatchupRule(pair)}>Remove</button>
              </div>
            )
          })}
        </div>

        {suggestedMatchups.suggestions.length > 0 || suggestedMatchups.byePlayer || suggestedMatchups.needsReturningPlayer ? (
          <div className="suggestions">
            <strong>Suggested Matchups</strong>
            {matchupsWithMaps.map(({ firstPlayer, secondPlayer, lastPlayed, map }) => {
              const matchupKey = `${firstPlayer}-${secondPlayer}`
              const isLocked = lockedMatchups.includes(getPairKey(firstPlayer, secondPlayer))
              return (
                <div
                  className={isLocked ? 'suggestion locked' : 'suggestion'}
                  key={matchupKey}
                >
                  <span className="suggestion-pair">
                    <b>{firstPlayer}</b> vs <b>{secondPlayer}</b>
                  </span>
                  <span className="suggestion-meta">
                    {lastPlayed
                      ? `Last played ${formatDate(lastPlayed)} (${getElapsedTime(lastPlayed)})`
                      : 'Never played'}
                  </span>
                  <div className="suggestion-map-row">
                    {map ? <span className="suggestion-map">Map: {map.name}</span> : <span className="suggestion-map">Map: unassigned</span>}
                    <button type="button" className="spin-btn-small" onClick={() => openWheel(matchupKey)} disabled={spinningMatchup !== null && spinningMatchup !== matchupKey}>
                      Spin
                    </button>
                  </div>
                </div>
              )
            })}
            {suggestedMatchups.byePlayer && <small>{suggestedMatchups.byePlayer} gets a bye after {consecutiveGames.get(suggestedMatchups.byePlayer)} game streak.</small>}
            {suggestedMatchups.needsReturningPlayer && <small>Add a returning player before generating an odd-player matchup. Newbie players never get a bye.</small>}
          </div>
        ) : (
          <p className="no-suggestions">Select at least two players to generate matchups.</p>
        )}
      </section>
      <MapWheel
        maps={MAPS}
        preselectedMapNames={winningMapNames ?? []}
        isOpen={spinningMatchup !== null}
        onClose={() => setSpinningMatchup(null)}
        onSelect={handleMapSelect}
      />
    </div>
  )
}

export default NextMeeting