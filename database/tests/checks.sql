BEGIN;
DO $$
DECLARE
    admin_id uuid;
    learner uuid;
    a uuid := gen_random_uuid();
    b uuid := gen_random_uuid();
    ice uuid := gen_random_uuid();
    idiom uuid := gen_random_uuid();
    rev uuid;
    edit uuid;
BEGIN
    INSERT INTO users(email,password_hash,role) VALUES ('a@example.test','fixture','admin') RETURNING id INTO admin_id;
    INSERT INTO users(email,password_hash) VALUES ('b@example.test','fixture') RETURNING id INTO learner;
    BEGIN
        UPDATE users SET role='admin' WHERE id=learner;
        RAISE EXCEPTION 'Second admin allowed';
    EXCEPTION WHEN unique_violation THEN NULL; END;
    INSERT INTO vocabulary_entries(id) VALUES (a),(b),(ice),(idiom);
    INSERT INTO vocabulary_revisions(entry_id,word,filename,markdown,source)
        VALUES (a,'  "attention"','attention.md','# Attention','file'),
               (b,'Break','break.md','# Break','file'),(ice,'Ice','ice.md','# Ice','file');
    ASSERT (SELECT initial='A' FROM vocabulary_revisions WHERE entry_id=a);
    UPDATE vocabulary_revisions SET status='approved',approved_by=admin_id,approved_at=now();
    INSERT INTO vocabulary_revisions(entry_id,word,filename,markdown,entry_type,created_by)
        VALUES (idiom,'Break the ice','break-the-ice.md','# Break the ice','idiom',admin_id) RETURNING id INTO rev;
    INSERT INTO vocabulary_links VALUES (rev,b),(rev,ice);
    ASSERT (SELECT count(*)=2 FROM vocabulary_links WHERE expression_revision_id=rev);
    BEGIN
        UPDATE vocabulary_revisions SET status='approved',approved_by=learner,approved_at=now() WHERE id=rev;
        RAISE EXCEPTION 'Learner approved';
    EXCEPTION WHEN check_violation THEN NULL; END;
    UPDATE vocabulary_revisions SET status='approved',approved_by=admin_id,approved_at=now() WHERE id=rev;
    INSERT INTO vocabulary_revisions(entry_id,word,filename,markdown,source,entry_type)
        VALUES (idiom,'Break the ice','break-the-ice.md','# Break the ice v2','file','idiom') RETURNING id INTO edit;
    ASSERT (SELECT id=rev FROM vocabulary_revisions WHERE status='approved' AND entry_id=idiom);
    BEGIN
        UPDATE vocabulary_revisions SET status='approved',approved_by=admin_id,approved_at=now() WHERE id=edit;
        RAISE EXCEPTION 'Second approval allowed';
    EXCEPTION WHEN unique_violation THEN NULL; END;
    UPDATE vocabulary_revisions SET status='archived' WHERE id=rev;
    INSERT INTO vocabulary_links SELECT edit,word_entry_id FROM vocabulary_links WHERE expression_revision_id=rev;
    UPDATE vocabulary_revisions SET status='approved',approved_by=admin_id,approved_at=now() WHERE id=edit;
    ASSERT (SELECT count(*)=1 FROM vocabulary_links l JOIN vocabulary_revisions r ON r.id=l.expression_revision_id
            WHERE l.word_entry_id=ice AND r.status='approved' AND r.id=edit);
    BEGIN
        UPDATE vocabulary_revisions SET markdown='changed' WHERE id=edit;
        RAISE EXCEPTION 'Published revision overwritten';
    EXCEPTION WHEN check_violation THEN NULL; END;
    INSERT INTO vocabulary_files(entry_id,relative_path) VALUES (idiom,'B/break-the-ice.md');
    BEGIN
        INSERT INTO vocabulary_files(entry_id,relative_path) VALUES (b,'B/BREAK-the-ice.md');
        RAISE EXCEPTION 'Duplicate file allowed';
    EXCEPTION WHEN unique_violation THEN NULL; END;
    BEGIN
        UPDATE vocabulary_files SET relative_path='B/../ice.md';
        RAISE EXCEPTION 'Unsafe path allowed';
    EXCEPTION WHEN check_violation THEN NULL; END;
    BEGIN
        UPDATE vocabulary_files SET sync_state='unknown';
        RAISE EXCEPTION 'Invalid state allowed';
    EXCEPTION WHEN invalid_text_representation THEN NULL; END;
    UPDATE vocabulary_files SET last_synced_revision_id=edit,last_synced_hash='fixture',last_synced_at=now(),sync_state='synced';
    BEGIN
        UPDATE vocabulary_files SET last_synced_revision_id=(SELECT id FROM vocabulary_revisions WHERE entry_id=a);
        RAISE EXCEPTION 'Unrelated revision accepted';
    EXCEPTION WHEN foreign_key_violation THEN NULL; END;
END;
$$;
ROLLBACK;
