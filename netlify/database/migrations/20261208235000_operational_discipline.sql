-- Additive schema for Operational Discipline; existing OpEx records are unchanged.
CREATE TABLE operational_discipline_assessments (
 id uuid PRIMARY KEY,
 identity_issuer text NOT NULL DEFAULT 'https://qip-opex-to-disciplined-execution.netlify.app/.netlify/identity'
   CHECK (identity_issuer = 'https://qip-opex-to-disciplined-execution.netlify.app/.netlify/identity'),
 owner_id text NOT NULL CHECK (length(owner_id) BETWEEN 1 AND 255),
 owner_email text NOT NULL CHECK (length(owner_email) BETWEEN 3 AND 320),
 model_version integer NOT NULL DEFAULT 3 CHECK (model_version = 3),
 target_level smallint NOT NULL DEFAULT 3 CHECK (target_level BETWEEN 2 AND 4),
 organization text NOT NULL DEFAULT '' CHECK (length(organization) <= 120),
 scope text NOT NULL DEFAULT '' CHECK (length(scope) <= 160),
 revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK (updated_at >= created_at)
);
CREATE INDEX operational_discipline_assessments_owner
 ON operational_discipline_assessments (identity_issuer, owner_id, updated_at DESC);

CREATE TABLE operational_discipline_ratings (
 assessment_id uuid NOT NULL REFERENCES operational_discipline_assessments(id) ON DELETE CASCADE,
 practice_id text NOT NULL CHECK (practice_id IN (
 'standard','solving','audits','visual','cadence','escalation','kpi','rhythm',
 'language','coaches','replicate','succession','workflow','sop','tracking','variation')),
 rating smallint,
 evidence text NOT NULL DEFAULT '' CHECK (length(evidence) <= 500),
 action_owner text NOT NULL DEFAULT '' CHECK (length(action_owner) <= 500),
 review_date date,
 PRIMARY KEY (assessment_id, practice_id),
 CHECK (rating IS NULL OR rating BETWEEN 0 AND
   CASE WHEN practice_id IN ('workflow','sop','tracking','variation') THEN 5 ELSE 4 END)
);
COMMENT ON TABLE operational_discipline_assessments IS
 'Operational Discipline assessments only. API must verify the Operational Discipline Identity issuer and owner_id; email is descriptive, never an authorization key.';
COMMENT ON TABLE operational_discipline_ratings IS
 'Up to 16 practice rows per assessment. NULL/missing ratings allow drafts; scores are computed using model_version.';
