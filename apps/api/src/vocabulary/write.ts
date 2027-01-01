import { check, route, transaction, uuid } from './core';
import { inspect, syncEntry } from './storage';
import { current, save } from './repository';
export function write(approval = false, importing = false) {
  return route(async (req, res) => {
    const body = req.body ?? {};
    check(typeof body === 'object' && !Array.isArray(body), 'Invalid request');
    const create = !req.params.id;
    const approve = approval || (!importing && create && body.approve === true);
    if (!approval) check(typeof body.markdown === 'string', 'Markdown is required');
    const result = await transaction(async (db) => {
      const id = create
        ? (await db.query('INSERT INTO vocabulary_entries DEFAULT VALUES RETURNING id')).rows[0].id
        : uuid(req.params.id);
      const old = create ? undefined : await current(db, id);
      if (old) {
        check(
          !approval || old.status === 'pending' || typeof body.markdown === 'string',
          'No pending revision',
          409,
        );
        check(body.version === old.version, 'Reload the latest revision before saving', 409);
      }
      const row = await save(db, id, body, res.locals.admin, approve, old, importing);
      if (importing && old)
        check(
          row.filename === old.filename,
          'The entry has been renamed. Review it before replacing.',
          409,
        );
      const target = row.initial + '/' + row.filename;
      await inspect(db, id, target);
      await db.query(
        "INSERT INTO vocabulary_files(entry_id,relative_path) VALUES($1,$2) ON CONFLICT(entry_id) DO UPDATE SET sync_state='write_pending',last_error=NULL",
        [id, target],
      );
      return {
        id,
        word: row.word,
        filename: row.filename,
        revisionId: row.id,
        status: approve ? 'approved' : row.is_draft ? 'draft' : 'pending',
        version: (
          await db.query('SELECT xmin::text AS version FROM vocabulary_revisions WHERE id=$1', [
            row.id,
          ])
        ).rows[0].version,
      };
    });
    const syncState = await syncEntry(result.id);
    res.status(create ? 201 : 200).json({ ...result, syncState });
  });
}
