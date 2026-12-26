# ChemStudio Deployment & Hosting Evaluation Guide (Phase 7)

> **Important:** No cloud resources have been created and nothing has been deployed or pushed. Follow these steps only when you are ready with your **new** GitHub, Vercel, PostgreSQL, and backend hosting accounts.

## 1. Recommended Free-Tier Hosting Stack (Checked 2026)

| Layer | Recommended Provider | Free-Tier Limits | Caveats / Requirements |
|---|---|---|---|
| **Frontend** (`frontend/`) | **Vercel Hobby** | 100 GB bandwidth/mo, HTTPS, Git CI/CD | Strictly **personal / non-commercial** use on Hobby plan. |
| **Backend** (`backend/`, FastAPI + RDKit) | **Google Cloud Run** (Option A) | 2M requests/mo, 180k vCPU-s, 360k GiB-s, 1 GB NA egress, scale-to-zero | Requires a billing account on file (set a \$1 budget alert to avoid surprise charges). Handles Docker + RDKit easily. |
| **Backend** (`backend/`, alternative) | **Oracle Cloud Always Free** (Option B) | 2 Ampere ARM OCPUs / 12 GB RAM, 200 GB block storage, 10 TB egress | Home-region capacity limits; requires manual VM/Docker/HTTPS maintenance (e.g. Caddy). |
| **PostgreSQL Database** | **Neon Free** (recommended) | 1 GB storage, 100 CU-hrs/mo, 5 GB egress, never permanently pauses | Scale-to-zero cold start on idle compute. |
| **PostgreSQL (alternative)** | **Supabase Free** | 500 MB DB, 5 GB egress | Free projects **pause after 7 days of inactivity**. |

**Estimated monthly cost (hobby / public beta):** **\$0/month** while staying inside free-tier limits. Free-tier terms can change at any time—always configure billing alerts.

## 2. Environment Variables Checklist

### Backend (`backend/.env.example`)
- `CHEMSTUDIO_ENV=production`
- `CHEMSTUDIO_SECRET_KEY=<generate 48-byte random string>` (required in production)
- `DATABASE_URL=postgresql+psycopg://USER:PASS@HOST/DB?sslmode=require`
- `CHEMSTUDIO_CORS_ORIGINS=https://your-chemstudio-domain.vercel.app`
- `CHEMSTUDIO_MAX_BODY_BYTES=2097152`
- `CHEMSTUDIO_RATE_LIMIT_PER_MIN=120`
- `CHEMSTUDIO_AUTH_RATE_LIMIT_PER_MIN=20`

### Frontend (`frontend/.env.example`)
- `VITE_API_BASE_URL=https://your-backend-url`

## 3. Exact Deployment Steps (When Ready)

1. Push the repository to `https://github.com/suvradeepdatta7-lab/Chemstudio.git` using fresh GitHub credentials.
2. Create a free PostgreSQL database on **Neon** and copy the pooled/SSL connection URL.
3. Build and deploy `backend/` using [backend/Dockerfile](../backend/Dockerfile) on **Google Cloud Run** (or your chosen container host), setting the backend environment variables above. The container automatically runs `alembic upgrade head` before starting `uvicorn`.
4. Import the repository into **Vercel** with Root Directory = `frontend/`, Build Command = `npm run build`, Output Directory = `dist`, and set `VITE_API_BASE_URL` to your deployed backend URL.
5. Update `CHEMSTUDIO_CORS_ORIGINS` on the backend to match your live Vercel HTTPS URL.
6. Verify `GET /api/health`, drawing, analysis, functional groups, OPSIN import, templates, 3D viewer, registration, login, and saving structures on the public URL.
