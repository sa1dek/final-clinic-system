# Vercel Deployment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deploy the clinic system from GitHub to one working Vercel URL backed by hosted PostgreSQL and durable private image storage.

**Architecture:** Vercel Services build the current Vite UI and FastAPI backend in one project and route API/media paths to FastAPI. Neon supplies PostgreSQL and private Vercel Blob supplies persistent, authenticated files.

**Tech Stack:** React, Vite, Vercel Services, FastAPI, SQLAlchemy async, PostgreSQL, Vercel Blob Python SDK.

**Spec:** `docs/superpowers/specs/2026-12-07-vercel-deployment-design.md`

## Global Constraints
- Never commit deployment secrets.
- Do not transmit local patient records unless the user confirms the specific transfer at upload time.
- Keep local development working without Vercel credentials.
- Keep radiology and avatar images private and tenant-scoped.
- This is a non-commercial academic/demo deployment on Vercel Hobby.

---

### Task 1: Vercel service configuration and database URL support

**Files:**
- Create: `vercel.toml`
- Modify: `backend/app/database/session.py`
- Create: `backend/tests/test_deployment_config.py`
- Modify: `README.md`

**Deliverable:** Vercel builds frontend and backend services from the same repository, routes API/media requests correctly, and accepts Neon async PostgreSQL URLs while preserving local URLs.

- [x] Add tests for PostgreSQL URL normalization, Vercel service roots, and route order.
- [x] Run the deployment config tests and observe expected failures.
- [x] Implement service routing and URL normalization.
- [x] Run config tests, backend tests, frontend type-check, and production build.

### Task 2: Private persistent image storage

**Files:**
- Modify: `backend/app/config/storage.py`
- Modify: `backend/app/main.py`
- Modify: `backend/app/api/v1/users.py`
- Modify: `backend/app/api/v1/radiology.py`
- Create: `backend/tests/test_private_storage.py`
- Create: `src/components/common/AuthenticatedImage.tsx`
- Modify: `src/components/layout/Header.tsx`
- Modify: `src/components/layout/Sidebar.tsx`
- Modify: `src/components/imaging/ImagingVaultView.tsx`
- Modify: `src/components/patients/PatientDetailView.tsx`

**Deliverable:** Image uploads use private Blob on Vercel or local disk in development, and reads enforce login plus clinic ownership.

- [x] Add failing tests for tenant-scoped object paths and private read authorization.
- [x] Run the targeted tests to verify the expected failures.
- [x] Implement local/Blob storage and authenticated file serving.
- [x] Render protected images by fetching with the current bearer token.
- [x] Run backend tests and frontend type-check/build.

### Task 3: Deployment and setup instructions

**Files:**
- Modify: `backend/requirements.txt`
- Modify: `README.md`

**Deliverable:** Document the hosted environment variables, initial schema setup, demo account creation, GitHub/Vercel connection, and limits around local database migration.

- [x] Add the Vercel Python Blob SDK dependency and deployment steps.
- [x] Review the deployment checklist against the spec.
- [x] Verify no secrets or local `.env` files are tracked.

### Remaining platform setup

- [ ] Sign in to the Vercel account on this machine; no Vercel auth/project link exists in the local environment.
- [ ] Connect Neon PostgreSQL and a private Vercel Blob store, then set `DATABASE_URL`, `JWT_SECRET`, and Blob credentials in Vercel.
- [ ] Initialize the hosted schema, create the demo account, deploy, and verify `/api/v1/health`.
