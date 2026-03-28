# Centralized School Management System (CSMS)

Single Next.js application with a **central** PostgreSQL database: public marketing site, role-based portals (admin, teacher, student, parent), and shared academic, fee, and notification data.

## Stack

- **Next.js 16** (App Router) + TypeScript + Tailwind CSS v4  
- **PostgreSQL** + **Prisma 7** (with `@prisma/adapter-pg`)  
- **NextAuth** (credentials, JWT sessions) + middleware RBAC  

## Prerequisites

- Node.js 20+ (CI uses 22)  
- PostgreSQL 16+ (or Docker — see `docker-compose.yml`)  

## Setup

1. Copy environment template and adjust secrets:

   ```bash
   cp .env.example .env
   ```

2. Start PostgreSQL (example with Docker):

   ```bash
   docker compose up -d
   ```

3. Install dependencies and apply the schema:

   ```bash
   npm ci
   npx prisma migrate deploy
   npm run db:seed
   ```

4. Run the dev server:

   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000). Sign in at [http://localhost:3000/login](http://localhost:3000/login).

### Demo accounts (after seed)

All use password **`DemoSchool123!`**

| Role    | Email               |
| ------- | ------------------- |
| Admin   | `admin@school.local` |
| Teacher | `teacher@school.local` |
| Student | `student@school.local` |
| Parent  | `parent@school.local` |

## Scripts

| Command            | Description                |
| ------------------ | -------------------------- |
| `npm run dev`      | Development server         |
| `npm run build`    | Production build           |
| `npm run start`    | Start production server    |
| `npm run lint`     | ESLint                     |
| `npm test`         | Vitest                     |
| `npm run db:migrate` | `prisma migrate deploy` |
| `npm run db:seed`  | Seed demo data             |
| `npm run db:studio`| Prisma Studio              |

## Student homework AI assistant (optional)

Students see a **chat button** (bottom-right) on all `/dashboard/student/*` pages. It calls an OpenAI-compatible **Chat Completions** API.

Set in `.env`:

- `OPENAI_API_KEY` — required for live replies  
- `OPENAI_BASE_URL` — optional (default `https://api.openai.com/v1`)  
- `HOMEWORK_AI_MODEL` — optional (default `gpt-4o-mini`)  

If the key is missing, the UI still loads but the API returns a clear “not configured” message.

## Email (optional)

If `SMTP_*` variables in `.env` are set, the contact form sends a confirmation to the submitter. Without SMTP, inquiries are still stored for admins.

## Docker image

Build a production image (expects `DATABASE_URL` and `NEXTAUTH_*` at runtime):

```bash
docker build -t csms-web .
```

The image uses Next **standalone** output (`next.config.ts`). Run migrations against your database before or alongside the container (`npx prisma migrate deploy`).

## Security notes

- Change `NEXTAUTH_SECRET` and database credentials for production.  
- Server Actions are used for mutations; keep dependencies updated.  
- Portals are separated by **middleware** and **role checks** in server actions.  

## CI

GitHub Actions workflow (`.github/workflows/ci.yml`) runs `lint`, `test`, and `build`.

## GitHub and Vercel

See [DEPLOYMENT.md](DEPLOYMENT.md) for pushing to GitHub, connecting Vercel (recommended: import repo in the dashboard), optional GitHub Actions deploy, and production env vars.
