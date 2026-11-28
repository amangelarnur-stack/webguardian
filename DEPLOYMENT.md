# WebGuardian deployment

The frontend is deployed on Vercel. The API, PostgreSQL, Redis, Celery worker,
and Celery Beat scheduler run on Railway so recurring checks keep running.

## Railway

Create a Railway project from the GitHub repository and add these five services:

1. PostgreSQL database.
2. Redis database.
3. API from the repository, with Root Directory `/backend` and Dockerfile `Dockerfile`.
   Start command: `sh -c 'alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}'`.
   Health check path: `/api/health`.
4. Worker from the same repository and directory/Dockerfile. Start command:
   `celery -A app.workers.celery_app worker --loglevel=info --concurrency=2`.
5. Beat from the same repository and directory/Dockerfile. Start command:
   `celery -A app.workers.celery_app beat --loglevel=info`.

Set these variables on the API, Worker, and Beat services (use Railway's variable
reference picker to select the matching database/service names):

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | PostgreSQL service's `DATABASE_URL` |
| `REDIS_URL` | Redis service's `REDIS_URL` |
| `SECRET_KEY` | A newly generated random secret, at least 32 characters |
| `FRONTEND_URL` | The Vercel production URL, including `https://` |
| `CORS_ORIGINS` | The same Vercel production origin, including `https://` |

The database URL is normalized by the backend for SQLAlchemy's async PostgreSQL
driver. Do not commit actual secret values to GitHub.

## Vercel

Import the same GitHub repository as a Vercel project and set Root Directory to
`frontend`. Add `NEXT_PUBLIC_API_URL` to Production (and Preview if desired),
with the API's public Railway URL followed by `/api`, for example
`https://your-api.up.railway.app/api`. Deploy or redeploy after setting it.

Copy the Vercel production URL into Railway's `FRONTEND_URL` and
`CORS_ORIGINS`, then redeploy the API. Check
`https://your-api.up.railway.app/api/health`; it should report `status: ok` and
`database: connected`.

## Cost and limitations

The Railway Hobby plan starts at $5/month, including $5 of resource usage;
usage beyond that is billed separately. The free tier has a three-service limit,
which is not enough for the API, worker, Beat, PostgreSQL, and Redis together.
Vercel's free plan can host the frontend. An account owner must review the
provider's current billing terms before enabling paid services.
