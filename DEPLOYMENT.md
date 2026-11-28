# Free hobby deployment

This setup keeps the frontend on Vercel Hobby, the API on Render Free, and
PostgreSQL on Supabase Free. GitHub Actions runs the due-check scheduler every
five minutes, so a separate paid Celery worker is not needed. Set
`MONITORING_MODE=github_actions` on the API.

## 1. Create the database

Create a Supabase Free project and save the database password. In **Connect**,
choose **Session pooler** and copy its URI (port 5432); add `?sslmode=require`
if it is not already included. This shared pooler is reachable over IPv4,
which works with Render Free. The backend converts the regular
`postgresql://` URI to its async-driver URI automatically.

Supabase Free includes 500 MB of database storage and can pause a project after
seven days with too little database activity. The scheduled checks normally
keep it active; this is still a hobby tier without production guarantees.

## 2. Deploy the API

In Render, create a Blueprint from this repository and choose the free plan.
It reads [`render.yaml`](render.yaml), runs database migrations on startup, and
creates a random `SECRET_KEY`. If setting up a Web Service manually, use:

- Runtime: Python; Root Directory: `backend`
- Build: `pip install -r requirements.txt`
- Start: `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Health check: `/api/health`
- `DATABASE_URL`: the Supabase **Session pooler** URI
- `MONITORING_MODE`: `github_actions`
- `MONITORING_CRON_SECRET`: a long, random value
- `CORS_ORIGINS`: the Vercel production origin, e.g. `https://webguardian.vercel.app`
- `FRONTEND_URL`: the same Vercel origin

Render Free web services sleep after 15 minutes without incoming requests and
have 750 free instance hours per workspace each month. The scheduled workflow
normally wakes the API, but a cold start can delay a check.

## 3. Configure scheduled monitoring

In GitHub repository **Settings → Secrets and variables → Actions**, add:

- `MONITORING_API_URL`: the Render service origin, e.g. `https://webguardian-api.onrender.com`
- `MONITORING_CRON_SECRET`: exactly the same random value as on Render

The public-repository workflow in
`.github/workflows/website-monitoring.yml` calls the protected scheduler every
five minutes and runs due checks directly. GitHub's standard Actions runners
are free for public repositories. In-app alerts are stored normally; email
delivery needs SMTP settings. If monitoring is changed back to Celery mode, the
usual worker and Beat services are required.

GitHub may delay scheduled workflows during busy periods, and automatically
disables scheduled workflows in public repositories after 60 days without
repository activity. Re-enable the workflow in GitHub Actions if this happens.

## 4. Deploy the frontend

Import this GitHub repository on Vercel and set Root Directory to `frontend`.
Set `NEXT_PUBLIC_API_URL` to the Render service origin plus `/api`, for example
`https://webguardian-api.onrender.com/api`, then deploy. Copy the Vercel
production origin back to Render's `CORS_ORIGINS` and `FRONTEND_URL` values and
redeploy the API.

Verify `https://webguardian-api.onrender.com/api/health` reports
`status: ok` and `database: connected`, then create a website in the app and
check its monitoring history after a scheduler run.
