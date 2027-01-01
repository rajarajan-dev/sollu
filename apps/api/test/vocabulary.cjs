const { app } = require('../dist/index');
const { pool } = require('../dist/db');
const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const root = process.env.VOCABULARY_ROOT;
assert.equal(process.env.DB_USER, 'sollu_test');
assert.match(process.env.DB_HOST ?? '', /^\/tmp\/sollu-pg\.[a-zA-Z0-9]+$/);
assert.equal(root, process.env.DB_HOST + '/markdown');
async function test() {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  let token;
  async function request(path, method = 'GET', body, status = 200, auth = true) {
    const r = await fetch('http://127.0.0.1:' + server.address().port + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(auth && token ? { authorization: 'Bearer ' + token } : {}),
      },
      body: JSON.stringify(body),
    });
    const json = r.status === 204 ? null : await r.json();
    assert.equal(r.status, status, method + ' ' + path + ' ' + JSON.stringify(json).slice(0, 160));
    return json;
  }
  try {
    await request('/vocabulary', 'POST', {}, 401);
    const email = process.env.ADMIN_EMAIL;
    await request('/auth/login', 'POST', { email, password: 'wrong' }, 401);
    token = (await request('/auth/login', 'POST', { email, password: process.env.ADMIN_PASSWORD }))
      .token;
    const add = (markdown, options = {}, status = 201) =>
      request('/vocabulary', 'POST', { markdown, ...options }, status);
    await add('no title', {}, 400);
    await add('# Big\n' + 'x'.repeat(2100000), {}, 413);
    const first = await add('# Attention\n' + 'a'.repeat(150000));
    assert.equal(first.syncState, 'synced');
    const url = '/vocabulary/' + first.id;
    const review = '/review/' + first.id;
    await request(url, 'GET', undefined, 404, false);
    await request(review, 'GET', undefined, 401, false);
    assert.equal((await request('/review')).items.length, 1);
    await add('# Attention', {}, 409);
    const approved = await request(url + '/approve', 'POST', { version: first.version });
    assert.equal(approved.syncState, 'synced');
    assert.equal((await request('/vocabulary?initial=a&count=true')).total, 1);
    assert.equal((await request('/vocabulary?exact=attention')).items[0].markdown, undefined);
    const file = root + '/A/attention.md';
    await fs.writeFile(file, '# Attention\nExternal change');
    await request(url, 'PUT', { version: approved.version, markdown: '# Attention\nstale' }, 409);
    assert.equal((await request(url + '/sync', 'POST')).syncState, 'synced');
    const external = await request(review);
    assert.match(external.markdown, /External change/);
    assert.notEqual((await request(url)).markdown, external.markdown);
    await request(url + '/approve', 'POST', { version: approved.version }, 409);
    const update = await request(url, 'PUT', {
      version: external.version,
      markdown: '# Care\nEdited',
    });
    assert.equal(update.syncState, 'synced');
    assert.equal(await fs.readFile(root + '/C/care.md', 'utf8'), '# Care\nEdited');
    await assert.rejects(fs.stat(file), { code: 'ENOENT' });
    await request(url + '/approve', 'POST', { version: update.version });
    assert.equal((await request(url)).word, 'Care');
    const create = (markdown) => add(markdown, { approve: true });
    const a = await create('# Break'),
      b = await create('# Ice');
    const idiom = await add('# Break the ice', {
      approve: true,
      entryType: 'idiom',
      wordIds: [a.id, b.id],
      commonForms: ['broke the ice'],
    });
    assert.equal((await request('/vocabulary/' + idiom.id)).words.length, 2);
    assert.equal((await request('/vocabulary/' + b.id)).related[0].id, idiom.id);
    assert.equal((await request('/vocabulary?q=broke&entryType=idiom')).items[0].id, idiom.id);
    assert.equal(
      (await request('/vocabulary/suggestions?title=Break%20the%20ice')).items.length,
      2,
    );
    await fs.writeFile(root + '/B/break.md', '# Break\nNew definition');
    await require('../dist/vocabulary/storage').scan();
    assert.equal((await request('/review/' + a.id)).source, 'file');
    assert.equal((await request('/vocabulary/' + a.id)).markdown, '# Break');
    await fs.unlink(root + '/I/ice.md');
    assert.equal((await request('/vocabulary/' + b.id + '/sync', 'POST')).syncState, 'missing');
    const item = await add('# Example');
    const disk = root + '/E/example.md';
    await pool.query("UPDATE vocabulary_revisions SET markdown='# Example new' WHERE id=$1", [
      item.revisionId,
    ]);
    await fs.writeFile(disk, '# Example external');
    assert.equal((await request('/vocabulary/' + item.id + '/sync', 'POST')).syncState, 'conflict');
    assert.equal(await fs.readFile(disk, 'utf8'), '# Example external');
    assert.equal((await request('/review/' + item.id)).markdown, '# Example new');
    await fs.symlink(root + '/B', root + '/Z');
    await add('# Zebra', {}, 409);
    await request('/auth/logout', 'POST', {}, 204);
    await request('/review', 'GET', undefined, 401);
    console.log('Vocabulary HTTP workflow checks passed');
  } finally {
    server.close();
    await pool.end();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
