# Smart To-Do MVP

MVP implementation for a priority-aware to-do app with:
- Fast task capture
- Smart priority scoring
- Today list
- Complete/snooze/override actions
- Daily stats endpoint

## Architecture
- Next.js app router frontend + API routes (single codebase)
- Prisma + Postgres data layer
- Lightweight reminder worker stub in `src/jobs/reminderWorker.ts`

## API Surface
- `POST /api/tasks`
- `GET /api/tasks?view=today|all`
- `PATCH /api/tasks/:id`
- `POST /api/tasks/:id/complete`
- `POST /api/tasks/:id/snooze`
- `POST /api/tasks/:id/override-priority`
- `GET /api/stats/daily`

## Priority Scoring (v1)
- urgency (0-50)
- importance (0-30)
- effort penalty (0 to -10)
- overdue bonus (0-20)
- pinned boost (+25)
- manual priority override enforces score band

## Local Setup
1. Install Node.js 20+
2. Copy `.env.example` to `.env` and configure `DATABASE_URL`
3. Install dependencies: `npm install`
4. Generate Prisma client: `npm run prisma:generate`
5. Run migrations: `npm run prisma:migrate`
6. Start app: `npm run dev`
