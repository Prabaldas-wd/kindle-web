import type { ReactNode } from 'react'
import type { Option } from '../types/api'

export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className={`field${error ? ' has-error' : ''}`}>
      <span className="label">{label}</span>
      {children}
      {error && <span className="error">{error}</span>}
    </label>
  )
}

export function Select({
  value, onChange, options, placeholder = 'Select…', required,
}: {
  value: string
  onChange: (value: string) => void
  options: Option[]
  placeholder?: string
  required?: boolean
}) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} required={required}>
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  )
}
