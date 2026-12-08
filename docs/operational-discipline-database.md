# Operational Discipline shared database

The OpEx Diagnostic project owns migrations for this shared database.
The additive migration creates `operational_discipline_assessments` and
`operational_discipline_ratings`; it does not alter `diagnostic_records`.

Each assessment belongs to an Operational Discipline Identity issuer/user pair.
Do not reuse the OpEx records endpoint or authorize by email. The existing OpEx
endpoint queries only its original table. These new tables do not contain passwords.

The Operational Discipline URL and Identity service remain separate. No new
database or login migration is required. This schema does not itself connect the
Operational Discipline UI: a dedicated authenticated backend and save/load UI
are still required. Keep database credentials server-side.

The future backend must verify tokens against the Operational Discipline Identity
service, enforce owner checks on every query, and apply admin access only from
that verified issuer. PostgreSQL constraints do not replace API authorization.
Use a transaction for the assessment and its ratings, optimistic concurrency via
revision, and update updated_at on writes. Accept drafts; require all 16 ratings
before computing results. Derive scores with model version 3 rather than storing
duplicated scores. Map evidence, owners and dates from the existing JSON backups.

Only this repository should own hosted schema migrations. Never point a preview
at the production connection string. If the apps use separate projects, choose
explicit per-environment connections or a shared API with isolated preview
branches before implementing cloud saves.
