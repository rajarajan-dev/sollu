BEGIN;
-- The singleton row also coordinates migrations and file writers across API processes.
CREATE TABLE workspace_storage (
    singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
    directory text CHECK (btrim(directory) <> '')
);
INSERT INTO workspace_storage DEFAULT VALUES;
COMMIT;
