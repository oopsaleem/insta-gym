# InstaGym — React + PHP + MySQL

A core scaffold rebuild of InstaGym: React (Vite/TS) frontend talking to a
plain-PHP/PDO JSON API, backed by MySQL. Covers auth, dashboard, programs,
and the full workout-session flow (start → log sets → finish → result).

## Run with Docker Compose

```bash
docker compose up --build
```

- MySQL: `localhost:3306` (auto-seeded from `sql/01-schema.sql` + `sql/02-seed.sql`)
- Backend API: http://localhost:8080 (each endpoint is `/api/<area>/<action>.php`)
- Frontend: http://localhost:5173

Open http://localhost:5173, register an account, create a program, and start
a workout.

## Run manually

**Database**

```bash
mysql -u root -p < sql/01-schema.sql
mysql -u root -p < sql/02-seed.sql
```

**Backend**

```bash
cd backend
cp .env.example .env   # then export the vars, or set them in your shell
DB_HOST=127.0.0.1 DB_NAME=instagym DB_USER=root DB_PASS= FRONTEND_ORIGIN=http://localhost:5173 \
  php -S localhost:8080 -t public
```

**Frontend**

```bash
cd frontend
cp .env.example .env   # VITE_API_URL=http://localhost:8080/api
npm install
npm run dev
```

## Notes / scope

This is a scaffold, not the full app. Deliberately out of scope: i18n,
social/feed, full exercise-library browsing (just a flat picker list),
muscle-heat diagram, body-metrics tracker, "remember me", password reset,
and the "write logged sets back into program template" option on finish.

Business logic (validation ranges, 1RM formulas, autofill-from-last-session,
PR tracking, concurrent-session guard) mirrors the original PHP app.
