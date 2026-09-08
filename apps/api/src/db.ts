import { Pool } from 'pg';

const port = Number(process.env.DB_PORT ?? 5432);

export const pool = new Pool({
  host: process.env.DB_HOST ?? 'localhost',
  port,
  database: process.env.DB_NAME ?? 'sollu',
  user: process.env.DB_USER ?? 'myapp_user',
  password: process.env.DB_PASSWORD,
  max: Number(process.env.DB_POOL_MAX ?? 10),
});

pool.on('error', (error) => {
  // eslint-disable-next-line no-console
  console.error('Unexpected PostgreSQL pool error', error);
});
