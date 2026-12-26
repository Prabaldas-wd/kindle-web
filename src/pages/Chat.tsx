import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import {
  useGetMatchesQuery, useGetMessagesQuery, useGetOlderMessagesMutation, useMarkReadMutation,
  useSendMessageMutation, useUnmatchMutation,
} from '../services/api'
import { parseError } from '../utils/errors'

const MAX_LENGTH = 1000

const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })

export default function Chat() {
  const { matchId = '' } = useParams()
  const { meId } = useOutletContext<{ meId?: string }>()
  const navigate = useNavigate()

  const { data: matches, isLoading: matchesLoading } = useGetMatchesQuery()
  const match = matches?.find((m) => m.id === matchId)
  const { data, error, isLoading } = useGetMessagesQuery(matchId)
  const [loadOlder, { isLoading: loadingOlder }] = useGetOlderMessagesMutation()
  const [send, { isLoading: sending, error: sendError }] = useSendMessageMutation()
  const [markRead] = useMarkReadMutation()
  const [unmatch] = useUnmatchMutation()
  const [text, setText] = useState('')

  const messages = data?.results ?? []
  const last = messages[messages.length - 1]
  const bottom = useRef<HTMLDivElement>(null)
  const keepPosition = useRef(false) // true while older messages are being added at the top

  // Scroll to the newest message when one arrives (not when older ones load at the top).
  useLayoutEffect(() => {
    if (keepPosition.current) {
      keepPosition.current = false
      return
    }
    bottom.current?.scrollIntoView({ block: 'end' })
  }, [last?.id])

  // Mark the other person's messages read when the chat is open and a new one from them arrives.
  const lastIncomingId = [...messages].reverse().find((m) => m.sender_id !== meId)?.id
  useEffect(() => {
    if (meId && lastIncomingId !== undefined) markRead(matchId)
  }, [lastIncomingId, meId, matchId, markRead])

  async function onSend(e: FormEvent) {
    e.preventDefault()
    const body = text.trim()
    if (!body || sending) return
    const result = await send({ matchId, body })
    if ('data' in result) setText('')
  }

  async function onLoadOlder() {
    if (!messages.length) return
    keepPosition.current = true
    await loadOlder({ matchId, before: messages[0].id })
  }

  async function onUnmatch() {
    if (!match || !window.confirm(`Unmatch with ${match.other.first_name}? The chat will be deleted for both of you.`)) return
    await unmatch(matchId)
    navigate('/matches', { replace: true })
  }

  if (matchesLoading || isLoading) return <p>Loading…</p>
  if (!match || error) {
    return (
      <div className="card center">
        <h2>Chat not found</h2>
        <p className="muted">This match no longer exists.</p>
        <Link to="/matches">Back to matches</Link>
      </div>
    )
  }

  return (
    <div className="chat">
      <header className="chat-head">
        <Link to="/matches" className="link" aria-label="Back to matches">←</Link>
        <Avatar src={match.other.photo} name={match.other.first_name} size={40} />
        <strong className="grow">{match.other.first_name}</strong>
        <button className="link danger" onClick={onUnmatch}>Unmatch</button>
      </header>

      <div className="chat-log" role="log" aria-live="polite">
        {data?.has_more && (
          <button className="link center-btn" onClick={onLoadOlder} disabled={loadingOlder}>
            {loadingOlder ? 'Loading…' : 'Load earlier messages'}
          </button>
        )}
        {messages.length === 0 && <p className="muted center-text">You matched! Say hi to {match.other.first_name} 👋</p>}
        {messages.map((m) => {
          const mine = m.sender_id === meId
          return (
            <div key={m.id} className={`bubble-row ${mine ? 'mine' : 'theirs'}`}>
              <div className="bubble">{m.body}</div>
              <span className="stamp">{time(m.created_at)}{mine && m.read_at ? ' · Read' : ''}</span>
            </div>
          )
        })}
        <div ref={bottom} />
      </div>

      {sendError && <p className="banner error" role="alert">{parseError(sendError).message}</p>}
      <form className="composer" onSubmit={onSend}>
        <input
          value={text} maxLength={MAX_LENGTH} placeholder="Type a message…" aria-label="Message"
          onChange={(e) => setText(e.target.value)} autoFocus
        />
        <button className="primary" disabled={sending || !text.trim()}>Send</button>
      </form>
    </div>
  )
}
