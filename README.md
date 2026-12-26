# Kindle web

React + TypeScript + Vite frontend for the Kindle Django backend. API calls use RTK Query.

## Run

```bash
# 1. backend (in ../kindle)
python manage.py runserver        # http://localhost:8000

# 2. frontend
npm install
npm run dev                       # http://localhost:5173
```

`/api` and `/media` are proxied to the backend by Vite (see `vite.config.ts`), so no CORS
setup is needed in Django. To point at another backend: `VITE_BACKEND_URL=http://host:port npm run dev`.

## Layout

- `src/services/api.ts` – all RTK Query endpoints + automatic token refresh on 401
- `src/features/auth/authSlice.ts` – JWT tokens (persisted in localStorage)
- `src/pages/` – Login, Register, Discover (people nearby), Profile (edit + photos)
- `src/types/api.ts` – types matching the backend serializers
