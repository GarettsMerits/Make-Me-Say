import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { seedWordsIfEmpty, wordsFromCsv } from './wordList.js';

describe('wordsFromCsv', () => {
  it('reads the word column, lowercased, without the header or duplicates', () => {
    const words = wordsFromCsv('word\nBanana\nbanana\n cherry \n\n');
    assert.deepEqual(words, ['banana', 'cherry']);
  });
});

describe('seedWordsIfEmpty', () => {
  it('does not insert when the table already has words', async () => {
    const sql: string[] = [];
    const inserted = await seedWordsIfEmpty(
      {
        async execute(statement) {
          sql.push(statement);
          return [[{ n: 4 }], []];
        },
      },
      async () => 'word\napple\n',
    );
    assert.equal(inserted, 0);
    assert.equal(sql.length, 1);
  });

  it('inserts each word from an empty table', async () => {
    const insertedWords: unknown[] = [];
    const inserted = await seedWordsIfEmpty(
      {
        async execute(statement, params) {
          if (statement.startsWith('SELECT')) return [[{ n: 0 }], []];
          insertedWords.push(params?.[0]);
          return [[{}], []];
        },
      },
      async (difficulty) => (difficulty === 'easy' ? 'word\nApple\n' : undefined),
    );
    assert.equal(inserted, 1);
    assert.deepEqual(insertedWords, ['apple']);
  });
});
