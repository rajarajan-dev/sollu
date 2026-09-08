BEGIN;

INSERT INTO users (email, password_hash, display_name)
VALUES
  ('admin@sollu.local', '$2b$10$demo-admin-password-hash', 'Admin User'),
  ('reviewer@sollu.local', '$2b$10$demo-reviewer-password-hash', 'Content Reviewer'),
  ('learner@sollu.local', '$2b$10$demo-learner-password-hash', 'Demo Learner')
ON CONFLICT (email) DO UPDATE
SET display_name = EXCLUDED.display_name,
    updated_at = now();

DO $$
DECLARE
  item RECORD;
  v_word_id UUID;
  v_meaning_id UUID;
BEGIN
  FOR item IN
    SELECT * FROM (VALUES
      ('apple', 'A fruit that grows on trees.', 'noun', 'common'),
      ('balance', 'A steady relationship between opposing parts.', 'noun', 'common'),
      ('communicate', 'To share information, ideas, or feelings.', 'verb', 'common'),
      ('discover', 'To find something unexpectedly or learn something new.', 'verb', 'common'),
      ('efficient', 'Working well without wasting time or resources.', 'adjective', 'common'),
      ('focus', 'To give close attention to something.', 'verb', 'common'),
      ('grateful', 'Feeling thankful for something received.', 'adjective', 'common'),
      ('habit', 'A regular behavior or routine.', 'noun', 'common'),
      ('improve', 'To make something better.', 'verb', 'common'),
      ('journey', 'An act of traveling from one place to another.', 'noun', 'common'),
      ('knowledge', 'Information and understanding gained through experience or study.', 'noun', 'common'),
      ('listen', 'To give attention to a sound or speaker.', 'verb', 'common'),
      ('manage', 'To organize or control something successfully.', 'verb', 'common'),
      ('notice', 'To become aware of something through observation.', 'verb', 'common'),
      ('organize', 'To arrange things in a planned and orderly way.', 'verb', 'common'),
      ('patient', 'Able to wait calmly without becoming upset.', 'adjective', 'common'),
      ('question', 'A sentence or expression used to ask for information.', 'noun', 'common'),
      ('respect', 'A feeling of admiration for someone or something.', 'noun', 'common'),
      ('support', 'To help someone or something succeed.', 'verb', 'common'),
      ('thoughtful', 'Showing care and consideration for others.', 'adjective', 'common'),
      ('understand', 'To know the meaning of something.', 'verb', 'common'),
      ('valuable', 'Worth a lot of usefulness, importance, or money.', 'adjective', 'common'),
      ('welcome', 'A friendly greeting or acceptance.', 'noun', 'common'),
      ('experience', 'Knowledge or skill gained through involvement in something.', 'noun', 'common'),
      ('yearn', 'To want something very strongly.', 'verb', 'common'),
      ('zealous', 'Showing strong enthusiasm or energy for a cause.', 'adjective', 'common')
    ) AS words(word, definition, part_of_speech, frequency)
  LOOP
    INSERT INTO words (word, slug, status)
    VALUES (
      item.word,
      item.word,
      CASE WHEN item.word IN ('communicate', 'review') THEN 'REVIEW'::vocabulary_status ELSE 'PUBLISHED'::vocabulary_status END
    )
    ON CONFLICT (word) DO UPDATE SET updated_at = now()
    RETURNING id INTO v_word_id;

    IF v_word_id IS NULL THEN
      SELECT w.id INTO v_word_id FROM words AS w WHERE w.word = item.word;
    END IF;

    INSERT INTO word_information (word_id, word_type, frequency)
    VALUES (v_word_id, item.part_of_speech, item.frequency)
    ON CONFLICT (word_id) DO UPDATE
    SET word_type = EXCLUDED.word_type, frequency = EXCLUDED.frequency, updated_at = now();

    INSERT INTO meanings (word_id, definition, simple_explanation, meaning_order)
    VALUES (v_word_id, item.definition, item.definition, 0)
    ON CONFLICT (word_id, meaning_order) DO UPDATE
    SET definition = EXCLUDED.definition, simple_explanation = EXCLUDED.simple_explanation
    RETURNING id INTO v_meaning_id;

    IF v_meaning_id IS NULL THEN
      SELECT m.id INTO v_meaning_id FROM meanings AS m WHERE m.word_id = v_word_id AND m.meaning_order = 0;
    END IF;

    INSERT INTO meaning_grammar (meaning_id, part_of_speech, usage)
    VALUES (v_meaning_id, item.part_of_speech, 'Use this word in everyday English communication.')
    ON CONFLICT (meaning_id) DO UPDATE
    SET part_of_speech = EXCLUDED.part_of_speech, usage = EXCLUDED.usage;

    IF item.part_of_speech = 'verb' THEN
      INSERT INTO verb_forms (meaning_id, base_form, present_participle)
      VALUES (v_meaning_id, item.word, item.word || 'ing')
      ON CONFLICT (meaning_id) DO UPDATE
      SET base_form = EXCLUDED.base_form, present_participle = EXCLUDED.present_participle;
    END IF;
  END LOOP;
END $$;

COMMIT;