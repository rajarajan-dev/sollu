import { lstat, mkdir, opendir, readdir, realpath, open } from 'node:fs/promises';
import path from 'node:path';
import { check, hash, Problem, transaction } from './core';
import { readDisk, storageParent, storageRoot } from './storage';

export async function* markdown(root: string) {
  const dir = await opendir(root);
  for await (const entry of dir) {
    if (!/^([A-Z]|Other)$/.test(entry.name)) continue;
    check(entry.isDirectory(), 'Unsafe vocabulary folder. Check ' + entry.name, 409);
    const folder = await opendir(path.join(root, entry.name));
    for await (const file of folder) {
      if (file.name.startsWith('.') || !file.name.toLowerCase().endsWith('.md')) continue;
      check(file.isFile(), 'Only regular Markdown files can be migrated.', 409);
      yield entry.name + '/' + file.name;
    }
  }
}

export async function verify(root: string, expected: Map<string, string>) {
  let count = 0;
  for await (const relative of markdown(root)) {
    const text = await readDisk(path.join(root, relative));
    check(
      text !== null && expected.get(relative) === hash(text),
      'Files changed during migration. Refresh usage and retry.',
      409,
    );
    count++;
  }
  check(count === expected.size, 'Files changed during migration. Refresh usage and retry.', 409);
}

export async function migrateStorage(source: unknown, expectedParent: unknown, folder: unknown) {
  check(
    typeof folder === 'string' &&
      /^[\p{L}\p{N}_-][\p{L}\p{M}\p{N}_ .-]{0,119}$/u.test(folder) &&
      folder === folder.trim() &&
      Buffer.byteLength(folder) <= 240,
    'Enter one folder name without path separators.',
  );
  try {
    return await transaction(async (db) => {
      const base = await storageRoot(db, true);
      const parent = await storageParent();
      check(
        base === source && parent === expectedParent,
        'Storage location changed. Refresh usage before continuing.',
        409,
      );
      const target = path.join(parent, folder);
      check(
        parent !== path.parse(parent).root &&
          target !== base &&
          !target.startsWith(base + path.sep) &&
          !base.startsWith(target + path.sep),
        'Choose a separate folder outside the current directory.',
        409,
      );
      const { rows } = await db.query(
        'SELECT relative_path,last_synced_hash,sync_state FROM vocabulary_files',
      );
      const tracked = new Map<string, string>();
      for (const row of rows) {
        check(
          row.sync_state === 'synced',
          'Resolve outstanding file sync issues before changing folders.',
          409,
        );
        tracked.set(row.relative_path, row.last_synced_hash);
      }
      // Never merge into another collection or follow a destination link.
      try {
        await mkdir(target, { mode: 0o700 });
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
      }
      const stat = await lstat(target);
      check(
        stat.isDirectory() && (await realpath(target)) === target,
        'Choose a real directory, not a link.',
        409,
      );
      check((await readdir(target)).length === 0, 'The destination must be new or empty.', 409);
      const expected = new Map<string, string>();
      const dirs = new Set<string>();
      for await (const relative of markdown(base)) {
        const text = await readDisk(path.join(base, relative));
        check(text !== null, 'A source file disappeared. Retry after syncing.', 409);
        const digest = hash(text);
        check(
          !tracked.has(relative) || tracked.get(relative) === digest,
          'A file changed on disk. Sync it before migrating.',
          409,
        );
        tracked.delete(relative);
        const subdir = path.dirname(relative);
        if (!dirs.has(subdir)) {
          await mkdir(path.join(target, subdir), { mode: 0o700 });
          dirs.add(subdir);
        }
        const handle = await open(path.join(target, relative), 'wx', 0o600);
        try {
          await handle.writeFile(text);
          await handle.sync();
        } finally {
          await handle.close();
        }
        expected.set(relative, digest);
      }
      check(!tracked.size, 'Tracked files are missing. Restore or sync them first.', 409);
      await verify(target, expected);
      await verify(base, expected);
      check(
        (await lstat(target)).ino === stat.ino && (await realpath(target)) === target,
        'Destination changed during migration.',
        409,
      );
      await db.query('UPDATE workspace_storage SET directory=$1 WHERE singleton', [target]);
      return { directory: target, parent };
    });
  } catch (e) {
    if (e instanceof Problem || (e as NodeJS.ErrnoException).code === '55P03') throw e;
    throw new Problem(
      503,
      'Migration failed. Check folder permissions and free space. Refresh usage before retrying with an empty folder.',
    );
  }
}
