// Runs only in database/tests/isolated.sh, after building the API and shared client.
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { readFile } = require('node:fs/promises');
const { app } = require('../dist/index');
const { pool } = require('../dist/db');
const root = process.env.VOCABULARY_ROOT;
assert.equal(process.env.DB_USER, 'sollu_test');
assert.match(process.env.DB_HOST, /^\/tmp\/sollu-pg\.[a-zA-Z0-9]+$/);
assert.equal(root, process.env.DB_HOST + '/markdown');
const { VocabularyClient } = require(process.env.DB_HOST + '/client/vocabulary.js');

async function run() {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const base = 'http://127.0.0.1:' + server.address().port;
    const web = new VocabularyClient(base);
    const mobile = new VocabularyClient(base);
    const email = process.env.ADMIN_EMAIL;
    await assert.rejects(web.login(email, 'incorrect'), /Invalid credentials/);
    for (const client of [web, mobile]) await client.login(email, process.env.ADMIN_PASSWORD);
    await web.dispatch({ go: 'add' });
    await web.dispatch({ edit: { text: '# Meticulous\n\nFirst draft' } });
    await Promise.all([web.dispatch({ commit: 'save' }), web.dispatch({ commit: 'save' })]);
    assert.equal(web.snapshot().error, '');
    assert.equal(web.snapshot().notice, 'Saved for review');
    await mobile.dispatch({ go: 'library' }, 'Meticulous');
    assert.equal(mobile.snapshot().total, 1);
    assert.equal(mobile.snapshot().published[0].status, 'pending');
    assert.equal(
      (await (await fetch(base + '/vocabulary?exact=Meticulous')).json()).items.length,
      0,
    );
    assert.equal((await fetch(base + '/admin/vocabulary')).status, 401);
    await mobile.filter({ status: 'approved' });
    assert.equal(mobile.snapshot().total, 0);
    await mobile.dispatch({ go: 'review' }, 'Meticulous');
    assert.equal(mobile.snapshot().total, 1);
    await mobile.dispatch({ go: 'add', draft: mobile.snapshot().pending[0] });
    assert.equal(mobile.snapshot().draft.text, web.snapshot().draft.text);
    await mobile.dispatch({ edit: { text: '# Meticulous\nUpdated definition' } });
    await mobile.dispatch({ commit: 'save' });
    assert.equal(mobile.snapshot().error, '');
    await web.dispatch({ commit: 'approve' });
    assert.match(web.snapshot().error, /changed elsewhere/);
    await mobile.dispatch({ edit: { text: '# Meticulous\nFinal definition' } });
    await mobile.dispatch({ commit: 'approve' });
    assert.equal(mobile.snapshot().error, '');
    assert.equal(mobile.snapshot().page, 'library');
    assert.equal(
      await readFile(root + '/M/meticulous.md', 'utf8'),
      '# Meticulous\nFinal definition',
    );
    await web.dispatch({ go: 'review' }, 'Meticulous');
    assert.equal(web.snapshot().total, 0);
    await web.dispatch({ go: 'library' }, 'Final definition');
    assert.equal(web.snapshot().published[0].name, 'Meticulous');
    const row = web.snapshot().published[0];
    await web.open(row, 'preview');
    assert.equal(web.snapshot().preview.draft.text, '# Meticulous\nFinal definition');
    web.closePreview();
    await web.open(row, 'edit');
    await web.dispatch({
      edit: { text: '# Meticulous\nA new definition', partOfSpeech: 'adjective' },
    });
    await web.dispatch({ commit: 'save' });
    assert.equal(web.snapshot().error, '');
    assert.equal(
      (await (await fetch(base + '/vocabulary/' + row.id)).json()).markdown,
      '# Meticulous\nFinal definition',
    );
    await mobile.dispatch({ go: 'library' }, 'Meticulous');
    assert.equal(mobile.snapshot().total, 1);
    assert.equal(mobile.snapshot().published[0].status, 'pending');
    await mobile.filter({ letter: 'M', part: 'adjective', status: 'pending', direction: 'asc' });
    assert.equal(mobile.snapshot().total, 1);
    await mobile.filter({ letter: 'A' });
    assert.equal(mobile.snapshot().total, 0);
    await web.dispatch({ commit: 'approve' });
    assert.equal(web.snapshot().error, '');
    await web.dispatch({ go: 'library' }, 'Meticulous');
    await web.open(web.snapshot().published[0], 'edit');
    await web.dispatch({ edit: { text: '# Meticulous\nDirect edit' } });
    await web.dispatch({ commit: 'approve' });
    assert.equal(web.snapshot().error, '');
    assert.equal(
      (await (await fetch(base + '/vocabulary/' + row.id)).json()).markdown,
      '# Meticulous\nDirect edit',
    );
    await web.filter({ pageSize: 1, direction: 'asc' });
    const firstId = web.snapshot().published[0].id;
    await web.load(2);
    assert.notEqual(web.snapshot().published[0].id, firstId);
    await web.dispatch({ go: 'add' });
    await web.dispatch({ edit: { name: 'Careful', text: 'Manual name' } });
    await web.dispatch({ commit: 'approve' });
    assert.equal(web.snapshot().notice, 'Careful approved');
    await web.dispatch({ go: 'add' });
    await web.dispatch({ edit: { text: '# Cancelled' } });
    await web.dispatch({ go: 'review' }, 'Cancelled');
    assert.equal(web.snapshot().total, 0);
    await web.dispatch({ go: 'add' });
    await web.dispatch({ edit: { text: '# Careful' } });
    await web.dispatch({ commit: 'save' });
    assert.ok(web.snapshot().error);
    assert.equal(web.snapshot().draft.text, '# Careful');
    await web.dispatch({ go: 'library' }, 'Meticulous');
    await web.open(web.snapshot().published[0], 'edit');
    await web.dispatch({ edit: { name: '' } });
    await web.dispatch({ edit: { name: 'Very careful' } });
    assert.equal(web.snapshot().draft.text, '# Very careful\nDirect edit');
    await web.dispatch({ commit: 'save' });
    assert.equal(web.snapshot().error, '');
    assert.equal(
      await readFile(root + '/V/very-careful.md', 'utf8'),
      '# Very careful\nDirect edit',
    );
    await web.dispatch({ commit: 'approve' });
    assert.equal((await (await fetch(base + '/vocabulary/' + row.id)).json()).word, 'Very careful');
    const sample = new VocabularyClient(
      undefined,
      '~~~\r\n# Sample\r\n~~~\r\n# Original ##\r\nBody',
    );
    await sample.dispatch({ edit: { name: '' } });
    await sample.dispatch({ edit: { name: 'New word' } });
    assert.equal(sample.snapshot().draft.text, '~~~\r\n# Sample\r\n~~~\r\n# New word ##\r\nBody');
    await sample.dispatch({ edit: { text: '# From Markdown\nBody' } });
    assert.equal(sample.snapshot().draft.name, 'From Markdown');
    for (const name of ['Queue alpha', 'Queue beta', 'Queue gamma']) {
      await web.dispatch({ go: 'add' });
      await web.dispatch({ edit: { text: '# ' + name + '\n\nMeaning' } });
      await web.dispatch({ commit: 'save' });
      assert.equal(web.snapshot().error, '');
    }
    await mobile.dispatch({ go: 'review' }, 'Queue ');
    assert.equal(mobile.queue().total, 3);
    const [gamma, beta, alpha] = mobile.queue().rows;
    assert.equal((await mobile.reviewDetail(gamma)).text, '# Queue gamma\n\nMeaning');
    mobile.toggleReview(gamma, true);
    mobile.toggleReview(beta, true);
    await web.dispatch({ edit: { text: '# Queue gamma\n\nRevised' } });
    await web.dispatch({ commit: 'save' });
    await assert.rejects(mobile.reviewDetail(gamma), /changed/);
    await mobile.approveReview();
    assert.equal(mobile.queue().total, 2);
    assert.match(mobile.snapshot().reviewError, /Queue gamma/);
    assert.equal(mobile.snapshot().notice, '1 entry approved');
    await mobile.approveReview(alpha);
    assert.equal(mobile.queue().total, 1);
    assert.equal(
      (await mobile.reviewDetail(mobile.queue().rows[0])).text,
      '# Queue gamma\n\nRevised',
    );
    await mobile.approveReview(mobile.queue().rows[0]);
    assert.equal(mobile.queue().total, 0);
    for (const name of ['Batch one', 'Batch two']) {
      await web.dispatch({ go: 'add' });
      await web.dispatch({ edit: { text: '# ' + name } });
      await web.dispatch({ commit: 'save' });
    }
    await mobile.dispatch({ go: 'review' }, 'Batch ');
    for (const item of mobile.queue().rows) mobile.toggleReview(item, true);
    await mobile.approveReview();
    assert.equal(mobile.snapshot().notice, '2 entries approved');
    assert.equal(mobile.queue().total, 0);
    await web.dispatch({ go: 'library' }, 'Queue ');
    assert.equal(web.snapshot().total, 3);
    assert.ok(web.snapshot().published.every((d) => d.status === 'approved'));
    const file = (name, content) => ({ name, text: async () => content });
    await web.dispatch({ go: 'import' });
    await web.selectFiles([
      file('incoming.md', '# Queue alpha\n\nReplacement'),
      file('first.MD', 'No heading'),
      file('again.md', '# First'),
      file('extra.md', '# Extra'),
      file('skip.txt', 'No'),
      file('empty.md', ''),
    ]);
    assert.equal(web.snapshot().batch.errors.length, 2);
    assert.equal(web.importPlan().duplicates.length, 2);
    assert.equal(web.importSummary().action, 'Import 2 files');
    await web.importFiles();
    assert.equal(web.snapshot().notice, '2 of 2 imported for review.');
    assert.equal(await readFile(root + '/F/first.md', 'utf8'), 'No heading');
    await mobile.dispatch({ go: 'review' }, 'Queue alpha');
    assert.equal(mobile.queue().total, 0);
    const replacements = [
      file('alpha.md', '# Queue alpha\n\nReplacement'),
      file('first.md', '# First\n\nEdited'),
    ];
    for (const client of [web, mobile]) {
      await client.dispatch({ go: 'import' });
      await client.selectFiles(replacements);
      assert.equal(client.importPlan().ready.length, 0);
      client.setReplace(true);
      assert.equal(client.importPlan().ready.length, 2);
    }
    await mobile.importFiles();
    assert.equal(mobile.snapshot().notice, '2 of 2 imported for review.');
    await web.importFiles();
    assert.equal(web.snapshot().batch.errors.length, 2);
    assert.equal(await readFile(root + '/F/first.md', 'utf8'), '# First\n\nEdited');
    const imported = await pool.query(
      "SELECT status,source,markdown FROM vocabulary_revisions WHERE word='Queue alpha' ORDER BY status",
    );
    assert.equal(imported.rows[0].source, 'import');
    assert.equal(imported.rows[0].status, 'pending');
    assert.equal(imported.rows[1].status, 'approved');
    assert.doesNotMatch(imported.rows[1].markdown, /Replacement/);
    assert.equal((await fetch(base + '/admin/dashboard')).status, 401);
    await web.dispatch({ go: 'dashboard' });
    const before = web.dashboardData();
    assert.ok(before.lastSyncedAt);
    assert.equal(before.total, before.pending + before.approved + before.drafts);
    await web.dispatch({ go: 'add' });
    await web.dispatch({ edit: { text: '# Dashboard test' } });
    await web.dispatch({ commit: 'draft' });
    assert.equal(web.snapshot().notice, 'Draft saved');
    await mobile.dispatch({ go: 'dashboard' });
    const after = mobile.dashboardData();
    assert.equal(after.total, before.total + 1);
    assert.equal(after.drafts, before.drafts + 1);
    assert.equal(after.added[0].word, 'Dashboard test');
    assert.equal(after.added[0].status, 'draft');
    assert.ok(after.added.length <= 6);
    await mobile.dispatch({ go: 'review' }, 'Dashboard test');
    assert.equal(mobile.queue().total, 0);
    await mobile.dispatch({ go: 'library' }, 'Dashboard test');
    await mobile.filter({ status: 'draft' });
    assert.equal(mobile.snapshot().total, 1);
    await mobile.open(mobile.snapshot().published[0], 'edit');
    assert.equal(mobile.snapshot().draft.text, '# Dashboard test');
    await mobile.dispatch({ commit: 'save' });
    await web.dispatch({ go: 'dashboard' });
    assert.equal(web.dashboardData().modified[0].status, 'pending');
    assert.equal(web.dashboardData().modified[0].word, 'Dashboard test');
    assert.equal(web.dashboardData().drafts, before.drafts);
    assert.equal(web.dashboardData().pending, before.pending + 1);
    assert.equal((await fetch(base + '/admin/settings/storage')).status, 401);
    const fs = require('node:fs/promises');
    await fs.mkdir(root + '/Z', { recursive: true });
    await web.dispatch({ go: 'settings' });
    const initial = web.storageData();
    assert.equal(initial.directory, await fs.realpath(root));
    const content = 'Hello 世界';
    await fs.writeFile(root + '/Z/usage.md', content);
    await fs.writeFile(root + '/Z/ignore.txt', content);
    await fs.symlink(root + '/Z/usage.md', root + '/Z/link.md');
    await mobile.dispatch({ go: 'settings' });
    const usage = mobile.storageData();
    assert.equal(usage.files, initial.files + 1);
    assert.equal(usage.bytes, initial.bytes + Buffer.byteLength(content));
    assert.equal(
      usage.folders.reduce((sum, f) => sum + f.bytes, 0),
      usage.bytes,
    );
    assert.ok(usage.largest.length <= 10);
    await web.logout();
    assert.equal(web.account(), '');
    await mobile.logout();
    console.log('Shared vocabulary client integration checks passed');
  } finally {
    server.close();
    await pool.end();
  }
}
run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
