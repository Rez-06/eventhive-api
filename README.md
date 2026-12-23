# EventHive API

A backend REST API for an event and ticket booking platform. Organizers create and manage events, attendees browse events and book tickets, and the API keeps seat counts consistent even when many people book at the same time.

## Links

- **Live API:** https://eventhive-api-neon.vercel.app
- **GitHub Repository:** https://github.com/Rez-06/eventhive-api
- **Interview Video:** 

> The base URL for every endpoint below is `https://YOUR-APP-NAME.onrender.com/api/v1`.
> The free Render tier sleeps after inactivity, so the first request can take up to a minute.

## Tech Stack

- Node.js, Express 5, TypeScript (strict mode)
- PostgreSQL hosted on Neon, accessed with the `pg` driver (raw SQL, no ORM)
- `bcrypt` for password hashing, `jsonwebtoken` for authentication
- `zod` for request validation

## Architecture

Feature-based layered architecture. Every request flows through the same layers:

`route` → `controller` → `service` → `repository`

- **route**: maps a URL and method to a controller and attaches middleware
- **controller**: reads the request and sends the response
- **service**: business rules, transactions
- **repository**: the only place that contains SQL

```text
├── sql/schema.sql
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/        env.ts, db.ts, initDb.ts
    ├── middleware/    auth, validation, error handling
    ├── types/         Express request typing
    ├── utils/         AppError, jwt, transaction helper, id param schema
    └── modules/
        ├── auth/
        ├── event/
        └── booking/
```

Key design decisions:

- All SQL uses parameterized queries (`$1, $2, ...`) to prevent SQL injection.
- A single `pg.Pool` is shared by the whole app.
- Booking, cancelling, updating and deleting run inside database transactions. The event row is locked with `SELECT ... FOR UPDATE`, so two people can never buy the last seat at the same time.
- Errors are thrown as `AppError` and handled by one centralized four-parameter error middleware.
- Money is stored as `NUMERIC(10,2)` and returned as a string (for example `"1500.00"`) to avoid floating point errors. Totals are calculated inside PostgreSQL.

## Setup

### Prerequisites

- Node.js 22 or newer
- A PostgreSQL database (Neon, Supabase or Aiven)

### Steps

```bash
git clone https://github.com/Rez-06/eventhive-api.git
cd eventhive-api
npm install
cp .env.example .env
```

Fill in `.env`, then create the tables and start the server:

```bash
npm run db:init
npm run dev
```

### Environment variables

See `.env.example`:

```env
PORT=5000
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
JWT_SECRET=replace_with_a_long_random_string
JWT_EXPIRES_IN=7d
```

### Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start the server with auto restart |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled server |
| `npm run db:init` | Create the database tables |

## Authentication

Protected endpoints need a JWT from the login endpoint, sent in the `Authorization` header as `Bearer <token>` or as the bare `<token>`.

Roles: `attendee` (default) and `organizer`.

## Response Format

Success:

```json
{ "success": true, "message": "Operation description", "data": {} }
```

Error:

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Tickets booked must be at least 1" }]
}
```

`errors` appears only for validation failures.

| Status | Meaning |
|---|---|
| 200 | Successful GET, PATCH, DELETE |
| 201 | Resource created |
| 400 | Validation failure, insufficient seats, event already passed, seats lower than tickets sold, deletion blocked by confirmed bookings |
| 401 | Missing, invalid or expired token |
| 403 | Wrong role, organizer booking own event, resource owned by someone else |
| 404 | Resource not found |
| 409 | Duplicate email, booking already cancelled |
| 500 | Unexpected server error |

## API Endpoints

### Auth

#### 1. Sign up

`POST /api/v1/auth/signup` · Public

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

`role` is optional (`attendee` or `organizer`, default `attendee`). Password must be at least 6 characters.

**201** `User registered successfully`. Returns `id`, `name`, `email`, `role`, `created_at`, `updated_at`. The password is never returned.

Errors: `400` validation, `409` email already registered.

#### 2. Log in

`POST /api/v1/auth/login` · Public

```json
{ "email": "sarah@eventhive.com", "password": "securePassword123" }
```

**200** `Login successful`

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "<JWT>",
    "user": { "id": 1, "name": "Sarah Connor", "email": "sarah@eventhive.com", "role": "organizer" }
  }
}
```

Errors: `400` validation, `401` wrong email or password (the same message for both).

### Events

#### 3. Create event

`POST /api/v1/events` · Protected, `organizer` only

```json
{
  "title": "TypeScript Masterclass",
  "description": "Deep dive into TypeScript",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "total_seats": 50,
  "price": 1500.0,
  "location": "Dhaka Tech Hub"
}
```

**201** `Event created successfully`. Returns the event with `id`, `available_seats` (equal to `total_seats`), `price` as a string such as `"1500.00"`, `organizer_id` (taken from the token), `created_at`, `updated_at`.

Errors: `400`, `401`, `403`.

#### 4. List events

`GET /api/v1/events` · Public

Optional query: `?search=<text>` matches `title` or `description`, case-insensitive and partial. Results are newest first. No matches returns `200` with `"data": []`.

**200** `Events retrieved successfully`. Returns an array of events.

#### 5. Get event

`GET /api/v1/events/:id` · Public

**200** `Event retrieved successfully`. Returns the event plus an `organizer` object:

```json
"organizer": { "id": 1, "name": "Sarah Connor", "email": "sarah@eventhive.com" }
```

Errors: `400` invalid id, `404`.

#### 6. Update event

`PATCH /api/v1/events/:id` · Protected, `organizer` who owns the event

Send at least one of: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`.

```json
{ "title": "TypeScript Masterclass 2026", "total_seats": 60 }
```

When `total_seats` changes, `available_seats` becomes `new total - confirmed tickets sold`. If that is negative the request fails.

**200** `Event updated successfully`. Returns the updated event.

Errors: `400` (invalid, empty body, seats lower than tickets sold), `401`, `403`, `404`.

#### 7. Delete event

`DELETE /api/v1/events/:id` · Protected, `organizer` who owns the event

Blocked if the event has any confirmed booking. Cancelled bookings are removed together with the event.

**200** `Event deleted successfully` with `"data": null`.

Errors: `400` has confirmed bookings or invalid id, `401`, `403`, `404`.

### Bookings

#### 8. Book tickets

`POST /api/v1/bookings` · Protected (`attendee` or `organizer`)

```json
{ "event_id": 1, "tickets_booked": 2 }
```

Rules, in order: event must exist (`404`), you cannot book your own event (`403`), the event must not have passed (`400`), enough seats must remain (`400`). `total_price = price × tickets_booked`.

**201** `Tickets booked successfully`

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

#### 9. My bookings

`GET /api/v1/bookings` · Protected (any authenticated user)

Returns only the caller's bookings, newest first. Empty list returns `200` with `"data": []`.

**200** `Bookings retrieved successfully`

```json
{
  "id": 1,
  "event": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub"
  },
  "tickets_booked": 2,
  "total_price": "3000.00",
  "status": "confirmed",
  "created_at": "2026-11-15T11:15:00.000Z"
}
```

#### 10. Cancel booking

`PATCH /api/v1/bookings/:id/cancel` · Protected, owner of the booking

Rules, in order: booking must exist (`404`), must belong to you (`403`), must not already be cancelled (`409`), the event must not have started (`400`). The tickets are returned to the event's `available_seats`.

**200** `Booking cancelled successfully`. Returns the booking with `"status": "cancelled"`.

Errors: `400` invalid id or event already passed, `401`, `403`, `404`, `409`.

## Database Schema

Three tables, defined in `sql/schema.sql`: `users`, `events`, `bookings`. Integrity is enforced by the database itself with `UNIQUE`, `NOT NULL`, `CHECK` and foreign key constraints, and `ON DELETE CASCADE` from bookings to events.

## Deployment

- API hosted on Render
- Database hosted on Neon
