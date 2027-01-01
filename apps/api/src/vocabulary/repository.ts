import { PoolClient } from 'pg';
import { check, fileKind, kinds, uuid, wordInfo } from './core';
export async function current(db: PoolClient, id: string) {
  const locked = await db.query('SELECT id FROM vocabulary_entries WHERE id=$1 FOR UPDATE', [id]);
  check(locked.rowCount, 'Unknown vocabulary entry', 404);
  const { rows } = await db.query(
    "SELECT *,xmin::text AS version FROM vocabulary_revisions WHERE entry_id=$1 AND status IN ('pending','approved') ORDER BY status LIMIT 1",
    [id],
  );
  return rows[0];
}

export async function save(
  db: PoolClient,
  id: string,
  body: Record<string, unknown>,
  actor: string | null,
  approve: boolean,
  previous?: Record<string, unknown>,
  importing = false,
) {
  const markdown = body.markdown ?? previous?.markdown;
  const { word, filename } = wordInfo(markdown, body.word ?? previous?.word);
  const kind = body.entryType ?? fileKind(String(markdown)) ?? previous?.entry_type ?? 'word';
  const part =
    body.partOfSpeech === undefined ? (previous?.part_of_speech ?? null) : body.partOfSpeech;
  const forms = body.commonForms ?? previous?.common_forms ?? [];
  check(typeof kind === 'string' && kinds.includes(kind), 'Invalid entry type');
  check(
    part === null || (typeof part === 'string' && part.length <= 100),
    'Invalid part of speech',
  );
  check(
    Array.isArray(forms) &&
      forms.length <= 100 &&
      forms.every((f) => typeof f === 'string' && f.length <= 200 && !f.includes('\0')),
    'Invalid common forms',
  );
  let links = body.wordIds;
  if (links === undefined)
    links =
      previous && kind !== 'word'
        ? (
            await db.query(
              'SELECT word_entry_id FROM vocabulary_links WHERE expression_revision_id=$1',
              [previous.id],
            )
          ).rows.map((r) => r.word_entry_id)
        : [];
  check(Array.isArray(links) && links.length <= 100, 'Invalid word links');
  const ids = [...new Set(links.map(uuid))];
  if (ids.length) {
    check(kind !== 'word' && !ids.includes(id), 'Only expressions can link to other words');
    const targets = await db.query(
      "SELECT entry_id FROM vocabulary_revisions WHERE entry_id=ANY($1::uuid[]) AND status='approved' AND entry_type='word' FOR SHARE",
      [ids],
    );
    check(targets.rowCount === ids.length, 'Links must target approved words');
  }
  if (approve && kind !== 'word') {
    const used = await db.query(
      "SELECT 1 FROM vocabulary_links l JOIN vocabulary_revisions r ON r.id=l.expression_revision_id WHERE word_entry_id=$1 AND r.status='approved' LIMIT 1",
      [id],
    );
    check(!used.rowCount, 'An approved expression still links to this word', 409);
  }
  const unchanged = approve && previous && Object.keys(body).every((k) => k === 'version');
  const draft = !approve && !importing && actor !== null && body.draft === true;
  const data = [
    word,
    filename,
    markdown,
    kind,
    part,
    forms,
    unchanged ? previous.created_by : actor,
    unchanged ? previous.source : importing ? 'import' : actor ? 'app' : 'file',
  ];
  const pending = previous?.status === 'pending';
  const row = (
    await db.query(
      pending
        ? 'UPDATE vocabulary_revisions SET word=$1,filename=$2,markdown=$3,entry_type=$4,part_of_speech=$5,common_forms=$6,created_by=$7,source=$8,is_draft=$10 WHERE id=$9 RETURNING *'
        : 'INSERT INTO vocabulary_revisions(word,filename,markdown,entry_type,part_of_speech,common_forms,created_by,source,entry_id,is_draft) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *',
      [...data, pending ? previous.id : id, draft],
    )
  ).rows[0];
  if (pending)
    await db.query('DELETE FROM vocabulary_links WHERE expression_revision_id=$1', [row.id]);
  if (ids.length)
    await db.query('INSERT INTO vocabulary_links SELECT $1,unnest($2::uuid[])', [row.id, ids]);
  if (approve) {
    await db.query(
      "UPDATE vocabulary_revisions SET status='archived' WHERE entry_id=$1 AND status='approved'",
      [id],
    );
    await db.query(
      "UPDATE vocabulary_revisions SET status='approved',approved_by=$1,approved_at=now() WHERE id=$2",
      [actor, row.id],
    );
  }
  return row;
}
