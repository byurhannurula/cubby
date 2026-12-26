import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';

import { dataDir, getDb } from './connection';

const KEEP = 14;
const DAY_MS = 24 * 60 * 60 * 1000;
const PREFIX = 'cubby-';

const backupDir = () =>
  path.join(/* turbopackIgnore: true */ dataDir(), 'backups');

/** SQLite's online backup is consistent while the app keeps writing. */
export async function backupTo(name: string) {
  mkdirSync(backupDir(), { recursive: true });
  await getDb().$client.backup(
    path.join(/* turbopackIgnore: true */ backupDir(), name),
  );
}

function prune(prefix: string, keep: number) {
  const old = readdirSync(backupDir())
    .filter((f) => f.startsWith(prefix) && f.endsWith('.db'))
    .toSorted()
    .slice(0, -keep);
  for (const f of old)
    rmSync(path.join(/* turbopackIgnore: true */ backupDir(), f));
}

/** One copy a day in /data/backups, newest 14 kept. */
async function dailyBackup() {
  await backupTo(`${PREFIX}${new Date().toISOString().slice(0, 10)}.db`);
  prune(PREFIX, KEEP);
  prune('before-restore-', 5);
}

/** A script can change many items at once; one copy an hour, newest 10 kept. */
export async function backupBeforeApi() {
  const name = `before-api-${new Date().toISOString().slice(0, 13)}.db`;
  if (existsSync(path.join(/* turbopackIgnore: true */ backupDir(), name)))
    return;
  await backupTo(name);
  prune('before-api-', 10);
}

export function scheduleBackups() {
  const run = () =>
    dailyBackup().catch((e: unknown) => console.error('Backup failed', e));
  void run();
  setInterval(run, DAY_MS).unref();
}
