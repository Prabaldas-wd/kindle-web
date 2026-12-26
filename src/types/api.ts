export interface Option {
  value: string
  label: string
}

export interface Interest {
  id: number
  name: string
  emoji: string
}

export interface ProfileOptions {
  gender: Option[]
  interested_in: Option[]
  looking_for: Option[]
  education: Option[]
  drinking: Option[]
  smoking: Option[]
  workout: Option[]
  kids: Option[]
  interests: Interest[]
  limits: { max_interests: number; min_photos: number; max_photos: number }
}

export interface Tokens {
  access: string
  refresh: string
}

export interface User {
  id: string
  email: string | null
  email_verified: boolean
  phone: string | null
  phone_verified: boolean
  date_joined: string
}

export interface AuthResponse {
  user: User
  tokens: Tokens
}

export interface Photo {
  id: string
  image: string
  position: number
  created_at: string
}

export interface Profile {
  first_name: string
  date_of_birth: string
  age: number
  gender: string
  show_gender: boolean
  interested_in: string
  looking_for: string
  bio: string
  job_title: string
  company: string
  education: string
  school: string
  height_cm: number | null
  interests: string[]
  drinking: string
  smoking: string
  workout: string
  kids: string
  city: string
  latitude: string | null
  longitude: string | null
  location_updated_at: string | null
  pref_min_age: number
  pref_max_age: number
  pref_max_distance_km: number
  phone: string | null
  photos: Photo[]
  is_complete: boolean
  created_at: string
  updated_at: string
}

export type ProfileUpdate = Partial<
  Omit<
    Profile,
    | 'age' | 'date_of_birth' | 'phone' | 'photos' | 'is_complete' | 'latitude' | 'longitude'
    | 'location_updated_at' | 'created_at' | 'updated_at'
  >
>

export interface PublicProfile {
  id: string
  first_name: string
  age: number
  gender: string | null
  looking_for: string
  bio: string
  job_title: string
  company: string
  education: string
  school: string
  height_cm: number | null
  interests: string[]
  drinking: string
  smoking: string
  workout: string
  kids: string
  city: string
  distance_km: number | null
  photos: Photo[]
}

export interface NearbyResponse {
  page: number
  has_more: boolean
  results: PublicProfile[]
}

export interface LocationInput {
  latitude: number
  longitude: number
  city?: string
}

// ---- swiping, matches, chat ----
export type SwipeDirection = 'like' | 'pass'

export interface MatchPerson {
  id: string
  first_name: string
  age: number | null
  photo: string | null
}

export interface Match {
  id: string
  created_at: string
  other: MatchPerson
  last_message: { body: string; sender_id: string; created_at: string } | null
  unread_count: number
}

export interface SwipeResult {
  matched: boolean
  match: Match | null
}

export interface Message {
  id: number
  match_id: string
  sender_id: string
  body: string
  created_at: string
  read_at: string | null
}

export interface MessagePage {
  has_more: boolean
  results: Message[]
}

/** Events the server pushes over the live WebSocket. */
export type LiveEvent =
  | { kind: 'message'; match_id: string; message: Message }
  | { kind: 'match'; match_id: string }
  | { kind: 'read'; match_id: string }
  | { kind: 'unmatch'; match_id: string }
  | { kind: 'pong' }
