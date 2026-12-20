const FORCE_EXIT_MS = 10_000;

// Returns a signal handler that stops accepting requests, lets in-flight ones finish,
// disconnects from MongoDB, then exits. Dependencies are injected so it can be unit-tested.
function createShutdown({
  server,
  disconnect,
  log = console.log,
  exit = process.exit,
  timeoutMs = FORCE_EXIT_MS,
}) {
  let shuttingDown = false;

  return async function shutdown(signal) {
    if (shuttingDown) return; // a second Ctrl+C while shutting down is ignored
    shuttingDown = true;

    // If a connection or the database hangs, don't hang forever.
    const forceExit = setTimeout(() => {
      log(`Shutdown timed out after ${timeoutMs / 1000}s, forcing exit`);
      exit(1);
    }, timeoutMs);
    forceExit.unref();

    try {
      await new Promise((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve())),
      );
      await disconnect();
      clearTimeout(forceExit);
      log(`${signal} received: HTTP server closed and MongoDB disconnected`);
      exit(0);
    } catch (err) {
      clearTimeout(forceExit);
      log(`Shutdown failed: ${err.message}`);
      exit(1);
    }
  };
}

module.exports = { createShutdown, FORCE_EXIT_MS };
