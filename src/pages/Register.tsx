import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAppDispatch } from '../app/hooks'
import { Field, Select } from '../components/Field'
import { InterestPicker } from '../components/InterestPicker'
import { setTokens } from '../features/auth/authSlice'
import { useGetProfileOptionsQuery, useRegisterMutation } from '../services/api'
import { parseError } from '../utils/errors'

// Latest birth date that is still 18+. Mirrors the backend's MIN_AGE check.
function maxBirthDate() {
  const d = new Date()
  d.setFullYear(d.getFullYear() - 18)
  return d.toISOString().slice(0, 10)
}

export default function Register() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { data: options, isLoading: optionsLoading, isError: optionsError } = useGetProfileOptionsQuery()
  const [register, { isLoading, error }] = useRegisterMutation()

  const [form, setForm] = useState({
    email: '', password: '', first_name: '', date_of_birth: '',
    gender: '', interested_in: '', looking_for: '', occupation: '',
  })
  const [interests, setInterests] = useState<string[]>([])
  const [photo, setPhoto] = useState<File | null>(null)
  const { message, fields } = parseError(error)

  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }))

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const body = new FormData()
    for (const [key, value] of Object.entries(form)) {
      if (value) body.append(key, value)
    }
    interests.forEach((name) => body.append('interests', name))
    if (photo) body.append('profile_photo', photo)

    const result = await register(body)
    if ('data' in result && result.data) {
      dispatch(setTokens(result.data.tokens))
      navigate('/profile', { replace: true })
    }
  }

  if (optionsLoading) return <div className="auth-page"><p>Loading…</p></div>
  if (optionsError || !options) {
    return <div className="auth-page"><p className="banner error">Couldn't load the sign-up form. Is the backend running?</p></div>
  }

  return (
    <div className="auth-page">
      <form className="card wide" onSubmit={onSubmit}>
        <h1>Create your account</h1>

        <div className="grid">
          <Field label="Email" error={fields.email}>
            <input type="email" autoComplete="email" value={form.email} onChange={(e) => set('email')(e.target.value)} required />
          </Field>
          <Field label="Password" error={fields.password}>
            <input type="password" autoComplete="new-password" value={form.password} onChange={(e) => set('password')(e.target.value)} required />
          </Field>
          <Field label="First name" error={fields.first_name}>
            <input value={form.first_name} maxLength={50} onChange={(e) => set('first_name')(e.target.value)} required />
          </Field>
          <Field label="Date of birth" error={fields.date_of_birth}>
            <input type="date" max={maxBirthDate()} value={form.date_of_birth} onChange={(e) => set('date_of_birth')(e.target.value)} required />
          </Field>
          <Field label="I am" error={fields.gender}>
            <Select value={form.gender} onChange={set('gender')} options={options.gender} required />
          </Field>
          <Field label="Interested in" error={fields.interested_in}>
            <Select value={form.interested_in} onChange={set('interested_in')} options={options.interested_in} required />
          </Field>
          <Field label="Looking for" error={fields.looking_for}>
            <Select value={form.looking_for} onChange={set('looking_for')} options={options.looking_for} required />
          </Field>
          <Field label="Occupation (optional)" error={fields.occupation}>
            <input value={form.occupation} maxLength={80} onChange={(e) => set('occupation')(e.target.value)} />
          </Field>
        </div>

        <Field label="Interests & hobbies (optional)" error={fields.interests}>
          <InterestPicker all={options.interests} selected={interests} max={options.limits.max_interests} onChange={setInterests} />
        </Field>

        <Field label="Profile photo (optional)" error={fields.profile_photo}>
          <input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
        </Field>

        {message && <p className="banner error" role="alert">{message}</p>}
        <button className="primary" disabled={isLoading}>{isLoading ? 'Creating account…' : 'Sign up'}</button>
        <p className="hint">Already have an account? <Link to="/login">Log in</Link></p>
      </form>
    </div>
  )
}
