# Vercel Deployment Design

## Goal
Deploy the clinic system from its existing GitHub repository to a single Vercel URL with the web UI, FastAPI API, PostgreSQL, and durable image storage.

## Architecture
Use Vercel Services to build the existing Vite frontend and FastAPI backend as two services in one Vercel project. Route `/api/*` and `/uploads/*` to FastAPI and all other paths to the frontend. Use Neon PostgreSQL for the hosted database and a private Vercel Blob store for uploads. Image delivery must remain authenticated and tenant-scoped.

## Constraints
- Existing `DATABASE_URL` points to `127.0.0.1`; it is not reachable by Vercel.
- Do not migrate local patient records or image files without confirming the transfer immediately before upload.
- Never commit credentials; Vercel and Neon values belong in project environment variables.
- The free Vercel Hobby plan is only for personal, non-commercial use; this deployment is for an academic/demo environment.
- Keep local Docker/Express development behavior working.

## Verification
Run frontend type-check and production build, backend unit tests, and verify API/static-image routing locally. Verify the deployed health endpoint and sign-in only after platform credentials and a hosted database are available.
