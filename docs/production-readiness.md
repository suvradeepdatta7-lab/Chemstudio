# ChemStudio production readiness

Last reviewed: 2026-12-26

## Verified from provider metadata

- GitHub repository: `suvradeepdatta7-lab/Chemstudio`.
- Production branch: `main`.
- Vercel project: `chemstudio-workbench`.
- An earlier preview deployment reached Vercel state `READY`; the latest code changes are building in preview.
- The Vercel build log confirms that Python backend dependency installation and the Vite production build completed on the earlier preview commit.
- Vercel reported large JavaScript chunks, including one approximately 29 MB before gzip. This is a performance issue to investigate before a broad public launch.
- A GitHub Actions workflow now runs backend regression/API tests and the frontend production build. The latest run must pass on the exact release commit.
- No project environment variables were configured at the time of provider inspection.
- Vercel runtime-error aggregation returned no errors for the preceding seven days. This is not proof that all routes work; request logs were unavailable for the selected retention window.

## Production blockers

1. **Persistent database:** the backend falls back to SQLite under `/tmp` on Vercel. Serverless temporary storage is not durable or shared across function instances. The auth routes now fail closed with HTTP 503 until managed PostgreSQL is configured.
2. **Stable signing secret:** configure `CHEMSTUDIO_SECRET_KEY` as a Vercel encrypted environment variable. The auth routes remain disabled on Vercel until this stable key exists.
3. **Production mode:** set `CHEMSTUDIO_ENV=production` only after the signing secret is configured. Production startup intentionally fails closed if the secret is missing.
4. **Password reset delivery:** the current endpoint prepares a hashed token but does not send email or expose a reset-token redemption flow. Do not advertise password reset as operational.
5. **Access protection:** the project has SSO protection enabled for Vercel deployment hostnames. Validate the intended public access policy before launch.
6. **Browser acceptance:** the preview host could not be independently exercised through an authenticated browser session during this review. Test editor drawing/import/export, analysis, 3D viewer, nomenclature, spectroscopy estimates, coordination lab, and reactions in a real browser. Test registration, login, and saved projects after persistent storage is configured.

## Scientific capability boundaries

- RDKit descriptors, structure parsing, validation, functional-group matching, and conformer generation are computational cheminformatics functions.
- Structure-to-name is a PubChem lookup; name-to-structure uses OPSIN. Neither guarantees coverage for every molecule.
- Reaction product suggestions are rule/template-based and must be labelled as suggestions, not universally reliable reaction prediction.
- The spectroscopy module uses correlation/environment estimates. It is not an experimental spectrum and not a quantum-chemical (DFT) calculation. Show this disclaimer beside results.
- Coordination calculations should state the assumptions and model limits used for each result.

## Release gate

Do not promote a preview deployment to production until:
- CI passes on the exact commit intended for release.
- PostgreSQL and a stable signing secret are configured in Vercel Production.
- Database migrations are applied and persistence is tested across separate invocations.
- Public-domain routing and SSO/access policy are confirmed.
- A browser acceptance pass succeeds on desktop and mobile.
- The large Ketcher/editor bundle is reviewed and acceptable or split into smaller lazy-loaded chunks.
