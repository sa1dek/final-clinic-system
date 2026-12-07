# OrthoSaaS — Orthopedic Clinic Management Suite
نظام إدارة عيادات ومراكز جراحة العظام والمفاصل السحابي (Multi-tenant SaaS)

---

## 🌟 Overview / نظرة عامة
**OrthoSaaS** is a multi-tenant clinical web application for orthopedic surgeons and practice staff. It provides a mobile-responsive interface, bilingual Arabic (RTL) / English (LTR) support, electronic medical records, a digital imaging vault, surgery tracking, and an integrated AI Medical Assistant. The PWA caches the application shell; clinical data requires a connection to the backend.

---

## 🚀 Key Features

### 1. Multi-Tenancy & Data Isolation
- Strict tenant-scoped isolation (`tenant_id` on every patient, record, visit, and ledger item).
- Multi-tenant switcher to test and manage multiple branches or clinics with dedicated subdomains (`cairo-ortho.orthosaas.com`, `riyadh-spine.orthosaas.com`).
- SaaS subscription tiers: **Trial** (14 days), **Basic** ($25/mo), **Pro** ($60/mo), and **Enterprise** ($120/mo) with simulated card and Egyptian Paymob checkouts.

### 2. Mobile-First Clinical Ergonomics
- Designed for doctors using phones between operating rooms and clinic sessions.
- Ergonomic 5-destination bottom navigation bar (`< 640px`).
- Touch targets $\ge 44\text{px}$ with minimum reach fatigue.
- Camera integration for direct capture of X-ray views from the examination illuminator.
- Progressive Web App (PWA) that can be installed from the browser and caches the application shell.

### 3. Comprehensive Orthopedic Clinical Workflows
- **Electronic Medical Records (EMR)**: Allergies, chronic conditions, prior arthroscopies/surgeries, current medications, family history.
- **Consultation & Examination**: Chief complaint, physical joint stress tests (Lachman, Anterior Drawer, McMurray, Straight Leg Raise), Range of Motion (ROM), ICD-10 diagnostics, and e-prescriptions.
- **Digital Radiology Vault**: Plain radiographs (AP/Lateral), MRI, CT scans, anatomical joint filters, and radiographic findings annotations.
- **Surgical Procedures**: Arthroplasty (TKA, THA), arthroscopic ligament reconstruction, fracture fixations, hospital log, and post-op follow-up statuses.
- **Staff & Payroll**: Employees roster, monthly salaries, payday tracker.
- **Expenses & Financials**: Categorized expenditures (Medical supplies, clinic rent, utilities, maintenance).
- **Reports & PDF Invoices**: Daily revenue ledger, monthly clinic statements with printable letterhead and official doctor stamp.

### 4. AI Orthopedic Clinical Assistant
- Evidence-based decision support system powered by the server-side Groq API.
- Structured clinical output sections:
  1. Clinical Summary (الملخص السريري)
  2. Possible Diagnoses (التشخيصات المحتملة)
  3. Differential Diagnoses (التشخيص التفريقي)
  4. Supporting Evidence (الأدلة السريرية المؤيدة)
  5. Recommended Investigations (الفحوصات والأشعة المقترحة)
  6. Treatment Considerations (الخيارات العلاجية والتحفظية)
  7. Medication Considerations (الخيارات الدوائية ومضادات الالتهاب)
  8. Red Flags & Emergency Warning Signs (علامات الخطورة)
  9. Follow-up Considerations (خطة المتابعة وإعادة التقييم)
  10. Medical Disclaimer (تنبيه إخلاء المسؤولية الطبي)
- Matching language guarantee: Arabic input yields Arabic terminology; English yields English terminology.
- One-click copy, printable clinical assessment report, and direct attachment to patient visits.

---

## 🛠️ Tech Stack
- **Frontend**: React 19, TypeScript, Vite, VitePWA
- **Web server**: Express + Vite, with `/api/v1` proxied to FastAPI
- **Backend**: FastAPI, SQLAlchemy async, PostgreSQL
- **Deployment**: Docker Compose with PostgreSQL 16

---

## 💻 Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Prepare FastAPI's Python environment
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd ..

# 3. Create backend configuration if it does not already exist,
#    then start PostgreSQL (Docker required)
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
docker compose up -d db

# 4. In a terminal from the repository root: initialize tables and start FastAPI
npm run db:init
npm run dev:backend

# 5. In another terminal from the repository root: start the web app
npm run dev

# Build the web app
npm run build
```

Open <http://localhost:3000>. The web server forwards API calls and uploaded files to FastAPI on port 8000. Set `DATABASE_URL`, `JWT_SECRET`, and (for AI analysis) `GROQ_API_KEY` in `backend/.env` before starting the backend. Use a long random `JWT_SECRET` outside local development.

To run the full stack with Docker, copy `.env.example` to `.env` only if you do not already have one, set the secrets, then run `docker compose up --build`. The backend creates the tables and tenant-isolation policies at startup. The `test@test.com` account is not created automatically; it must already exist in the database or be registered through `POST /api/v1/auth/signup`.

---

## 📱 PWA & Mobile Installation
- On Android / Chrome: use the browser's **Install app** option when available.
- On iPhone / iPad: tap **Share** in Safari and select **Add to Home Screen**.
- The app shell is cached for faster startup. Patient and clinic data still requires the backend connection.

## ☁️ Vercel Preview Deployment

The repository is configured for Vercel Services: the Vite web app and FastAPI API deploy together from the repository, with `/api/*` and `/uploads/*` routed to FastAPI. The desktop/local PostgreSQL URL (`127.0.0.1`) cannot be used by a cloud deployment.

1. Import `sa1dek/final-clinic-system` in Vercel and keep the repository root as the project root.
2. Create a PostgreSQL database using the free Neon integration and connect it to the Vercel project.
3. Set these environment variables for Preview and Production:
   - `DATABASE_URL`: Neon PostgreSQL connection string (the app converts standard `postgresql://` URLs to asyncpg and applies TLS options).
   - `JWT_SECRET`: a unique random secret of at least 32 characters.
   - `GROQ_API_KEY`: optional; needed only for the AI assistant.
4. Create and connect a **private** Vercel Blob store to the project so Vercel exposes its Blob credentials. Uploaded radiology images and avatars are stored privately and served through authenticated, tenant-scoped routes.
5. Initialize the empty hosted database once with `python -m app.database.init_db` from the backend service environment, then create the first clinic account through the app's signup flow.
6. Deploy and open the generated `*.vercel.app` URL. Verify `/api/v1/health` reports both the API and database as healthy.

The existing local PostgreSQL service was stopped when this setup was prepared, so no local database records or patient images were copied to cloud storage. Existing local accounts therefore are not present in a new Neon database; use the signup flow for the demo account, or arrange a separate reviewed migration before copying any patient information.

Vercel Hobby is free for personal/non-commercial projects and is suitable for an academic preview. It is not the appropriate plan for operating a commercial clinic. Image uploads through the API are limited to 4 MB to fit Vercel Function request limits; larger medical images require a direct multipart upload flow.
