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
