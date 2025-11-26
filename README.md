# NASA APOD Explorer

Monorepo with a Spring Boot backend and a React + Vite frontend.

# NASA APOD Explorer

NASA APOD Explorer is a small monorepo that demonstrates a backend service (Java + Spring Boot) which proxies and caches requests to NASA's Astronomy Picture of the Day (APOD) API, and a React + Vite frontend that consumes that API to present a browsable gallery, date picker, and detail view.

This README explains how the project is organized, how to run it locally for development, and how to build it for production.

## Features

- Show today's APOD and browse recent APODs (gallery)
- View APOD details (image/video, explanation, copyright)
- Pick an arbitrary date (with client-side validation)
- Backend caches APOD responses (Caffeine) to reduce upstream requests
- Backend forwards helpful headers (e.g. `Retry-After`) when upstream rate-limited

## Project layout

- `backend/` — Spring Boot (Maven) application exposing REST endpoints under `/api/apod`
- `frontend/` — React app scaffolded with Vite, dev server proxies `/api` → `http://localhost:8080`

## Prerequisites

- Java 17 (required by backend)
- Maven (optional if you use the included `mvnw` wrapper)
- Node.js (recommended v16+ or current LTS) and `npm`
- A NASA API key (optional): you can use the public `DEMO_KEY` but it is rate-limited. Set `NASA_API_KEY` environment variable to use your own.

## Running locally (development)

Start the backend (from project root):

```powershell
cd backend
./mvnw spring-boot:run
```

Notes:

- Backend runs on port `8080` by default (see `backend/src/main/resources/application.yml`).
- The backend reads `nasa.api.key` from environment variable `NASA_API_KEY` and falls back to `DEMO_KEY` when not set.

Start the frontend (new terminal):

```powershell
cd frontend
npm install
npm run dev
```

- Frontend dev server runs on port `3000` and proxies `/api` to the backend (`http://localhost:8080`) using Vite's proxy (see `frontend/vite.config.js`).

Open your browser at `http://localhost:3000` to view the app.

## API (backend)

The backend exposes the following endpoints:

- `GET /api/apod` — returns today's APOD (or `?date=YYYY-MM-DD` to fetch a specific date)
- `GET /api/apod/recent?count=N` — returns the latest `N` APOD entries (N defaults to 10)

Example curl:

```powershell
curl http://localhost:8080/api/apod
curl "http://localhost:8080/api/apod?date=2025-11-25"
curl "http://localhost:8080/api/apod/recent?count=5"
```

## Configuration

- `backend/src/main/resources/application.yml` contains server port and cache settings.
- The NASA API key is read from the environment variable `NASA_API_KEY` (example):

```powershell
setx NASA_API_KEY "your_real_key"
```

On \*nix shells use `export NASA_API_KEY=your_real_key`.

## Caching & Rate Limit Behavior

- The backend uses Caffeine caching (configured in `backend/src/main/java/com/apod/config/AppConfig.java`) with a default expiry of 30 minutes and a maximum size of 200 entries.
- When NASA returns rate-limit responses, the backend attempts to forward the `Retry-After` header so that the frontend can show guidance to users.

## Production build (optional)

You can build the frontend and serve its static files from the backend static resources (simple option):

```powershell
cd frontend
npm run build

# copy output into backend static dir (from repo root)
cp -r frontend/dist/* backend/src/main/resources/static/

# then build / run the backend jar
cd backend
./mvnw package
java -jar target/*.jar
```

Alternatively, host the frontend separately (CDN / static host) and point the client to the backend API.

## Troubleshooting

- 404 on `http://localhost:3000` — confirm `npm run dev` is running and that `frontend/index.html` exists.
- 502 from `/api/apod` — backend returns 502 when upstream NASA returns errors (the JSON body will include an `error` and `message` field). Check backend logs for details.
- 429 Too Many Requests — obtain and set your own `NASA_API_KEY` or wait for the `Retry-After` window. The UI will show retry guidance when available.

## Development notes

- Backend: Java 17, Spring Boot 3.3.x, uses `RestClient` to call NASA and Caffeine for caching.
- Frontend: React 18 + Vite. The dev server proxies `/api` requests to the backend for convenience.

## Contributing

- Improvements, bug fixes, or UI polish are welcome. Open a PR and describe the change.

---

If you'd like, I can also:

- Add a small project logo to the header and wire it into the frontend UI,
- Add a one-command script to run both backend and frontend concurrently for dev (e.g. using `concurrently`), or
- Produce an environment example file `.env.example` for the frontend/backend.

If you want any of those, tell me which and I'll add them.
