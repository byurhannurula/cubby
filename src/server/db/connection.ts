import { mkdirSync } from 'node:fs';
import path from 'node:path';

import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';

import * as schema from './schema';

// No 'server-only' here: the demo script imports this file too.

// turbopackIgnore: the path is only known at run time; without the hint
// the standalone build traces the whole project.
export const dataDir = () =>
  path.resolve(/* turbopackIgnore: true */ process.env.DATA_DIR ?? './data');

export const imagesDir = () =>
  path.join(/* turbopackIgnore: true */ dataDir(), 'images');

function open() {
  mkdirSync(imagesDir(), { recursive: true });
  const sqlite = new Database(
    path.join(/* turbopackIgnore: true */ dataDir(), 'cubby.db'),
  );
  // WAL: the laptop and the phone read while the other writes.
  sqlite.pragma('journal_mode = WAL');
  // Safe with WAL: a power cut can lose the last write, never corrupt the file.
  sqlite.pragma('synchronous = NORMAL');
  sqlite.pragma('foreign_keys = ON');
  sqlite.pragma('busy_timeout = 5000');
  return drizzle(sqlite, { schema, casing: 'snake_case' });
}

type Db = ReturnType<typeof open>;

// One connection per process; dev hot reload would open a new one per edit.
const g = globalThis as unknown as { cubbyDb?: Db };

export function getDb(): Db {
  g.cubbyDb ??= open();
  return g.cubbyDb;
}

export function runMigrations() {
  migrate(getDb(), {
    migrationsFolder: path.join(
      /* turbopackIgnore: true */ process.cwd(),
      'drizzle',
    ),
  });
}
