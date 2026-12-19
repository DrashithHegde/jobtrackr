const path = require('path');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

// Optional Atlas mode: MONGODB_URI_TEST in server/.env.test (git-ignored).
require('dotenv').config({ path: path.join(__dirname, '..', '.env.test') });

const REQUIRED_TEST_DB = 'jobtrackr_test';
const CONNECT_OPTIONS = { serverSelectionTimeoutMS: 5000 };

// Database name from a mongodb:// or mongodb+srv:// URI ("" if none).
// A regex rather than new URL(), because multi-host URIs are not valid WHATWG URLs.
function dbNameFromUri(uri) {
  const match = /^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]*)/.exec(uri);
  return match ? decodeURIComponent(match[1]) : '';
}

// Every test wipes the collection, so refuse any database except the dedicated test one.
// The URI itself is never printed, only the database name.
function assertSafeTestUri(uri) {
  const name = dbNameFromUri(uri);
  if (name !== REQUIRED_TEST_DB) {
    throw new Error(
      `Refusing to run tests: MONGODB_URI_TEST must use database "${REQUIRED_TEST_DB}" ` +
        `(found "${name || 'none'}").`,
    );
  }
}

// Fail fast: with buffering off, queries error immediately if the DB is down,
// instead of every test waiting 10s for a connection that never comes.
async function connectTestDb() {
  mongoose.set('bufferCommands', false);

  const atlasUri = process.env.MONGODB_URI_TEST;
  if (atlasUri) {
    assertSafeTestUri(atlasUri);
    await mongoose.connect(atlasUri, CONNECT_OPTIONS);
    return { mode: 'atlas', stop: async () => {} };
  }

  const memoryServer = await MongoMemoryServer.create();
  try {
    await mongoose.connect(memoryServer.getUri(), CONNECT_OPTIONS);
  } catch (err) {
    await memoryServer.stop();
    throw err;
  }
  return { mode: 'memory', stop: () => memoryServer.stop() };
}

// readyState 1 = connected. If setup failed, cleanup is skipped so only the real error shows.
const isConnected = () => mongoose.connection.readyState === 1;

module.exports = { connectTestDb, isConnected, dbNameFromUri, assertSafeTestUri, REQUIRED_TEST_DB };
