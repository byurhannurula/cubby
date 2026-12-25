export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { runMigrations } = await import('./server/db/connection');
  runMigrations();
  if (process.env.NODE_ENV === 'production') {
    const { scheduleBackups } = await import('./server/db/backup');
    scheduleBackups();
  }
}
