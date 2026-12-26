import type { FetchBaseQueryError } from '@reduxjs/toolkit/query/react'

export type FieldErrors = Record<string, string>

/** Turns a DRF error response into { message, fields } for display. */
export function parseError(error: unknown): { message: string; fields: FieldErrors } {
  const fields: FieldErrors = {}
  const err = error as FetchBaseQueryError | undefined
  if (!err) return { message: '', fields }

  if ('status' in err) {
    if (err.status === 'FETCH_ERROR') {
      return { message: "Can't reach the server. Is the backend running?", fields }
    }
    if (err.status === 429) {
      return { message: 'Too many attempts. Please wait a bit and try again.', fields }
    }
    const data = err.data as unknown
    if (data && typeof data === 'object') {
      let message = ''
      for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
        const text = Array.isArray(value) ? value.join(' ') : String(value)
        if (key === 'detail' || key === 'non_field_errors') message = message ? `${message} ${text}` : text
        else fields[key] = text
      }
      if (!message && Object.keys(fields).length) message = 'Please fix the highlighted fields.'
      return { message: message || 'Something went wrong.', fields }
    }
  }
  return { message: 'Something went wrong. Please try again.', fields }
}
