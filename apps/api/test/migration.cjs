const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { once } = require('node:events');
const { app } = require('../dist/index');
const { pool } = require('../dist/db');
const { scan } = require('../dist/vocabulary/storage');
const root = process.env.VOCABULARY_ROOT;
assert.equal(process.env.DB_NAME, 'migration_test');
assert.match(process.env.DB_HOST, /^\/tmp\/sollu-pg\.[a-zA-Z0-9]+$/);
assert.equal(root, process.env.DB_HOST + '/source');
const { VocabularyClient } = require(process.env.DB_HOST + '/client/vocabulary.js');
async function run() {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const base = 'http://127.0.0.1:' + server.address().port;
    const web = new VocabularyClient(base),
      mobile = new VocabularyClient(base);
    const endpoint = base + '/admin/settings/storage';
    assert.equal((await fetch(endpoint, { method: 'POST' })).status, 401);
    for (const c of [web, mobile])
      await c.login(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
    async function save(text) {
      await web.dispatch({ go: 'add' });
      await web.dispatch({ edit: { text } });
      await web.dispatch({ commit: 'save' });
      assert.equal(web.snapshot().error, '');
    }
    const original = '# Apple\n世界';
    await save(original);
    await fs.writeFile(root + '/A/another.md', 'Extra');
    for (const c of [web, mobile]) await c.dispatch({ go: 'settings' });
    const { directory, parent } = web.storageData();
    assert.equal(directory, await fs.realpath(root));
    assert.equal(await mobile.changeFolder('../outside'), false);
    await fs.symlink(root, parent + '/Alias');
    assert.equal(await web.changeFolder('Alias'), false);
    await fs.mkdir(parent + '/Taken');
    await fs.writeFile(parent + '/Taken/keep', 'keep');
    assert.equal(await web.changeFolder('Taken'), false);
    assert.equal(await fs.readFile(parent + '/Taken/keep', 'utf8'), 'keep');
    await fs.writeFile(root + '/A/apple.md', 'external');
    assert.equal(await web.changeFolder('Changed'), false);
    assert.equal(await fs.readFile(root + '/A/apple.md', 'utf8'), 'external');
    await fs.writeFile(root + '/A/apple.md', original);
    const lock = await pool.connect();
    try {
      await lock.query('BEGIN');
      await lock.query('SELECT * FROM workspace_storage FOR SHARE');
      assert.equal(await web.changeFolder('Busy'), false);
      assert.match(web.snapshot().migrationError, /busy/);
    } finally {
      await lock.query('ROLLBACK');
      lock.release();
    }
    await web.load();
    assert.equal(web.storageData().directory, directory);
    await fs.mkdir(parent + '/New Library');
    assert.equal(await web.changeFolder('New Library'), true, web.snapshot().migrationError);
    const dest = parent + '/New Library';
    assert.equal(web.storageData().directory, dest);
    assert.equal(web.storageData().files, 2);
    assert.equal(await fs.readFile(dest + '/A/apple.md', 'utf8'), original);
    assert.equal(await fs.readFile(dest + '/A/another.md', 'utf8'), 'Extra');
    assert.equal(await fs.readFile(root + '/A/apple.md', 'utf8'), original);
    assert.equal(await mobile.changeFolder('Stale'), false);
    await mobile.load();
    assert.equal(mobile.storageData().directory, dest);
    await save('# Banana');
    assert.equal(await fs.readFile(dest + '/B/banana.md', 'utf8'), '# Banana');
    await assert.rejects(fs.stat(root + '/B/banana.md'), { code: 'ENOENT' });
    await fs.writeFile(dest + '/A/apple.md', '# Apple\nUpdated');
    await scan();
    await mobile.dispatch({ go: 'review' }, 'Apple');
    assert.equal((await mobile.reviewDetail(mobile.queue().rows[0])).text, '# Apple\nUpdated');
    await mobile.dispatch({ go: 'settings' });
    assert.equal(await mobile.changeFolder('Final'), true);
    assert.equal(await fs.readFile(parent + '/Final/A/apple.md', 'utf8'), '# Apple\nUpdated');
    const backups = base + '/admin/settings/backups';
    assert.equal((await fetch(backups)).status, 401);
    assert.equal((await fetch(backups, { method: 'POST' })).status, 401);
    assert.equal(await mobile.saveBackup(), true, mobile.snapshot().backupError);
    const first = mobile.snapshot().backups[0];
    assert.equal(first.files, 3);
    await save('# Cherry');
    await web.dispatch({ go: 'settings' });
    assert.equal(web.snapshot().backups[0].id, first.id);
    assert.equal(await web.saveBackup(first), true, web.snapshot().backupError);
    const restored = web.storageData().directory;
    assert.notEqual(restored, parent + '/Final');
    assert.equal(await fs.readFile(restored + '/A/another.md', 'utf8'), 'Extra');
    assert.equal(await fs.readFile(restored + '/A/apple.md', 'utf8'), '# Apple\nUpdated');
    await assert.rejects(fs.stat(restored + '/C/cherry.md'), { code: 'ENOENT' });
    assert.equal(
      (await pool.query("SELECT * FROM vocabulary_revisions WHERE word='Cherry'")).rowCount,
      0,
    );
    const safety = web.snapshot().backups[0];
    assert.equal(safety.automatic, true);
    assert.equal(await mobile.saveBackup(first), false);
    await mobile.load();
    assert.equal(await mobile.saveBackup(safety), true, mobile.snapshot().backupError);
    const active = mobile.storageData().directory;
    assert.equal(await fs.readFile(active + '/C/cherry.md', 'utf8'), '# Cherry');
    assert.equal(
      (await pool.query("SELECT * FROM vocabulary_revisions WHERE word='Cherry'")).rowCount,
      1,
    );
    await pool.query(
      "UPDATE workspace_backup_items SET payload='null' WHERE backup_id=$1 AND kind='disk'",
      [first.id],
    );
    assert.equal(await mobile.saveBackup(first), false);
    assert.match(mobile.snapshot().backupError, /damaged/);
    await mobile.load();
    assert.equal(mobile.storageData().directory, active);
    console.log('Storage migration and backup recovery checks passed');
  } finally {
    server.close();
    await pool.end();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
