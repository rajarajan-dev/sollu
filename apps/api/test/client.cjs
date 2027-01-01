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
