import { Router, Request, Response } from 'express';
import { pool } from '../db';

export const router = Router();

const alphabet = /^[A-Z]$/;

router.get('/dashboard', async (_req: Request, res: Response) => {
  try {
    const result = await pool.query<{
      word_count: string;
      user_count: string;
      review_count: string;
    }>(`
      SELECT
        (SELECT COUNT(*) FROM words) AS word_count,
        (SELECT COUNT(*) FROM users) AS user_count,
        (SELECT COUNT(*) FROM words WHERE status = 'REVIEW') AS review_count
    `);

    const counts = result.rows[0];
    res.json({
      data: {
        words: Number(counts.word_count),
        users: Number(counts.user_count),
        reviewQueue: Number(counts.review_count),
      },
    });
  } catch (error) {
    res.status(503).json({
      error: { code: 'DATABASE_UNAVAILABLE', message: 'Dashboard data is unavailable.' },
    });
  }
});

router.get('/words/alphabet-counts', async (_req: Request, res: Response) => {
  try {
    const result = await pool.query<{ letter: string; count: string }>(`
      SELECT UPPER(LEFT(word, 1)) AS letter, COUNT(*) AS count
      FROM words
      GROUP BY UPPER(LEFT(word, 1))
      ORDER BY letter
    `);

    const counts = Object.fromEntries(result.rows.map((row) => [row.letter, Number(row.count)]));
    res.json({ data: counts });
  } catch (_error) {
    res.status(503).json({
      error: { code: 'DATABASE_UNAVAILABLE', message: 'Word counts are unavailable.' },
    });
  }
});

router.get('/words/letter/:letter', async (req: Request, res: Response) => {
  const letter = req.params.letter.toUpperCase();
  const page = Math.max(Number.parseInt(String(req.query.page ?? '1'), 10) || 1, 1);
  const limit = Math.min(
    Math.max(Number.parseInt(String(req.query.limit ?? '10'), 10) || 10, 1),
    50,
  );
  const offset = (page - 1) * limit;

  if (!alphabet.test(letter)) {
    res.status(400).json({
      error: { code: 'INVALID_LETTER', message: 'Letter must be one character from A to Z.' },
    });
    return;
  }

  try {
    const [words, total] = await Promise.all([
      pool.query<{ id: string; word: string; slug: string; status: string }>(
        `
          SELECT id, word, slug, status
          FROM words
          WHERE UPPER(LEFT(word, 1)) = $1
          ORDER BY word ASC
          LIMIT $2 OFFSET $3
        `,
        [letter, limit, offset],
      ),
      pool.query<{ count: string }>(
        `SELECT COUNT(*) AS count FROM words WHERE UPPER(LEFT(word, 1)) = $1`,
        [letter],
      ),
    ]);

    const totalWords = Number(total.rows[0].count);
    res.json({
      data: words.rows,
      meta: { letter, page, limit, total: totalWords, totalPages: Math.ceil(totalWords / limit) },
    });
  } catch (_error) {
    res.status(503).json({
      error: { code: 'DATABASE_UNAVAILABLE', message: 'Words are unavailable.' },
    });
  }
});

router.get('/words/:id', async (req: Request, res: Response) => {
  try {
    const result = await pool.query<{
      id: string;
      word: string;
      slug: string;
      status: string;
      meaning_id: string | null;
      definition: string | null;
      simple_explanation: string | null;
      part_of_speech: string | null;
      countability: string | null;
      usage: string | null;
      transitivity: string | null;
      base_form: string | null;
      third_person_singular: string | null;
      present_participle: string | null;
      past_tense: string | null;
      past_participle: string | null;
    }>(
      `
        SELECT
          w.id, w.word, w.slug, w.status,
          m.id AS meaning_id, m.definition, m.simple_explanation,
          g.part_of_speech, g.countability, g.usage, g.transitivity,
          vf.base_form, vf.third_person_singular, vf.present_participle,
          vf.past_tense, vf.past_participle
        FROM words w
        LEFT JOIN meanings m ON m.word_id = w.id
        LEFT JOIN meaning_grammar g ON g.meaning_id = m.id
        LEFT JOIN verb_forms vf ON vf.meaning_id = m.id
        WHERE w.id::text = $1 OR w.slug = $1
        ORDER BY m.meaning_order ASC
      `,
      [req.params.id],
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: { code: 'WORD_NOT_FOUND', message: 'Word not found.' } });
      return;
    }

    const first = result.rows[0];
    res.json({
      data: {
        id: first.id,
        word: first.word,
        slug: first.slug,
        status: first.status,
        meanings: result.rows
          .filter((row) => row.meaning_id)
          .map((row) => ({
            id: row.meaning_id,
            definition: row.definition,
            simpleExplanation: row.simple_explanation,
            grammar: {
              partOfSpeech: row.part_of_speech,
              countability: row.countability,
              usage: row.usage,
              transitivity: row.transitivity,
              verbForms: {
                baseForm: row.base_form,
                thirdPersonSingular: row.third_person_singular,
                presentParticiple: row.present_participle,
                pastTense: row.past_tense,
                pastParticiple: row.past_participle,
              },
            },
          })),
      },
    });
  } catch (_error) {
    res.status(503).json({
      error: { code: 'DATABASE_UNAVAILABLE', message: 'Word details are unavailable.' },
    });
  }
});
