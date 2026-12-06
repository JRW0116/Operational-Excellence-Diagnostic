CREATE TABLE diagnostic_records (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, owner_id text NOT NULL, owner_email text NOT NULL, answers jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX diagnostic_records_owner ON diagnostic_records (owner_id, created_at DESC);
