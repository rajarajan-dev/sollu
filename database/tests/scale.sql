-- Synthetic titles, one million published entries and 100,000 older revisions.
INSERT INTO users(email,password_hash,role) VALUES ('admin@example.test','fixture','admin') RETURNING id AS actor \gset
INSERT INTO vocabulary_entries(id) SELECT n::text::uuid FROM
  (SELECT lpad(i::text,32,'0') n FROM generate_series(1,1000000) i) s;
INSERT INTO vocabulary_revisions(entry_id,word,filename,markdown,status,created_by,approved_by,approved_at)
SELECT lpad(i::text,32,'0')::uuid,title,lower(title)||'.md','# '||title||repeat(' Sample content.',32),
       'approved',:'actor',:'actor',now()
FROM (SELECT i,chr(65+(i%26))||lpad(i::text,7,'0') title FROM generate_series(1,1000000) i) s;
INSERT INTO vocabulary_revisions(entry_id,word,filename,markdown,status,created_by,approved_by,approved_at)
SELECT entry_id,word,filename,'Earlier version','archived',created_by,approved_by,approved_at
FROM vocabulary_revisions LIMIT 100000;
ANALYZE vocabulary_revisions;
EXPLAIN ANALYZE SELECT entry_id,word,filename FROM vocabulary_revisions
WHERE status='approved' AND initial='A' ORDER BY lower(word),entry_id LIMIT 25;
EXPLAIN ANALYZE SELECT entry_id,word,filename FROM vocabulary_revisions
WHERE status='approved' AND lower(word)='a0000026';
