# Ticketebi

Full-stack live event ticketing platform built with **Spring Boot 3 (Java 21)**, **PostgreSQL + Flyway**, **Next.js 15 (App Router, TypeScript, Tailwind CSS v4)**, **Stripe Hosted Checkout**, and cryptographic **QR ticket passes** with live door check-in.

## Features

- **Public Event Discovery:** Featured event spotlight, search, category & city filters, sorting, and event detail pages with starting prices and real-time ticket availability.
- **Reservation & Stripe Checkout:** Pessimistic row locking (`FOR UPDATE`), 10-minute seat holds with automatic scheduled expiration, Stripe Hosted Checkout (`GEL`), idempotent session reuse, server-side payment verification, and HMAC-verified Stripe webhooks.
- **Digital Ticket Wallet:** Signed JWT QR passes rendered locally (`qrcode.react`), fullscreen high-contrast pass mode, print/PDF support, and async email delivery with attached QR PNGs (ZXing).
- **Organizer Studio & Door Check-In:** Role-protected organizer dashboard, event creation with category multi-select & venue picker, drag-and-drop cover upload (MIME + magic-byte validation), ticket tier CRUD with sales progress metrics, and camera + manual QR scanner (`html5-qrcode`).
- **Authentication & Accounts:** JWT access tokens + `HttpOnly` refresh cookies, email verification flow, Google OAuth2 sign-in, and user profile management.

## Tech Stack

| Layer | Stack |
|---|---|
| **Backend** | Java 21, Spring Boot 3.4, Spring Security, JPA/Hibernate, PostgreSQL 14+, Flyway 10, ZXing, JJWT |
| **Frontend** | Next.js 15, React 19, TypeScript, Tailwind CSS v4, Axios, `lucide-react`, `sonner`, `qrcode.react`, `html5-qrcode` |
| **Payments** | Stripe Hosted Checkout API v1 (`GEL`, test mode supported) |
| **Dev & CI** | Docker Compose, `just`, JUnit 5, Testcontainers, MockMvc, GitHub Actions CI |

## Quick Start

### 1. Configure Environment
Copy the example env file and fill in your local values:

```bash
cp .env.example .env
```

Key environment variables:
- `DB_USER`, `DB_PASSWORD`, `DB_NAME` — PostgreSQL credentials
- `JWT_SECRET`, `QR_SECRET` — HMAC secrets (at least 32 characters each)
- `APP_EMAIL`, `APP_PASSWORD` — Gmail SMTP credentials for verification & ticket delivery emails
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APP_OAUTH2_REDIRECT_URL` — Google OAuth2 credentials
- `STRIPE_SECRET_KEY` — Stripe test secret key (`sk_test_...`). Leave empty to fall back to local mock confirmation.
- `STRIPE_WEBHOOK_SECRET` *(optional)* — Only needed if forwarding webhooks via `stripe listen --forward-to localhost:8080/api/payments/stripe/webhook`.

### 2. Start the Development Stack

Requires Docker Desktop and [`just`](https://github.com/casey/just):

```bash
just dev -d
```

- **Frontend:** `http://localhost:3000`
- **Backend API:** `http://localhost:8080`
- **Swagger UI:** `http://localhost:8080/api/swagger`
- **Health Check:** `http://localhost:8080/health`

### 3. Seed Realistic Demo Events (Optional)

```bash
just seed
```

Seeds sample categories, Georgian venues, upcoming events, and multi-tier ticket inventory (idempotent).

## Useful `just` Commands

| Command | Description |
|---|---|
| `just dev` / `just dev -d` | Start PostgreSQL, Spring Boot (hot reload), and Next.js dev server |
| `just prod` | Build and run production Docker images |
| `just seed` | Seed realistic upcoming demo events and ticket tiers |
| `just logs` | Follow backend container logs |
| `just db` | Open interactive `psql` shell |
| `just down` | Stop and remove containers |

## Testing Stripe Checkout Locally

1. Put your Stripe test secret key (`STRIPE_SECRET_KEY=sk_test_...`) in `.env` and restart the backend container.
2. Reserve tickets on any event and click **Pay** on `/orders/[id]`.
3. On Stripe's hosted checkout page, use Stripe test card `4242 4242 4242 4242` with any future expiry and 3-digit CVC.
4. On redirect back to `/orders/[id]`, the backend verifies payment directly with Stripe and issues your QR passes.

## Running Tests

### Backend (Unit + Testcontainers + MockMvc Security Tests)
```bash
cd backend && ./mvnw verify
```

### Frontend (Typecheck + Lint + Production Build)
```bash
cd frontend && npx tsc --noEmit && npm run lint && npm run build
```

CI runs both suites automatically on every push and pull request to `main` via [.github/workflows/ci.yml](.github/workflows/ci.yml).
