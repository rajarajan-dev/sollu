import { backups, backup } from './vocabulary/backups';
import { migrateStorage } from './vocabulary/migrate';
import express, { ErrorRequestHandler } from 'express';
import cors from 'cors';
import { router as healthRouter } from './routes/health';
import { admin, login, logout } from './auth';
import { pool } from './db';
import { Problem, route, uuid, check } from './vocabulary/core';
import { dashboard, list, detail } from './vocabulary/read';
import { write } from './vocabulary/write';
import { scan, syncEntry, storageUsage } from './vocabulary/storage';

export const app = express();
app.use(cors({ origin: process.env.WEB_ORIGIN ?? 'http://localhost:5173' }));
app.use('/health', healthRouter);
app.post('/auth/login', express.json({ limit: '8kb' }), login);
app.post('/auth/logout', admin, logout);
app.get('/vocabulary', list());
app.get(
  '/admin/settings/storage',
  admin,
  route(async (_req, res) => {
    res.set('Cache-Control', 'no-store').json(await storageUsage());
  }),
);
app.post(
  '/admin/settings/storage',
  admin,
  express.json({ limit: '8kb' }),
  route(async (req, res) => {
    const { directory, parent } = await migrateStorage(
      req.body?.source,
      req.body?.parent,
      req.body?.folder,
    );
    res.json({ directory, parent });
  }),
);
app.get(
  '/admin/settings/backups',
  admin,
  route(async (_req, res) => {
    res.set('Cache-Control', 'no-store').json(await backups());
  }),
);
app.post(
  '/admin/settings/backups',
  admin,
  express.json({ limit: '8kb' }),
  route(async (req, res) => {
    res.status(201).json(await backup(req.body?.source));
  }),
);
app.post(
  '/admin/settings/backups/:id/restore',
  admin,
  express.json({ limit: '8kb' }),
  route(async (req, res) => {
    res.json(await backup(req.body?.source, req.params.id));
  }),
);
app.get('/admin/dashboard', admin, dashboard);
app.get('/admin/drafts/:id', admin, detail(true, true));
app.get('/admin/vocabulary', admin, list(false, true));
app.get(
  '/vocabulary/suggestions',
  admin,
  route(async (req, res) => {
    const title = req.query.title;
    check(
      typeof title === 'string' && title.trim() && title.length <= 200,
      'Supply an expression title',
    );
    const words =
      title
        .toLowerCase()
        .match(/[\p{L}\p{M}\p{N}]+/gu)
        ?.filter((w) => !['a', 'an', 'the'].includes(w)) ?? [];
    const { rows } = await pool.query(
      "SELECT entry_id AS id,word FROM vocabulary_revisions WHERE status='approved' AND entry_type='word' AND lower(word)=ANY($1::text[]) ORDER BY word",
      [words],
    );
    res.json({ items: rows });
  }),
);
app.get('/vocabulary/:id', detail());
app.use(['/vocabulary', '/review'], admin, express.json({ limit: '2mb' }));
app.get('/review', list(true));
app.get('/review/:id', detail(true));
app.post('/vocabulary', write());
app.post(
  '/vocabulary/import/check',
  route(async (req, res) => {
    const names = req.body?.filenames;
    check(
      Array.isArray(names) &&
        names.length <= 500 &&
        names.every((n) => typeof n === 'string' && n.length <= 244),
      'Invalid filenames',
    );
    const { rows } = await pool.query(
      `SELECT entry_id AS id,filename,xmin::text AS version
 FROM vocabulary_revisions WHERE filename=ANY($1::text[]) AND status IN ('pending','approved')
 ORDER BY status`,
      [names],
    );
    res.json(rows);
  }),
);
app.post('/vocabulary/import', write(false, true));
app.post('/vocabulary/:id/import', write(false, true));
app.put('/vocabulary/:id', write());
app.post('/vocabulary/:id/approve', write(true));
app.post(
  '/vocabulary/:id/sync',
  route(async (req, res) => {
    res.json({ syncState: await syncEntry(uuid(req.params.id)) });
  }),
);
app.get(
  '/vocabulary/:id/sync',
  route(async (req, res) => {
    const row = (
      await pool.query(
        'SELECT relative_path,sync_state,last_synced_at,last_error FROM vocabulary_files WHERE entry_id=$1',
        [uuid(req.params.id)],
      )
    ).rows[0];
    check(row, 'No tracked file', 404);
    res.json(row);
  }),
);
const handleError: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  if (err instanceof Problem) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  if (err.code === '55P03') {
    res.status(409).json({ error: 'Storage is busy. Retry after the current operation finishes.' });
    return;
  }
  if (err.code === '23505') {
    res.status(409).json({ error: 'Entry already exists' });
    return;
  }
  if (err.status === 413) {
    res.status(413).json({ error: 'Request too large' });
    return;
  }
  if (err.status === 400 || err.code === '22P05' || err.code === '22021') {
    res.status(400).json({ error: 'Invalid input' });
    return;
  }
  console.error('API failure', err.code ?? err.name);
  res.status(500).json({ error: 'Unable to complete request' });
};
app.use(handleError);
if (require.main === module) {
  app.listen(Number(process.env.PORT ?? 3000), process.env.HOST ?? '127.0.0.1', () => {
    console.log('Sollu API listening');
    if (process.env.VOCABULARY_ROOT) {
      const refresh = () => scan().catch(() => console.error('Vocabulary scan failed'));
      refresh();
      const interval = Number(process.env.SYNC_INTERVAL_SECONDS ?? 300);
      if (interval >= 1) setInterval(refresh, interval * 1000).unref();
    }
  });
}
