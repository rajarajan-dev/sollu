import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { RequestHandler } from 'express';
import { pool } from './db';
import { check, route } from './vocabulary/core';

const derive = promisify(scrypt);
async function key(password: string, salt: string) {
  return (await derive(password, salt, 64)) as Buffer;
}
const sessions = new Map<string, { id: string; expires: number }>();
const limits = new Map<string, { count: number; until: number }>();
export const login = route(async (req, res) => {
  const { email, password } = req.body ?? {};
  check(
    typeof email === 'string' && typeof password === 'string' && password.length <= 1024,
    'Email and password required',
  );
  const now = Date.now();
  for (const [ip, l] of limits) if (l.until <= now) limits.delete(ip);
  for (const [token, s] of sessions) if (s.expires <= now) sessions.delete(token);
  const ip = req.ip ?? 'local';
  const limit = limits.get(ip) ?? { count: 0, until: now + 60000 };
  limits.set(ip, limit);
  check(++limit.count <= 10, 'Try again in a minute', 429);
  const user = (
    await pool.query(
      "SELECT id,password_hash FROM users WHERE role='admin' AND lower(email)=lower($1)",
      [email.trim()],
    )
  ).rows[0];
  const [scheme, salt, digest] = user?.password_hash.split(':') ?? [];
  const actual = await key(password, salt ?? 'missing');
  const expected = Buffer.from(digest ?? '', 'hex');
  check(
    scheme === 'scrypt' && expected.length === actual.length && timingSafeEqual(actual, expected),
    'Invalid credentials',
    401,
  );
  const token = randomBytes(32).toString('hex');
  const expires = now + 3600000;
  sessions.set(token, { id: user.id, expires });
  res.set('Cache-Control', 'no-store').json({ token, expires });
});
export const admin: RequestHandler = (req, res, next) => {
  const token = req.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  const session = token && sessions.get(token);
  if (!session || session.expires <= Date.now()) {
    res.status(401).json({ error: 'Admin login required' });
    return;
  }
  pool
    .query("SELECT id FROM users WHERE id=$1 AND role='admin'", [session.id])
    .then(({ rowCount }) => {
      if (!rowCount) {
        res.sendStatus(403);
        return;
      }
      res.locals.admin = session.id;
      res.set('Cache-Control', 'no-store');
      next();
    })
    .catch(next);
};
export const logout: RequestHandler = (req, res) => {
  sessions.delete(req.get('authorization')!.slice(7));
  res.sendStatus(204);
};

// Explicit one-time bootstrap, never invoked by server startup.
if (require.main === module) {
  const email = process.env.ADMIN_EMAIL?.trim();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 12 || password.length > 1024)
    throw Error('Provide ADMIN_EMAIL and ADMIN_PASSWORD (12–1024 characters)');
  const salt = randomBytes(16).toString('hex');
  key(password, salt)
    .then((digest) =>
      pool.query("INSERT INTO users(email,password_hash,role) VALUES ($1,$2,'admin')", [
        email,
        'scrypt:' + salt + ':' + digest.toString('hex'),
      ]),
    )
    .catch(() => {
      console.error('Admin creation failed. Check database and existing accounts.');
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
