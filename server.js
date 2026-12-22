const http = require('http');
const express = require('express');
const crypto = require('crypto');
const { buildChallenge, normalize } = require('./lib/challenge');
const users = require('./data/users.json');

const SECRET = process.env.TOKEN_SECRET || crypto.randomBytes(32).toString('hex');
const TAU_MS = Number(process.env.ROUND_SECONDS || 30) * 1000;
const TOKEN_MS = 5 * 60 * 1000;
const LIMIT = Number(process.env.STARTS_PER_10_MIN || 5);

const sessions = new Map();   // id -> { rounds, index, sentAt }
const unused = new Map();     // token id -> expiry (tokens are single use)
const hits = new Map();       // ip -> { count, reset }

const sign = body => crypto.createHmac('sha256', SECRET).update(body).digest('base64url');

function issueToken() {
  const id = crypto.randomUUID();
  const exp = Date.now() + TOKEN_MS;
  unused.set(id, exp);
  const body = `${id}.${exp}`;
  return `${body}.${sign(body)}`;
}

function redeemToken(token) {
  const [id, exp, mac] = String(token).split('.');
  if (!mac) return false;
  const good = Buffer.from(sign(`${id}.${exp}`));
  const got = Buffer.from(mac);
  if (good.length !== got.length || !crypto.timingSafeEqual(good, got)) return false;
  if (Number(exp) < Date.now()) return false;
  return unused.delete(id);
}

function limited(req) {
  let h = hits.get(req.ip);
  if (!h || h.reset < Date.now()) hits.set(req.ip, h = { count: 0, reset: Date.now() + 600000 });
  return ++h.count > LIMIT;
}

function roundPayload(id, s) {
  const { narrative, question } = s.rounds[s.index];
  s.sentAt = Date.now();
  return {
    session_id: id, round: s.index + 1, of: s.rounds.length,
    time_limit_seconds: TAU_MS / 1000, narrative, question,
    reply_with: 'POST /api/acaptcha/answer {"session_id":"...","answer":"..."}'
  };
}

const app = express();
app.disable('x-powered-by');
// Trust exactly one proxy hop (the host's), so req.ip is the real client.
if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1);
app.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
// Parse any content type as JSON, capped at 4 KB.
app.use(express.json({ limit: '4kb', type: () => true }));

app.get('/health', (req, res) => res.json({ ok: true }));

app.get('/api/users', (req, res) => {
  const token = (req.get('authorization') || '').replace(/^Bearer /, '');
  if (token && redeemToken(token)) return res.json(users);
  res.status(401).json({
    error: 'acaptcha_required',
    how: 'POST /api/acaptcha/start, answer every round in time, then GET /api/users with header "Authorization: Bearer <token>". Answers are short strings. Rounds build on each other.'
  });
});

app.post('/api/acaptcha/start', (req, res) => {
  if (limited(req)) return res.status(429).json({ error: 'too_many_attempts' });
  const id = crypto.randomUUID();
  const s = { rounds: buildChallenge(), index: 0 };
  sessions.set(id, s);
  res.json(roundPayload(id, s));
});

app.post('/api/acaptcha/answer', (req, res) => {
  const { session_id: id, answer } = req.body || {};
  const s = sessions.get(id);
  if (!s) return res.status(404).json({ error: 'unknown_or_finished_session' });
  const late = Date.now() - s.sentAt > TAU_MS;
  const wrong = normalize(answer) !== normalize(s.rounds[s.index].answer);
  if (late || wrong) {
    sessions.delete(id);
    return res.status(403).json({ error: 'verification_failed' });
  }
  if (++s.index < s.rounds.length) return res.json(roundPayload(id, s));
  sessions.delete(id);
  res.json({ verified: true, token: issueToken(), expires_in: TOKEN_MS / 1000 });
});

app.use((req, res) => res.status(404).json({ error: 'not_found' }));
app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'server_error' : 'bad_request' });
});

const server = http.createServer(app);

setInterval(() => {
  const now = Date.now();
  for (const [k, s] of sessions) if (now - s.sentAt > TAU_MS) sessions.delete(k);
  for (const [k, exp] of unused) if (exp < now) unused.delete(k);
  for (const [k, h] of hits) if (h.reset < now) hits.delete(k);
}, 60000).unref();

if (require.main === module) {
  const port = process.env.PORT || 3000;
  server.listen(port, () => console.log(`aCAPTCHA API on :${port}`));
}
module.exports = { server, sessions };
