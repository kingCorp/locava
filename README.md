# Locava

Locava is a Next.js application for authenticated users to share temporary community location reports. Reports are stored in PostgreSQL, filtered by distance, and expire after one hour.

## Features

- Passwordless email authentication with six-digit, single-use OTPs
- Short-lived JWT access sessions with 30-day trusted-device refresh tokens
- PostgreSQL persistence with Drizzle ORM and migrations
- Protected report collection and detail API routes
- Report ownership enforcement and soft deletion
- Google Places location suggestions
- Audit logs for authentication and report activity
- Responsive desktop and mobile interfaces

## Environment

Copy `.env.example` to `.env.local` and configure every value. Keep `.env.local` private.

OTP email is sent through the SMTP account configured in `.env.local`. Gmail users must use a Google App Password rather than their normal account password. For higher-volume production delivery, use a transactional SMTP provider and a domain with SPF, DKIM, and DMARC configured.

## Local setup

```bash
npm install
npm run db:migrate
npm run dev
```

Open `http://localhost:3000`.

## API routes

- `POST /api/auth/request-otp`
- `POST /api/auth/verify-otp`
- `GET /api/auth/me`
- `POST /api/auth/logout`
- `GET /api/reports`
- `POST /api/reports`
- `GET /api/reports/:id`
- `DELETE /api/reports/:id`
- `POST /api/places/autocomplete`
- `POST /api/places/details`

Report and Places routes require a valid Locava session. State-changing requests also enforce same-origin checks.

All endpoints return the same envelope with `data`, `errors`, `isSuccessful`, `message`, and a string `statusCode`. The report collection accepts `page` and `limit` query parameters and adds `pagination` containing `page`, `limit`, `total`, and `totalPages`.

Both new and returning users verify ownership of their email with an OTP on a new browser. After verification, a hashed trusted-device token keeps that browser signed in for up to 30 days and transparently renews short-lived access JWTs. Explicit logout revokes the current device token. The OTP request response includes `isNewUser` so clients can adjust their messaging without weakening authentication.

## Database

Schema definitions live in `db/schema.ts`. Generate and apply migrations with:

```bash
npm run db:generate
npm run db:migrate
```
