import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAppSelector } from '../app/hooks'

/** Signed-in pages. Everyone else is sent to the login page. */
export function ProtectedRoute() {
  const signedIn = useAppSelector((s) => !!s.auth.tokens)
  const location = useLocation()
  if (!signedIn) return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}

/** Login / register pages. Signed-in users go to the app instead. */
export function PublicOnlyRoute() {
  const signedIn = useAppSelector((s) => !!s.auth.tokens)
  if (signedIn) return <Navigate to="/" replace />
  return <Outlet />
}
