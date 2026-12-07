# Clinic Workflow Improvements

## Approved behavior

### Visits, appointments, and the dashboard

`Visit` is the single record for a scheduled appointment and its later clinical encounter. Creating a visit from the dashboard or visits page uses the same API and stores the same record. A visit has a date, a time, and one lifecycle status: `scheduled`, `waiting`, `in_progress`, `completed`, or `cancelled`. Dashboard appointment actions update this record; they do not create a second visit. The visits page shows current and future visits together.

The dashboard starts with a short recent-patient register, then shows today's visits with patient name, date/time, and attendance state. `waiting` and `in_progress` are patients present in the clinic; `scheduled` visits are not yet arrived. Counters distinguish patients currently waiting from today's appointments that have not arrived.

### Payments and daily income

Payments are separate dated transactions linked to a visit. A visit can have multiple partial payments. Its payment state is derived as unpaid, partial, or paid by comparing the sum of its payments with its consultation cost. Today's income is the sum of payments recorded on today's date, independent of the visit date.

### Patient register and visits presentation

The patient register print action prints every patient and all patient-record fields, including medical history, using a print-specific layout. Visits use responsive auto-fit cards instead of a single full-width card per row.

### Roles and expenses

Clinic roles can be edited, including their permissions. The API prevents changes that would leave the clinic with no role capable of managing roles. Expense creation requires an active employee from the same tenant. The expense stores the employee relationship and a name snapshot so historical attribution remains readable after employee deletion. The expenses page shows all records by default, supports a selected-date filter, and presents that date's total.

### Settings

The account holder's name is stored on the user; clinic profile and financial settings remain on the tenant. Avatar cropping is performed in the browser and previewed before the cropped image is uploaded. The tenant's default consultation fee initializes new visits and remains editable per visit.

## Data and API changes

- Add nullable `visit_time` for existing historical rows; new visit submissions require a valid time and default to `scheduled`.
- Add `VisitPayment` with tenant, visit, amount, payment date, and creator foreign keys.
- Add an optional employee foreign key and employee-name snapshot to existing expenses; require an employee for new expense requests.
- Add tenant-scoped `PATCH /roles/{role_id}`, `PATCH /visits/{visit_id}`, and `POST /visits/{visit_id}/payments` endpoints; save the account holder name through `PATCH /tenants/profile`.
- Extend dashboard statistics and add a tenant-scoped today's-visits response.
- Apply additive PostgreSQL migrations and tenant row-level security for new tenant-owned tables.

## Compatibility and validation

Existing visits and expenses remain readable. Existing visit date and fee records are not rewritten. Historical expenses without an employee stay unattributed and display a dash. New records validate tenant ownership, allowed status values, positive payments, and prevent payments from exceeding the remaining visit balance. The dashboard uses the configured application-local date for daily aggregates.

## Verification

Run Python unit/API tests, TypeScript lint, frontend production build, and migration checks. Review dashboard and forms at desktop and mobile widths where an authenticated session is available.
