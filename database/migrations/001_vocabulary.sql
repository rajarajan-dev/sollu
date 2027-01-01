BEGIN;

CREATE TYPE user_role AS ENUM ('admin', 'learner');
CREATE TYPE vocabulary_type AS ENUM ('word', 'phrase', 'idiom');
CREATE TYPE revision_status AS ENUM ('pending', 'approved', 'archived');
CREATE TYPE revision_source AS ENUM ('app', 'file', 'import');
CREATE TYPE file_sync_state AS ENUM ('synced', 'write_pending', 'conflict', 'missing', 'error');

CREATE TABLE users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL CHECK (email = btrim(email) AND email <> ''),
    password_hash text NOT NULL CHECK (btrim(password_hash) <> ''),
    role user_role NOT NULL DEFAULT 'learner',
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email ON users (lower(email));
CREATE UNIQUE INDEX single_admin ON users (role) WHERE role = 'admin';

CREATE TABLE vocabulary_entries (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE vocabulary_revisions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    entry_id uuid NOT NULL REFERENCES vocabulary_entries,
    word text NOT NULL CHECK (btrim(word) <> ''),
    entry_type vocabulary_type NOT NULL DEFAULT 'word',
    initial text GENERATED ALWAYS AS (
        coalesce(upper(substring(word COLLATE "C" FROM '^[[:space:][:punct:]]*([a-zA-Z])')), 'Other')
    ) STORED,
    filename text NOT NULL CHECK (filename ~ '^[^./\\][^/\\]*\.md$'),
    markdown text NOT NULL CHECK (btrim(markdown) <> ''),
    part_of_speech text,
    common_forms text[] NOT NULL DEFAULT '{}',
    status revision_status NOT NULL DEFAULT 'pending',
    source revision_source NOT NULL DEFAULT 'app',
    created_by uuid REFERENCES users,
    approved_by uuid REFERENCES users,
    updated_at timestamptz NOT NULL DEFAULT now(),
    approved_at timestamptz,
    UNIQUE (entry_id, id),
    CHECK (source = 'file' OR created_by IS NOT NULL),
    CHECK ((status = 'pending' AND approved_at IS NULL AND approved_by IS NULL)
        OR (status <> 'pending' AND approved_at IS NOT NULL AND approved_by IS NOT NULL))
);

CREATE UNIQUE INDEX one_live_revision_per_status ON vocabulary_revisions (entry_id, status)
    WHERE status IN ('pending', 'approved');
CREATE INDEX library_initial ON vocabulary_revisions (initial, lower(word), entry_id)
    WHERE status = 'approved';
CREATE INDEX library_word ON vocabulary_revisions (lower(word), entry_id)
    WHERE status = 'approved';
CREATE INDEX revisions_by_date ON vocabulary_revisions (status, updated_at DESC, entry_id);

-- Validate recorded actors at write time. The API still authenticates the caller.
CREATE FUNCTION check_revision_actor() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF OLD.status = 'archived' OR (OLD.status = 'approved' AND
            (NEW.status <> 'archived' OR (to_jsonb(NEW) - 'status' - 'initial') <> (to_jsonb(OLD) - 'status' - 'initial'))) THEN
            RAISE EXCEPTION 'Published revisions may only be archived' USING ERRCODE = '23514';
        END IF;
        IF NEW.entry_id <> OLD.entry_id OR NEW.id <> OLD.id THEN
            RAISE EXCEPTION 'Revision identity cannot change' USING ERRCODE = '23514';
        END IF;
        IF OLD.status = 'approved' THEN RETURN NEW; END IF;
        NEW.updated_at := clock_timestamp();
    END IF;
    IF EXISTS (SELECT 1 FROM users WHERE id IN (NEW.created_by, NEW.approved_by)
               AND role <> 'admin') THEN
        RAISE EXCEPTION 'Only an admin can author or approve revisions' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
END;
$$;
CREATE TRIGGER revision_actor BEFORE INSERT OR UPDATE ON vocabulary_revisions
    FOR EACH ROW EXECUTE FUNCTION check_revision_actor();

CREATE TABLE vocabulary_links (
    expression_revision_id uuid NOT NULL REFERENCES vocabulary_revisions,
    word_entry_id uuid NOT NULL REFERENCES vocabulary_entries,
    PRIMARY KEY (expression_revision_id, word_entry_id)
);
CREATE INDEX related_expressions ON vocabulary_links (word_entry_id, expression_revision_id);

CREATE TABLE vocabulary_files (
    entry_id uuid PRIMARY KEY REFERENCES vocabulary_entries,
    relative_path text NOT NULL CHECK (relative_path ~ '^([A-Z]|Other)/[^./\\][^/\\]*\.md$'),
    last_synced_revision_id uuid,
    last_synced_hash text CHECK (btrim(last_synced_hash) <> ''),
    sync_state file_sync_state NOT NULL DEFAULT 'write_pending',
    last_synced_at timestamptz,
    last_error text,
    FOREIGN KEY (entry_id, last_synced_revision_id) REFERENCES vocabulary_revisions (entry_id, id),
    CHECK (num_nonnulls(last_synced_revision_id, last_synced_hash, last_synced_at) IN (0, 3)),
    CHECK (sync_state <> 'synced' OR last_synced_revision_id IS NOT NULL),
    CHECK (sync_state <> 'error' OR coalesce(btrim(last_error), '') <> '')
);
CREATE UNIQUE INDEX reserved_file_path ON vocabulary_files (lower(relative_path));

COMMIT;
