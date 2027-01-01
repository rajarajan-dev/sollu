import { constants } from 'node:fs';
import {
  opendir,
  lstat,
  mkdir,
  open,
  link,
  rename,
  unlink,
  writeFile,
  realpath,
} from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { PoolClient } from 'pg';
import { pool } from '../db';
import { check, hash, maxBytes, Problem, transaction } from './core';
import { current, save } from './repository';

export async function storageRoot(db?: PoolClient, exclusive = false) {
  const lock = db ? (exclusive ? ' FOR UPDATE NOWAIT' : ' FOR SHARE NOWAIT') : '';
  const result = await (db ?? pool).query(
    'SELECT directory FROM workspace_storage WHERE singleton' + lock,
  );
  check(result.rowCount === 1, 'Missing workspace storage configuration', 503);
  const root: string = result.rows[0].directory ?? process.env.VOCABULARY_ROOT;
  check(root && path.isAbsolute(root), 'Configure an absolute VOCABULARY_ROOT', 503);
  const base = await realpath(root);
  check(base !== path.parse(base).root, 'Use a dedicated vocabulary directory', 503);
  return base;
}

export async function storageParent() {
  const root = process.env.VOCABULARY_ROOT;
  check(root && path.isAbsolute(root), 'Configure VOCABULARY_ROOT', 503);
  const parent = process.env.VOCABULARY_STORAGE_PARENT || path.dirname(root);
  check(path.isAbsolute(parent), 'Configure an absolute storage parent', 503);
  return realpath(parent);
}
async function resolveFile(base: string, relative: string) {
  check(/^([A-Z]|Other)\/[^./\\][^/\\]*\.md$/.test(relative), 'Unsafe file path', 409);
  const folder = path.join(base, path.dirname(relative));
  try {
    await mkdir(folder, { mode: 0o700 });
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
  }
  const stat = await lstat(folder);
  check(stat.isDirectory() && !stat.isSymbolicLink(), 'Unsafe folder', 409);
  return path.join(folder, path.basename(relative));
}
export async function readDisk(file: string) {
  try {
    const handle = await open(
      file,
      constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
    );
    try {
      const s = await handle.stat();
      check(
        s.isFile() && s.nlink === 1 && s.size <= maxBytes,
        'Invalid or oversized local file',
        409,
      );
      return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
        await handle.readFile(),
      );
    } finally {
      await handle.close();
    }
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') return null;
    if (code === 'ELOOP') throw new Problem(409, 'Symbolic links are not supported');
    throw e;
  }
}
async function tracking(db: PoolClient, id: string) {
  return (await db.query('SELECT * FROM vocabulary_files WHERE entry_id=$1 FOR UPDATE', [id]))
    .rows[0];
}
export async function inspect(db: PoolClient, id: string, target: string) {
  const base = await storageRoot(db);
  const f = await tracking(db, id);
  if (f) {
    const text = await readDisk(await resolveFile(base, f.relative_path));
    check(
      text !== null && hash(text) === f.last_synced_hash && f.sync_state === 'synced',
      'File changed or unavailable. Sync before saving.',
      409,
    );
  }
  if (target !== f?.relative_path) {
    const existing = await db.query(
      'SELECT 1 FROM vocabulary_files WHERE lower(relative_path)=lower($1) AND entry_id<>$2',
      [target, id],
    );
    check(
      !existing.rowCount && (await readDisk(await resolveFile(base, target))) === null,
      'Filename already exists',
      409,
    );
  }
}

async function publish(file: string, text: string, expected: string | null) {
  const tmp = path.join(path.dirname(file), '.' + randomUUID() + '.tmp');
  await writeFile(tmp, text, { flag: 'wx', mode: 0o600 });
  try {
    if (expected === null) {
      // Create without replacing an existing file.
      await link(tmp, file);
    } else {
      const disk = await readDisk(file);
      check(disk !== null && hash(disk) === expected, 'Local file changed', 409);
      await rename(tmp, file);
    }
  } finally {
    await unlink(tmp).catch(() => undefined);
  }
}

async function mark(db: PoolClient, id: string, state: string, error?: string) {
  await db.query('UPDATE vocabulary_files SET sync_state=$2,last_error=$3 WHERE entry_id=$1', [
    id,
    state,
    error ?? null,
  ]);
  return state;
}
export async function syncEntry(id: string) {
  return transaction(async (db) => {
    const row = await current(db, id);
    const base = await storageRoot(db);
    const f = await tracking(db, id);
    check(row && f, 'No tracked file', 404);
    await db.query('SAVEPOINT sync_file');
    try {
      const file = await resolveFile(base, f.relative_path);
      const disk = await readDisk(file);
      const digest = disk === null ? null : hash(disk);
      if (
        f.sync_state === 'synced' &&
        f.last_synced_revision_id === row.id &&
        digest === f.last_synced_hash &&
        disk === row.markdown
      )
        return 'synced';
      let revision = row.id,
        relative = f.relative_path,
        content = row.markdown;
      const writing =
        f.sync_state === 'write_pending' ||
        (f.sync_state === 'error' && f.last_synced_hash !== hash(content));
      if (writing) {
        const target = row.initial + '/' + row.filename;
        const dest = await resolveFile(base, target);
        if (digest !== f.last_synced_hash && disk !== content) return mark(db, id, 'conflict');
        if (dest !== file) {
          const reserved = await db.query(
            'SELECT 1 FROM vocabulary_files WHERE lower(relative_path)=lower($1) AND entry_id<>$2',
            [target, id],
          );
          if (reserved.rowCount) return mark(db, id, 'conflict');
          const other = await readDisk(dest);
          if (other !== null && other !== content) return mark(db, id, 'conflict');
          if (other === null) await publish(dest, content, null);
          if (disk !== null) {
            check((await readDisk(file)) === disk, 'File changed during rename', 409);
            await unlink(file);
          }
          relative = target;
        } else if (disk !== content) await publish(file, content, digest);
      } else {
        if (disk === null) return mark(db, id, 'missing');
        if (disk !== content) {
          if (hash(content) !== f.last_synced_hash) return mark(db, id, 'conflict');
          const imported = await save(db, id, { markdown: disk }, null, false, row);
          revision = imported.id;
          content = disk;
        }
      }
      await db.query(
        "UPDATE vocabulary_files SET relative_path=$2,last_synced_revision_id=$3,last_synced_hash=$4,last_synced_at=now(),sync_state='synced',last_error=NULL WHERE entry_id=$1",
        [id, relative, revision, hash(content)],
      );
      return 'synced';
    } catch (e) {
      await db.query('ROLLBACK TO SAVEPOINT sync_file');
      return mark(
        db,
        id,
        'error',
        e instanceof Problem ? e.message : 'Unable to synchronize Markdown file',
      );
    }
  });
}

let scanning = false;
export async function scan() {
  if (scanning) return;
  scanning = true;
  try {
    let after = '00000000-0000-0000-0000-000000000000';
    for (;;) {
      const { rows } = await pool.query(
        'SELECT entry_id,relative_path,last_synced_hash,sync_state FROM vocabulary_files WHERE entry_id>$1 ORDER BY entry_id LIMIT 100',
        [after],
      );
      if (!rows.length) return;
      const base = await storageRoot();
      for (const row of rows) {
        after = row.entry_id;
        // Most files are unchanged. Avoid a transaction and a Markdown query for each one.
        if (row.sync_state === 'synced') {
          try {
            const text = await readDisk(await resolveFile(base, row.relative_path));
            if (text !== null && hash(text) === row.last_synced_hash) continue;
          } catch {
            // Recheck under lock and persist the specific file state below.
          }
        }
        await syncEntry(row.entry_id);
      }
    }
  } finally {
    scanning = false;
  }
}

// Measure files on the API host, including external edits awaiting synchronization.
export async function storageUsage() {
  try {
    const directory = await storageRoot();
    const folders: { name: string; files: number; bytes: number }[] = [];
    const largest: { name: string; bytes: number }[] = [];
    let files = 0,
      bytes = 0;
    const root = await opendir(directory);
    for await (const entry of root) {
      if (!entry.isDirectory() || !/^([A-Z]|Other)$/.test(entry.name)) continue;
      const folder = { name: entry.name, files: 0, bytes: 0 };
      const dir = await opendir(path.join(directory, entry.name));
      for await (const file of dir) {
        if (!file.isFile() || file.name.startsWith('.') || !file.name.toLowerCase().endsWith('.md'))
          continue;
        const name = entry.name + '/' + file.name;
        const stat = await lstat(path.join(directory, name));
        if (!stat.isFile() || stat.nlink !== 1) continue;
        folder.files++;
        folder.bytes += stat.size;
        if (largest.length < 10 || stat.size > largest[9].bytes) {
          largest.push({ name, bytes: stat.size });
          largest.sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name));
          if (largest.length > 10) largest.pop();
        }
      }
      if (folder.files) folders.push(folder);
      files += folder.files;
      bytes += folder.bytes;
    }
    folders.sort((a, b) => a.name.localeCompare(b.name));
    return { directory, parent: await storageParent(), files, bytes, folders, largest };
  } catch (error) {
    if (error instanceof Problem) throw error;
    throw new Problem(
      503,
      'Unable to read the vocabulary directory. Check the server path and permissions, then retry.',
    );
  }
}
