# Mentora Platform

A full-stack mentorship platform with a **Node.js/Express REST API** backend and a **React + Vite** frontend.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend Framework | Express.js |
| ORM | Drizzle ORM |
| Database | PostgreSQL via [Aiven](https://aiven.io) |
| Auth | JWT + bcryptjs |
| Validation | Zod |
| LLM | Google Gemini (REST API) |
| Frontend | React 18 + Vite + TypeScript |
| Frontend Routing | React Router v6 |

---

## Project Structure

```
mentora-backend/
├── src/
│   ├── config/               # Environment variable loading
│   ├── db/
│   │   ├── schema.ts         # Drizzle ORM schema (all tables)
│   │   └── index.ts          # Aiven-connected Drizzle client
│   ├── middleware/
│   │   ├── auth.middleware.ts        # JWT verification + role guard
│   │   └── rateLimiter.middleware.ts # In-memory rate limiting
│   ├── routes/
│   │   ├── auth.routes.ts
│   │   ├── students.routes.ts
│   │   ├── lessons.routes.ts
│   │   ├── bookings.routes.ts
│   │   ├── sessions.routes.ts
│   │   └── llm.routes.ts
│   ├── services/             # Business logic layer
│   ├── validators/           # Zod schemas
│   ├── types/                # Shared types + response helpers
│   └── index.ts              # Express app + server bootstrap
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Login.tsx
│   │   │   ├── Signup.tsx
│   │   │   ├── MentorDashboard.tsx
│   │   │   └── ParentDashboard.tsx
│   │   ├── contexts/         # AuthContext (JWT persistence)
│   │   ├── api.ts            # Typed fetch wrappers
│   │   ├── types.ts          # Shared TypeScript interfaces
│   │   └── main.tsx
│   ├── vite.config.ts        # Proxy: /api, /auth, /llm → localhost:3000
│   └── package.json
├── drizzle/                  # Generated SQL migrations
├── drizzle.config.ts
├── .env
├── ca.pem                    # Aiven CA certificate
└── package.json
```

---

## Setup

### 1. Clone & install backend dependencies

```bash
cd mentora-backend
npm install
```

### 2. Configure environment variables

Create a `.env` file in the project root:

```env
# Server
PORT=3000
NODE_ENV=development

# Aiven PostgreSQL
DATABASE_URL=postgresql://<user>:<password>@<host>:<port>/<database>?sslmode=require
AIVEN_CA_CERT_PATH=./ca.pem

# JWT
JWT_SECRET=your-long-random-secret-here
JWT_EXPIRES_IN=7d

# Google Gemini LLM
GEMINI_API_KEY=your-gemini-api-key-from-aistudio.google.com
LLM_MODEL=gemini-2.0-flash-lite

# LLM Rate Limiting
LLM_RATE_LIMIT_MAX=10
LLM_RATE_LIMIT_WINDOW_MS=60000
```

> **Get a Gemini API key:** Go to [aistudio.google.com](https://aistudio.google.com) → Get API key → **Create API key in new project**

### 3. Aiven SSL Certificate

1. Open Aiven console → select your PostgreSQL service
2. Go to **Connection Information**
3. Download **CA Certificate** → save as `ca.pem` in the project root

### 4. Run database migrations

```bash
npm run db:generate   # generate SQL migration files in ./drizzle
npm run db:migrate    # apply migrations to Aiven PostgreSQL
```

### 5. Start the backend

```bash
# Development (hot reload)
npm run dev

# Production
npm run build && npm start
```

### 6. Install & start the frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173` and proxies all API calls to `http://localhost:3000`.

---

## API Reference

All responses follow the shape:
```json
{ "success": true,  "data": { ... } }
{ "success": false, "error": "message", "details": { ... } }
```

### Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/signup` | public | Register as Parent or Mentor |
| POST | `/auth/login` | public | Login and receive JWT |
| GET | `/auth/me` | any | Get current user profile |

#### POST /auth/signup
```json
{
  "email": "parent@example.com",
  "password": "Secret123",
  "name": "Jane Doe",
  "role": "PARENT"
}
```
> `role` must be `"PARENT"` or `"MENTOR"`

#### POST /auth/login
```json
{ "email": "parent@example.com", "password": "Secret123" }
```
Returns: `{ "user": { "id": 1, "email": "...", "name": "...", "role": "PARENT" }, "token": "eyJ..." }`

---

### Students (Parent only)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/students` | Create a student under parent |
| GET | `/students` | List parent's students |

#### POST /students
```json
{ "name": "Alex Doe", "email": "alex@example.com" }
```

---

### Lessons

| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| POST | `/lessons` | Mentor | Create a lesson |
| GET | `/lessons` | any | List all lessons |
| GET | `/lessons/:id` | any | Get lesson details |
| GET | `/lessons/:id/sessions` | any | List sessions for a lesson |

#### POST /lessons
```json
{
  "title": "Intro to Algebra",
  "description": "Foundations of algebraic thinking"
}
```

---

### Bookings (Parent only)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/bookings` | Book a student into a lesson |
| GET | `/bookings` | View all bookings for parent's students |

#### POST /bookings
```json
{ "studentId": 1, "lessonId": 2 }
```
> IDs are integers (not strings)

---

### Sessions

| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| POST | `/sessions` | Mentor | Create a session for a lesson |
| GET | `/sessions` | any | List sessions (role-aware) |
| POST | `/sessions/:id/attendees` | Parent | Add a student to a session |

> `GET /sessions` returns sessions for the mentor's own lessons (MENTOR role) or sessions for lessons the parent's students are booked into (PARENT role).

#### POST /sessions
```json
{
  "lessonId": 2,
  "date": "2026-04-01T10:00:00.000Z",
  "topic": "Variables and Expressions",
  "summary": "Optional summary of the session"
}
```

#### POST /sessions/:id/attendees
```json
{ "studentId": 1 }
```

---

### LLM Summarization

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/llm/summarize` | required | Summarize arbitrary text using Gemini |
| POST | `/llm/summarize/:sessionId` | Mentor | Summarize a session and persist the summary |

#### POST /llm/summarize

```bash
curl -X POST http://localhost:3000/llm/summarize \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "text": "Algebra is a branch of mathematics dealing with symbols and the rules for manipulating those symbols. It covers variables, expressions, equations, and functions. Students learn to solve linear equations and understand polynomial expressions. It is a fundamental subject required for advanced math."
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "summary": "• Algebra is a core mathematical discipline focused on symbols and manipulation rules.\n• Key topics include variables, expressions, equations, and functions.\n• A primary skill taught is solving linear equations.\n• Understanding polynomial expressions is foundational.\n• Algebra is a prerequisite for advanced mathematics.",
    "model": "gemini-2.0-flash-lite"
  }
}
```

**Constraints:**

| Condition | Status |
|-----------|--------|
| `text` missing or empty | 400 |
| `text` < 50 characters | 400 |
| `text` > 10,000 characters | 413 |
| Rate limit exceeded (10 req/min per IP) | 429 |
| Gemini API failure | 502 |

---

## Database Schema

```
users             — id, email, password, name, role (PARENT|MENTOR), createdAt, updatedAt
students          — id, name, email, parentId → users, createdAt, updatedAt
lessons           — id, title, description, mentorId → users, createdAt, updatedAt
bookings          — id, studentId → students, lessonId → lessons, createdAt
sessions          — id, lessonId → lessons, date, topic, summary, createdAt, updatedAt
session_attendees — id, sessionId → sessions, studentId → students, joinedAt
```

---

## Frontend Pages

| Page | Route | Description |
|------|-------|-------------|
| Login | `/login` | Email + password login |
| Signup | `/signup` | Register as PARENT or MENTOR |
| Mentor Dashboard | `/mentor` | Create lessons, log sessions, LLM summarize |
| Parent Dashboard | `/parent` | Add students, browse lessons, book lessons, view sessions |

### Mentor Dashboard features
1. **Create Lesson** — `POST /lessons`; shows all mentor's lessons with inline "View sessions" toggle
2. **Log Session** — `POST /sessions`; pick lesson from dropdown, set date + topic
3. **LLM Text Summarization** — `POST /llm/summarize`; paste any text (50–10,000 chars), get a Gemini bullet-point summary

### Parent Dashboard features
1. **Add Student** — `POST /students`
2. **Available Lessons** — `GET /lessons`; browse all lessons
3. **Book Student into Lesson** — `POST /bookings`
4. **Sessions** — `GET /sessions`; shows sessions only for booked lessons (with summaries when available)

---

## Security

- Passwords hashed with **bcryptjs** (12 rounds)
- JWT tokens signed with `HS256`; secret loaded from environment only
- All API keys and secrets read from `.env` — never hardcoded
- Aiven PostgreSQL connection uses **SSL with CA certificate verification**
- Role-based guards enforce `PARENT`/`MENTOR` boundaries on every protected route
- In-memory rate limiter on the LLM endpoint (10 req/min per IP by default)

---

## Postman Collection

Import `Mentora-Platform.postman_collection.json` into Postman.

**Workflow:**
1. Run **Signup — Create a Parent** or **Signup — Create a Mentor**
2. Run **Parent Login** or **Mentor Login** — the test script auto-saves the JWT to `{{access_token}}`
3. All other requests use `{{access_token}}` as the Bearer token automatically

**Collection variable:** `baseUrl` = `http://localhost:3000`
