import { build } from './app.ts';

const { app, jobs } = await build();
const port = +(process.env.PORT ?? 8080);
await app.listen({ port, host: process.env.HOST ?? '0.0.0.0' });
jobs.start();
for (const s of ['SIGTERM', 'SIGINT'] as const) {
  process.once(s, async () => {
    await app.close();
    process.exit(0);
  });
}
