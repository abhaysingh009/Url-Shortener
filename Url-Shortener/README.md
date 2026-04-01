# Safe Shortener

Anonymous URL shortener built with Next.js, Prisma, PostgreSQL, Redis, and a phishing/corrupted URL safety pipeline.

## Features

- Shorten `http/https` URLs with optional custom alias and optional expiry.
- Reject malformed/corrupted inputs and private/local targets.
- Hybrid phishing checks: local blocklist + heuristics + Google Safe Browsing adapter.
- Fail-open behavior on external safety outages with `PENDING_RECHECK` status.
- Redirect endpoint with cache-first resolution and click analytics.
- Manage page via one-time token for status, click stats, expiry, and activation controls.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Copy env template:
```bash
cp .env.example .env
```

3. Set values in `.env`:
- `DATABASE_URL`
- `DIRECT_URL`
- `NEXT_PUBLIC_BASE_URL`
- `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (optional; in-memory fallback exists)
- `SAFE_BROWSING_API_KEY` (optional; without it, URLs can be created as `PENDING_RECHECK`)
- `INTERNAL_API_TOKEN`
- `IP_HASH_SALT`

4. Generate Prisma client and migrate:
```bash
npm run prisma:generate
npm run prisma:migrate
```

5. Run app:
```bash
npm run dev
```

## API Summary

- `POST /api/links`
- `GET /{code}`
- `GET /api/resolve/{code}`
- `GET /api/links/{code}/stats?token=...`
- `PATCH /api/links/{code}`
- `POST /api/internal/safety/recheck` (requires `x-internal-token`)

