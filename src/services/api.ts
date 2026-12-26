import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query/react'
import { Mutex } from 'async-mutex'
import { clearTokens, setTokens } from '../features/auth/authSlice'
import type {
  AuthResponse, LocationInput, Match, Message, MessagePage, NearbyResponse, Photo, Profile,
  ProfileOptions, ProfileUpdate, SwipeDirection, SwipeResult, Tokens, User,
} from '../types/api'

interface AuthState {
  auth: { tokens: Tokens | null }
}

const rawBaseQuery = fetchBaseQuery({
  baseUrl: '/api',
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as AuthState).auth.tokens?.access
    if (token) headers.set('Authorization', `Bearer ${token}`)
    return headers
  },
})

// Only one refresh at a time, even if several requests get a 401 together.
const mutex = new Mutex()

const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args, api, extra,
) => {
  await mutex.waitForUnlock()
  let result = await rawBaseQuery(args, api, extra)

  if (result.error?.status === 401) {
    if (!mutex.isLocked()) {
      const release = await mutex.acquire()
      try {
        const refresh = (api.getState() as AuthState).auth.tokens?.refresh
        if (!refresh) {
          api.dispatch(clearTokens())
          return result
        }
        const refreshed = await rawBaseQuery(
          { url: '/auth/token/refresh/', method: 'POST', body: { refresh } },
          api,
          extra,
        )
        const data = refreshed.data as Partial<Tokens> | undefined
        if (data?.access) {
          // ROTATE_REFRESH_TOKENS is on, so a new refresh token usually comes back too.
          api.dispatch(setTokens({ access: data.access, refresh: data.refresh ?? refresh }))
          result = await rawBaseQuery(args, api, extra)
        } else {
          api.dispatch(clearTokens())
        }
      } finally {
        release()
      }
    } else {
      await mutex.waitForUnlock()
      result = await rawBaseQuery(args, api, extra)
    }
  }
  return result
}

/** Combine two message lists, oldest first, without duplicates. */
export function mergeMessages(a: Message[], b: Message[]): Message[] {
  const byId = new Map<number, Message>()
  for (const m of [...a, ...b]) byId.set(m.id, m)
  return [...byId.values()].sort((x, y) => x.id - y.id)
}

export const api = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Me', 'Profile', 'Photos', 'Nearby', 'Matches', 'Messages'],
  endpoints: (build) => ({
    // ---- auth ----
    register: build.mutation<AuthResponse, FormData>({
      // FormData because the profile photo is an optional file upload.
      query: (body) => ({ url: '/auth/register/', method: 'POST', body }),
    }),
    login: build.mutation<AuthResponse, { email: string; password: string }>({
      query: (body) => ({ url: '/auth/login/', method: 'POST', body }),
    }),
    logout: build.mutation<void, { refresh: string }>({
      query: (body) => ({ url: '/auth/logout/', method: 'POST', body }),
    }),
    getMe: build.query<User, void>({
      query: () => '/auth/me/',
      providesTags: ['Me'],
    }),

    // ---- profile ----
    getProfileOptions: build.query<ProfileOptions, void>({
      query: () => '/profile/options/',
    }),
    getMyProfile: build.query<Profile, void>({
      query: () => '/profile/me/',
      providesTags: ['Profile'],
    }),
    updateMyProfile: build.mutation<Profile, ProfileUpdate>({
      query: (body) => ({ url: '/profile/me/', method: 'PATCH', body }),
      invalidatesTags: ['Profile', 'Nearby'],
    }),
    updateMyLocation: build.mutation<unknown, LocationInput>({
      query: (body) => ({ url: '/profile/me/location/', method: 'PUT', body }),
      invalidatesTags: ['Profile', 'Nearby'],
    }),
    getNearby: build.query<NearbyResponse, number>({
      query: (page) => `/profile/nearby/?page=${page}`,
      providesTags: ['Nearby'],
    }),

    // ---- swiping & matches ----
    swipe: build.mutation<SwipeResult, { user_id: string; direction: SwipeDirection }>({
      query: (body) => ({ url: '/matches/swipe/', method: 'POST', body }),
      invalidatesTags: (result) => (result?.matched ? ['Matches'] : []),
    }),
    getMatches: build.query<Match[], void>({
      query: () => '/matches/',
      providesTags: ['Matches'],
    }),
    unmatch: build.mutation<void, string>({
      query: (id) => ({ url: `/matches/${id}/`, method: 'DELETE' }),
      invalidatesTags: ['Matches'],
    }),

    // ---- chat ----
    getMessages: build.query<MessagePage, string>({
      query: (matchId) => `/chat/matches/${matchId}/messages/`,
      providesTags: (_r, _e, matchId) => [{ type: 'Messages', id: matchId }],
    }),
    getOlderMessages: build.mutation<MessagePage, { matchId: string; before: number }>({
      query: ({ matchId, before }) => `/chat/matches/${matchId}/messages/?before=${before}`,
      async onQueryStarted({ matchId }, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled
        dispatch(
          api.util.updateQueryData('getMessages', matchId, (draft) => {
            draft.results = mergeMessages(data.results, draft.results)
            draft.has_more = data.has_more
          }),
        )
      },
    }),
    sendMessage: build.mutation<Message, { matchId: string; body: string }>({
      query: ({ matchId, body }) => ({ url: `/chat/matches/${matchId}/messages/`, method: 'POST', body: { body } }),
      async onQueryStarted({ matchId }, { dispatch, queryFulfilled }) {
        // Show my message at once. The live socket echoes it too; mergeMessages drops the duplicate.
        const { data } = await queryFulfilled
        dispatch(api.util.updateQueryData('getMessages', matchId, (draft) => {
          draft.results = mergeMessages(draft.results, [data])
        }))
        dispatch(api.util.invalidateTags(['Matches']))
      },
    }),
    markRead: build.mutation<{ marked_read: number }, string>({
      query: (matchId) => ({ url: `/chat/matches/${matchId}/read/`, method: 'POST' }),
      invalidatesTags: ['Matches'],
    }),

    // ---- photos ----
    getMyPhotos: build.query<Photo[], void>({
      query: () => '/profile/me/photos/',
      providesTags: ['Photos'],
    }),
    uploadPhoto: build.mutation<Photo, File>({
      query: (file) => {
        const body = new FormData()
        body.append('image', file)
        return { url: '/profile/me/photos/', method: 'POST', body }
      },
      invalidatesTags: ['Photos', 'Profile'],
    }),
    deletePhoto: build.mutation<void, string>({
      query: (id) => ({ url: `/profile/me/photos/${id}/`, method: 'DELETE' }),
      invalidatesTags: ['Photos', 'Profile'],
    }),
    reorderPhotos: build.mutation<Photo[], string[]>({
      query: (order) => ({ url: '/profile/me/photos/reorder/', method: 'POST', body: { order } }),
      invalidatesTags: ['Photos', 'Profile'],
    }),
  }),
})

export const {
  useRegisterMutation, useLoginMutation, useLogoutMutation, useGetMeQuery,
  useGetProfileOptionsQuery, useGetMyProfileQuery, useUpdateMyProfileMutation,
  useUpdateMyLocationMutation, useGetNearbyQuery,
  useSwipeMutation, useGetMatchesQuery, useUnmatchMutation, useGetMessagesQuery,
  useGetOlderMessagesMutation, useSendMessageMutation, useMarkReadMutation,
  useGetMyPhotosQuery, useUploadPhotoMutation, useDeletePhotoMutation, useReorderPhotosMutation,
} = api
