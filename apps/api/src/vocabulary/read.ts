import { pool } from '../db';
import { check, kinds, route, uuid } from './core';

const fields = `entry_id AS id, id AS "revisionId",word,filename,entry_type AS "entryType",initial,part_of_speech AS "partOfSpeech",common_forms AS "commonForms",CASE WHEN is_draft THEN 'draft' ELSE status::text END AS status,updated_at AS "updatedAt",approved_at AS "approvedAt"`;
function numberParam(v: unknown, fallback: number, max: number) {
  if (v === undefined) return fallback;
  check(typeof v === 'string' && /^[1-9]\d*$/.test(v) && Number(v) <= max, 'Invalid pagination');
  return Number(v);
}
export function list(pending = false, workspace = false) {
  return route(async (req, res) => {
    const { initial, entryType, partOfSpeech, q, exact, sort, direction, status } = req.query;
    const page = numberParam(req.query.page, 1, 10000000);
    const pageSize = numberParam(req.query.pageSize, 8, 100);
    const values: unknown[] = [];
    const param = (v: unknown) => '$' + values.push(v);
    check(!direction || direction === 'asc' || direction === 'desc', 'Invalid direction');
    const filters = workspace
      ? [
          "(status='pending' OR (status='approved' AND NOT EXISTS (SELECT 1 FROM vocabulary_revisions newer WHERE newer.entry_id=vocabulary_revisions.entry_id AND newer.status='pending')))",
        ]
      : [pending ? "status='pending' AND NOT is_draft" : "status='approved'"];
    if (workspace && status) {
      check(
        status === 'approved' || status === 'pending' || status === 'draft',
        'Invalid review status',
      );
      filters.push(status === 'draft' ? 'is_draft' : 'NOT is_draft AND status=' + param(status));
    }
    for (const v of [initial, entryType, partOfSpeech, q, exact, sort])
      check(v === undefined || (typeof v === 'string' && v.length <= 200), 'Invalid filter');
    if (initial) {
      check(/^([A-Z]|Other)$/i.test(String(initial)), 'Invalid initial');
      filters.push(
        'initial=' + param(String(initial).length === 1 ? String(initial).toUpperCase() : 'Other'),
      );
    }
    if (entryType) {
      check(kinds.includes(String(entryType)), 'Invalid type');
      filters.push('entry_type=' + param(entryType));
    }
    if (partOfSpeech) filters.push('lower(part_of_speech)=lower(' + param(partOfSpeech) + ')');
    if (exact) filters.push('lower(word)=lower(' + param(exact) + ')');
    if (q) {
      const p = param(q);
      filters.push(
        '(strpos(lower(word),lower(' +
          p +
          '))>0 OR EXISTS (SELECT FROM unnest(common_forms) form WHERE strpos(lower(form),lower(' +
          p +
          '))>0) OR strpos(lower(markdown),lower(' +
          p +
          '))>0)',
      );
    }
    check(!sort || sort === 'word' || sort === 'modified', 'Invalid sort');
    const order =
      sort === 'modified' || (!sort && pending)
        ? direction === 'asc'
          ? 'updated_at ASC,entry_id'
          : 'updated_at DESC,entry_id'
        : 'lower(word),entry_id';
    const where = ' WHERE ' + filters.join(' AND ');
    const from = ' FROM vocabulary_revisions' + where;
    const rows = await pool.query(
      'SELECT ' +
        fields +
        (pending ? ',xmin::text AS version' : '') +
        from +
        ' ORDER BY ' +
        order +
        ' LIMIT $' +
        (values.length + 1) +
        ' OFFSET $' +
        (values.length + 2),
      [...values, pageSize, (page - 1) * pageSize],
    );
    const total =
      req.query.count === 'true'
        ? Number((await pool.query('SELECT count(*)' + from, values)).rows[0].count)
        : undefined;
    res.json({ items: rows.rows, page, pageSize, total });
  });
}
export function detail(pending = false, draft = false) {
  return route(async (req, res) => {
    const id = uuid(req.params.id);
    const row = (
      await pool.query(
        'SELECT ' +
          fields +
          ',markdown,source,xmin::text AS version FROM vocabulary_revisions WHERE entry_id=$1 AND status=$2 AND is_draft=$3',
        [id, pending ? 'pending' : 'approved', draft],
      )
    ).rows[0];
    check(row, 'Entry not found', 404);
    const related = (
      await pool.query(
        "SELECT entry_id AS id,word,entry_type AS type FROM vocabulary_revisions WHERE status='approved' AND id IN (SELECT expression_revision_id FROM vocabulary_links WHERE word_entry_id=$1) ORDER BY word",
        [id],
      )
    ).rows;
    const words = (
      await pool.query(
        "SELECT entry_id AS id,word FROM vocabulary_revisions WHERE status='approved' AND entry_id IN (SELECT word_entry_id FROM vocabulary_links WHERE expression_revision_id=$1) ORDER BY word",
        [row.revisionId],
      )
    ).rows;
    res.json({ ...row, words, related });
  });
}

export const dashboard = route(async (_req, res) => {
  const { rows } = await pool.query(`
 WITH current_entries AS NOT MATERIALIZED (SELECT * FROM admin_vocabulary),
 totals AS (
 SELECT count(*)::int AS total,
 count(*) FILTER (WHERE status='approved')::int AS approved,
 count(*) FILTER (WHERE status='pending')::int AS pending,
 count(*) FILTER (WHERE status='draft')::int AS drafts FROM current_entries)
 SELECT totals.*, (SELECT max(last_synced_at) FROM vocabulary_files) AS "lastSyncedAt",
 ARRAY(SELECT row_to_json(a) FROM (
 SELECT entry_id AS id,word,status,created_at AS at FROM current_entries ORDER BY created_at DESC,entry_id LIMIT 6) a) AS added,
 ARRAY(SELECT row_to_json(m) FROM (
 SELECT entry_id AS id,word,status,updated_at AS at FROM current_entries WHERE updated_at>created_at ORDER BY updated_at DESC,entry_id LIMIT 6) m) AS modified
 FROM totals`);
  res.json(rows[0]);
});
