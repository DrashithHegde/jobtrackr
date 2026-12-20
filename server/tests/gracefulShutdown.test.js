import { describe, it, expect, vi, afterEach } from 'vitest';

const { createShutdown } = require('../src/utils/gracefulShutdown');

// behaviour: 'ok' | 'error' | 'hang' (the server's close() never calls back).
function setup(behaviour, overrides = {}) {
  const calls = []; // records the order of close / disconnect / exit
  const server = {
    close: vi.fn((callback) => {
      calls.push('close');
      if (behaviour === 'ok') setImmediate(() => callback());
      if (behaviour === 'error') setImmediate(() => callback(new Error('close failed')));
    }),
  };
  const disconnect = vi.fn(async () => calls.push('disconnect'));
  const exit = vi.fn((code) => calls.push(`exit ${code}`));
  const log = vi.fn();
  const shutdown = createShutdown({ server, disconnect, exit, log, ...overrides });
  return { shutdown, server, disconnect, exit, log, calls };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('graceful shutdown', () => {
  it('closes the HTTP server, then disconnects MongoDB, logs one line and exits 0', async () => {
    const { shutdown, exit, log, calls } = setup('ok');
    await shutdown('SIGTERM');
    expect(calls).toEqual(['close', 'disconnect', 'exit 0']);
    expect(exit).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith(
      'SIGTERM received: HTTP server closed and MongoDB disconnected',
    );
  });

  it('ignores a second signal while already shutting down', async () => {
    const { shutdown, server, disconnect, exit } = setup('ok');
    await Promise.all([shutdown('SIGINT'), shutdown('SIGINT')]);
    expect(server.close).toHaveBeenCalledTimes(1);
    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledTimes(1);
  });

  it('exits 1 without disconnecting if closing the server fails', async () => {
    const { shutdown, disconnect, exit } = setup('error');
    await shutdown('SIGTERM');
    expect(disconnect).not.toHaveBeenCalled();
    expect(exit).toHaveBeenCalledWith(1);
  });

  it('forces exit 1 after the timeout if the server never closes', async () => {
    vi.useFakeTimers();
    const { shutdown, disconnect, exit, log } = setup('hang', { timeoutMs: 10_000 });
    shutdown('SIGTERM');
    await vi.advanceTimersByTimeAsync(9_999);
    expect(exit).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(exit).toHaveBeenCalledWith(1);
    expect(disconnect).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith('Shutdown timed out after 10s, forcing exit');
  });
});
