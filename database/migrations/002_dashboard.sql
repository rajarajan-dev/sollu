BEGIN;
-- A private draft occupies the same working slot as a pending revision.
ALTER TABLE vocabulary_revisions ADD COLUMN is_draft boolean NOT NULL DEFAULT false
    CHECK (NOT is_draft OR status = 'pending');
CREATE INDEX vocabulary_added ON vocabulary_entries (created_at DESC, id);
CREATE INDEX vocabulary_last_sync ON vocabulary_files (last_synced_at DESC) WHERE last_synced_at IS NOT NULL;

CREATE VIEW admin_vocabulary AS
SELECT r.entry_id, r.word, e.created_at, r.updated_at,
       CASE WHEN r.is_draft THEN 'draft' ELSE r.status::text END AS status
FROM vocabulary_entries e JOIN vocabulary_revisions r ON r.entry_id = e.id
WHERE r.status = 'pending' OR (r.status = 'approved' AND NOT EXISTS (
    SELECT FROM vocabulary_revisions w WHERE w.entry_id = e.id AND w.status = 'pending'
));
COMMIT;
