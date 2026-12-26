import { useState } from 'react'
import type { FormEvent } from 'react'
import { Field, Select } from '../components/Field'
import { InterestPicker } from '../components/InterestPicker'
import { PhotoManager } from '../components/PhotoManager'
import {
  useGetMyProfileQuery, useGetProfileOptionsQuery, useUpdateMyProfileMutation,
} from '../services/api'
import type { Profile as ProfileData, ProfileOptions, ProfileUpdate } from '../types/api'
import { parseError } from '../utils/errors'

function toDraft(p: ProfileData): ProfileUpdate {
  return {
    first_name: p.first_name, gender: p.gender, show_gender: p.show_gender,
    interested_in: p.interested_in, looking_for: p.looking_for, bio: p.bio,
    job_title: p.job_title, company: p.company, education: p.education, school: p.school,
    height_cm: p.height_cm, interests: p.interests, drinking: p.drinking, smoking: p.smoking,
    workout: p.workout, kids: p.kids, city: p.city, pref_min_age: p.pref_min_age,
    pref_max_age: p.pref_max_age, pref_max_distance_km: p.pref_max_distance_km,
  }
}

function ProfileForm({ profile, options }: { profile: ProfileData; options: ProfileOptions }) {
  const [update, { isLoading, error, isSuccess, reset }] = useUpdateMyProfileMutation()
  const [draft, setDraft] = useState<ProfileUpdate>(() => toDraft(profile))
  const { message, fields } = parseError(error)

  function set<K extends keyof ProfileUpdate>(key: K, value: ProfileUpdate[K]) {
    setDraft((d) => ({ ...d, [key]: value }))
    if (isSuccess) reset()
  }
  const text = (key: 'first_name' | 'bio' | 'job_title' | 'company' | 'school' | 'city') => draft[key] ?? ''
  const num = (key: 'pref_min_age' | 'pref_max_age' | 'pref_max_distance_km') =>
    (e: React.ChangeEvent<HTMLInputElement>) => set(key, Number(e.target.value))

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    update(draft)
  }

  return (
    <form className="card wide" onSubmit={onSubmit}>
      <h2>{profile.first_name}, {profile.age}</h2>
      <p className="muted">Date of birth is locked after sign-up.</p>

      <h3>Basics</h3>
      <div className="grid">
        <Field label="First name" error={fields.first_name}>
          <input value={text('first_name')} maxLength={50} onChange={(e) => set('first_name', e.target.value)} required />
        </Field>
        <Field label="City" error={fields.city}>
          <input value={text('city')} maxLength={100} onChange={(e) => set('city', e.target.value)} />
        </Field>
        <Field label="I am" error={fields.gender}>
          <Select value={draft.gender ?? ''} onChange={(v) => set('gender', v)} options={options.gender} />
        </Field>
        <Field label="Interested in" error={fields.interested_in}>
          <Select value={draft.interested_in ?? ''} onChange={(v) => set('interested_in', v)} options={options.interested_in} />
        </Field>
        <Field label="Looking for" error={fields.looking_for}>
          <Select value={draft.looking_for ?? ''} onChange={(v) => set('looking_for', v)} options={options.looking_for} />
        </Field>
        <label className="check">
          <input type="checkbox" checked={!!draft.show_gender} onChange={(e) => set('show_gender', e.target.checked)} />
          Show my gender on my profile
        </label>
      </div>

      <h3>About me</h3>
      <Field label="Bio" error={fields.bio}>
        <textarea rows={3} maxLength={500} value={text('bio')} onChange={(e) => set('bio', e.target.value)} />
      </Field>
      <div className="grid">
        <Field label="Job title" error={fields.job_title}>
          <input value={text('job_title')} maxLength={80} onChange={(e) => set('job_title', e.target.value)} />
        </Field>
        <Field label="Company" error={fields.company}>
          <input value={text('company')} maxLength={80} onChange={(e) => set('company', e.target.value)} />
        </Field>
        <Field label="Education" error={fields.education}>
          <Select value={draft.education ?? ''} onChange={(v) => set('education', v)} options={options.education} placeholder="Not set" />
        </Field>
        <Field label="School" error={fields.school}>
          <input value={text('school')} maxLength={100} onChange={(e) => set('school', e.target.value)} />
        </Field>
        <Field label="Height (cm)" error={fields.height_cm}>
          <input
            type="number" min={90} max={250} value={draft.height_cm ?? ''}
            onChange={(e) => set('height_cm', e.target.value ? Number(e.target.value) : null)}
          />
        </Field>
      </div>

      <h3>Interests</h3>
      <InterestPicker
        all={options.interests} selected={draft.interests ?? []}
        max={options.limits.max_interests} onChange={(names) => set('interests', names)}
      />
      {fields.interests && <p className="error">{fields.interests}</p>}

      <h3>Lifestyle</h3>
      <div className="grid">
        <Field label="Drinking" error={fields.drinking}>
          <Select value={draft.drinking ?? ''} onChange={(v) => set('drinking', v)} options={options.drinking} placeholder="Not set" />
        </Field>
        <Field label="Smoking" error={fields.smoking}>
          <Select value={draft.smoking ?? ''} onChange={(v) => set('smoking', v)} options={options.smoking} placeholder="Not set" />
        </Field>
        <Field label="Workout" error={fields.workout}>
          <Select value={draft.workout ?? ''} onChange={(v) => set('workout', v)} options={options.workout} placeholder="Not set" />
        </Field>
        <Field label="Kids" error={fields.kids}>
          <Select value={draft.kids ?? ''} onChange={(v) => set('kids', v)} options={options.kids} placeholder="Not set" />
        </Field>
      </div>

      <h3>Who I want to see</h3>
      <div className="grid">
        <Field label="Min age" error={fields.pref_min_age}>
          <input type="number" min={18} max={100} value={draft.pref_min_age ?? 18} onChange={num('pref_min_age')} />
        </Field>
        <Field label="Max age" error={fields.pref_max_age}>
          <input type="number" min={18} max={100} value={draft.pref_max_age ?? 40} onChange={num('pref_max_age')} />
        </Field>
        <Field label="Max distance (km)" error={fields.pref_max_distance_km}>
          <input type="number" min={1} max={500} value={draft.pref_max_distance_km ?? 50} onChange={num('pref_max_distance_km')} />
        </Field>
      </div>

      {message && <p className="banner error" role="alert">{message}</p>}
      {isSuccess && <p className="banner ok" role="status">Saved.</p>}
      <button className="primary" disabled={isLoading}>{isLoading ? 'Saving…' : 'Save changes'}</button>
    </form>
  )
}

export default function Profile() {
  const { data: profile, error, isLoading } = useGetMyProfileQuery()
  const { data: options } = useGetProfileOptionsQuery()

  if (isLoading || !options) return <p>Loading…</p>
  if (error || !profile) return <p className="banner error">{parseError(error).message || "Couldn't load your profile."}</p>

  return (
    <div className="stack">
      <div className="card wide">
        <PhotoManager minPhotos={options.limits.min_photos} maxPhotos={options.limits.max_photos} />
      </div>
      {/* key remounts the form with fresh values after a refetch changes the profile */}
      <ProfileForm key={profile.updated_at} profile={profile} options={options} />
    </div>
  )
}
