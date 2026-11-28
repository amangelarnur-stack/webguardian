# WebGuardian

WebGuardian is a website monitoring app with a Next.js frontend, a FastAPI API, PostgreSQL, Redis, and Celery workers. It periodically checks website availability and response time, SSL certificates, DNS records, and page content changes.

## Features

- HTTP and HTTPS availability and response-time checks
- Configurable check intervals (30 seconds to 24 hours through the API)
- SSL certificate validity and expiration monitoring for HTTPS sites
- DNS record snapshots and change detection
- Page content change detection
- Monitoring history, uptime summaries, and a dashboard
- In-app notifications and configured webhook integrations
- JWT-based registration and sign-in

The local Docker setup checks sites while the computer and Docker services are running. Continuous monitoring requires hosting the services on an always-on server.

## Requirements

- Docker Desktop with Docker Compose (recommended)
- For development without Docker: Python 3.12+, Node.js 20+, PostgreSQL 16+, and Redis 7+

## Quick start with Docker

Run these commands from the project folder in PowerShell:

```powershell
Copy-Item .env.example .env
Copy-Item frontend/.env.local.example frontend/.env.local
```

Edit `.env` before starting. Set a unique PostgreSQL password and replace the `SECRET_KEY` placeholder with a random value. Generate one with:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Then build and start the services:

```powershell
docker compose up --build -d
docker compose exec backend alembic upgrade head
```

Open the app and API docs:

- Frontend: <http://localhost:3000>
- API health: <http://localhost:8000/api/health>
- Swagger: <http://localhost:8000/docs>

To view logs, including the current development email-verification link:

```powershell
docker compose logs -f backend worker beat
```

Email delivery is not configured by default. During local development, registration logs a verification link in the backend logs.

To stop the services without deleting database data:

```powershell
docker compose down
```

## Environment configuration

`.env.example` documents the backend and Docker Compose settings. `frontend/.env.local.example` documents the browser-visible frontend URLs. Copy these templates to `.env` and `.env.local`; never commit those local files or put private keys in `NEXT_PUBLIC_*` variables.

The Docker Compose ports for PostgreSQL and Redis are bound to localhost. The API and frontend are also intended for local development and should be placed behind appropriate production infrastructure before public deployment.

## Project layout

```text
backend/       FastAPI API, SQLAlchemy models, Alembic migrations, Celery tasks
frontend/      Next.js app and UI
docker-compose.yml
.env.example
```

## Local development

The easiest development environment is Docker Compose. It starts PostgreSQL, Redis, the API, the monitoring worker, the Celery scheduler, and the frontend.

For local Python development, first start PostgreSQL and Redis, copy `.env.example` to the project root as `.env`, and edit the database URL to use `localhost`. Then run in PowerShell:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

In separate terminals from `backend/`, start the worker and scheduler:

```powershell
.\.venv\Scripts\celery.exe -A app.workers.celery_app worker --loglevel=info --pool=solo
.\.venv\Scripts\celery.exe -A app.workers.celery_app beat --loglevel=info
```

Then start the frontend from `frontend/`:

```powershell
npm ci
npm run dev
```

## Contributing

1. Fork the repository and create a feature branch.
2. Make a focused change and describe it in your pull request.
3. Run the relevant checks for the part you changed.

## License

This project is distributed under the MIT License. See [LICENSE](LICENSE).
