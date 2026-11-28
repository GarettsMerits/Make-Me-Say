import path from 'path';
import { fileURLToPath } from 'url';

const DIFFICULTIES = ['easy', 'normal', 'hard', 'nightmare'] as const;

export function wordsDirectory(): string {
  const configured = process.env.WORDS_DIR?.trim();
  if (configured) return configured;
  const here = path.dirname(fileURLToPath(import.meta.url));
  return path.join(here, '../../words');
}

/** Words from a one-column CSV whose first line is the header. */
export function wordsFromCsv(csv: string): string[] {
  const words = csv
    .split(/\r?\n/)
    .slice(1)
    .map((line) => line.trim().toLowerCase())
    .filter(Boolean);
  return [...new Set(words)].sort();
}

interface Sql {
  execute(sql: string, params?: unknown[]): Promise<[unknown, unknown]>;
}

/**
 * Fills target_words only when the table is empty.
 * An existing list is left alone, including words a player has already been dealt.
 */
export async function seedWordsIfEmpty(
  db: Sql,
  readCsv: (difficulty: string) => Promise<string | undefined>,
): Promise<number> {
  const [rows] = await db.execute('SELECT COUNT(*) AS n FROM target_words');
  const count = Number((rows as { n: number }[])[0]?.n ?? 0);
  if (count > 0) return 0;

  let inserted = 0;
  for (const difficulty of DIFFICULTIES) {
    const csv = await readCsv(difficulty);
    if (!csv) continue;
    for (const word of wordsFromCsv(csv)) {
      await db.execute(
        `INSERT INTO target_words (word, difficulty, is_active)
         VALUES (?, ?, TRUE)
         ON DUPLICATE KEY UPDATE is_active = TRUE`,
        [word, difficulty],
      );
      inserted += 1;
    }
  }
  return inserted;
}
