import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { PeekCard, SwipeCard } from '../components/SwipeCard'
import type { SwipeCardHandle } from '../components/SwipeCard'
import {
  useGetNearbyQuery, useGetProfileOptionsQuery, useSwipeMutation, useUpdateMyLocationMutation,
} from '../services/api'
import type { Match, SwipeDirection } from '../types/api'
import { parseError } from '../utils/errors'

export default function Discover() {
  // Always page 1: the server leaves out people I've already swiped, so page 1 is the next batch.
  const { data, error, isFetching, refetch } = useGetNearbyQuery(1)
  const { data: options } = useGetProfileOptionsQuery()
  const [swipe] = useSwipeMutation()
  const [updateLocation, { isLoading: locating, error: locationError }] = useUpdateMyLocationMutation()

  const [swiped, setSwiped] = useState<Set<string>>(new Set()) // hidden at once, before the server catches up
  const [newMatch, setNewMatch] = useState<Match | null>(null)
  const [problem, setProblem] = useState('')
  const [geoError, setGeoError] = useState('')
  const handle = useRef<SwipeCardHandle | null>(null)

  const deck = (data?.results ?? []).filter((p) => !swiped.has(p.id))
  const top = deck[0]

  // Deck ran out but the server has more: fetch the next batch.
  useEffect(() => {
    if (data && deck.length === 0 && data.has_more && !isFetching) refetch()
  }, [data, deck.length, isFetching, refetch])

  const onSwiped = useCallback(
    async (direction: SwipeDirection) => {
      if (!top) return
      const id = top.id
      setProblem('')
      setSwiped((prev) => new Set(prev).add(id))
      const result = await swipe({ user_id: id, direction })
      if ('data' in result && result.data?.matched && result.data.match) {
        setNewMatch(result.data.match)
      } else if ('error' in result) {
        // 409 = already swiped (e.g. on another device): keep the card gone. Anything else: bring it back.
        const status = (result.error as { status?: number }).status
        if (status !== 409) {
          setSwiped((prev) => {
            const next = new Set(prev)
            next.delete(id)
            return next
          })
          setProblem(parseError(result.error).message)
        }
      }
    },
    [top, swipe],
  )

  // Arrow keys: left = pass, right = like.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (newMatch || (e.target as HTMLElement).closest('input, textarea, select')) return
      if (e.key === 'ArrowRight') handle.current?.swipe('like')
      if (e.key === 'ArrowLeft') handle.current?.swipe('pass')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [newMatch])

  const needsLocation =
    error && 'data' in error && (error.data as { code?: string } | undefined)?.code === 'location_required'

  function shareLocation() {
    setGeoError('')
    if (!navigator.geolocation) {
      setGeoError("Your browser doesn't support location.")
      return
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const result = await updateLocation({ latitude: pos.coords.latitude, longitude: pos.coords.longitude })
        if ('data' in result) refetch()
      },
      () => setGeoError('Location permission was denied. Allow it in your browser to see people nearby.'),
    )
  }

  if (needsLocation) {
    return (
      <div className="card center">
        <h2>Share your location</h2>
        <p className="muted">We use it to show people near you. Others only see a rounded distance, never where you are.</p>
        <button className="primary" onClick={shareLocation} disabled={locating}>
          {locating ? 'Saving…' : 'Share my location'}
        </button>
        {(geoError || locationError) && <p className="banner error">{geoError || parseError(locationError).message}</p>}
      </div>
    )
  }
  if (error) return <p className="banner error">{parseError(error).message}</p>
  if (!data) return <p>Loading…</p>

  return (
    <div className="deck-page">
      {top ? (
        <>
          <div className="deck">
            {deck[1] && <PeekCard key={deck[1].id} person={deck[1]} />}
            <SwipeCard
              key={top.id} person={top} lookingFor={options?.looking_for}
              onSwiped={onSwiped} register={(h) => { handle.current = h }}
            />
          </div>
          <div className="actions">
            <button className="round pass" onClick={() => handle.current?.swipe('pass')} aria-label="Pass">✕</button>
            <button className="round like" onClick={() => handle.current?.swipe('like')} aria-label="Like">♥</button>
          </div>
          <p className="hint center-text">Drag the card, use the buttons, or press ← / →. Tap the photo for more.</p>
        </>
      ) : (
        <div className="card center">
          <h2>{isFetching ? 'Looking for people…' : "You're all caught up"}</h2>
          {!isFetching && (
            <p className="muted">
              No one new nearby. Try widening your age range or distance in <Link to="/profile">your profile</Link>, or check back later.
            </p>
          )}
          {!isFetching && <button onClick={() => { setSwiped(new Set()); refetch() }}>Refresh</button>}
        </div>
      )}
      {problem && <p className="banner error" role="alert">{problem}</p>}

      {newMatch && (
        <div className="overlay" role="dialog" aria-modal="true" aria-label="New match">
          <div className="card center match-pop">
            <h2>It's a match! 💘</h2>
            <Avatar src={newMatch.other.photo} name={newMatch.other.first_name} size={96} />
            <p>You and {newMatch.other.first_name} liked each other.</p>
            <Link className="primary btn" to={`/matches/${newMatch.id}`}>Send a message</Link>
            <button className="link" onClick={() => setNewMatch(null)}>Keep swiping</button>
          </div>
        </div>
      )}
    </div>
  )
}
