BEGIN;
CREATE TABLE workspace_backups (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 automatic boolean NOT NULL,
 files integer NOT NULL DEFAULT 0,
 bytes bigint NOT NULL DEFAULT 0,
 records bigint NOT NULL DEFAULT 0
);
CREATE TABLE workspace_backup_items (
 backup_id uuid NOT NULL REFERENCES workspace_backups ON DELETE CASCADE,
 kind text NOT NULL,
 key text NOT NULL,
 payload jsonb NOT NULL,
 digest bytea NOT NULL,
 PRIMARY KEY(backup_id,kind,key)
);
COMMIT;
