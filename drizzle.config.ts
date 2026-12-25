import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'sqlite',
  casing: 'snake_case',
  schema: './src/server/db/schema.ts',
  out: './drizzle',
  dbCredentials: { url: `${process.env.DATA_DIR ?? './data'}/cubby.db` },
});
