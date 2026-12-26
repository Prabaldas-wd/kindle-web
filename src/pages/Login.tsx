import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAppDispatch } from '../app/hooks'
import { Field } from '../components/Field'
import { setTokens } from '../features/auth/authSlice'
import { useLoginMutation } from '../services/api'
import { parseError } from '../utils/errors'

export default function Login() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation() as { state?: { from?: { pathname: string } } }
  const [login, { isLoading, error }] = useLoginMutation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { message, fields } = parseError(error)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const result = await login({ email, password })
    if ('data' in result && result.data) {
      dispatch(setTokens(result.data.tokens))
      navigate(location.state?.from?.pathname ?? '/', { replace: true })
    }
  }

  return (
    <div className="auth-page">
      <form className="card" onSubmit={onSubmit}>
        <h1>Welcome back</h1>
        <Field label="Email" error={fields.email}>
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label="Password" error={fields.password}>
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        {message && <p className="banner error" role="alert">{message}</p>}
        <button className="primary" disabled={isLoading}>{isLoading ? 'Signing in…' : 'Log in'}</button>
        <p className="hint">New here? <Link to="/register">Create an account</Link></p>
      </form>
    </div>
  )
}
