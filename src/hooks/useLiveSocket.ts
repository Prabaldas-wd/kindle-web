import { useEffect, useRef } from 'react'
import { useAppDispatch, useAppSelector } from '../app/hooks'
import { api, mergeMessages } from '../services/api'
import type { LiveEvent } from '../types/api'

interface Handlers {
  meId: string | undefined
  onMatch: (matchId: string) => void
  onIncomingMessage: (matchId: string) => void
}

/**
 * Keeps one WebSocket open while signed in and turns server pushes into RTK Query cache updates,
 * so new messages, matches and read receipts show up without refreshing.
 */
export function useLiveSocket(handlers: Handlers) {
  const dispatch = useAppDispatch()
  const access = useAppSelector((s) => s.auth.tokens?.access)
  const latest = useRef(handlers)
  useEffect(() => {
    latest.current = handlers
  })

  useEffect(() => {
    if (!access) return
    let socket: WebSocket | null = null
    let retry = 0
    let timer: number | undefined
    let stopped = false

    function handle(event: LiveEvent) {
      const { meId, onMatch, onIncomingMessage } = latest.current
      switch (event.kind) {
        case 'message':
          dispatch(
            api.util.updateQueryData('getMessages', event.match_id, (draft) => {
              draft.results = mergeMessages(draft.results, [event.message])
            }),
          )
          dispatch(api.util.invalidateTags(['Matches']))
          if (event.message.sender_id !== meId) onIncomingMessage(event.match_id)
          break
        case 'match':
          dispatch(api.util.invalidateTags(['Matches']))
          onMatch(event.match_id)
          break
        case 'read':
          // The other person read my messages.
          dispatch(
            api.util.updateQueryData('getMessages', event.match_id, (draft) => {
              const now = new Date().toISOString()
              for (const m of draft.results) if (m.sender_id === meId && !m.read_at) m.read_at = now
            }),
          )
          dispatch(api.util.invalidateTags(['Matches']))
          break
        case 'unmatch':
          dispatch(api.util.invalidateTags(['Matches']))
          break
      }
    }

    function connect() {
      const scheme = location.protocol === 'https:' ? 'wss' : 'ws'
      socket = new WebSocket(`${scheme}://${location.host}/ws/live/?token=${encodeURIComponent(access!)}`)
      socket.onopen = () => {
        retry = 0
        // Pick up anything that happened while we were disconnected.
        dispatch(api.util.invalidateTags(['Matches', 'Messages']))
      }
      socket.onmessage = (e) => {
        try {
          handle(JSON.parse(e.data) as LiveEvent)
        } catch {
          /* ignore malformed frames */
        }
      }
      socket.onclose = (e) => {
        if (stopped || e.code === 4401) return // 4401: token rejected; a new token restarts this effect
        timer = window.setTimeout(connect, Math.min(1000 * 2 ** retry++, 15000))
      }
    }

    connect()
    return () => {
      stopped = true
      window.clearTimeout(timer)
      socket?.close()
    }
  }, [access, dispatch])
}
