import { useCallback, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../app/hooks'
import { clearTokens } from '../features/auth/authSlice'
import { useLiveSocket } from '../hooks/useLiveSocket'
import { api, useGetMatchesQuery, useGetMeQuery, useLogoutMutation } from '../services/api'

export function Layout() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const refresh = useAppSelector((s) => s.auth.tokens?.refresh)
  const [logout, { isLoading }] = useLogoutMutation()
  const { data: me } = useGetMeQuery()
  const { data: matches } = useGetMatchesQuery()
  const [toast, setToast] = useState<{ text: string; to: string } | null>(null)

  const unread = matches?.reduce((sum, m) => sum + m.unread_count, 0) ?? 0

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 5000)
    return () => window.clearTimeout(timer)
  }, [toast])

  useLiveSocket({
    meId: me?.id,
    onMatch: useCallback((id: string) => setToast({ text: "It's a match! 💘", to: `/matches/${id}` }), []),
    onIncomingMessage: useCallback(
      (id: string) => {
        // No pop-up if you're already looking at that chat.
        if (location.pathname !== `/matches/${id}`) setToast({ text: 'New message', to: `/matches/${id}` })
      },
      [location.pathname],
    ),
  })

  async function handleLogout() {
    // Tell the server to blacklist the refresh token. Sign out locally even if that fails.
    if (refresh) await logout({ refresh })
    dispatch(clearTokens())
    dispatch(api.util.resetApiState())
    navigate('/login', { replace: true })
  }

  return (
    <div className="shell">
      <header className="topbar">
        <span className="brand">Kindle</span>
        <nav>
          <NavLink to="/" end>Discover</NavLink>
          <NavLink to="/matches">
            Matches{unread > 0 && <span className="count" aria-label={`${unread} unread`}>{unread}</span>}
          </NavLink>
          <NavLink to="/profile">My profile</NavLink>
        </nav>
        <button className="link" onClick={handleLogout} disabled={isLoading}>Log out</button>
      </header>
      <main className="content">
        <Outlet context={{ meId: me?.id }} />
      </main>
      {toast && (
        <button className="toast" role="status" onClick={() => { navigate(toast.to); setToast(null) }}>
          {toast.text}
        </button>
      )}
    </div>
  )
}
