import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import type { Tokens } from '../../types/api'

const STORAGE_KEY = 'kindle.tokens'

function load(): Tokens | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Tokens) : null
  } catch {
    return null
  }
}

function save(tokens: Tokens | null) {
  if (tokens) localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens))
  else localStorage.removeItem(STORAGE_KEY)
}

interface AuthState {
  tokens: Tokens | null
}

const authSlice = createSlice({
  name: 'auth',
  initialState: { tokens: load() } as AuthState,
  reducers: {
    setTokens(state, action: PayloadAction<Tokens>) {
      state.tokens = action.payload
      save(action.payload)
    },
    clearTokens(state) {
      state.tokens = null
      save(null)
    },
  },
})

export const { setTokens, clearTokens } = authSlice.actions
export default authSlice.reducer
