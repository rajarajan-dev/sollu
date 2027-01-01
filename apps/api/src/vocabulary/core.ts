import { PoolClient } from 'pg';
import { Request, Response, RequestHandler } from 'express';
import { pool } from '../db';
import { createHash } from 'node:crypto';

export class Problem extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function check(ok: unknown, message: string, status = 400): asserts ok {
  if (!ok) throw new Problem(status, message);
}
export function route(fn: (req: Request, res: Response) => Promise<unknown>): RequestHandler {
  return (req, res, next) => {
    fn(req, res).catch(next);
  };
}
export function uuid(id: unknown): string {
  check(
    typeof id === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id),
    'Invalid ID',
  );
  return id.toLowerCase();
}
export async function transaction<T>(fn: (db: PoolClient) => Promise<T>) {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const result = await fn(db);
    await db.query('COMMIT');
    return result;
  } catch (e) {
    await db.query('ROLLBACK');
    throw e;
  } finally {
    db.release();
  }
}
export const hash = (s: string) => createHash('sha256').update(s).digest('hex');
export const kinds = ['word', 'phrase', 'idiom'];
export const maxBytes = 2 * 1024 * 1024;
export function titleOf(markdown: string) {
  let fence = '';
  for (const line of markdown.split(/\r?\n/)) {
    const marker = line.match(/^ {0,3}(\x60{3,}|~{3,})/)?.[1];
    if (fence) {
      if (marker?.startsWith(fence) && line.trim() === marker) fence = '';
      continue;
    }
    if (marker) {
      fence = marker;
      continue;
    }
    const title = line
      .match(/^ {0,3}#[ \t]+(.+)/)?.[1]
      .replace(/\s+#+\s*$/, '')
      .trim();
    if (title) return title;
  }
}
export function wordInfo(markdown: unknown, fallback: unknown) {
  check(
    typeof markdown === 'string' && markdown.trim() && !markdown.includes('\0'),
    'Markdown is required',
  );
  check(Buffer.byteLength(markdown) <= maxBytes, 'Markdown exceeds 2 MiB', 413);
  const word = titleOf(markdown) ?? (typeof fallback === 'string' ? fallback.trim() : '');
  check(
    word && word.length <= 200 && Array.from(word).every((c) => c.charCodeAt(0) >= 32),
    'Supply a word or a Markdown heading (maximum 200 characters)',
  );
  const slug = word
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');
  check(slug && Buffer.byteLength(slug) <= 240, 'Invalid or excessively long filename');
  return { word, filename: slug + '.md' };
}
export function fileKind(text: string) {
  const header = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1];
  return header?.match(/^entry_type:[ \t]*(\w+)[ \t]*\r?$/m)?.[1];
}
