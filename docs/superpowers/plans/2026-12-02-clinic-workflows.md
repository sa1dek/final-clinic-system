# Clinic Workflow Improvements Implementation Plan

> **For agentic workers:** This plan is being executed inline in the current session, as requested by the user. Complete each checkbox in order.

**Goal:** Connect patient booking, visits, payments, expenses, roles, printing, and clinic settings to consistent tenant-scoped workflows.

**Architecture:** Keep `Visit` as the canonical appointment and encounter record, with a lifecycle status and scheduled time. Store payments as dated child records so daily income reflects actual receipts. Add tenant-safe API operations and additive PostgreSQL migrations, then connect the existing React views.

**Tech Stack:** React 19, TypeScript, Vite, FastAPI, Pydantic, SQLAlchemy async, PostgreSQL.

**Spec:** `docs/superpowers/specs/2026-12-02-clinic-workflows-design.md`

## Global Constraints

- Preserve existing historical visit and expense rows.
- Enforce tenant ownership in every new or changed API query.
- Keep appointment, waiting-room, clinical-completion, and payment states distinct.
- Use the existing Arabic/English language context for new user-facing text.
- Do not add a new frontend dependency for avatar cropping.

---

### Task 1: Visit lifecycle, payments, and dashboard API

**Files:**
- Modify `backend/app/models/visit.py`, `backend/app/schemas/visit.py`, `backend/app/api/v1/visits.py`, `backend/app/api/v1/dashboard.py`, `backend/app/models/__init__.py`
- Create `backend/app/models/visit_payment.py`, `backend/app/schemas/visit_payment.py`, `backend/tests/test_visit_workflows.py`
- Modify `src/components/visits/NewVisitModal.tsx`, `src/components/visits/VisitsView.tsx`, `src/components/visits/VisitsView.css`

- [ ] Add failing schema/API tests for scheduled time/status validation, payment totals/status, dashboard today appointment serialization, and payment ownership/overpayment.
- [ ] Run `python -m unittest discover -s backend/tests -v` and confirm the new tests fail for missing visit/payment behavior.
- [ ] Add visit time/status fields and dated payment model; validate new payments against remaining balance and tenant-scoped visit ownership.
- [ ] Add visit update and payment endpoints; eagerly load patient and payments; compute paid amount, balance, and payment status in response.
- [ ] Update dashboard stats to count completed visits and sum payment transactions dated today; add a tenant-scoped today-visit list.
- [ ] Connect visits UI to date/time/status, payments, balances, and responsive card grid.
- [ ] Re-run backend tests and `npm run lint`.

### Task 2: Expense employee attribution and date totals

**Files:**
- Modify `backend/app/models/expense.py`, `backend/app/schemas/expense.py`, `backend/app/api/v1/expenses.py`, `backend/app/api/v1/employees.py`
- Create `backend/tests/test_expense_employee.py`
- Modify `src/components/expenses/ExpensesView.tsx`, `src/components/expenses/NewExpenseModal.tsx`, `src/components/expenses/ExpensesView.css`

- [ ] Add failing tests for required active same-tenant employee, employee-name snapshot, and filtered-date expense results.
- [ ] Run the focused expense tests and confirm the expected failures.
- [ ] Add optional legacy-compatible employee columns and validate employee ownership/status for new expense creation.
- [ ] Add employee options for expense managers and support optional date filtering with aggregate totals.
- [ ] Update the expense form to require a live employee selection and the table to show employee, date filter, and selected-date total.
- [ ] Re-run focused backend tests and `npm run lint`.

### Task 3: Role editing and access safeguards

**Files:**
- Modify `backend/app/schemas/role.py`, `backend/app/api/v1/roles.py`, `backend/tests/test_role_updates.py`
- Modify `src/components/roles/RolesView.tsx`, `src/components/roles/NewRoleModal.tsx`, `src/components/roles/RolesView.css`

- [ ] Add failing tests for tenant-scoped role updates, permission replacement, and protection against removing the last role manager.
- [ ] Run focused role tests and confirm they fail before implementation.
- [ ] Add role update schema and API validation, including tenant scope and the last-manager safeguard.
- [ ] Reuse the role form for create/edit and show every current permission as an editable checkbox.
- [ ] Re-run role tests and `npm run lint`.

### Task 4: Complete patient-register printing

**Files:**
- Modify `src/components/patients/PatientsView.tsx`, `src/components/patients/PatientsView.css`, `src/index.css`

- [ ] Add a dedicated print view that includes every patient and all fields returned by the patient API, including full medical history.
- [ ] Add print-specific styles that omit navigation and actions, preserve readable Arabic/English text, and repeat table headings across pages.
- [ ] Verify TypeScript and inspect print CSS in a production build.

### Task 5: Dashboard patient register, queue, and today's bookings

**Files:**
- Modify `src/components/dashboard/DashboardView.tsx`, `src/components/dashboard/DashboardView.css`, `src/components/visits/NewVisitModal.tsx`

- [ ] Add a recent-patient register as the first dashboard section.
- [ ] Fetch today's visits and live statistics from the dashboard API.
- [ ] Show today's appointments with patient name, time, attendance state, waiting count, and not-arrived count.
- [ ] Allow dashboard-created bookings through the shared visit form/API and refresh dashboard data after saving or changing status.
- [ ] Verify TypeScript and responsive production build.

### Task 6: Persist account settings, crop avatars, and use the default fee

**Files:**
- Modify `backend/app/api/v1/users.py`, `backend/app/schemas/auth.py`, `backend/tests/test_user_profile.py`
- Modify `src/components/settings/SettingsView.tsx`, `src/components/settings/SettingsView.css`, `src/components/visits/NewVisitModal.tsx`

- [ ] Add failing tests for tenant-safe user-name updates and avatar endpoint validation.
- [ ] Run focused user tests and confirm the expected failures.
- [ ] Add `PATCH /users/me` and update auth response after profile changes.
- [ ] Add a browser canvas crop/preview flow that uploads only the confirmed square crop.
- [ ] Initialize visit fee from tenant settings without a hardcoded 500 fallback; preserve user edits after settings load.
- [ ] Re-run backend tests and `npm run lint`.

### Task 7: Additive migration and full verification

**Files:**
- Create `backend/update_db_clinic_workflows.py`
- Modify `backend/app/database/init_db.py` only if required for safe new-table policy setup

- [ ] Add idempotent PostgreSQL migration for visit time, payment table, expense employee attribution, indexes, and tenant RLS policy.
- [ ] Run Python unit/API tests, TypeScript lint, and frontend production build.
- [ ] Run migration against a disposable or local development database only after confirming the configured target is the local development database.
- [ ] Review all touched screens at desktop and mobile widths if an authenticated browser session is available.
