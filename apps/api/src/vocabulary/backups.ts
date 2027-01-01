import { mkdir, mkdtemp, open, realpath } from 'node:fs/promises';
import path from 'node:path';
import type { PoolClient } from 'pg';
import { pool } from '../db';
import { check, hash, transaction, uuid } from './core';
import { markdown, verify } from './migrate';
import { readDisk, storageParent, storageRoot } from './storage';

const tables = [
  'vocabulary_entries',
  'vocabulary_revisions',
  'vocabulary_links',
  'vocabulary_files',
];
const digest = "sha256(convert_to(jsonb_build_array(kind,key,payload)::text,'UTF8'))";

export async function backups() {
  return (
    await pool.query(
      'SELECT id,created_at AS "createdAt",automatic,files,bytes::float8 AS bytes FROM workspace_backups ORDER BY created_at DESC',
    )
  ).rows;
}

async function capture(db: PoolClient, root: string, automatic: boolean) {
  const id: string = (
    await db.query('INSERT INTO workspace_backups(automatic) VALUES ($1) RETURNING id', [automatic])
  ).rows[0].id;
  for (const table of tables) {
    const key =
      table === 'vocabulary_links'
        ? "expression_revision_id::text || '/' || word_entry_id"
        : table === 'vocabulary_files'
          ? 'entry_id::text'
          : 'id::text';
    await db.query(
      `INSERT INTO workspace_backup_items
   SELECT $1,kind,key,payload,${digest} FROM
    (SELECT '${table}'::text AS kind,${key} AS key,to_jsonb(t) AS payload FROM ${table} t) s`,
      [id],
    );
  }
  const expected = new Map<string, string>();
  let bytes = 0;
  for await (const name of markdown(root)) {
    const text = await readDisk(path.join(root, name));
    check(
      text !== null && !text.includes('\0'),
      'Cannot back up this Markdown file. Check its contents.',
      409,
    );
    bytes += Buffer.byteLength(text);
    expected.set(name, hash(text));
    await db.query(
      `INSERT INTO workspace_backup_items SELECT $1,kind,key,payload,${digest}
  FROM (SELECT 'disk'::text AS kind,$2::text AS key,to_jsonb($3::text) AS payload) s`,
      [id, name, text],
    );
  }
  await verify(root, expected);
  await db.query(
    'UPDATE workspace_backups SET files=$2,bytes=$3,records=(SELECT count(*) FROM workspace_backup_items WHERE backup_id=$1) WHERE id=$1',
    [id, expected.size, bytes],
  );
  return id;
}

async function recover(db: PoolClient, id: string, root: string) {
  const parent = await storageParent();
  check(
    parent !== path.parse(parent).root && parent !== root && !parent.startsWith(root + path.sep),
    'Configure a separate storage parent first.',
    409,
  );
  const target = await mkdtemp(path.join(parent, 'Restored-'));
  const expected = new Map<string, string>();
  const dirs = new Set<string>();
  let cursor = '';
  let more = true;
  while (more) {
    const { rows } = await db.query(
      "SELECT key,payload FROM workspace_backup_items WHERE backup_id=$1 AND kind='disk' AND key>$2 ORDER BY key LIMIT 16",
      [id, cursor],
    );
    more = rows.length === 16;
    for (const { key, payload } of rows) {
      check(
        /^([A-Z]|Other)\/[^./][^/]*\.md$/i.test(key) && !key.includes('\\'),
        'Invalid backup path.',
        409,
      );
      const folder = path.join(target, path.dirname(key));
      if (!dirs.has(folder)) {
        await mkdir(folder, { mode: 0o700 });
        dirs.add(folder);
      }
      const handle = await open(path.join(target, key), 'wx', 0o600);
      try {
        await handle.writeFile(payload);
        await handle.sync();
      } finally {
        await handle.close();
      }
      expected.set(key, hash(payload));
      cursor = key;
    }
  }
  await verify(target, expected);
  check((await realpath(target)) === target, 'Restore folder changed.', 409);
  for (const table of [...tables].reverse()) await db.query('DELETE FROM ' + table);
  for (const table of tables) {
    // Generated columns (revision initial) must be recomputed by PostgreSQL.
    const { rows } = await db.query(
      "SELECT string_agg(quote_ident(attname),',' ORDER BY attnum) AS names FROM pg_attribute WHERE attrelid=$1::regclass AND attnum>0 AND NOT attisdropped AND attgenerated=''",
      [table],
    );
    const cols = rows[0].names;
    await db.query(
      `INSERT INTO ${table} (${cols}) SELECT ${cols} FROM workspace_backup_items b CROSS JOIN LATERAL jsonb_populate_record(NULL::${table},b.payload) t WHERE b.backup_id=$1 AND b.kind=$2`,
      [id, table],
    );
  }
  await db.query('UPDATE workspace_storage SET directory=$1 WHERE singleton', [target]);
  return target;
}

export function backup(source: unknown, restoreId?: unknown) {
  const id = restoreId === undefined ? undefined : uuid(restoreId);
  return transaction(async (db) => {
    const root = await storageRoot(db, true);
    check(root === source, 'Storage changed. Refresh usage and try again.', 409);
    await db.query(
      'LOCK TABLE vocabulary_entries,vocabulary_revisions,vocabulary_links,vocabulary_files IN SHARE ROW EXCLUSIVE MODE NOWAIT',
    );
    if (id) {
      const { rowCount } = await db.query(
        `SELECT 1 FROM workspace_backups WHERE id=$1 AND records=(SELECT count(*) FROM workspace_backup_items WHERE backup_id=$1)
   AND NOT EXISTS(SELECT FROM workspace_backup_items WHERE backup_id=$1 AND digest<>${digest})`,
        [id],
      );
      check(rowCount, 'Backup missing or damaged. Choose another backup.', 409);
    }
    const saved = await capture(db, root, !!id);
    const directory = id ? await recover(db, id, root) : root;
    return { id: saved, directory };
  });
}
