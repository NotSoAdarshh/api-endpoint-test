const test = require('node:test');
const assert = require('node:assert');
const { server, sessions } = require('../server');

test('gate, three rounds, single-use token, wrong and late answers', async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (p, b) => fetch(base + p, { method: 'POST', body: JSON.stringify(b || {}) });
  const start = async () => (await post('/api/acaptcha/start')).json();
  const get = t => fetch(base + '/api/users', { headers: t ? { authorization: `Bearer ${t}` } : {} });

  assert.equal((await get()).status, 401);
  let r = await start();
  const id = r.session_id;
  while (!r.token) {
    const s = sessions.get(id);
    assert.ok(!/\{[A-Z]+\d\}/.test(r.narrative + r.question));
    r = await (await post('/api/acaptcha/answer', { session_id: id, answer: s.rounds[s.index].answer })).json();
  }
  assert.equal((await (await get(r.token)).json()).length, 10);
  assert.equal((await get(r.token)).status, 401);

  const w = await start();
  assert.equal((await post('/api/acaptcha/answer', { session_id: w.session_id, answer: 'nope' })).status, 403);

  const l = await start();
  const s = sessions.get(l.session_id);
  s.sentAt -= 3600000;
  assert.equal((await post('/api/acaptcha/answer', { session_id: l.session_id, answer: s.rounds[0].answer })).status, 403);
  server.close();
});
