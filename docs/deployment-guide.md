# ChemStudio deployment and hosting

Last reviewed: 2026-12-26.

## Current deployment topology

- GitHub repository: `suvradeepdatta7-lab/Chemstudio`.
- Vercel project: `chemstudio-workbench`, connected to the repository.
- Vercel root `vercel.json` routes frontend requests to the Vite service and `/api/*` requests to the FastAPI service.
- The current Vercel project is on the Hobby plan and has no project environment variables configured as of the review.
- The latest stable production deployment is built from `main`. Changes on `phase-1-stabilization` are preview deployments until merged/promoted.

## Required production configuration

Before accounts or saved projects are enabled for real users, configure these variables in Vercel Production:

| Variable | Purpose |
|---|---|
| `CHEMSTUDIO_ENV` | Set to `production`; enables production configuration checks. |
| `CHEMSTUDIO_SECRET_KEY` | Stable, high-entropy JWT signing secret; store as an encrypted/sensitive value. |
| `DATABASE_URL` | Managed PostgreSQL URL using `postgresql+psycopg://...`. Do not use Vercel `/tmp` SQLite for durable user data. |
| `CHEMSTUDIO_CORS_ORIGINS` | Comma-separated exact HTTPS origins that are allowed to call the API. |

Generate a secret locally with:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Do not paste secrets into GitHub, source files, issue comments, or chat. Add them directly in Vercel Project Settings → Environment Variables. Redeploy after changing production variables.

## Database setup

1. Provision a managed PostgreSQL database with a provider of your choice.
2. Add the provider's connection string as `DATABASE_URL` in Vercel Production.
3. Ensure the connection string uses the psycopg driver format: `postgresql+psycopg://...`.
4. Apply the Alembic migration in `backend/alembic` before accepting user data.
5. Verify account creation, login, project creation, saved item retrieval, and persistence across separate serverless invocations.

The application currently falls back to SQLite at `/tmp/chemstudio.db` on Vercel when `DATABASE_URL` is absent. That storage is temporary and must be treated as non-persistent.

## Preview and production verification

- Run GitHub Actions backend tests and frontend production build on the exact release commit.
- Verify `GET /api/health` and `GET /api/capabilities`.
- Exercise structure parsing, analysis, functional-group identification, conversion, name resolution, templates, 3D conformers, spectroscopy estimates, coordination chemistry, and reaction suggestions.
- Verify authentication and project ownership with two separate test accounts once PostgreSQL and the stable signing secret are configured.
- Confirm the intended access policy. Vercel SSO protection is currently enabled for deployment hostnames.
- Check mobile layout and browser console/network errors.
- Review the Ketcher bundle-size warning before a broad public launch.

See [production-readiness.md](production-readiness.md) for the release gate and known limitations.
