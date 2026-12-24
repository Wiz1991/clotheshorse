import { defineConfig } from 'drizzle-kit';
export default defineConfig({
  dialect: 'sqlite',
  schema: './server/core/schema.ts',
  out: './server/migrations',
});
