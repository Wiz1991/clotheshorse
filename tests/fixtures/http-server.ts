// A small server on this machine, for a test that needs one answer from outside.
import http from 'node:http';
import type { AddressInfo } from 'node:net';

export async function startHttpServer(answer: http.RequestListener) {
  const server = http.createServer(answer);
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    close: () =>
      new Promise<void>(resolve => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}
