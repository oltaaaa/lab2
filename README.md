# DriveEasy: car rental platform

Lab Course 2 project, stack 1 (MERN): **Node.js + Express**, **React + Vite**, **PostgreSQL** (SQL) and **Redis** (NoSQL), running in **Docker**.

## Start

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/) (on Windows also WSL: `wsl --install`).

1. Copy `.env.example` to `.env` and replace every `change-me`. (On the computer where the project was created, `.env` already exists.)
2. In this folder run:

```powershell
docker compose up -d --build
```

| What | Address |
|---|---|
| Website | http://localhost:8080 |
| API documentation (Swagger) | http://localhost:8080/api/docs |
| PostgreSQL (pgAdmin, DBeaver) | localhost:5433, user and password in `.env` |

Accounts created on the first start. The password of all of them is `SEED_PASSWORD` in `.env`.

| Email | Role |
|---|---|
| admin@driveeasy.test | Admin |
| manager@driveeasy.test | Manager |
| user@driveeasy.test | User (customer) |

Useful commands:

```powershell
docker compose ps
docker compose logs -f backend
docker compose down
docker compose down -v
```

`down` stops everything and keeps the data. **`down -v` also deletes the database and uploaded photos**; the next start creates the demo data again.

### Development without rebuilding

Keep `docker compose up -d` running, then `cd frontend`, `npm install`, `npm run dev` and open http://localhost:5173. After changing the backend run `docker compose up -d --build backend`.

### Tests

With the containers running: `cd backend`, `npm install`, `npm test`. The tests add records (test users, one retired car), so do not run them on real data. More than about seven runs in five minutes reach the sign-in limit.

## Backend structure

Each function of the API is one module with its own files:

```
backend/src/modules/cars/
  index.js             exposes the route
  cars.route.js        URL, permission, validation
  cars.controller.js   reads the request, sends the response
  cars.service.js      business rules, cache, audit
  cars.repo.js         SQL only
  cars.schema.js       input validation (Zod), where the module accepts data
```

`modules/index.js` mounts them all: `admin` (dashboard), `audit`, `auth`, `bookings`, `brands`, `cars`, `categories`, `cms`, `data-transfer`, `extras`, `favorites`, `features`, `files`, `insurance`, `locations`, `maintenance`, `messages`, `models`, `notifications`, `payments`, `promotions`, `reports`, `reviews`, `roles`, `settings`, `users`.

Shared code: `lib/` (cache, errors, search, CRUD helpers, CSV/Excel), `middleware/` (sign-in, validation, rate limit, uploads), `realtime/` (Socket.IO), `db/` (connection, migrations, seed).

## Requirements and where they are

| Requirement | Where |
|---|---|
| 24+ tables, 3NF, foreign keys, indexes, audit columns | `backend/src/db/migrations/001_schema.sql`, diagram in [docs/ERD.md](docs/ERD.md) |
| NoSQL | Redis, see below |
| Controllers, services, repositories | every folder in `backend/src/modules` |
| JWT access + refresh tokens, roles | `modules/auth`, `middleware/auth.js` |
| Password hashing | bcrypt, `modules/auth/auth.service.js` |
| SQL injection protection | parameters in every query, Zod validation |
| CORS, `.env` | `app.js`, `config/env.js` |
| Real time | `realtime/socket.js`, `frontend/src/lib/useRealtime.js`: notifications, chat, booking status, CMS |
| State management | Redux Toolkit, `frontend/src/store` |
| Lazy loading, code splitting | by route in `App.jsx`, by component in `Dashboard.jsx` and `Reports.jsx` |
| Styling | Tailwind CSS |
| API documentation | Swagger at `/api/docs` |

### Additional features (4, minimum is 3)

1. **Advanced search**: full-text search, filters and sorting on cars, bookings, users, payments, reviews, maintenance, the audit log and the catalogs (`lib/listQuery.js`).
2. **CMS**: texts, colors, order and visibility of home page sections, without code (`modules/cms`, Admin > Website content).
3. **Export and import**: CSV, Excel and JSON. Export 9 lists, import 6 (`modules/data-transfer`).
4. **Dynamic reports**: choose source, grouping, values, dates and status; export the result (`modules/reports`).

### Why Redis

- **Cache**: car search, catalogs, website content and dashboard. A change raises the version of that group, so old entries are never read again (`lib/cache.js`).
- **Permissions**: roles are needed on every request; Redis avoids one SQL query each time and is cleared when a role changes.
- **Rate limiting**: counts sign-in attempts per IP address with automatic expiry.

All of this is short-lived data that must be fast. Anything that must not be lost is in PostgreSQL, and the site keeps working if Redis stops.

### Design decisions worth knowing for the exam

- **No double booking**: the `bookings_no_overlap` exclusion constraint lets PostgreSQL refuse overlapping dates, even for two requests at the same moment.
- **Totals are not stored** (3NF): the `booking_details` view calculates them. Prices are copied into the booking because later price changes must not alter it.
- **Refresh token rotation**: every token works once. Reusing an old one ends all sessions of that user.
- **Payments** are records of money received at the office. There is no online payment gateway.

## Still to do by the team

- Create the Git repository, invite the professor, and commit individually
- Set up Jira, Trello or GitHub Projects with owners and deadlines
