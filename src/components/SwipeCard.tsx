import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import type { Option, PublicProfile, SwipeDirection } from '../types/api'

const THRESHOLD = 110 // px dragged before a release counts as a swipe
const EXIT_MS = 220

const label = (options: Option[] | undefined, value: string) =>
  options?.find((o) => o.value === value)?.label ?? value

export interface SwipeCardHandle {
  swipe: (direction: SwipeDirection) => void
}

/** The top card. Drag it, or use `ref.swipe()` (buttons / arrow keys), to like or pass. */
export function SwipeCard({
  person, lookingFor, onSwiped, register,
}: {
  person: PublicProfile
  lookingFor: Option[] | undefined
  onSwiped: (direction: SwipeDirection) => void
  register: (handle: SwipeCardHandle | null) => void
}) {
  const [dx, setDx] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [exit, setExit] = useState<SwipeDirection | null>(null)
  const [photoIndex, setPhotoIndex] = useState(0)
  const start = useRef<{ x: number; moved: boolean } | null>(null)

  function fly(direction: SwipeDirection) {
    if (exit) return
    setExit(direction)
    window.setTimeout(() => onSwiped(direction), EXIT_MS)
  }
  // Let the parent trigger a swipe from buttons / keyboard.
  register({ swipe: fly })

  function onDown(e: PointerEvent) {
    if (exit) return
    start.current = { x: e.clientX, moved: false }
    setDragging(true)
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function onMove(e: PointerEvent) {
    if (!start.current) return
    const delta = e.clientX - start.current.x
    if (Math.abs(delta) > 5) start.current.moved = true
    setDx(delta)
  }
  function onUp() {
    if (!start.current) return
    const { moved } = start.current
    start.current = null
    setDragging(false)
    if (dx > THRESHOLD) fly('like')
    else if (dx < -THRESHOLD) fly('pass')
    else {
      setDx(0)
      // A tap (no drag) flips to the next photo.
      if (!moved && person.photos.length > 1) setPhotoIndex((i) => (i + 1) % person.photos.length)
    }
  }

  const x = exit ? (exit === 'like' ? 700 : -700) : dx
  const style = {
    transform: `translateX(${x}px) rotate(${x / 18}deg)`,
    transition: dragging ? 'none' : `transform ${EXIT_MS}ms ease-out`,
  }
  const photo = person.photos[photoIndex]?.image

  return (
    <article
      className="swipe-card top" style={style} aria-label={`${person.first_name}, ${person.age}`}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
    >
      <div className="swipe-photo">
        {photo ? <img src={photo} alt="" draggable={false} /> : <div className="no-photo">No photo</div>}
        {person.photos.length > 1 && (
          <div className="dots" aria-hidden>
            {person.photos.map((p, i) => <span key={p.id} className={i === photoIndex ? 'on' : ''} />)}
          </div>
        )}
        <span className="stamp-like" style={{ opacity: Math.min(Math.max(x / THRESHOLD, 0), 1) }}>LIKE</span>
        <span className="stamp-nope" style={{ opacity: Math.min(Math.max(-x / THRESHOLD, 0), 1) }}>NOPE</span>
      </div>
      <div className="swipe-info">
        <h3>{person.first_name}, {person.age}</h3>
        <p className="muted">
          {[person.job_title, person.city].filter(Boolean).join(' · ')}
          {person.distance_km != null && ` · ${person.distance_km} km away`}
        </p>
        {person.bio && <p>{person.bio}</p>}
        <p className="muted">Looking for: {label(lookingFor, person.looking_for)}</p>
        {person.interests.length > 0 && (
          <div className="chips">
            {person.interests.map((name) => <span key={name} className="chip static">{name}</span>)}
          </div>
        )}
      </div>
    </article>
  )
}

/** The card underneath: a peek at the next person, not interactive. */
export function PeekCard({ person }: { person: PublicProfile }) {
  const photo = person.photos[0]?.image
  return (
    <article className="swipe-card peek" aria-hidden>
      <div className="swipe-photo">
        {photo ? <img src={photo} alt="" draggable={false} /> : <div className="no-photo">No photo</div>}
      </div>
    </article>
  )
}
